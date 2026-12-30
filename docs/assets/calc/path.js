/*
  path.js: the way ahead. While you level it is a gold line through the tree: what to take next, as far as your points go. It is picked from the passives of this
  skill's own three trees and those close by, whichever helps most with the gear you have on, so other gear bends it. Once the finished tree is within reach it shows the change instead:
  what to give back and what to take. You take the points yourself.
*/
(function (root) {
  'use strict';
  root.WIW_PATH = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, ask, setOf, plain, list, change, takeOn, takeOff, pointsAt } = Q, T = C.path, TRY = 8, NEAR = 7, STRAY = 0.85; let last = null;
    const ours = b => (b.mine ? Object.values(Q.skills() || {}).find(x => x.name === b.x.name && x.job.class === b.o.class) : b.cls === b.x.job.class ? b.x : null);
    // the finished tree: the build you picked, or our full tree for the skill. lv: from when it can be worn and taken
    const goal = b => { if (b.mine) return null; if (b.goal) return b.goal; const x = ours(b), l = x && list(x.sets.hard); return l && l.length ? { ids: l.map(String), items: {}, lv: 65 } : null; };
    // the finished trees we have for this skill on this class, whoever's character it is
    const finished = b => { const x = ours(b); return x ? [x.sets.hard, x.sets.tough].map(l => list(l).map(String)).filter(l => l.length) : []; };
    // everything but the passives: while only points of the path are taken, the rest of it stays where it was
    const same = b => JSON.stringify([b.load, b.level, b.x.name, b.gems, Object.keys(b.items).sort().map(k => b.items[k].raw), b.bare, Q.mods(b), b.asc, b.ascs, b.conf, b.extra, Q.lens()]);
    async function find(b, R, set, on) {
      const web = Q.web(), G = goal(b), have = new Set(set.map(plain)), room = pointsAt(b.level) - set.length, done = r => { R.path = r; last = { key: same(b), set: Array.from(have), r }; return r; };
      if (b.goal && b.level >= G.lv && set.length) {
        const want = new Map(G.ids.filter(i => web.has(plain(i))).map(i => [plain(i), i])), gone = Array.from(have).filter(i => !want.has(i)), come = Array.from(want.keys()).filter(i => !have.has(i)); 
        const items = {}; Object.keys(G.items).forEach(k => { items[k] = G.items[k].raw; }); const r = await ask({ cmd: 'eval', sets: [Array.from(want.values())] }); if (!on()) return null;
        // told only where it helps as you stand, or where the build's own gear comes with it
        if ((gone.length || come.length) && !r[0].err && (Object.keys(items).length || Q.care(Q.share(r[0])) > 0)) { const order = Q.todo.order(web, Array.from(have).filter(i => want.has(i)), come).flat(); return done({ ids: order.map(i => want.get(i)), gone, turn: true, f: r[0], wear: Object.keys(items).map(k => G.items[k].name).filter(n => n && !/^(Stand-in|Plain) /.test(n)) }); }
      }
      const x = ours(b), kept = new Set((G ? G.ids : []).concat(x ? list(x.sets.steps).concat(x.sets.hard, x.sets.tough) : []).map(plain).filter(i => web.has(i) && !web.get(i).lock)); if (room <= 0 || !kept.size) return done({ ids: [] });
      if (last && last.key === same(b) && !last.r.turn && last.set.every(i => have.has(i)) && Array.from(have).every(i => last.set.includes(i) || last.r.ids.some(k => plain(k) === i))) return done(Object.assign({}, last.r, { ids: last.r.ids.filter(i => !have.has(plain(i))), stops: last.r.stops.filter(i => !have.has(i)) }));
      // from what you have, always the road that gives most for each point. An old answer is good enough to say which few are worth asking again
      const near = new Map(), mark = i => Q.picture.mark(i), link = (i, k) => { if (!near.has(i)) near.set(i, new Set()); near.get(i).add(k); }, pool = new Set(kept), w = Q.picture.ways(); web.forEach(n => { const d = w.far.get(n.id); if (d <= NEAR && !n.asc && !n.lock && n.t !== 'ClassStart' && n.t !== 'Socket' && !(n.sd || []).some(s => Q.ASKS.test(s))) pool.add(n.id); }); // one that is not in the finished tree has to be given back later, so it must be worth more
      pool.forEach(i => web.get(i).l.forEach(k => { link(i, k); link(k, i); }));
      const now = set.slice(), got = new Set(have), out = [], stops = [], old = new Map(); web.forEach(n => { if (n.start) got.add(n.id); }); let f0 = b.now, left = room;
      const roads = () => { const back = new Map(), line = Array.from(got), far = new Map(line.map(i => [i, 0])), l = []; for (let i = 0; i < line.length; i++) for (const k of near.get(line[i]) || []) { if (far.has(k) || !pool.has(k)) continue; far.set(k, far.get(line[i]) + 1); back.set(k, line[i]); line.push(k); if (far.get(k) <= left && !web.get(k).attr && (web.get(k).t !== 'Normal' && web.get(k).t !== 'Socket' || far.get(k) === 1)) { const way = []; for (let j = k; back.has(j); j = back.get(j)) way.unshift(j); l.push({ k, way }); } } return { l, line, back, far }; };
      while (left > 0 && on()) {
        const { l } = roads(); if (!l.length) break; const guess = o => { const s = old.get(o.k); return s === undefined ? Infinity : s / o.way.length; }, fresh = l.filter(o => !old.has(o.k)), some = fresh.concat(l.filter(o => old.has(o.k)).sort((p, q) => guess(q) - guess(p)).slice(0, TRY));
        const r = await ask({ cmd: 'eval', through: now, sets: some.map(o => now.concat(o.way.map(mark))) }); if (!on()) return null; let best = null;
        some.forEach((o, i) => { const f = r[i]; if (f.err) { old.set(o.k, -1); return; } let s = Q.care(f.through ? [f.d / Math.max(1e-9, f0.d), 1] : [f.d / Math.max(1e-9, f0.d), Q.truly(f) / Q.truly(f0)].concat(list(f.mh).map((v, j) => v / Math.max(1, f0.mh[j])))); s *= o.way.every(i => kept.has(i)) ? 1 : STRAY; old.set(o.k, s); if (s > 0.0005 && (!best || s / o.way.length > best.s / best.o.way.length)) best = { o, s, f }; });
        if (!best) { const t = l.filter(o => kept.has(o.k) && web.get(o.k).t !== 'Normal').sort((p, q) => p.way.length - q.way.length)[0]; if (!t) break; /* nothing we can count: on towards the finished tree */ best = { o: t, f: r[some.indexOf(t)] || f0 }; }
        best.o.way.forEach(i => { got.add(i); out.push(mark(i)); now.push(mark(i)); }); if (web.get(best.o.k).t !== 'Normal') stops.push(best.o.k); left -= best.o.way.length; if (!best.f.err) f0 = best.f;
        R.path = { ids: out.slice(), stops: stops.slice() }; Q.picture.tones();
      }
      return on() ? done({ ids: out, stops }) : null;
    }
    // the change, made for you: the passives of the finished tree, and what it wears
    function turn(b) {
      const G = goal(b), items = {}; Object.keys(G.items).forEach(k => { items[k] = G.items[k].raw; });
      return change(z => { const want = new Set(G.ids.map(plain)); takeOff(z, setOf(z).map(plain).filter(i => !want.has(i))); const had = new Set(setOf(z).map(plain)), rest = G.ids.filter(i => !had.has(plain(i)) && Q.web().has(plain(i))); if (rest.length) takeOn(z, G.name || T.full, rest); z.items = Object.assign({}, z.items, G.items); z.goal = undefined; }, Object.keys(items).length ? { items } : null);
    }
    function draw() {
      const p = $('c-path'), b = Q.at(), R = b && Q.known().path; p.textContent = ''; p.hidden = !R || !R.ids.length && !(R.gone || []).length || Q.picture.quiet(); if (p.hidden) return;
      const bit = (cls, t) => { const s = el('span', cls); s.appendChild(el('i')); s.appendChild(doc.createTextNode(t)); p.appendChild(s); }; if (R.turn && R.gone.length) bit('is-back', say(T.back, { n: R.gone.length })); if (R.ids.length) bit('is-next', say(R.turn ? T.take : R.ids.length === 1 ? T.ahead1 : T.ahead, { n: R.ids.length }));
      if (R.turn) { if (R.wear.length) p.appendChild(el('span', '', say(T.wear, { list: R.wear.join(', ') }))); const x = button(T.go, () => turn(b), 'btn'); x.dataset.k = 'path-go'; p.appendChild(x); }
    }
    const doc = document;
    return { find, goal, finished, draw: () => Q.paint('c-path', draw), forget() { last = null; } };
  };
})(window);
