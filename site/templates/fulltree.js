/*
  fulltree.js: the panel that shows every passive point placed for a worked skill: what it is worth
  against the page's own steps, a picture, the order to take the points in, the jewel where one wins,
  and a file for the game's own Build Planner.

  Every figure is one Path of Building gave for that exact tree (tools/sums/treeplan.py, treewalk.py).
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const { picture, backdrop } = require('./tree');

const F = W.FULL, esc = P.esc;

// say: how a row's damage is worded, where it is no figure of its own (a Minion you set up)
function order(page, plan, ctx, say) {
  const rows = plan.rows.map(r => {
    const names = r.named.map(n => P.markedName(n, null, ctx, { mark: P.mark('passive') })).join(' ');
    const extra = [r.small ? F.small(r.small, r.named.length) : '', r.jewel ? F.socket(plan.by.name) : ''].filter(Boolean).join(', ');
    return `<li><span class="ft-when">${esc(F.points(r.from, r.to))}<span>${esc(F.from(r.level))}</span></span>` +
      `<span class="ft-what">${names}${extra ? ` <span class="ft-small">${esc(extra)}</span>` : ''}</span><span class="ft-d">${esc(r.else ? F.other[r.else](P.num(r.es)) : say ? say(r.d) : F.damage(P.dmg(r.d)))}</span></li>`;
  }).join('');
  return `<details class="q"><summary><span>${esc(F.order)}</span></summary><div class="q-a"><p>${esc(say ? W.MINIONS.tree.orderLine : F.orderLine)}</p><ol class="ft-order">${rows}</ol></div></details>`;
}

function body(page, plan, ctx, say) {
  const what = plan.by ? F.pictureJewel(plan.by.name) : F.picture[plan.key];
  const lines = [];
  if (plan.by) lines.push(P.rich(F.jewel(plan.by.name, plan.by.what), ctx) + (plan.by.name === 'From Nothing' ? ' ' + esc(F.drop) : ''));
  // a jewel that adds next to no damage is there for what it lets you live through: say so
  const plain = plan.by && !say && page.full && page.full.plans[0];
  if (plain && plan.d < plain.d * 1.02 && plan.hit > plain.hit) lines.push(esc(F.jewelLives(Math.round((plan.hit / plain.hit - 1) * 100))));
  if (plan.better) lines.push(P.rich(F.toughJewel(plan.better.name, plan.better.what, say ? say(plan.better.d) : P.dmg(plan.better.d), say ? say(plan.d) : P.dmg(plan.d)), ctx));
  if (plan.pick.length) lines.push(esc(plan.pick.length === 1 ? F.pickAll(plan.pick[0][0]) : F.pick(plan.pick)));
  if (plan.lack.length) lines.push(esc(F.lack(plan.lack)));
  return `${picture(plan.tree, ctx, { thin: true, back: 'ft-back', id: `ft-${plan.key}-`, start: W.classStart(page.class), alt: F.alt(page.name, what) })}
${lines.length ? `<div class="sure">${lines.map(l => `<p>${l}</p>`).join('')}</div>` : ''}
${order(page, plan, ctx, say)}
<p class="ft-file"><a class="btn" href="planner/${esc(plan.file)}" download>${esc(F.file)}</a></p>`;
}

// The jewel the calculator itself names for a finished tree, and what it does there: tools/tree-jewels.mjs. kind: 'skills' or 'builds'.
function jewelOf(kind, slug, site) {
  const j = site.treeJewels && site.treeJewels[kind][slug]; if (!j) return null;
  const at = id => site.treeMap.nodes.find(n => n.id === +String(id).split(':')[0]);
  return { was: j.was, text: F.ownJewel(j.name, j.lines, Array.from(new Set(j.give.map(i => at(i).n))), P.dmg(j.was), P.dmg(j.d)) };
}

// o.jewel: that jewel. page.full comes from tools/make-pages.py. o.build: the panel stands on a build's page, away from the steps.
function fullPanel(page, ctx, o) {
  const f = page.full;
  if (!f) return '';
  const [hard, ...rest] = f.plans, jewel = rest.find(p => p.by), a = P.dmg(f.now.d), b = P.dmg(hard.d);
  const cols = [[F.stepsCol, f.now]].concat(f.plans.map(p => [F.names[p.key], p]));
  const table = `<div class="ft-wrap"><table class="ft-table"><thead><tr><td></td>${cols.map(c => `<th scope="col">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>` +
    [['d', P.dmg], ['life', P.num], ['es', P.num], ['hit', P.num], ['ele', P.num]].map(([k, say], i) => cols.some(c => c[1][k])
      ? `<tr><th scope="row">${esc(F.cols[i])}</th>${cols.map(c => `<td>${esc(say(c[1][k]))}</td>`).join('')}</tr>` : '').join('') + '</tbody></table></div>';
  const lead = o && o.build ? F.leadBuild(page.name, f.points, a, b, f.level) : F.lead(f.now.points, f.points, a, b, f.level, f.back);
  // the same steps can come to another figure here than on the page: say why
  const top = page.byLevel[Math.max(...page.levels)].totals.dps, off = Math.abs(f.now.d / top - 1) > 0.01;
  const why = off ? (f.far ? F.farNote(P.dmg(top), a, f.now.pick) : F.attrNote(f.now.pick, P.dmg(top), a)) : '';
  const more = rest.map(p => `<details class="q ft-more"><summary><span>${esc(p.by ? F.pictureJewel(p.by.name) : F.picture[p.key])}</span></summary><div class="ft-in">${body(page, p, ctx)}</div></details>`).join('\n');
  const H = o && o.build ? 'h2' : 'h3';
  return `<section class="panel full" id="full" aria-labelledby="full-h">
<header class="panel-head"><${H} id="full-h">${esc(F.head(f.level))}</${H}><span class="panel-note">${esc(F.note(f.points))}</span></header>
<p class="panel-line">${esc((o && o.build ? [lead, page.burst ? F.burst(page.burst) : ''] : [lead, page.burst ? F.burst(page.burst) : '', why]).filter(Boolean).join(' '))}</p>
${table}
<p class="panel-line">${esc(F.gear(f.gear.life, f.gear.mana))}</p>
${backdrop(f.plans.map(p => p.tree), 'ft-back')}
${body(page, hard, ctx)}
${o && o.jewel ? `<div class="sure"><p>${P.rich(o.jewel.text, ctx)}</p></div>` : ''}
${jewel ? '' : `<div class="sure"><p>${P.rich(F.noJewel, ctx)}</p></div>`}
${f.keys.length ? `<div class="sure">${f.keys.map(k => `<p>${P.rich(F.keys[k.name](Object.assign({}, k, { d: k.d.map(P.dmg), hit: k.hit.map(P.num) })), ctx)}</p>`).join('')}</div>` : ''}
${more}
<details class="q"><summary><span>${esc(F.sureHead)}</span></summary><div class="q-a">${F.sure(Object.assign({ attack: page.use === 'attack' }, f)).concat(F.fileHow).map(x => `<p>${esc(x)}</p>`).join('')}</div></details>
</section>`;
}

// The tree for a Minion you set up yourself. A skeleton stood in for it, so only how many times harder it hits is said, never a figure of damage.
// set: one entry of data/setup-pages.json. name: whose tree, as a sentence says it.
function setupTree(set, who, name, ctx, o) {
  const M = W.MINIONS.tree, f = set.full, x1 = d => (Math.round(10 * d / f.base.d) / 10).toFixed(1).replace(/\.0$/, ''), say = d => M.times(x1(d));
  const page = { name, class: set.class }, [hard, ...rest] = f.plans;
  const cols = [[M.none, f.base]].concat(f.plans.map(p => [F.names[p.key], p]));
  const table = `<div class="ft-wrap"><table class="ft-table"><thead><tr><td></td>${cols.map(c => `<th scope="col">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>` +
    [['d', say], ['life', P.num], ['es', P.num], ['hit', P.num], ['ele', P.num]].map(([k, show], i) => cols.some(c => c[1][k])
      ? `<tr><th scope="row">${esc(M.cols[i])}</th>${cols.map(c => `<td>${esc(show(c[1][k]))}</td>`).join('')}</tr>` : '').join('') + '</tbody></table></div>';
  Object.keys(set.words).forEach(k => { ctx.words[k] = ctx.words[k] || set.words[k]; });
  const more = rest.map(p => `<details class="q ft-more"><summary><span>${esc(p.by ? F.pictureJewel(p.by.name) : F.picture[p.key])}</span></summary><div class="ft-in">${body(page, p, ctx, say)}</div></details>`).join('\n');
  return `<section class="panel full" id="full" aria-labelledby="full-h">
<header class="panel-head"><h2 id="full-h">${esc(M.head[who])}</h2><span class="panel-note">${esc(M.note(f.points))}</span></header>
<p class="panel-line">${esc(M.lead[who](f.points, f.level, x1(hard.d)))}</p>
${table}
${backdrop(f.plans.map(p => p.tree), 'ft-back')}
${body(page, hard, ctx, say)}
${more}
<details class="q"><summary><span>${esc(F.sureHead)}</span></summary><div class="q-a">${[M.sure[who], F.sure(f)[0], M.plain(f)].concat(F.sure(f).filter(t => /from your Mana/.test(t)), F.fileHow).map(t => `<p>${esc(t)}</p>`).join('')}</div></details>
</section>`;
}

module.exports = { fullPanel, jewelOf, setupTree };
