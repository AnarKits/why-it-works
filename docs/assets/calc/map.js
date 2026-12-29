/*
  map.js: the whole passive tree, drawn on a canvas you can move about in. It draws and says what was pointed at. It asks the engine nothing:
  passives.js gives it the passives, which are taken and what each is worth.
  Everything is our own dots and lines. A canvas can't be read out, so the search box and the card beside it hold all of it as words.
*/
(function (root) {
  'use strict';
  const BIG = { Notable: 1, Keystone: 1, Socket: 1 }, SIZE = { Normal: 34, Notable: 60, Keystone: 86, Socket: 60, ClassStart: 110 }; // in the tree's own units
  const LEAST = { Normal: 1.1, Notable: 2.4, Keystone: 3.4, Socket: 2.4, ClassStart: 4 }; // on screen, so that far out they still show

  root.WIW_MAP = function (box, on) { // on: {point(id or null), press(id), room(): is the picture free to move}
    const doc = document, cv = box.querySelector('canvas'), pen = cv.getContext('2d'), css = getComputedStyle(doc.documentElement), ink = k => css.getPropertyValue('--' + k).trim();
    const INK = { faint: ink('tree-faint') || '#3b342a', well: ink('well'), text: ink('text'), dim: ink('text-3'), mid: ink('text-2'), gain: ink('gain'), cost: ink('cost'), panel: ink('panel'), mine: ['well', 'tree-mine-1', 'tree-mine-2', 'text'].map(ink), near: ['well', 'tree-near-1', 'tree-near-2', 'gain'].map(ink) };
    const m = { all: new Map(), taken: new Set(), cut: new Set(), fresh: new Set(), way: new Set(), found: new Set(), gone: new Set(), come: new Set(), tone: new Map(), at: null, pin: null, wide: null };
    let edges = [], grid = new Map(), v = { x: 0, y: 0, k: 0.05 }, w = 0, h = 0, due = false, ratio = 1, moved = 0;
    const CELL = 600, cell = (x, y) => Math.floor(x / CELL) + ',' + Math.floor(y / CELL);

    function set(nodes) { // the passives of one class's tree, by number
      m.all = nodes; edges = []; grid = new Map(); const b = [1e9, 1e9, -1e9, -1e9];
      nodes.forEach(n => {
        if (n.x === undefined || n.asc || (n.t === 'ClassStart' && !n.start)) return;
        b[0] = Math.min(b[0], n.x); b[1] = Math.min(b[1], n.y); b[2] = Math.max(b[2], n.x); b[3] = Math.max(b[3], n.y);
        const c = cell(n.x, n.y); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(n);
        (Array.isArray(n.e) ? n.e : []).forEach(([to, bend]) => { const o = nodes.get(to); if (o && o.x !== undefined && !o.asc && n.t !== 'ClassStart' && o.t !== 'ClassStart') edges.push(line(n, o, bend)); });
      });
      m.wide = b; size(); draw();
    }
    function line(a, b, bend) {
      const e = { a: a.id, b: b.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y }, r = Math.abs(bend), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (r && d && d < 2 * r) { const p = Math.sqrt(r * r - d * d / 4) * (bend > 0 ? 1 : -1); e.cx = a.x + dx / 2 - p * dy / d; e.cy = a.y + dy / 2 + p * dx / d; e.r = r; e.s = Math.atan2(a.y - e.cy, a.x - e.cx); e.t = Math.atan2(b.y - e.cy, b.x - e.cx); e.back = bend < 0; }
      return e;
    }
    const X = x => (x - v.x) * v.k + w / 2, Y = y => (y - v.y) * v.k + h / 2;

    function size() {
      const r = cv.parentNode.getBoundingClientRect(); if (!r.width) return; ratio = Math.min(2, root.devicePixelRatio || 1);
      if (Math.round(r.width) === w && Math.round(r.height) === h && cv.width === Math.round(w * ratio)) return;
      w = Math.round(r.width); h = Math.round(r.height); cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio); draw();
    }
    const least = () => (m.wide ? Math.min(w / (m.wide[2] - m.wide[0]), h / (m.wide[3] - m.wide[1])) * 0.94 : 0.02);
    function keep() { v.k = Math.max(least(), Math.min(0.6, v.k)); if (m.wide) { v.x = Math.max(m.wide[0], Math.min(m.wide[2], v.x)); v.y = Math.max(m.wide[1], Math.min(m.wide[3], v.y)); } }
    function zoom(f, px, py) { const x = px === undefined ? w / 2 : px, y = py === undefined ? h / 2 : py, tx = v.x + (x - w / 2) / v.k, ty = v.y + (y - h / 2) / v.k; v.k *= f; keep(); v.x = tx - (x - w / 2) / v.k; v.y = ty - (y - h / 2) / v.k; keep(); draw(); }
    function fit(ids, room) { // brings these into view
      const l = Array.from(ids).map(i => m.all.get(i)).filter(n => n && n.x !== undefined && !n.asc); if (!l.length || !w) return;
      const x = l.map(n => n.x), y = l.map(n => n.y), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y), pad = room || 900;
      v = { x: (a + b) / 2, y: (c + d) / 2, k: Math.min(w / (b - a + 2 * pad), h / (d - c + 2 * pad), 0.22) }; keep(); draw();
    }
    // moves only as far as it takes to have this one in view, clear of the card
    function show(id) { const n = m.all.get(id); if (!n) return; const k = Math.max(v.k, 0.09), x = X(n.x), y = Y(n.y), far = k !== v.k || x < 60 || y < 60 || x > w - 60 || y > h - 60; if (far) { v.k = k; v.x = n.x; v.y = n.y; keep(); } draw(); }

    function draw() { if (due) return; due = true; root.requestAnimationFrame(() => { due = false; paint(); }); }
    function path(l) { pen.beginPath(); l.forEach(e => { if (e.r) { pen.moveTo(X(e.x1), Y(e.y1)); pen.arc(X(e.cx), Y(e.cy), e.r * v.k, e.s, e.t, e.back); } else { pen.moveTo(X(e.x1), Y(e.y1)); pen.lineTo(X(e.x2), Y(e.y2)); } }); pen.stroke(); }
    function dot(n, r, fill, edge, wide) { pen.beginPath(); pen.arc(X(n.x), Y(n.y), r, 0, 7); if (fill) { pen.fillStyle = fill; pen.fill(); } if (edge) { pen.lineWidth = wide || 1.5; pen.strokeStyle = edge; pen.stroke(); } }
    const radius = n => Math.max(LEAST[n.t] || 1.1, (SIZE[n.t] || 34) * v.k);

    function paint() {
      if (!w) return; pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.fillStyle = INK.well; pen.fillRect(0, 0, w, h); if (!m.all.size) return;
      const x0 = v.x - w / 2 / v.k - 1400, x1 = v.x + w / 2 / v.k + 1400, y0 = v.y - h / 2 / v.k - 1400, y1 = v.y + h / 2 / v.k + 1400, inside = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
      const has = id => m.taken.has(id), way = id => has(id) || m.way.has(id), plain = [], mine = [], walk = [];
      edges.forEach(e => { if (!inside(e.x1, e.y1) && !inside(e.x2, e.y2)) return; (has(e.a) && has(e.b) ? mine : m.way.size && way(e.a) && way(e.b) && (m.way.has(e.a) || m.way.has(e.b)) ? walk : plain).push(e); });
      pen.lineCap = 'round'; pen.strokeStyle = INK.faint; pen.lineWidth = Math.max(0.7, Math.min(2, 10 * v.k)); path(plain);
      pen.strokeStyle = INK.text; pen.lineWidth = Math.max(1.4, Math.min(4, 22 * v.k)); path(mine);
      if (walk.length) { pen.strokeStyle = INK.mid; pen.setLineDash([1, 5]); path(walk); pen.setLineDash([]); }
      const names = [], hunt = m.found.size > 0, planned = m.gone.size + m.come.size > 0; // while one change is shown, only that change is coloured
      grid.forEach((l, c) => { const [gx, gy] = c.split(',').map(Number); if ((gx + 1) * CELL < x0 || gx * CELL > x1 || (gy + 1) * CELL < y0 || gy * CELL > y1) return;
        l.forEach(n => {
          const px = X(n.x), py = Y(n.y); if (px < -40 || py < -40 || px > w + 40 || py > h + 40) return;
          const r = radius(n), big = BIG[n.t], mineToo = has(n.id), tone = m.tone.get(n.id), green = tone && !tone.mine && !planned ? tone.n : 0;
          if (n.t === 'ClassStart') { dot(n, r, INK.well, INK.text, 1.5); dot(n, r * 0.55, INK.text); return; }
          if (m.gone.has(n.id)) dot(n, Math.max(r, 3), INK.well, INK.cost, 2);
          else if (m.come.has(n.id)) dot(n, Math.max(r, 3), INK.gain);
          else if (mineToo) { if (tone && !tone.n) dot(n, Math.max(1.4, r - 0.5), INK.well, INK.dim, Math.max(1, Math.min(2, 12 * v.k))); else dot(n, r, tone ? INK.mine[tone.n] : INK.text, INK.well, big ? 1 : 0.1); }
          else if (m.way.has(n.id)) dot(n, r, INK.well, INK.text, 1.5);
          else if (green) dot(n, Math.max(r, 1.4 + 0.8 * green), INK.near[green]);
          else if (big && r > 3.6) dot(n, r, INK.well, INK.faint, Math.max(1, Math.min(2.5, 12 * v.k))); else dot(n, big ? r * 0.8 : r, INK.faint);
          if (mineToo && n.t === 'Keystone' && r > 4) dot(n, r * 0.45, INK.well);
          if (m.fresh.has(n.id) && mineToo) dot(n, r + 3, null, INK.gain, 1.5);
          if (hunt && m.found.has(n.id)) dot(n, r + 4, null, INK.text, 1.5);
          if (n.id === m.pin || n.id === m.at) dot(n, r + 5, null, INK.text, n.id === m.pin ? 2.5 : 1.25);
          if (big && n.t !== 'Socket' && px > 2 && py > 2 && px < w - 2 && py < h - 2) { const p = n.id === m.pin || n.id === m.at ? 9 : hunt && m.found.has(n.id) ? 6 : m.come.has(n.id) || m.gone.has(n.id) ? 7 : mineToo ? 5 : m.way.has(n.id) ? 5 : green > 1 && !tone.quiet ? 2 + green / 2 : v.k > 0.15 ? 1 : 0; if (p) names.push({ n, p, r, px, py, s: tone && tone.say || '' }); }
        });
      });
      // names, the ones that matter most first, each only where nothing is written yet
      pen.font = '500 12px ' + ink('sans'); pen.textBaseline = 'middle'; const put = [], used = []; names.sort((a, b) => b.p - a.p);
      const clash = b => put.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      names.slice(0, 160).forEach(({ n, p, r, px, py, s }) => {
        const l0 = pen.measureText(n.n).width, l = l0 + (s ? 5 + pen.measureText(s).width : 0); let b = [px + r + 6, py - 8, px + r + 8 + l, py + 8]; if (b[2] > w - 4) b = [px - r - 8 - l, py - 8, px - r - 6, py + 8]; const inside2 = q => { const o = q[0] < 4 ? 4 - q[0] : q[2] > w - 4 ? w - 4 - q[2] : 0; return [q[0] + o, q[1], q[2] + o, q[3]]; }; // never off the picture's edge
        if (b[0] < 4 || clash(b)) { const under = inside2([px - l / 2, py + r + 4, px + l / 2, py + r + 20]); if (clash(under) && p < 9) return; b = under; }
        put.push(b); used.push(n.id); pen.fillStyle = INK.well; pen.globalAlpha = 0.72; pen.fillRect(b[0] - 2, b[1], b[2] - b[0] + 4, 16); pen.globalAlpha = 1;
        pen.fillStyle = p === 7 ? (m.come.has(n.id) ? INK.gain : INK.cost) : p >= 5 ? INK.text : p >= 3 ? INK.gain : INK.dim; pen.fillText(n.n, b[0], b[1] + 8.5); if (s) { pen.fillStyle = has(n.id) ? INK.dim : INK.gain; pen.fillText(s, b[0] + l0 + 5, b[1] + 8.5); }
      });
    }

    // the nearest passive to a spot on the picture, if one is close enough to be meant
    function near(px, py, slack) {
      const x = v.x + (px - w / 2) / v.k, y = v.y + (py - h / 2) / v.k, reach = Math.max(1, Math.ceil(slack / v.k / CELL)); let best = null, far = 1e9; const [cx, cy] = cell(x, y).split(',').map(Number);
      for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) (grid.get((cx + i) + ',' + (cy + j)) || []).forEach(n => { if (n.t === 'ClassStart') return; const d = Math.hypot(X(n.x) - px, Y(n.y) - py) - radius(n) - (BIG[n.t] ? 2 : 0); if (d < far) { far = d; best = n; } });
      return far <= slack ? best : null;
    }

    // ---------- moving about ----------
    const down = new Map(); let gap = 0, last = null, used = false;
    const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { if (e.button) return; if (on.room && !on.room(e)) return; used = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* a made-up press */ } down.set(e.pointerId, spot(e)); moved = down.size > 1 ? 99 : 0; last = spot(e); gap = 0; });
    cv.addEventListener('pointermove', e => {
      const p = spot(e);
      if (!down.has(e.pointerId)) { if (e.pointerType === 'touch') return; const n = near(p[0], p[1], 6), id = n ? n.id : null; cv.style.cursor = n ? 'pointer' : 'grab'; if (id !== m.at) { m.at = id; on.point(id); draw(); } return; }
      const q = down.get(e.pointerId); down.set(e.pointerId, p); moved += Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (down.size === 1) { if (moved > 5) { v.x -= (p[0] - q[0]) / v.k; v.y -= (p[1] - q[1]) / v.k; keep(); cv.style.cursor = 'grabbing'; draw(); } return; }
      const [a, b] = Array.from(down.values()), g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(g / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = g; moved = 99;
    });
    const up = e => { if (!down.delete(e.pointerId)) return; gap = 0; cv.style.cursor = 'grab'; if (e.type === 'pointerup' && moved <= 5 && !down.size) { const n = near(last[0], last[1], e.pointerType === 'touch' ? 16 : 6); on.press(n ? n.id : null); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { used = used && doc.activeElement === cv; if (m.at !== null) { m.at = null; on.point(null); draw(); } });
    // the wheel moves the page until the tree has been pressed, so that scrolling past it never gets stuck
    cv.addEventListener('wheel', e => { if (!used && !e.ctrlKey && !box.classList.contains('is-full')) return; e.preventDefault(); const p = spot(e); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), p[0], p[1]); }, { passive: false });
    doc.addEventListener('pointerdown', e => { if (!box.contains(e.target)) used = false; });
    cv.addEventListener('keydown', e => { const s = 90 / v.k, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (k) { v.x += k[0]; v.y += k[1]; keep(); draw(); } else if (e.key === '+' || e.key === '=') zoom(1.35); else if (e.key === '-') zoom(1 / 1.35); else return; e.preventDefault(); });
    if (root.ResizeObserver) new ResizeObserver(size).observe(cv.parentNode); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw);
    return Object.assign(m, { set, draw, fit, show, zoom, size, view: () => Object.assign({ w, h }, v), where: id => { const n = m.all.get(id); return n && [X(n.x), Y(n.y)]; } });
  };
})(window);
