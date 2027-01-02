/*
  sets.js: uniques that do more together than apart, two of them or as many as it takes. Weighed alone, half of such a set can look useless, so it is never found by adding the best piece next.
  A set grows a piece at a time. The next piece comes from those known to work with one that is in (data/unique-links.json, made by tools/links.py), or from the best alone, and it joins only where it
  does more beside them than it does by itself. What comes out on top is then really put on: each piece has to beat a good rare in its place with the rest on, and has to lean on another of the set.
*/
(function (root) {
  'use strict';
  // LINK: what two pieces must add by being together. WIDE: how many sets are grown on from each size. SEEDS: the best alone, tried beside everything. MOST: the largest set. SURE: how many are put on for real. WORTH: what being together has to add before it is called a set. HOPE: how far behind good rares a set may still be and be grown on
  const LINK = Math.log(1.04), HOPE = Math.log(1.6), WIDE = 6, SEEDS = 2, MOST = 6, SURE = 4, BATCH = 72, WORTH = 1.05;
  const ln = v => v.map(x => Math.log(Math.max(1e-6, x))), key = p => p.map(c => c.x.n).sort().join('|');
  // q: cands [{x, slot, v}] with v the gain over a good rare alone, close: the best of them; rare(slot): the raw text of that rare; links(name): the names it is known to work with, x.a: those it is kept apart from, because the words of the two do not settle what they come to;
  // weigh([{on, raws}]) -> [{base, items:[[{slot, f}]]}]; together(worlds) -> [f]; over, works, score, LEAST, KEEP as uniques.js has them; on(): still wanted; tell(i, all)
  async function find(q) {
    const by = new Map(); q.cands.forEach(c => { if (c.v[0] > 0) by.set(c.x.n, (by.get(c.x.n) || []).concat(c)); });
    const seen = new Set(), world = p => Object.fromEntries(p.map(c => [c.slot, c.x.raw])), good = s => q.score(s.v.map(Math.exp));
    // each of these sets with each of its next pieces: [[set, pieces], ...]
    async function grow(jobs, tell) {
      const out = [], todo = jobs.map(([w, l]) => { l = Array.from(new Set(l)).filter(c => !w.p.some(o => o.slot === c.slot || o.x.n === c.x.n || (c.x.a || []).includes(o.x.n)) && !seen.has(key(w.p.concat(c))) && w.v[0] + Math.log(c.v[0]) > -HOPE && w.v[1] + Math.log(c.v[1]) > Math.log(q.KEEP) - HOPE); return { w, l, raws: Array.from(new Set(Array.from(new Set(l.map(c => c.slot))).map(s => q.rare(s)).filter(r => r.trim()).concat(l.map(c => c.x.raw)))) }; }).filter(o => o.l.length);
      for (let i = 0; i < todo.length && q.on();) {
        let n = 0; const some = []; while (i < todo.length && (!some.length || n + todo[i].raws.length <= BATCH && some.length < 6)) { n += todo[i].raws.length; some.push(todo[i++]); } if (tell) q.tell(i, todo.length);
        const got = some[0].raws.length > BATCH ? [await long(some[0])] : await q.weigh(some.map(o => ({ on: world(o.w.p), raws: o.raws }))); if (!q.on()) return []; some.forEach((o, k) => out.push(...read(o, got[k])));
      } return out;
    }
    async function long(o) { let base = null; const items = []; for (let i = 0; i < o.raws.length && q.on(); i += BATCH) { const r = (await q.weigh([{ on: world(o.w.p), raws: o.raws.slice(i, i + BATCH) }]))[0]; base = r.base; items.push(...r.items); } return { base, items }; }
    function read({ w, l, raws }, r) {
      const at = new Map(); raws.forEach((raw, k) => (r.items[k] || []).forEach(t => at.set(t.slot + '\n' + raw, t.f)));
      return l.map(c => { const f = at.get(c.slot + '\n' + c.x.raw), b = at.get(c.slot + '\n' + q.rare(c.slot)) || r.base; if (!q.works(f) || !q.works(b)) return null; const v = ln(q.over(f, b)), more = v[0] - Math.log(c.v[0]); return { p: w.p.concat(c), v: w.v.map((x, i) => x + v[i]), more, sum: w.sum + more }; }).filter(s => s && s.more > LINK);
    }
    const one = c => ({ p: [c], v: ln(c.v), sum: 0 }), known = n => q.links(n).flatMap(m => by.get(m) || []);
    // who starts: as few pieces as touch every known pair, then the best alone beside everything there is
    const left = new Map(Array.from(by.keys()).map(n => [n, new Set(q.links(n).filter(m => by.has(m)))])), starts = [];
    for (;;) { let top = null; left.forEach((s, n) => { if (s.size && (!top || s.size > left.get(top).size)) top = n; }); if (!top) break; starts.push([by.get(top)[0], Array.from(left.get(top)).flatMap(m => by.get(m))]); left.get(top).forEach(m => left.get(m).delete(top)); left.set(top, new Set()); }
    const tops = new Set(); q.close.forEach(c => { if (tops.size < SEEDS && !tops.has(c.x.n)) { tops.add(c.x.n); starts.push([c, q.cands]); } });
    let pool; const all = [], keep = l => { const o = new Map(); l.sort((a, b) => good(b) - good(a)).forEach(s => { if (!o.has(key(s.p))) o.set(key(s.p), s); }); const u = Array.from(o.values()); u.forEach(s => seen.add(key(s.p))); all.push(...u); const best = u.slice(0, WIDE); return best.concat(u.slice(WIDE).sort((a, b) => b.sum - a.sum).slice(0, 2)); };
    pool = keep(await grow(starts.map(([c, l]) => [one(c), l]), true)); if (!q.on()) return null;
    for (let n = 3; n <= MOST && pool.length; n++) { const next = await grow(pool.map(s => [s, s.p.flatMap(c => known(c.x.n)).concat(q.close)])); if (!q.on()) return null; pool = keep(next); }
    // the real thing: every piece on, and each one (and each two) changed for a good rare
    let best = null; for (const s of all.filter(s => good(s) > 0 && Math.exp(s.v[0]) > q.LEAST && Math.exp(s.v[1]) > q.KEEP * 0.95).sort((a, b) => good(b) - good(a)).slice(0, SURE)) { const r = await prove(q, s.p); if (!q.on()) return null; if (r && (!best || q.score(r.v) > q.score(best.v))) best = r; } return best;
  }
  async function prove(q, p) {
    for (;;) {
      if (p.length < 2) return null; const on = p.map(() => true), put = off => Object.fromEntries(p.map((c, i) => [c.slot, off.includes(i) ? q.rare(c.slot) : c.x.raw])), two = p.flatMap((_, i) => p.slice(i + 1).map((__, k) => [i, i + 1 + k]));
      const f = await q.together([put([]), put(on.map((_, i) => i))].concat(p.map((_, i) => put([i])), two.map(put))); if (!q.on()) return null; const [whole, none] = f, less = f.slice(2, 2 + p.length), both = f.slice(2 + p.length); if (!q.works(whole) || !q.works(none)) return null;
      const own = less.map(r => q.works(r) ? q.over(whole, r) : null), leans = p.map(() => []); if (own.some(v => !v)) return null;
      two.forEach(([i, k], n) => { if (q.works(both[n]) && Math.log(own[i][0]) - Math.log(q.over(less[k], both[n])[0]) > LINK) { leans[i].push(p[k].x.n); leans[k].push(p[i].x.n); } });
      const bad = own.map((v, i) => ({ i, v: v[0], out: v[0] <= q.LEAST || !leans[i].length })).filter(o => o.out).sort((a, b) => a.v - b.v)[0]; if (bad) { p = p.filter((_, i) => i !== bad.i); continue; }
      const v = q.over(whole, none), apart = Math.exp(p.reduce((t, c) => t + Math.log(c.v[0]), 0)); return v[0] > q.LEAST && v[0] > apart * WORTH && v[1] >= q.KEEP && q.score(v) > 0 ? { p: p.map((c, i) => Object.assign({}, c, { v: own[i], leans: leans[i] })), v, apart } : null;
    }
  }
  root.WIW_SETS = { find };
})(typeof window === 'undefined' ? globalThis : window);
