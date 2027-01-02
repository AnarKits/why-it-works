/*
  map.js: the whole passive tree, drawn on a canvas you can move about in. It draws and says what was pointed at. It asks the engine nothing:
  passives.js gives it the passives, which are taken and what each is worth. Round the tree lie all the ascendancies, each named, and the one that is
  picked flies into the middle, as the game shows it. A point that is taken lights up its line and its dot: neither gets any bigger.
  A short press on a passive is told as a press, a finger held still on one as a hold, and a drag is never either. A press must land on the dot or right beside it:
  the room round a dot shrinks as the tree goes further out, and where the dots lie closer than a fingertip a finger's press is told as such. One finger or the mouse drags it, two fingers
  or the wheel bring it nearer, in full screen or not; the page is scrolled from beside it, and the wheel is the tree's only once the pointer has been moved onto it.
  Before a class is picked one finger and the wheel are the page's. Everything is our own dots and lines.
  A canvas can't be read out, so the search box and the strip beside it hold all of it as words.
*/
(function (root) {
  'use strict';
  const BIG = { Notable: 1, Keystone: 1, Socket: 1 }, SIZE = { Normal: 34, Notable: 60, Keystone: 86, Socket: 60, ClassStart: 110 }; // in the tree's own units
  const LEAST = { Normal: 1.1, Notable: 2.4, Keystone: 3.4, Socket: 2.4, ClassStart: 4 }; // on screen, so that far out they still show

  const RING = 15673, WIDE = 17600; // where the ascendancies lie, and all of it with their names

  root.WIW_MAP = function (box, on) { // on: {point(id or null): the pointer is over it, press(id or null, {touch, dense: the dots are closer than a fingertip}), hold(id): a finger rested on it, stay(where the pointer went): keep what was pointed at, pick(ascendancy), left(): how much of the picture a panel covers, under(): how much of its foot the strip covers}
    const doc = document, cv = box.querySelector('canvas'), pen = cv.getContext('2d'), css = getComputedStyle(doc.documentElement), ink = k => css.getPropertyValue('--' + k).trim();
    const INK = { faint: ink('tree-line'), small: ink('tree-small'), big: ink('tree-big'), key: ink('tree-key'), lit: ink('violet'), warn: ink('cost'), well: ink('well'), text: ink('text'), dim: ink('text-3'), mid: ink('text-2'), gain: ink('gain'), cost: ink('cost'), panel: ink('panel'), mine: [0, 1, 2, 3, 4, 5, 6].map(i => ink('heat-' + i)), asc: ink('tree-mine-3'), tie: ink('tree-mine-1'), gold: ink('amber'), helps: ink('tree-helps'), tag: ink('tree-tag') };
    const m = { all: new Map(), taken: new Set(), cut: new Set(), fresh: new Set(), way: new Set(), found: new Set(), gone: new Set(), come: new Set(), tone: new Map(), warn: new Set(), marks: new Set(), lit: new Set(), star: new Map(), tag: new Set(), path: new Set(), back: new Set(), give: new Set(), at: null, pin: null, wide: null, home: -1, cls: '' };
    let edges = [], base = null, asc = [], inAsc = new Map(), boxes = [], names2 = [], hot = -1, mix = 0, flight = 0, auto = 'whole', grid = new Map(), v = { x: 0, y: 0, k: 0.05 }, w = 0, h = 0, due = false, ratio = 1, moved = 0;
    const CELL = 600, cell = (x, y) => Math.floor(x / CELL) + ',' + Math.floor(y / CELL);

    function set(nodes) { // the passives of one class's tree, by number
      m.all = nodes; edges = []; grid = new Map(); const b = [1e9, 1e9, -1e9, -1e9];
      nodes.forEach(n => {
        if (n.x === undefined || n.asc || (n.t === 'ClassStart' && !n.start)) return;
        b[0] = Math.min(b[0], n.x); b[1] = Math.min(b[1], n.y); b[2] = Math.max(b[2], n.x); b[3] = Math.max(b[3], n.y);
        const c = cell(n.x, n.y); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(n);
        (Array.isArray(n.e) ? n.e : []).forEach(([to, bend]) => { const o = nodes.get(to); if (o && o.x !== undefined && !o.asc && !(n.hid) && !(o.hid) && n.t !== 'ClassStart' && o.t !== 'ClassStart') edges.push(line(n, o, bend)); });
      });
      m.wide = b; base = { lines: new Path2D(), Normal: new Path2D(), Notable: new Path2D(), Keystone: new Path2D(), Socket: new Path2D() }; edges.forEach(e => trace(base.lines, e));
      grid.forEach(l => l.forEach(n => { if (base[n.t] && !(n.hid)) spotIn(base[n.t], n.x, n.y); })); size(); draw();
    }
    const spotIn = (p, x, y) => { p.moveTo(x, y); p.lineTo(x + 0.01, y); }, trace = (p, e) => { p.moveTo(e.x1, e.y1); if (e.r) p.arc(e.cx, e.cy, e.r, e.s, e.t, e.back); else p.lineTo(e.x2, e.y2); };
    // every ascendancy with its own passives. l: {n, c, x, y, s: where its class starts, nodes, twin: the one whose place it shares}
    function world(l) {
      inAsc = new Map(); asc = l.map((a, i) => { const o = Object.assign({ p: 0, i, at: new Map(a.nodes.map(n => [n.id, n])), ang: Math.atan2(a.y, a.x), lines: new Path2D(), small: new Path2D(), big: new Path2D(), edges: [] }, a), at = o.at;
        a.nodes.forEach(n => { if (a.twin === undefined) inAsc.set(n.id, o); spotIn(n.t === 'Notable' ? o.big : o.small, n.x, n.y); (n.e || []).forEach(([to, bend]) => { const q = at.get(to); if (q) { const e = line(n, q, bend); o.edges.push(e); trace(o.lines, e); } }); }); return o; });
      if (m.home >= 0) { asc[m.home].p = 1; mix = 1; } draw();
    }
    function line(a, b, bend) {
      const e = { a: a.id, b: b.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y }, r = Math.abs(bend), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (r && d && d < 2 * r) { const p = Math.sqrt(r * r - d * d / 4) * (bend > 0 ? 1 : -1); e.cx = a.x + dx / 2 - p * dy / d; e.cy = a.y + dy / 2 + p * dx / d; e.r = r; e.s = Math.atan2(a.y - e.cy, a.x - e.cx); e.t = Math.atan2(b.y - e.cy, b.x - e.cx); e.back = bend < 0; }
      return e;
    }
    const X = x => (x - v.x) * v.k + w / 2, Y = y => (y - v.y) * v.k + h / 2;

    function size() {
      const r = cv.getBoundingClientRect(); if (!r.width) return; ratio = Math.min(2, root.devicePixelRatio || 1); // the canvas itself: on a phone it leaves a margin of the picture free, to scroll the page from
      if (Math.round(r.width) === w && Math.round(r.height) === h && cv.width === Math.round(w * ratio)) return;
      w = Math.round(r.width); h = Math.round(r.height); cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio); if (auto) again(); draw();
    }
    const small = () => w < 700, whole = () => ({ x: 0, y: 0, k: small() ? w / 2 / (RING + 1650) : Math.min((h - 150) / 2, (w - 260) / 2) / (RING + 1230) }), least = () => whole().k * 0.85;
    function keep() { v.k = Math.max(least(), Math.min(0.6, v.k)); if (m.wide) { v.x = Math.max(-WIDE, Math.min(WIDE, v.x)); v.y = Math.max(-WIDE, Math.min(WIDE, v.y)); } }
    function zoom(f, px, py) { auto = ''; cancelAnimationFrame(flight); const x = px === undefined ? w / 2 : px, y = py === undefined ? h / 2 : py, tx = v.x + (x - w / 2) / v.k, ty = v.y + (y - h / 2) / v.k; v.k *= f; keep(); v.x = tx - (x - w / 2) / v.k; v.y = ty - (y - h / 2) / v.k; keep(); draw(); }
    // the way from one view to another, with the ascendancy that is picked on its way to the middle
    const calm = root.matchMedia('(prefers-reduced-motion: reduce)'), ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    function go(to, ms) {
      cancelAnimationFrame(flight); const f = Object.assign({}, v), p = asc.map(a => a.p), m0 = mix, t0 = performance.now(), end = m.cls ? 1 : 0, long = calm.matches || !w ? 1 : ms, a = Math.log(f.k), b = Math.log(to.k);
      const step = now => { const t = Math.min(1, Math.max(0, (now - t0) / long)), q = ease(t); v = { x: f.x + (to.x - f.x) * q, y: f.y + (to.y - f.y) * q, k: Math.exp(a + (b - a) * q) }; asc.forEach((o, i) => { const want = i === m.home ? 1 : 0; o.p = t === 1 ? want : p[i] + (want - p[i]) * q; }); mix = m0 + (end - m0) * Math.min(1, q * 1.4); paint(); if (t < 1) flight = root.requestAnimationFrame(step); };
      if (long === 1) step(t0 + 1); else flight = root.requestAnimationFrame(step);
    }
    const left = () => (on.left ? on.left() : 0);
    function near2() { const a = asc[m.home], s = a ? a.s : m.wide && startAt(); if (!s) return whole(); const l = left(), k = Math.min(h / 2 / 4300, (w - l) / 2 / 3600); return { x: s[0] * 1.35 - l / 2 / k, y: s[1] * 1.35, k }; }
    const startAt = () => { for (const n of m.all.values()) if (n.start) return [n.x, n.y]; return null; };
    // where the picture is by itself: all of it, the picked class with its ascendancy, or these passives. Moving it by hand lets go of that
    // nearer, with this passive kept exactly where it is on the screen
    const views = { whole, home: near2 }; function see(what, ms) { auto = what; if (w) go((views[what] || views.home)(), ms === undefined ? 1100 : ms); }
    function fit(ids, room) { // brings these into view
      const list = Array.from(ids), l = list.map(i => m.all.get(i)).filter(n => n && n.x !== undefined && !n.asc); if (!l.length) return see(m.cls ? 'home' : 'whole', 700); if (!w) { auto = list; return; }
      const x = l.map(n => n.x), y = l.map(n => n.y); if (m.home >= 0 && !room) { x.push(-1400, 1400); y.push(-1400, 1400); } const a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y), pad = room || 900, o = left(), k = Math.min((w - o) / (b - a + 2 * pad), h / (d - c + 2 * pad), 0.22);
      auto = room ? '' : list; go({ x: (a + b) / 2 - o / 2 / k, y: (c + d) / 2, k }, 700);
    }
    const reach = ids => { if (auto) fit(ids); }; // as long as you haven't moved the picture yourself
    const again = () => { if (Array.isArray(auto)) { const l = auto; fit(l); } else if (auto) see(auto, 1); };
    // moves only as far as it takes to have this one in view, clear of the card
    function show(id) { const n = m.all.get(id); if (!n || n.asc) return; auto = ''; const k = Math.max(v.k, 0.09), x = X(n.x), y = Y(n.y), far = k !== v.k || x < 60 || y < 60 || x > w - 60 || y > h - 60; if (far) go({ x: n.x - left() / 2 / k, y: n.y, k }, 500); else draw(); }

    // only if the strip lies over it: up, just far enough to stand clear
    function clear(id) { const p = where(id), o = on.under ? on.under() : 0, far = p && o ? p[1] - (h - o - 36) : 0; if (far > 0) { auto = ''; go({ x: v.x, y: v.y + far / v.k, k: v.k }, 300); } }

    function draw() { if (due) return; due = true; root.requestAnimationFrame(() => { due = false; paint(); }); }
    function path(l) { pen.beginPath(); l.forEach(e => { if (e.r) { pen.moveTo(X(e.x1), Y(e.y1)); pen.arc(X(e.cx), Y(e.cy), e.r * v.k, e.s, e.t, e.back); } else { pen.moveTo(X(e.x1), Y(e.y1)); pen.lineTo(X(e.x2), Y(e.y2)); } }); pen.stroke(); }
    function dot(n, r, fill, edge, wide) { pen.beginPath(); pen.arc(X(n.x), Y(n.y), r, 0, 7); if (fill) { pen.fillStyle = fill; pen.fill(); } if (edge) { pen.lineWidth = wide || 1.5; pen.strokeStyle = edge; pen.stroke(); } }
    const star = (x, y, r) => { pen.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * 0.3 : r; pen.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } pen.closePath(); pen.fillStyle = INK.gold; pen.fill(); };
    const radius = n => Math.max((LEAST[n.t] || 1.1) * (small() && v.k < 0.02 ? 0.55 : 1), (SIZE[n.t] || 34) * v.k);

    function paint() {
      if (!w) return; pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, w, h); if (!m.all.size) return;
      const world2 = () => pen.setTransform(ratio * v.k, 0, 0, ratio * v.k, ratio * (w / 2 - v.x * v.k), ratio * (h / 2 - v.y * v.k)), S = (p, col, wide) => { pen.strokeStyle = col; pen.lineWidth = wide / v.k; pen.stroke(p); }, thin = Math.max(0.9, Math.min(2.6, 13 * v.k)), rOf = t => radius({ t });
      pen.lineCap = 'round'; world2(); if (asc.length) { const c = new Path2D(); c.arc(0, 0, RING, 0, 7); S(c, INK.faint, 1.1); }
      S(base.lines, INK.faint, thin); S(base.Normal, INK.small, 2 * rOf('Normal')); S(base.Socket, INK.big, 2 * rOf('Socket')); S(base.Notable, INK.big, 2 * rOf('Notable')); S(base.Keystone, INK.key, 2 * rOf('Keystone')); if (rOf('Notable') > 3.6) ['Notable', 'Socket', 'Keystone'].forEach(t => S(base[t], INK.well, 2 * rOf(t) - Math.max(2.2, rOf(t) * 0.5)));
      if (mix < 1 && asc.length) { const R = (small() ? 90 : 165) / v.k, g = pen.createRadialGradient(0, 0, R * 0.62, 0, 0, R * 1.12); g.addColorStop(0, `rgba(10,11,15,${1 - mix})`); g.addColorStop(1, 'rgba(10,11,15,0)'); pen.fillStyle = g; pen.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4); }
      ascendancies(thin); pen.setTransform(ratio, 0, 0, ratio, 0, 0); if (on.at) on.at(X(0), Y(0));
      const x0 = v.x - w / 2 / v.k - 1400, x1 = v.x + w / 2 / v.k + 1400, y0 = v.y - h / 2 / v.k - 1400, y1 = v.y + h / 2 / v.k + 1400, inside = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
      const starts = id => (m.all.get(id) || {}).t === 'ClassStart', has = id => m.taken.has(id), way = id => has(id) || m.way.has(id), mine = [], walk = [], gold = [], onPath = id => m.path.has(id), glow = [[], [], [], [], [], [], []]; // one of yours glows by how much it does; one not weighed, or that no sum can judge, stays a hollow ring
      edges.forEach(e => { if (!inside(e.x1, e.y1) && !inside(e.x2, e.y2)) return; (has(e.a) && has(e.b) ? mine : (onPath(e.a) || onPath(e.b)) && (onPath(e.a) || has(e.a) || starts(e.a)) && (onPath(e.b) || has(e.b) || starts(e.b)) && !(m.gone.size + m.come.size) ? gold : m.way.size && way(e.a) && way(e.b) && (m.way.has(e.a) || m.way.has(e.b)) ? walk : []).push(e); });
      const shine = (n, make, col) => { pen.shadowColor = col || INK.lit; pen.shadowBlur = n * ratio; make(); make(); pen.shadowBlur = 0; };
      pen.strokeStyle = INK.lit; pen.lineWidth = thin; shine(7, () => path(mine));
      if (gold.length) { pen.strokeStyle = INK.gold; pen.lineWidth = thin; if (m.soft) { pen.globalAlpha = 0.4; path(gold); pen.globalAlpha = 1; } else shine(6, () => path(gold), INK.gold); }
      if (walk.length) { pen.strokeStyle = INK.mid; pen.setLineDash([1, 5]); path(walk); pen.setLineDash([]); }
      const names = [], hunt = m.found.size > 0, planned = m.gone.size + m.come.size > 0; // while one change is shown, only that change is coloured
      grid.forEach((l, c) => { const [gx, gy] = c.split(',').map(Number); if ((gx + 1) * CELL < x0 || gx * CELL > x1 || (gy + 1) * CELL < y0 || gy * CELL > y1) return;
        l.forEach(n => {
          const px = X(n.x), py = Y(n.y); if (px < -40 || py < -40 || px > w + 40 || py > h + 40) return;
          const r = radius(n), big = BIG[n.t], mineToo = has(n.id), tone = m.tone.get(n.id), green = tone && !tone.mine && !planned ? tone.n : 0;
          if (n.hid) return; if (n.t === 'ClassStart') { dot(n, r, INK.well, INK.text, 1.5); dot(n, r * 0.55, INK.text); return; }
          if (m.gone.has(n.id)) dot(n, Math.max(r, 3), INK.well, INK.cost, 2);
          else if (m.come.has(n.id)) dot(n, Math.max(r, 3), INK.gold);
          else if (mineToo) { if (tone && tone.mine && tone.n >= 0) glow[tone.n].push(n); else if (tone && tone.mine) { const e = Math.max(r, 3); pen.setLineDash([e * 0.9, e * 0.67]); dot(n, e, INK.well, INK.text, Math.max(1.4, r * 0.28)); pen.setLineDash([]); } /* no sum can weigh it: a broken ring, never the violet of the road */ else dot(n, Math.max(r - 0.5, 1.8), INK.well, INK.lit, Math.max(1.2, r * 0.28)); }
          else if (m.way.has(n.id)) dot(n, r, INK.well, INK.text, 1.5);
          else if (m.star.has(n.id) && !planned) star(px, py, Math.max(7.5, Math.min(13, r + 5)));
          else if (onPath(n.id) && !planned) dot(n, Math.max(r - 0.5, 2), INK.well, INK.gold, Math.max(1.4, r * 0.28));
          else if (green) dot(n, Math.max(r, 2.2), INK.helps);
          else if (m.tag.has(n.id) && !planned) dot(n, Math.max(r - 0.5, 1.8), INK.well, INK.tag, Math.max(1.2, r * 0.22));
          if (m.marks.has(n.id) && !mineToo) dot(n, r + 2.5, null, INK.mid, 1.25);
          if ((m.warn.has(n.id) || m.give.has(n.id) || m.back.has(n.id) && !planned) && mineToo) dot(n, r + 3.5, null, INK.warn, 2);
          if (hunt && m.found.has(n.id)) dot(n, r + 4, null, INK.text, 1.5);
          if (n.id === m.pin || n.id === m.at) dot(n, r + 5, null, INK.text, n.id === m.pin ? 2.5 : 1.25);
          if (big && n.t !== 'Socket' && px > 2 && py > 2 && px < w - 2 && py < h - 2) { const p = n.id === m.pin || n.id === m.at ? 9 : hunt && m.found.has(n.id) ? 6 : m.come.has(n.id) || m.gone.has(n.id) ? 7 : m.star.has(n.id) && !mineToo && !planned ? 8 : onPath(n.id) && !planned ? 6 : mineToo ? 5 : m.way.has(n.id) ? 5 : v.k > 0.15 ? 1 : 0; if (p) names.push({ n, p, r, px, py, s: mineToo ? tone && tone.say || '' : planned ? '' : m.star.get(n.id) || '' }); }
        });
      });
      glow.forEach((l, t) => { if (!l.length) return; pen.fillStyle = INK.mine[t]; shine(t ? 2 + t * 2 : 0, () => { pen.beginPath(); l.forEach(n => { const r = radius(n); pen.moveTo(X(n.x) + r, Y(n.y)); pen.arc(X(n.x), Y(n.y), r, 0, 7); }); pen.fill(); }, INK.mine[t]); });
      ownAscendancy(names, thin, shine);
      // names, the ones that matter most first, each only where nothing is written yet
      pen.font = '500 12px ' + ink('sans'); pen.textBaseline = 'middle'; const put = [], used = []; names.sort((a, b) => b.p - a.p);
      const clash = b => put.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      names.slice(0, 160).forEach(({ n, p, r, px, py, s }) => {
        const l0 = pen.measureText(n.n).width, l = l0 + (s ? 5 + pen.measureText(s).width : 0); let b = [px + r + 6, py - 8, px + r + 8 + l, py + 8]; if (b[2] > w - 4) b = [px - r - 8 - l, py - 8, px - r - 6, py + 8]; const inside2 = q => { const o = q[0] < 4 ? 4 - q[0] : q[2] > w - 4 ? w - 4 - q[2] : 0; return [q[0] + o, q[1], q[2] + o, q[3]]; }; // never off the picture's edge
        if (b[0] < 4 || clash(b)) { const under = inside2([px - l / 2, py + r + 4, px + l / 2, py + r + 20]); if (clash(under) && p < 9) return; b = under; }
        put.push(b); used.push(n.id); pen.fillStyle = INK.well; pen.globalAlpha = 0.72; pen.fillRect(b[0] - 2, b[1], b[2] - b[0] + 4, 16); pen.globalAlpha = 1;
        pen.fillStyle = p === 7 ? (m.come.has(n.id) ? INK.gold : INK.cost) : p === 8 ? INK.gold : p >= 5 ? INK.text : INK.dim; pen.fillText(n.n, b[0], b[1] + 8.5); if (s) { pen.fillStyle = has(n.id) ? INK.dim : INK.gold; pen.fillText(s, b[0] + l0 + 5, b[1] + 8.5); }
      });
    }

    // the ascendancies round the tree, all of them there and named, and the one in the middle
    function ascendancies(thin) {
      asc.forEach(a => {
        if (a.twin !== undefined && a.i !== m.home && !a.p || a.twin === undefined && asc.some(o => o.twin === a.i && (o.i === m.home || o.p))) return; const me = a.i === m.home, on2 = me || hot === a.i, q = 1 - a.p; pen.save(); pen.translate(a.x * q, a.y * q);
        if (a.p) { const c = new Path2D(); c.arc(0, 0, 1385, 0, 7); pen.globalAlpha = a.p; pen.fillStyle = INK.panel; pen.fill(c); } pen.globalAlpha = m.cls && !on2 ? 0.6 : 1; pen.translate(-a.x, -a.y);
        S2(a.lines, on2 ? '#7a6cb4' : '#4e4870', thin); S2(a.small, on2 ? '#a99cdc' : '#7d73a8', 2 * Math.max(1.4, 34 * v.k)); S2(a.big, on2 ? '#c9bfee' : '#9a90c4', 2 * Math.max(2, 60 * v.k)); if (60 * v.k > 3.6) S2(a.big, INK.well, 120 * v.k - Math.max(2.2, 30 * v.k)); pen.restore();
      });
    }
    const S2 = (p, col, wide) => { pen.strokeStyle = col; pen.lineWidth = wide / v.k; pen.stroke(p); }, place = (a, n) => ({ x: n.x - a.x * a.p, y: n.y - a.y * a.p });
    function ownAscendancy(names, thin, shine) {
      const a = asc[m.home]; if (a && a.p === 1) {
        const move = e => { const o = Object.assign({}, e); ['x1', 'x2', 'cx'].forEach(k => { if (o[k] !== undefined) o[k] -= a.x; }); ['y1', 'y2', 'cy'].forEach(k => { if (o[k] !== undefined) o[k] -= a.y; }); return o; }, yes = n => m.lit.has(n.id) || n.t === 'AscendClassStart';
        const l = a.edges.filter(e => yes({ id: e.a, t: a.at.get(e.a).t }) && yes({ id: e.b, t: a.at.get(e.b).t }) && (m.lit.has(e.a) || m.lit.has(e.b))).map(move); if (l.length) { pen.strokeStyle = INK.lit; pen.lineWidth = thin; shine(7, () => path(l)); }
        const lit = a.nodes.filter(n => m.lit.has(n.id)); if (lit.length) { pen.fillStyle = INK.asc; shine(8, () => { pen.beginPath(); lit.forEach(n => { const o = place(a, n), r = radius(n); pen.moveTo(X(o.x) + r, Y(o.y)); pen.arc(X(o.x), Y(o.y), r, 0, 7); }); pen.fill(); }); }
        a.nodes.forEach(n => { const o = Object.assign({}, n, place(a, n)), r = radius(n), px = X(o.x), py = Y(o.y), me = n.id === m.pin || n.id === m.at; if (me) dot(o, r + 5, null, INK.text, n.id === m.pin ? 2.5 : 1.25); if (n.t === 'Notable' && px > 2 && py > 2 && px < w - 2 && py < h - 2 && (me || v.k > 0.075)) names.push({ n, p: me ? 9 : m.lit.has(n.id) ? 5 : 1, r, px, py, s: '' }); });
      }
      boxes = []; names2 = []; if (small() || !asc.length) return; const s = v.k, far = whole().k, fade = Math.max(0, Math.min(1, 1 - (s - far * 1.25) / (far * 0.8))); if (!fade) return; pen.globalAlpha = fade; pen.textBaseline = 'middle'; const own = asc[m.home];
      const classes = new Map(); asc.forEach(a => { if (a.twin === undefined) { if (!classes.has(a.c)) classes.set(a.c, []); classes.get(a.c).push(a); } }); pen.lineJoin = 'round';
      classes.forEach((l, c) => { const g = Math.atan2(l.reduce((t, a) => t + a.y, 0), l.reduce((t, a) => t + a.x, 0)), t = c.length; pen.save(); pen.translate(X(Math.cos(g) * 13850), Y(Math.sin(g) * 13850)); pen.rotate(g + Math.PI / 2 + (Math.sin(g) > 0 ? Math.PI : 0)); pen.font = '700 16px ' + ink('head'); pen.textAlign = 'center'; pen.lineWidth = 5; pen.strokeStyle = INK.well; pen.strokeText(c, 0, 0, t * 20); pen.fillStyle = m.cls === c ? INK.lit : INK.text; pen.fillText(c, 0, 0); const wide = pen.measureText(c).width / 2 + 8, gx = X(Math.cos(g) * 13850), gy = Y(Math.sin(g) * 13850), ax = Math.abs(Math.sin(g)) * wide + 12, ay = Math.abs(Math.cos(g)) * wide + 12; names2.push([gx - ax, gy - ay, gx + ax, gy + ay, c]); pen.restore(); });
      asc.forEach(a => {
        if (a.twin !== undefined) return; const on2 = own && (own === a || own.twin === a.i) || hot === a.i, cx = Math.cos(a.ang), cy = Math.sin(a.ang), two = asc.find(o => o.twin === a.i); let l = two ? [a.n + ' or', two.n] : a.n.length > 10 && a.n.includes(' ') ? [a.n.split(' ').slice(0, -1).join(' '), a.n.split(' ').pop()] : [a.n]; if (Math.abs(cy) < 0.8 && !two) l = [l.join(' ')];
        const x = X(cx * (RING + 1330)) + cx * 8; let y = Y(cy * (RING + 1330)) + cy * (8 + (l.length - 1) * 8); const near = y; pen.font = (on2 ? 700 : 500) + ' 14.5px ' + ink('sans'); const side = cx > 0.42 ? 'left' : cx < -0.42 ? 'right' : 'center', wide = Math.max(...l.map(t => pen.measureText(t).width)), high = l.length * 16;
        const x0 = side === 'left' ? x : side === 'right' ? x - wide : x - wide / 2; for (let i = 0; i < 9 && side === 'center' && boxes.some(b => x0 < b[2] + 5 && x0 + wide > b[0] - 5 && y - high / 2 < b[3] + 4 && y + high / 2 > b[1] - 4); i++) y += Math.sign(cy) * 9;
        if (Math.abs(y - near) > 10) { pen.beginPath(); pen.moveTo(x, Y(cy * (RING + 1250))); pen.lineTo(x, y - Math.sign(cy) * (high / 2 + 1)); pen.lineWidth = 1; pen.strokeStyle = INK.tie; pen.stroke(); } // a name that had to make room is tied to its tree
        pen.textAlign = side; pen.fillStyle = on2 ? INK.text : '#c9bfee'; l.forEach((t, j) => pen.fillText(t, x, y + (j - (l.length - 1) / 2) * 16)); boxes.push([x0 - 3, y - high / 2 - 2, x0 + wide + 3, y + high / 2 + 2, a.i]);
      });
      pen.globalAlpha = 1; pen.textAlign = 'left';
    }
    // an ascendancy round the tree, by its name or by the ring it fills
    const classAt = (px, py) => { const b = names2.find(o => px >= o[0] && px <= o[2] && py >= o[1] && py <= o[3]); return b ? b[4] : ''; };
    function ascAt(px, py) { const b = boxes.find(o => px >= o[0] && px <= o[2] && py >= o[1] && py <= o[3]); if (b) return b[4]; const x = v.x + (px - w / 2) / v.k, y = v.y + (py - h / 2) / v.k, a = asc.find(o => o.twin === undefined && !o.p && Math.hypot(o.x - x, o.y - y) < 1420); return a ? a.i : -1; }

    // the nearest passive to a spot on the picture, if one is close enough to be meant. How close that is follows the zoom: about a third of the way to the next passive,
    // so that empty space and the ring round the tree are never a passive. GAP: how far apart neighbours lie, in the tree's own units
    const GAP = 200, slack = touch => Math.min(touch ? 24 : 6, Math.max(touch ? 4 : 2, (touch ? 80 : 60) * v.k)), dense = () => GAP * v.k < 14;
    function near(px, py, slack) {
      const own = asc[m.home]; if (own && own.p === 1) { let best = null, far = slack; own.nodes.forEach(n => { if (n.t === 'AscendClassStart') return; const o = place(own, n), d = Math.hypot(X(o.x) - px, Y(o.y) - py) - radius(n); if (d <= far) { far = d; best = n; } }); if (best) return best; }
      if (!m.cls) return null; const x = v.x + (px - w / 2) / v.k, y = v.y + (py - h / 2) / v.k, reach = Math.max(1, Math.ceil(slack / v.k / CELL)); let best = null, far = 1e9; const [cx, cy] = cell(x, y).split(',').map(Number);
      for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) (grid.get((cx + i) + ',' + (cy + j)) || []).forEach(n => { if (n.t === 'ClassStart' || n.hid) return; const d = Math.hypot(X(n.x) - px, Y(n.y) - py) - radius(n) - (BIG[n.t] ? 2 : 0); if (d < far) { far = d; best = n; } });
      return far <= slack ? best : null;
    }

    // ---------- moving about ----------
    const down = new Map(); let gap = 0, last = null, finger = false, spin = -1e9, seen = root.scrollY, armed = false, stood = null, pace = [0, 0], when = 0, rest = 0, held = false;
    // let go while it moves and it glides on, slower and slower
    function glide() { let [x, y] = pace, t0 = performance.now(); if (calm.matches || t0 - when > 60 || Math.hypot(x, y) < 0.15) return; const step = now => { const dt = Math.min(40, now - t0); t0 = now; v.x -= x * dt / v.k; v.y -= y * dt / v.k; keep(); paint(); const f = Math.exp(-dt / 260); x *= f; y *= f; if (Math.hypot(x, y) > 0.02) flight = root.requestAnimationFrame(step); }; flight = root.requestAnimationFrame(step); }
    const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    // the browser does not always say that a finger was lifted (another window comes up, the page is swiped away). One left on the list would make a pinch of every later finger: the tree could only zoom
    const letGo = () => { down.clear(); clearTimeout(rest); held = false; gap = 0; cv.style.cursor = 'grab'; };
    root.addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo); cv.addEventListener('lostpointercapture', e => { if (down.delete(e.pointerId)) { clearTimeout(rest); held = false; gap = 0; } });
    cv.addEventListener('pointerdown', e => { if (e.button) return; if (e.isPrimary && down.size) letGo(); /* the first finger down, so no other can be */ finger = e.pointerType === 'touch' && getComputedStyle(cv).touchAction !== 'none'; pace = [0, 0]; // one finger drags the tree, as on any map. Only where the style sheet leaves the finger to the page (before a class is picked) does it scroll past, and there two fingers still bring the tree nearer
      cancelAnimationFrame(flight); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* a made-up press */ } down.set(e.pointerId, spot(e)); moved = down.size > 1 ? 99 : 0; last = spot(e); gap = 0;
      // a finger that rests on a passive is shown what it does, and lifting it then takes nothing
      clearTimeout(rest); held = false; if (e.pointerType === 'touch' && down.size === 1 && on.hold) { const p = last; rest = setTimeout(() => { const n = moved <= 9 && down.size === 1 && near(p[0], p[1], slack(true)); if (n) { held = true; on.hold(n.id); } }, 380); } });
    cv.addEventListener('contextmenu', e => { if (held || down.size) e.preventDefault(); });
    cv.addEventListener('pointermove', e => {
      const p = spot(e);
      if (!down.has(e.pointerId)) { if (e.pointerType === 'touch') return; const n = near(p[0], p[1], slack(false)), id = n ? n.id : null, a = n ? -1 : ascAt(p[0], p[1]); cv.style.cursor = n || a >= 0 || classAt(p[0], p[1]) ? 'pointer' : 'grab'; if (a !== hot) { hot = a; draw(); } if (id !== m.at) { m.at = id; on.point(id); draw(); } return; }
      const q = down.get(e.pointerId); down.set(e.pointerId, p); if (moved !== 99) moved = Math.max(moved, Math.hypot(p[0] - last[0], p[1] - last[1])); if (moved > 9) clearTimeout(rest); // how far it got from where it went down: a hand that trembles on the spot has not dragged
      if (finger && down.size < 2) return; if (down.size === 1) { const t = performance.now(), dt = Math.max(1, t - when); pace = [0, 1].map(i => pace[i] * 0.4 + (p[i] - q[i]) / dt * 0.6); when = t; if (moved > (e.pointerType === 'touch' ? 9 : 5)) { auto = ''; v.x -= (p[0] - q[0]) / v.k; v.y -= (p[1] - q[1]) / v.k; keep(); cv.style.cursor = 'grabbing'; draw(); } return; }
      const [a, b] = Array.from(down.values()), g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(g / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = g; moved = 99;
    });
    const up = e => { if (!down.delete(e.pointerId)) return; clearTimeout(rest); if (held) { held = false; return; } gap = 0; cv.style.cursor = 'grab'; const touch = e.pointerType === 'touch'; if (e.type === 'pointerup' && !finger && !down.size && moved > 9 && moved !== 99) glide(); if (e.type === 'pointerup' && moved <= (touch ? 9 : 5) && !down.size) { const n = near(last[0], last[1], slack(touch)); const a = n ? -1 : ascAt(last[0], last[1]); if (a >= 0 && on.pick) { hot = -1; on.pick(a); } else if (!n && on.pickClass && classAt(last[0], last[1])) on.pickClass(classAt(last[0], last[1])); else on.press(n ? n.id : null, { touch, dense: dense() }); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', e => { if (hot >= 0) { hot = -1; draw(); } if (m.at !== null && !(on.stay && on.stay(e.relatedTarget))) { m.at = null; on.point(null); draw(); } });
    // the wheel brings the tree nearer with no press first, but someone scrolling the page is never caught, at any pace, down or up: the wheel is the tree's only
    // once the pointer itself has gone a little way on it since the page last moved. The browser says the pointer "moved" when the page slid under it, and a hand
    // turning the wheel shakes it, so it is the distance from where it stood that counts. As far out (or in) as it goes the tree holds the page for a moment, so the
    // page does not jump, then lets it go. The browser may move the page before it tells of the wheel, so where the page stands is looked at too
    const calmed = () => { seen = root.scrollY; armed = false; stood = was; }; let was = null; // was: where the pointer was last seen. stood: where it was when the page last moved
    root.addEventListener('scroll', calmed, { passive: true });
    root.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; was = [e.clientX, e.clientY]; if (!stood) stood = was; else if (e.target === cv && Math.hypot(e.clientX - stood[0], e.clientY - stood[1]) >= 8) armed = true; }, { capture: true, passive: true });
    cv.addEventListener('wheel', e => {
      const t = performance.now(), ours = e.ctrlKey || box.classList.contains('is-full'), f = Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), end = f < 1 ? v.k <= least() * 1.0001 : v.k >= 0.6;
      if (root.scrollY !== seen) calmed();
      if (!ours && (!armed || !m.cls || end && t - spin > 400)) return;
      e.preventDefault(); if (!end && f !== 1) { spin = t; const p = spot(e); zoom(f, p[0], p[1]); }
    }, { passive: false });
    cv.addEventListener('keydown', e => { const s = 90 / v.k, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (k) { auto = ''; v.x += k[0]; v.y += k[1]; keep(); draw(); } else if (e.key === '+' || e.key === '=') zoom(1.35); else if (e.key === '-') zoom(1 / 1.35); else return; e.preventDefault(); });
    if (root.ResizeObserver) new ResizeObserver(size).observe(cv); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw);
    function where(id) { const a = asc[m.home], o = a && a.p === 1 && a.at.get(id), n = o ? place(a, o) : m.all.get(id); return n && n.x !== undefined ? [X(n.x), Y(n.y), radius(o || n)] : null; }
    return Object.assign(m, { world, see, set, draw, fit, reach, show, clear, zoom, size, view: () => Object.assign({ w, h }, v), moved: () => !auto, to: (x, y, k) => { auto = ''; go({ x, y, k: Math.max(v.k, k) }, 450); }, where });
  };
})(window);
