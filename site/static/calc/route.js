/*
  route.js: the search behind the gold line. It says which passives to take next, and in what order, for whatever character it is lent. The page uses it as you play;
  tools/gold-line.mjs uses the same file to work out each skill's line through the campaign beforehand, so the two can never disagree about what is good.

  Every step is a real sum of Path of Building's: nothing is added up from single passives. It
    1. walks out from what you hold, up to 16 points away, and tries every named passive it can reach, and every small one next to you. Where two roads are as short as each other it
       walks the one through passives that do something for you, and a longer road through such passives is tried beside the shortest one;
    2. takes the road that is worth most for each of its points, and looks again from there;
    3. pulls up the branches that earn least, grows them again, and keeps the change only where the whole is better.
  Worth is damage and staying alive together. Damage is half what the skill does at once, and half what it keeps up over 20 seconds with your Mana and half a plain Mana Flask. Staying
  alive counts nearly as much as damage until there is enough of it for how hard a boss of your level hits, and a little after that. What only works on Rare and Unique monsters counts for half.
  How far to look, and how much of the one is worth how much of the other, is our judgement: measured on skills of every kind, 30 Dec 2026.
*/
(function (root) {
  'use strict';
  const BOSSES = /against (Rare (and|or) )?Unique Enem|Rare or Unique Enemy is in your Presence/i, FULL = /while not on Low Mana|taken from Mana before Life/; // lines that hold for part of the play only: beside a boss, and while there is Mana left
  const REACH = 16, AGAIN = 10, SAFE = 0.9, MORE = 0.35, NEED = 0.008, MOST = 0.35, IDLE = 0.015, HITS = [12, 6], STEEP = 2;
  const STUN = /Stun Buildup|Stun Threshold of|Daze|Knockback|Immobilisation/, STUNS = /mace|quarterstaff|talisman|shield|sword/, BESIDE = /Curse|Aura|Buff|Presence|Herald|Barrier|Offering|Companion|(?<!Energy )Shield|Guard|Mark|Spirit|Warcr/; // big or slow weapons can live off a stun. For the rest those words do nothing, and between two equals the other goes first
  // web: the passives by number. ask: the engine. mark: a passive as the engine is told of it. truly: what can be survived. zero, frail: the same character with none taken, and how near one hit comes to killing it (0 to 1)
  root.WIW_ROUTE = function ({ web, ask, mark, truly, list, on, asks, kept, weapon, zero, frail, points, lens, known = new Map(), stray: given, steady = f => f.d, dries = () => false, mods = [], memo = {}, alone = false, lasts = 0, safe = null }) {
    const plain = i => +String(i).split(':')[0], dull = !!weapon && !STUNS.test(weapon), idle = i => dull && (web.get(i).sd || []).some(l => STUN.test(l)), named = i => web.get(i).t !== 'Normal' && !web.get(i).attr, ln = x => Math.log(Math.max(1e-6, x)), start = [], pool = new Set(kept), near = new Map(); let asked = 0;
    const link = (i, k) => { if (!near.has(i)) near.set(i, new Set()); near.get(i).add(k); }; web.forEach(n => { if (n.start) start.push(n.id); if (!n.asc && !n.lock && n.t !== 'ClassStart' && n.t !== 'Socket' && n.t !== 'Keystone' && !(n.sd || []).some(l => asks.test(l))) pool.add(n.id); });
    pool.forEach(i => { const n = web.get(i); if (!n || n.lock) pool.delete(i); }); pool.forEach(i => web.get(i).l.forEach(k => { link(i, k); link(k, i); }));
    const stray = given || 0.95 - 0.2 * Math.min(1, Math.max(0, points - 23) / 45); // a passive outside the finished trees has to be given back at the end. The nearer that is, the more it must be worth
    const enough = Math.min(MOST, frail * NEED * points);
    // passives that keep you alive only by way of a gem beside the main one (a curse, a shield): most of it is gone with that gem, so it is not counted. Found once, each passive by itself
    const beside = memo.beside = memo.beside || new Map(), look = () => alone ? null : memo.looked || (memo.looked = (async () => { const l = Array.from(pool).filter(i => (web.get(i).sd || []).some(s => BESIDE.test(s))); for (let i = 0; i < l.length && on(); i += 24) { const some = l.slice(i, i + 24), r = await ask({ cmd: 'eval', through: [], sets: some.map(k => [mark(k)]) }); some.forEach((k, j) => { if (r[j].through) beside.set(k, Math.max(0, ln(truly(r[j]) / truly(zero)))); }); } if (!on()) memo.looked = null; })());
    // lines that are true only part of the time are counted for that part. What such a line adds is asked once, on a tree about as full as this one gets
    const part = memo.part = memo.part || new Map(), halve = () => memo.split || (memo.split = (async () => {
      const l = Array.from(pool).map(i => ({ i, half: (web.get(i).sd || []).filter(s => BOSSES.test(s)), none: (web.get(i).sd || []).filter(s => FULL.test(s)) })).filter(o => o.half.length + o.none.length), set = root.WIW_ROUTE.fit(web, list, [], Array.from(kept), points).map(mark), tries = [mods].concat(l.flatMap(o => [mods.concat(o.half), mods.concat(o.none)]));
      const r = []; for (let i = 0; i < (l.length && tries.length) && on(); i += 24) r.push(...list(await ask({ cmd: 'trylines', set, tries: tries.slice(i, i + 24) }))); if (!on()) { memo.split = null; return; } if (!r.length || r[0].err) return; const low = dries(r[0]) ? 0.5 : 0; // Mana that is spent on casting takes no hits
      l.forEach((o, k) => { const v = [[r[2 * k + 1], 0.5], [r[2 * k + 2], low]].reduce((n, [f, w]) => (!f || f.err ? n : [n[0] + w * Math.max(0, ln(f.d / r[0].d)), n[1] + w * Math.max(0, ln(truly(f) / truly(r[0])))]), [0, 0]); if (v[0] + v[1] > 1e-4) part.set(o.i, v); });
    })());
    // what a set is worth, against none at all. Half of the damage is what it does at once, half what it still does when the fight has gone on a while and Mana runs short
    const less = (ids, k) => ids.reduce((n, i) => n + (part.has(i) ? part.get(i)[k] : 0), 0), hits = f => 0.5 * ln(f.d / Math.max(1e-9, zero.d)) + 0.5 * ln(steady(f) / Math.max(1e-9, steady(zero)));
    function worth(f, ids) {
      if (!f || f.err) return -1e9; const a = ln(truly(f) / truly(zero)) - ids.reduce((n, i) => n + (beside.get(i) || 0), 0) - less(ids, 1), d = hits(f) - less(ids, 0); if (lens === 'a') return a + 0.1 * d;
      if (safe && lasts > 0) { const risk = x => Math.log(1 + Math.pow(safe.x0 / x, safe.B)); return d + risk(lasts) - risk(lasts * Math.exp(a)) - IDLE * ids.filter(idle).length; } // one smooth discount for how near a hit comes to killing you: nothing where you are safe, and as much as damage where you last about as many hits as count as safe
      return d + (a < enough ? SAFE * a : SAFE * enough + MORE * (a - enough)) - IDLE * ids.filter(idle).length;
    }
    const key = l => l.slice().sort((a, b) => a - b).join();
    async function sums(sets) { await look(); await halve(); const out = [], q = []; sets.forEach((s, i) => { const k = key(s); if (known.has(k)) out[i] = known.get(k); else q.push([i, k, s]); }); for (let i = 0; i < q.length && on(); i += 24) { const some = q.slice(i, i + 24), r = await ask({ cmd: 'eval', sets: some.map(o => o[2].map(mark)) }); asked += some.length; some.forEach((o, j) => { known.set(o[1], r[j]); out[o[0]] = r[j]; }); } return on() ? out : null; }
    // every road out of what is held, as far as the points go
    // what each passive does all alone, asked once: it says which of two roads of the same length is the better one
    const lone = memo.lone = memo.lone || new Map();
    async function alone1(got, left) {
      const far = new Map(Array.from(got).map(i => [i, 0])), line = Array.from(got), l = []; for (let q = 0; q < line.length; q++) { const i = line[q]; if (far.get(i) >= Math.min(left, REACH)) continue; for (const k of near.get(i) || []) if (!far.has(k) && pool.has(k)) { far.set(k, far.get(i) + 1); line.push(k); if (!lone.has(k)) l.push(k); } }
      if (!l.length) return; const r = await sums(l.map(k => [k])); if (!r) return; const w0 = worth(zero, []); l.forEach((k, i) => lone.set(k, Math.max(0, worth(r[i], [k]) - w0)));
    }
    function roads(got, left, only, reach) {
      const back = new Map(), line = Array.from(got), far = new Map(line.map(i => [i, 0])), sum = new Map(line.map(i => [i, 0])), out = [];
      for (let q = 0; q < line.length; q++) { const i = line[q]; if (far.get(i) >= Math.min(left, reach || REACH)) continue; for (const k of near.get(i) || []) { if (!(only || pool).has(k)) continue; const v = sum.get(i) + (lone.get(k) || 0); if (!far.has(k)) { far.set(k, far.get(i) + 1); sum.set(k, v); back.set(k, i); line.push(k); } else if (far.get(k) === far.get(i) + 1 && v > sum.get(k) + 1e-9) { sum.set(k, v); back.set(k, i); } } }
      const ways = b => k => { const way = []; for (let j = k; b.has(j); j = b.get(j)) way.unshift(j); return way; }, short = ways(back);
      for (const k of line) if (back.has(k) && !web.get(k).attr && (named(k) || far.get(k) === 1)) out.push({ k, id: k + '', way: short(k) });
      // and the road that is not the shortest but runs through passives worth having: a step costs less the nearer it comes to the best step there is from here
      let rate = 0; for (const i of got) for (const k of near.get(i) || []) if (!got.has(k) && (only || pool).has(k)) rate = Math.max(rate, lone.get(k) || 0); if (only || rate < 1e-3) return out;
      const cost = new Map(Array.from(got).map(i => [i, 0])), hops = new Map(cost), b2 = new Map(), open = new Set(got), done = new Set(), most = Math.min(left, reach || REACH);
      while (open.size) { let i = null; for (const j of open) if (i === null || cost.get(j) < cost.get(i)) i = j; open.delete(i); done.add(i); if (hops.get(i) >= most) continue; for (const k of near.get(i) || []) { if (done.has(k) || !pool.has(k)) continue; const c = cost.get(i) + Math.max(0.05, 1 - (lone.get(k) || 0) / rate); if (!cost.has(k) || c < cost.get(k) - 1e-9) { cost.set(k, c); hops.set(k, hops.get(i) + 1); b2.set(k, i); open.add(k); } } }
      const long = ways(b2); for (const k of done) if (b2.has(k) && named(k) && !web.get(k).attr && far.has(k) && hops.get(k) > far.get(k)) out.push({ k, id: k + '+', way: long(k) }); return out;
    }
    // from have to so many points in all. only: nothing but these, to put them in order. not: places not to head for. stop: when to be content with what there is
    async function grow(have, total, only, seen, stop, not) {
      const ids = have.slice(), got = new Set(start.concat(have)), old = new Map(), one = await sums([ids]); if (!one) return null; let f = one[0], w = worth(f, ids);
      while (ids.length < total && !(asked >= stop)) {
        await alone1(got, total - ids.length); let l = roads(got, total - ids.length, only).filter(o => !not || !not.has(o.k)); if (!l.length && only) l = roads(got, total - ids.length, only, total); if (!l.length) break; // a set tree may start with a long walk
        const guess = o => old.get(o.id) / o.way.length, some = l.filter(o => !old.has(o.id)).concat(l.filter(o => old.has(o.id)).sort((p, q) => guess(q) - guess(p)).slice(0, AGAIN)); // an old answer is good enough to say which few are worth asking again
        const r = await sums(some.map(o => ids.concat(o.way))); if (!r) return null; let best = null;
        some.forEach((o, i) => { const v = (worth(r[i], ids.concat(o.way)) - w) * (o.way.every(k => kept.has(k)) ? 1 : stray); old.set(o.id, v); if ((only && !(only === kept) || v > 3e-4) && v > -1e6 && (!best || v / o.way.length > best.v / best.o.way.length)) best = { o, v, f: r[i] }; });
        if (!best) { const t = l.filter(o => kept.has(o.k) && named(o.k)).sort((p, q) => p.way.length - q.way.length)[0]; if (!t) break; best = { o: t, f: (await sums([ids.concat(t.way)]) || [])[0] }; if (!best.f) return null; } // nothing we can count: on towards the finished tree
        best.o.way.forEach(i => { got.add(i); ids.push(i); }); if (!best.f.err) f = best.f; w = worth(f, ids); if (seen) seen(ids);
      }
      return { ids, f, w };
    }
    // what still hangs on once some are gone
    const hangs = (ids, gone, have) => { const want = new Set(ids.filter(i => i !== gone)), line = start.concat(have), ok = new Set(line); for (const i of line) for (const k of near.get(i) || []) if (want.has(k) && !ok.has(k)) { ok.add(k); line.push(k); } return ids.filter(i => ok.has(i) && want.has(i)); };
    // the branches that earn least are pulled up and grown again. have stays: nobody is asked to give a point back for a little more
    async function mend(best, have, total, rounds, wide, most) {
      const stay = new Set(have), stop = asked + (most || Infinity);
      for (let n = 0; n < rounds && asked < stop; n++) {
        const cuts = new Map(); best.ids.forEach(i => { if (stay.has(i)) return; const l = hangs(best.ids, i, have); if (l.length >= best.ids.length * 0.35) cuts.set(key(l), l); });
        const l = Array.from(cuts.values()), r = await sums(l); if (!r) return null; const least = l.map((ids, i) => ({ ids, v: (best.w - worth(r[i], ids)) / (best.ids.length - ids.length) })).sort((p, q) => p.v - q.v).slice(0, wide); let found = null;
        for (const o of least) { if (asked >= stop) break; const g = await grow(o.ids, total, null, null, stop); if (!g) return null; if (g.w > best.w + 1e-4 && (!found || g.w > found.w)) found = g; } if (!found) break; best = found;
      }
      return best;
    }
    // the same passives, best first, after those you have
    async function sorted(have, ids) { const had = new Set(have), rest = ids.filter(i => !had.has(i)); if (!rest.length) return have.slice(); const g = await grow(have, have.length + rest.length, new Set(rest)); if (!g) return null; const all = root.WIW_ROUTE.fit(web, list, g.ids, rest, have.length + rest.length), got = new Set(all); return all.concat(rest.filter(i => !got.has(i))); } // what no road asked for (an attribute at the end of a branch) still goes where it hangs on
    const fit = (have, ids, total) => root.WIW_ROUTE.fit(web, list, have, ids.filter(i => pool.has(i)), total);
    return { grow, mend, sorted, fit, sums, worth, named, plain, asked: () => asked, around: i => (pool.has(i) || start.includes(i) ? Array.from(near.get(i) || []).filter(k => pool.has(k)) : []), start };
  };
  // which attribute each travel passive gives: the one you are shortest of for what you wear and use, and otherwise the skill's own. have, need: Strength, Dexterity and Intelligence. later: what will be asked further on, once today's is met
  root.WIW_ROUTE.spread = function (ids, main, have, need, later) {
    const h = have.slice(), out = new Map(); ids.forEach(i => { let k = main - 1, most = 0; for (const want of [need, later]) if (want && !most) [0, 1, 2].forEach(j => { if (want[j] - h[j] > most + 0.5) { most = want[j] - h[j]; k = j; } }); h[k] += 5; out.set(i, k + 1); }); return out;
  };
  // as much of a list as hangs on to what is held, from the front, up to so many
  // how many ordinary hits of a boss of your level count as safe, and how fast the worry grows below that. Both are our judgement, not the game's: at arm's length you are hit all the time,
  // from a distance most of it should be dead before it arrives, and what gets through must only not kill outright. A build without tags of its own takes those of its skill
  root.WIW_ROUTE.safe = function (x, all) { const t = x.tags || (Object.values(all || {}).find(o => o.tags && o.name === x.name) || {}).tags || []; return { x0: t.includes('Melee') && !t.includes('Totem') ? HITS[0] : HITS[1], B: STEEP }; };
  root.WIW_ROUTE.fit = function (web, list, have, ids, total) {
    const l = ids.filter(i => web.has(i)), got = new Set(have), out = have.slice(), by = new Map(l.map(i => [i, []])); web.forEach(n => { if (n.start) got.add(n.id); n.l.forEach(k => { if (by.has(k)) by.get(k).push(n.id); if (by.has(n.id)) by.get(n.id).push(k); }); });
    for (let more = true; more && out.length < total;) { more = false; for (const i of l) if (out.length < total && !got.has(i) && by.get(i).some(k => got.has(k))) { got.add(i); out.push(i); more = true; } } return out;
  };
})(typeof window === 'undefined' ? globalThis : window);
