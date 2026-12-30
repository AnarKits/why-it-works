/*
  jewels.js: the ordinary jewel to look for next. Every line a jewel can roll is tried at the lowest it rolls, the best two that come on one kind of jewel are put
  together, and the jewel is weighed in an empty socket of yours or in the nearest ones, with the way there and the points given back for it counted.
  A Time-Lost jewel is tried the same way, from what you have in its ring. Nothing is said where the points do more spent the usual way.
*/
(function (root) {
  'use strict';
  root.WIW_JEWELS = function (Q) { // Q: what calc.js lends
    const { say, C, ask, change, setOf, plain, share, care, truly, list, takeOn, takeOff, pointsAt, JEWEL, ASKS } = Q, T = C.jewels, FROM = 20, FAR = 5, KINDS = ['Ruby', 'Emerald', 'Sapphire'];
    // what costs you something our figures don't show: Mana your skill needs, spent on hits you take
    const DRAINS = /from Mana before Life/i, saves = n => list(n && n.sd).some(l => /\bmana\b/i.test(l));
    const rel = (f, g) => care([f.d / Math.max(1e-9, g.d), truly(f) / truly(g)].concat(list(f.mh).map((v, i) => v / Math.max(1, g.mh[i]))));
    const rawOf = (name, lines, lost) => ['Rarity: MAGIC', name].concat(lost ? 'Radius: Small' : [], 'Implicits: 0', lines).join('\n');
    // the sockets worth trying: your empty ones, or the nearest you could take
    function sockets(b, R, set) {
      const have = new Set(set.map(plain)), full = new Set(Object.keys(Object.assign({}, b.own, b.items)).filter(k => JEWEL.test(k) && (b.items[k] || !b.bare[k])).map(k => +k.slice(6))), l = [], far = Q.ways(set).far;
      Q.web().forEach(n => { if (n.t === 'Socket' && !n.asc && !n.lock && have.has(n.id) && !full.has(n.id)) l.push({ id: n.id, ids: [], give: [] }); }); if (l.length) return l.slice(0, 3); if (R.path && R.path.turn) return []; // the finished tree is within reach: nothing off it is offered
      Q.web().forEach(n => { const d = far.get(n.id); if (n.t === 'Socket' && !n.asc && !n.lock && d > 0 && d <= FAR) l.push({ id: n.id, far: d }); });
      return l.sort((x, y) => x.far - y.far).slice(0, 3).map(s => { const ids = Q.picture.road(s.id), over = set.length + ids.length - (b.mine ? set.length : pointsAt(b.level)), give = Q.picture.spare(b, ids, saves).map(n => n.id); return over > 0 && give.length < over ? null : { id: s.id, ids, give }; }).filter(Boolean);
    }
    // the best line of each sort for every kind of jewel, as the jewels themselves
    function pairs(r, lost) {
      const l = list(r.lines).filter(x => !x.f.err && !ASKS.test(x.t) && !DRAINS.test(x.t)).map(x => ({ t: x.t, kind: x.kind, on: list(x.on), v: rel(x.f, r.base) })).filter(x => x.v > 0.003), seen = new Set();
      return KINDS.map(k => ({ name: (lost ? 'Time-Lost ' : '') + k, lost, lines: ['Prefix', 'Suffix'].map(s => l.filter(x => x.kind === s && x.on.includes(k)).sort((p, q) => q.v - p.v)[0]).filter(Boolean).map(x => x.t) })).filter(j => { const key = j.lines.join(); if (!j.lines.length || seen.has(key)) return false; seen.add(key); return true; }).map(j => Object.assign(j, { raw: rawOf(j.name, j.lines, lost) }));
    }
    async function find(b, R, set, on) {
      R.jewel = null; if (b.level < FROM || b.fixed) return; const S = sockets(b, R, set); if (!S.length) return; const got = []; let plainOnes = null;
      for (const s of S) {
        const off = new Set(s.give), now = set.filter(i => !off.has(plain(i))).concat(s.ids), ask2 = lost => ask({ cmd: 'jewels', set: now, at: s.id, lost });
        // an ordinary jewel does the same in every socket: its lines are tried once
        if (!plainOnes) { const r = await ask2(false); if (!on()) return; plainOnes = r.error ? [] : pairs(r, false); } const r2 = await ask2(true); if (!on()) return; const l = plainOnes.concat(r2.error ? [] : pairs(r2, true)); if (!l.length) continue;
        const f = await ask({ cmd: 'wear', set: now, slot: 'Jewel ' + s.id, raws: l.map(j => j.raw) }); if (!on()) return; l.forEach((j, i) => { if (f[i] && !f[i].err) got.push(Object.assign({}, j, { s, f: f[i], v: care(share(f[i])) })); });
      }
      got.sort((x, y) => y.v - x.v); const usual = got.find(x => !x.lost), best = got[0] && got[0].lost && usual && got[0].v - usual.v < 0.01 ? usual : got[0]; if (!best || !(best.v > 0.004)) return; // a Time-Lost jewel is hard to come by: only where it does clearly more
      const free = best.s.ids.length - best.s.give.length, other = free > 0 ? Math.max(0, ...Q.picture.best(5).map(x => care(share(x.f)) / x.ids.length)) : 0; if (other > best.v / best.s.ids.length) return; // points still to spend do more elsewhere
      R.jewel = best;
    }
    const names = ids => { const m = new Map(); ids.forEach(i => { const n = Q.web().get(i).n; m.set(n, (m.get(n) || 0) + 1); }); return Array.from(m, ([n, k]) => (k > 1 ? `${n} \u00d7${k}` : n)).join(', '); };
    const use = j => { const slot = 'Jewel ' + j.s.id; return change(z => { /* the way there first: what is left may hang from it */ if (j.s.ids.length) takeOn(z, j.name, j.s.ids); if (j.s.give.length) takeOff(z, j.s.give); z.items = Object.assign({}, z.items, { [slot]: { name: j.name, raw: j.raw, unread: [] } }); z.bare = Object.assign({}, z.bare); delete z.bare[slot]; }, { items: { [slot]: j.raw } }); };
    // its row in the list of what to change next
    function row(R) { const j = R.jewel; if (!j) return null; const n = j.s.ids.length; return { kind: 'item', name: j.name, words: j.lines, wide: true, where: n ? say(n === 1 ? T.near : T.far, { n }) : T.empty, more: [j.s.give.length && say(T.give, { list: names(j.s.give) }), T.low].filter(Boolean).join(' '), act: C.goUse, go: () => use(j), f: j.f }; }
    return { find, row };
  };
})(window);
