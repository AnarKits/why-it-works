/*
  tree.js: draws a skill page's part of the passive tree as a still picture.

  The picture is our own dots and lines, written into the page as SVG when the site is made.
  Nothing is drawn after the page loads: script only marks which step's points are lit
  (the classes is-now and is-later). Dots are drawn as zero-length strokes with round ends,
  so they keep the same size on screen however much of the tree the picture holds.

  The view is fitted to the path the steps take: a 4 by 3 box on a wide screen, whose middle
  square (all a phone shows) always holds the whole path.
*/
'use strict';

const W = require('./words');
const P = require('./parts');

const NOTABLE = 1, KEYSTONE = 2, START = 4;

function fitView(points) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const side = Math.round(Math.max(maxX - minX, maxY - minY, 600) * 1.18 + 300);
  const w = Math.round(side * 4 / 3);
  return { x: Math.round((minX + maxX) / 2 - w / 2), y: Math.round((minY + maxY) / 2 - side / 2), w, h: side, side };
}

function segment(a, b, arc) {
  if (!arc) return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  const r = Math.abs(arc);
  return `M${a[0]} ${a[1]}A${r} ${r} 0 0 ${arc > 0 ? 1 : 0} ${b[0]} ${b[1]}`;
}

const dot = n => `M${n[0]} ${n[1]}h0`;

// Where a name goes beside its dot: the first side that runs into nothing else on the path.
function placeLabels(wanted, view, obstacles, thin) {
  const u = view.h / 560; // tree units to one pixel, at the picture's largest size
  const px = n => [(n[0] - view.x) / u, (n[1] - view.y) / u];
  const left = (view.w - view.side) / 2 / u + 4, right = left + view.side / u - 8;
  const boxes = obstacles.map(n => { const p = px(n); return [p[0] - 7, p[1] - 7, 14, 14]; });
  const hits = (b, list) => list.filter(o => b[0] < o[0] + o[2] && b[0] + b[2] > o[0] && b[1] < o[1] + o[3] && b[1] + b[3] > o[1]).length;
  const names = []; // a name over a name is worse than a name over the path
  return wanted.map(item => {
    const p = px(item.node), w = item.text.length * 6.6 + 6, h = 18;
    const sides = [
      ['r', [p[0] + 16, p[1] - h / 2, w, h]], ['l', [p[0] - 16 - w, p[1] - h / 2, w, h]],
      ['b', [p[0] - w / 2, p[1] + 14, w, h]], ['a', [p[0] - w / 2, p[1] - 14 - h, w, h]],
    ];
    const order = item.prefer ? sides.slice().sort((x, y) => (y[0] === item.prefer) - (x[0] === item.prefer)) : sides;
    let best = null;
    for (const [side, box] of order) {
      const outside = box[0] < left || box[0] + box[2] > right || box[1] < 2 || box[1] + box[3] > 558;
      const score = hits(box, boxes) + 20 * hits(box, names) + (outside ? 100 : 0);
      if (!best || score < best.score) best = { side, box, score };
      if (score === 0) break;
    }
    // on a crowded picture a name with no room is left off: its dot still opens its card, and the list has it
    if (thin && !item.start && best.score >= 3) return null;
    names.push(best.box);
    return Object.assign({}, item, { side: best.side });
  }).filter(Boolean);
}

// The part of the tree that is not on the path, faint.
function offTree(lines, off) {
  const out = [`<path class="t-off-e" d="${lines.join('')}"/>`];
  if (off.small.length) out.push(`<path class="t-off-n" d="${off.small.join('')}"/>`);
  if (off.notable.length) out.push(`<path class="t-off-o" d="${off.notable.join('')}"/><path class="t-off-i" d="${off.notable.join('')}"/>`);
  if (off.keystone.length) out.push(`<path class="t-off-k1" d="${off.keystone.join('')}"/><path class="t-off-k2" d="${off.keystone.join('')}"/><path class="t-off-o" d="${off.keystone.join('')}"/><path class="t-off-i" d="${off.keystone.join('')}"/>`);
  return out.join('');
}

