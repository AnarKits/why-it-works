/*
  path.js: the way ahead. While you level it is a gold line through the tree: what to take next, as far as your points go. Each of our skills has a line
  worked out beforehand; anything of yours, gear, gems or points, sets the same search going (route.js) and bends it. Once the finished tree is within reach it shows the change instead:
  what to give back and what to take. You take the points yourself.
*/
(function (root) {
  'use strict';
  root.WIW_PATH = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, ask, setOf, plain, list, change, takeOn, takeOff, pointsAt } = Q, T = C.path; let last = null, memo = {};
    const ours = b => (b.mine ? Object.values(Q.skills() || {}).find(x => x.name === b.x.name && x.job.class === b.o.class) : b.cls === b.x.job.class ? b.x : null);
    // the finished tree: the build you picked, or our full tree for the skill. lv: from when it can be worn and taken
    const goal = b => { if (b.mine) return null; if (b.goal) return b.goal; const x = ours(b), l = x && list(x.sets.hard); return l && l.length ? { ids: l.map(String), items: {}, lv: 65 } : null; };
    // the finished trees we have for this skill on this class, whoever's character it is
    const finished = b => { const x = ours(b); return x ? [x.sets.hard, x.sets.tough].map(l => list(l).map(String)).filter(l => l.length) : []; };
    // everything but the passives: while only points of the path are taken, the rest of it stays where it was
    const same = b => JSON.stringify([b.load, b.level, b.x.name, b.gems, Object.keys(b.items).sort().map(k => b.items[k].raw), b.bare, Q.mods(b), b.asc, b.ascs, b.conf, b.extra, Q.lens(), b.dist, b.turned]);
    const tell = (l, have, as, more) => { const web = Q.web(), left = l.filter(i => !have.has(plain(i))), m = as ? left.map(i => as.get(plain(i)) || i) : Q.picture.marks(left); return Object.assign({ ids: m, stops: left.map(plain).filter(i => web.get(i).t !== 'Normal' && !web.get(i).attr) }, more); };
    // what can be said without a sum: the rest of the line while you walk it, the one worked out beforehand while nothing is yours, and otherwise where the search will start from. That one is drawn faintly until the search is done
    function quick(b, set) {
      const web = Q.web(), have = new Set(set.map(plain)), total = pointsAt(b.level), G = goal(b); if (!web || b.goal && b.level >= G.lv && set.length || set.length >= total) return null; const known = last && last.key === same(b) && !last.r.turn;
      if (known && last.had.every(i => have.has(i)) && set.every(i => last.set.includes(String(i)))) return Object.assign({}, last.r, { ids: last.r.ids.filter(i => !have.has(plain(i))), stops: last.r.stops.filter(i => !have.has(i)) });
      const line = lineOf(b), first = line.slice(0, total); if (line.length && b.level < 65 && asMade(b, ours(b)) && Array.from(have).every(i => first.includes(i))) return tell(first, have, new Map(list(ours(b).line || []).map(i => [plain(i), i])));
      const l = known ? last.r.ids.map(plain) : b.level < 65 && !(ours(b) && ours(b).line) ? [] : line; // a slice of the finished tree is no way to level: better nothing yet than something else a moment later
      if (!l.length) return null; const all = root.WIW_ROUTE.fit(web, list, Array.from(have), l, total); return all.length > have.size ? tell(all, have, null, { soft: true }) : null;
    }
    const lineOf = b => { const x = ours(b), web = Q.web(); return x ? list(b.level < 65 && x.line || x.sets.hard).map(plain).filter(i => web.has(i)) : []; };
    // the line as it can be drawn now
    function now() { const b = Q.at(); if (!b || !Q.web()) return null; const R = Q.known(); if (!R.path && R.soon === undefined) R.soon = quick(b, setOf(b)); return R.path || R.soon; }
    async function find(b, R, set, on) {
      const web = Q.web(), G = goal(b), have = new Set(set.map(plain)), room = pointsAt(b.level) - set.length, done = r => { R.path = r; last = { key: same(b), set: set.map(String).concat(r.ids.map(String)), had: Array.from(have), r }; return r; };
      if (b.goal && b.level >= G.lv && set.length) {
        const want = new Map(G.ids.filter(i => web.has(plain(i))).map(i => [plain(i), i])), gone = Array.from(have).filter(i => !want.has(i)), come = Array.from(want.keys()).filter(i => !have.has(i)); 
        const items = {}; Object.keys(G.items).forEach(k => { items[k] = G.items[k].raw; }); const r = await ask({ cmd: 'eval', sets: [Array.from(want.values())] }); if (!on()) return null;
        // told only where it helps as you stand, or where the build's own gear comes with it
        if ((gone.length || come.length) && !r[0].err && (Object.keys(items).length || Q.care(Q.share(r[0])) > 0)) { const order = Q.todo.order(web, Array.from(have).filter(i => want.has(i)), come).flat(); return done({ ids: order.map(i => want.get(i)), gone, turn: true, f: r[0], wear: Object.keys(items).map(k => G.items[k].name).filter(n => n && !/^(Stand-in|Plain) /.test(n)) }); }
      }
      const x = ours(b), kept = new Set((G ? G.ids : []).concat(x ? list(x.sets.hard).concat(x.sets.tough) : []).map(plain).filter(i => web.has(i) && !web.get(i).lock)), total = set.length + room; if (room <= 0) return done({ ids: [], stops: [] });
      const known = quick(b, set); if (known && !known.soft) return done(known);
      const own0 = new Map(set.map(i => [plain(i), i])), mark = i => own0.get(i) || Q.picture.mark(i), show = ids => { R.path = tell(ids, have, null, { soft: true }); Q.picture.tones(); };
      // the line worked out beforehand for this skill (tools/gold-line.mjs). As the skill was opened it is the answer; with anything of yours in it, it is where the search starts
      const line = lineOf(b);
      const at = same(b) + set.filter(i => /:/.test(i)).sort(); if (memo.key !== at) memo = { key: at, got: new Map(), more: {} }; const zero = (await ask({ cmd: 'eval', sets: [[]] }))[0]; if (!on() || zero.err) return null; if (memo.frail === undefined) { const a = await ask({ cmd: 'about', set: [] }); if (!on()) return null; memo.frail = Q.frail(a); memo.lasts = Q.lasts(a); } const mine = Array.from(have);
      const S = root.WIW_ROUTE({ web, ask, mark, truly: Q.lives, list, on, asks: Q.ASKS, kept, weapon: (x || b.x).weapon, zero, frail: memo.frail, lasts: memo.lasts, safe: Q.safeFor(x || b.x), points: pointsAt(b.level), lens: Q.lens(), known: memo.got, steady: f => Q.held(f), dries: f => Q.dries(f), mods: Q.mods(b), memo: memo.more, alone: Q.also.used(b) <= 1 }); let best = null;
      if (line.length) { const l = S.fit(mine, line, total); if (l.length > mine.length) { best = await S.grow(l, total); if (!on()) return null; } }
      const own = await S.grow(mine, total, null, best || known ? null : show); if (!on() || !own) return null; if (!best || own.w > best.w + 0.015) best = own;
      best = await S.mend(best, mine, total, 3, 3, Math.max(150, 800 - S.asked())); if (!best) return null; const ids = await S.sorted(mine, best.ids); return ids && on() ? done(tell(ids, have)) : null;
    }
    // nothing about it is yours yet: the gems it opens with, plain gear and no ascendancy
    const asMade = (b, x) => !b.mine && !b.goal && !Object.keys(b.items).length && !Object.keys(b.bare).length && !Object.keys(b.conf).length && !b.squire && !b.ascs.length && Q.lens() === 'd' && !b.hit && JSON.stringify(b.extra) === JSON.stringify(Q.NOEXTRA) && Q.mods(b).join() === list(b.first).join() && b.gems.filter(Boolean).join() === x.job.steps.filter(s => s.kind === 'support').map(s => s.name).slice(0, b.level < 41 ? 2 : 5).join();
    // the change, made for you: the passives of the finished tree, and what it wears
    function turn(b) {
      const G = goal(b), items = {}; Object.keys(G.items).forEach(k => { items[k] = G.items[k].raw; });
      return change(z => { const want = new Set(G.ids.map(plain)); takeOff(z, setOf(z).map(plain).filter(i => !want.has(i))); const had = new Set(setOf(z).map(plain)), rest = G.ids.filter(i => !had.has(plain(i)) && Q.web().has(plain(i))); if (rest.length) takeOn(z, G.name || T.full, rest); z.items = Object.assign({}, z.items, G.items); z.goal = undefined; }, Object.keys(items).length ? { items } : null);
    }
    function draw() {
      const p = $('c-path'), R = now(); p.textContent = ''; p.hidden = !R || !R.ids.length && !(R.gone || []).length || Q.picture.quiet(); if (p.hidden) return;
      const bit = (cls, t) => { const s = el('span', cls); s.appendChild(el('i')); s.appendChild(doc.createTextNode(t)); p.appendChild(s); }; if (R.turn && R.gone.length) bit('is-back', say(T.back, { n: R.gone.length })); if (R.ids.length) bit('is-next', say(R.soft ? T.soft : R.turn ? T.take : R.ids.length === 1 ? T.ahead1 : T.ahead, { n: R.ids.length }));
      if (R.turn) { if (R.wear.length) p.appendChild(el('span', '', say(T.wear, { list: R.wear.join(', ') }))); const x = button(T.go, () => turn(Q.at()), 'btn'); x.dataset.k = 'path-go'; p.appendChild(x); }
    }
    const doc = document;
    return { find, now, goal, finished, draw: () => Q.paint('c-path', draw), forget() { last = null; } };
  };
})(window);