// Several pictures of one tree share one drawing of what lies behind them: written once, named by its id.
function backdrop(trees, id) {
  const lines = new Set(), off = { small: new Set(), notable: new Set(), keystone: new Set() };
  for (const t of trees) {
    for (const [a, b, arc] of t.edges) lines.add(segment(t.nodes[a], t.nodes[b], arc));
    t.nodes.forEach((n, i) => { if (i !== t.start) off[n[2] === NOTABLE ? 'notable' : n[2] === KEYSTONE ? 'keystone' : 'small'].add(dot(n)); });
  }
  const drawn = offTree([...lines], { small: [...off.small], notable: [...off.notable], keystone: [...off.keystone] });
  return `<svg class="t-back" width="0" height="0" aria-hidden="true" focusable="false"><defs><g id="${id}" class="t-backdrop">${drawn}</g></defs></svg>`;
}

// The picture itself, from {start, nodes, edges, steps}. o.id starts the id of each round button, so two
// pictures on one page never share one; o.start names the class's first dot; o.alt says what is drawn.
function picture(t, ctx, o) {
  const N = t.nodes;
  const stepOf = new Map();
  t.steps.forEach(s => s.path.forEach(i => { if (!stepOf.has(i)) stepOf.set(i, s.step); }));
  const pathNodes = [...stepOf.keys()];
  const view = fitView([N[t.start]].concat(pathNodes.map(i => N[i])));
  const pad = 200;
  const inView = n => n[0] > view.x - pad && n[0] < view.x + view.w + pad && n[1] > view.y - pad && n[1] < view.y + view.h + pad;
  const stepAt = i => (i === t.start ? 0 : stepOf.get(i));

  // lines: those that join two points of the path belong to the later of the two steps
  const offLines = [], pathLines = new Map(), samples = [];
  for (const [a, b, arc] of t.edges) {
    const sa = stepAt(a), sb = stepAt(b);
    if (sa !== undefined && sb !== undefined) {
      const s = Math.max(sa, sb);
      if (!pathLines.has(s)) pathLines.set(s, []);
      pathLines.get(s).push(segment(N[a], N[b], arc));
      for (let k = 1; k < 4; k++) samples.push([N[a][0] + (N[b][0] - N[a][0]) * k / 4, N[a][1] + (N[b][1] - N[a][1]) * k / 4]);
    } else if (inView(N[a]) || inView(N[b])) {
      offLines.push(segment(N[a], N[b], arc));
    }
  }

  // dots off the path, gathered by size so the page stays small
  const off = { small: [], notable: [], keystone: [] };
  N.forEach((n, i) => {
    if (stepOf.has(i) || i === t.start || !inView(n)) return;
    off[n[2] === NOTABLE ? 'notable' : n[2] === KEYSTONE ? 'keystone' : 'small'].push(dot(n));
  });

  const svg = [];
  if (o.back) svg.push(`<use href="#${o.back}"/>`);
  else svg.push(offTree(offLines, off));
  [...pathLines.keys()].sort((a, b) => a - b).forEach(s => {
    svg.push(`<path class="t-e" data-s="${s}" d="${pathLines.get(s).join('')}"/>`);
  });
  const st = N[t.start];
  svg.push(`<g class="t-start"><path class="o2" d="${dot(st)}"/><path class="i2" d="${dot(st)}"/><path class="o" d="${dot(st)}"/><path class="i" d="${dot(st)}"/></g>`);
  pathNodes.forEach(i => {
    const n = N[i], big = n[2] === NOTABLE || n[2] === KEYSTONE;
    svg.push(`<g class="t-n${big ? ' t-big' : ''}" data-s="${stepOf.get(i)}"><path class="o" d="${dot(n)}"/><path class="i" d="${dot(n)}"/></g>`);
  });

  // names beside the named passives of the path, and at the start
  const named = pathNodes.filter(i => N[i][2] === NOTABLE || N[i][2] === KEYSTONE);
  const wanted = [{ node: st, text: o.start, start: true, prefer: 'b' }]
    .concat(named.map(i => ({ node: N[i], text: N[i][3], step: stepOf.get(i) })));
  // A named passive in the picture opens the same wording card as its name in the list under the
  // picture. The control is a round button over its dot, 28 px across, which a keyboard reaches;
  // the name beside the dot is a second place to press for the same button.
  const hitId = name => o.id + P.slug(name);
  const pressable = name => !!ctx.words[name];
  const labels = placeLabels(wanted, view, [st].concat(pathNodes.map(i => N[i]), samples), o.thin).map(l => {
    const x = ((l.node[0] - view.x) / view.w * 100).toFixed(2), y = ((l.node[1] - view.y) / view.h * 100).toFixed(2);
    const press = !l.start && pressable(l.text);
    return `<span class="t-label t-${l.side}${l.start ? ` t-label-start${x < 22 ? ' t-lo' : x > 78 ? ' t-hi' : ''}` : ''}"${l.step ? ` data-s="${l.step}"` : ''}${press ? ` data-hit="${hitId(l.text)}"` : ''} style="left:${x}%;top:${y}%">${P.esc(l.text)}</span>`;
  });
  const hits = named.filter(i => pressable(N[i][3])).map(i => {
    const n = N[i];
    ctx.used.add(n[3]);
    const x = ((n[0] - view.x) / view.w * 100).toFixed(2), y = ((n[1] - view.y) / view.h * 100).toFixed(2);
    return `<button type="button" class="wn t-hit" id="${hitId(n[3])}" data-card="card-${P.esc(P.slug(n[3]))}" aria-expanded="false" aria-haspopup="dialog" aria-label="${P.esc(n[3])}. ${P.esc(W.readInWords)}" style="left:${x}%;top:${y}%"></button>`;
  });

  // a passive the jewel opens, with no path to it, is ringed
  const free = (t.ring || []).map(i => dot(N[i])).join('');
  if (free) svg.unshift(`<path class="t-free1" d="${free}"/><path class="t-free2" d="${free}"/>`);
  return `<div class="tree-canvas"><div class="tree-in">
<svg viewBox="${view.x} ${view.y} ${view.w} ${view.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${P.esc(o.alt)}" focusable="false">${svg.join('')}</svg>
${labels.join('')}
${hits.join('')}
</div></div>`;
}

// page.tree is {kinds, box, start, nodes, edges, steps}. Returns the whole panel, or '' with no tree.
function treePanel(page, ctx, pointsNote) {
  const t = page.tree;
  if (!t || !t.steps || !t.steps.length) return '';
  const N = t.nodes;
  const drawn = picture(t, ctx, { id: 't-hit-', start: page.class ? W.classStart(page.class) : W.youStartHere, alt: W.treeAlt(page.name) });

  // the list under the picture: how a thumb, a keyboard or a screen reader reaches the names
  const rows = t.steps.map(s => {
    const big = s.path.filter(i => N[i][2] === NOTABLE || N[i][2] === KEYSTONE);
    const small = s.path.length - big.length;
    // the step's own passive is said last, whichever way round the data lists the path
    const names = big.slice().sort((x, y) => (N[x][3] === s.name) - (N[y][3] === s.name))
      .map(i => P.markedName(N[i][3], null, ctx, { mark: P.mark('passive') }));
    return `<li data-s="${s.step}"><a class="onstep-n" href="#step-${s.step}" data-step="${s.step}">${P.esc(W.step(s.step))}</a> ` +
      `<span class="onstep-names">${names.join(' ')}${small ? ' ' + P.esc(W.andSmall(small)) : ''}</span></li>`;
  });

  return `<section class="panel tree" id="tree" aria-labelledby="tree-h">
<header class="panel-head"><h3 id="tree-h" tabindex="-1">${P.esc(W.tree)}</h3><span class="panel-note" id="tree-points">${P.esc(pointsNote || '')}</span></header>
${drawn}
<div class="onstep"><p class="onstep-h">${P.esc(W.onThisStep)}</p><ul>${rows.join('')}</ul></div>
<p class="panel-foot">${P.esc(W.treeLegend)}</p>
</section>`;
}

module.exports = { treePanel, picture, backdrop };
