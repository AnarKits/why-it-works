/*
  rate.js: scores how a build should play, out of its numbers. One file for both sides: build.js runs it when the pages are made,
  and a page can run it again with other numbers.

  Five scores, each 0 to 10. 10 and 0 are set below, and what lies between is spread by ratio: each time the time halves, the score goes up by the same amount.
  The tier asks for an average and for a least on every one of the five.
*/
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.WIW_RATE = make(); })(this, function () {
  'use strict';
  // Life of an ordinary monster at level 65 (Path of Building's table), and how much more the bigger ones have (the game's own rarity lines)
  const LIFE = 6555, MAGIC = 2.48, RARE = 8, BOSS = 29;
  const PACK = 6, WALK = 2, FETCH = 1, RARES = 8 / 45; // ours: monsters in a pack, seconds of walking between packs, seconds your Minions take to reach one, Rare monsters for each pack
  const ENDS = { map: [2.6, 14], boss: [8, 180], alive: [9800, 1950], step: [0.25, 2.5] }; // [scores 10, scores 0]
  const TIERS = [['S+', 8.5, 7.5], ['S', 7.5, 6], ['A', 6.5, 4], ['B', 5.8, 3], ['C', 5, 2], ['D', 4, 1], ['E', 0, 0]]; // [tier, average, least]
  const AXES = ['map', 'boss', 'alive', 'move', 'ease'];
  const CARRY = { along: 6, to: 5, back: 5 }; // Moving starts here when the skill itself moves you
  const GOOD = [['boss', 8], ['map', 7.5]]; // below tier A, a score this high still earns a mention
  const clamp = v => Math.max(0, Math.min(10, v));
  const between = (v, [best, worst]) => clamp(10 * Math.log(v / worst) / Math.log(best / worst));

  // how long a fight of this much Life takes, with what Mana you have: once it's empty you use the skill only as fast as it comes back
  function fight(life, d, p) {
    if (!p.dry || life / d <= p.dry) return life / d;
    const share = p.regen / (p.regen + p.mana / p.dry);
    return p.dry + (life - d * p.dry) / (d * share);
  }

  function one(e, p) {
    const over = e.kind === 'dot' || e.kind === 'army' || e.kind === 'own';
    const each = e.cooldown > 1 ? p.wait || e.cooldown : p.each;
    // a pack: five ordinary monsters and one Magic. Damage beyond what kills a monster is wasted.
    const uses = life => over ? life / (p.d * each) : Math.max(1, life / (p.d * each));
    const life = ((PACK - 1) * uses(LIFE) + uses(LIFE * MAGIC)) / PACK;
    const pack = each * Math.max(e.kind === 'dot' ? life : over ? life : Math.max(1, life), 0) * PACK / Math.min(PACK, e.reach);
    // the share of the time your feet are stuck
    const busy = e.kind === 'army' ? 0 : e.kind === 'dot' || e.kind === 'own' ? Math.min(1, p.each / Math.max(e.lasts, p.each)) : e.cooldown > 1 ? Math.min(1, 1 / each) : 1;
    const stuck = busy * (1 - e.moving / 100);
    const perPack = WALK + (e.kind === 'army' ? FETCH : 0) + pack * (0.5 + 0.5 * stuck) + RARES * RARE * LIFE / p.d;
    // a short stop between steps is not the same as standing still for three seconds
    const quick = between(e.kind === 'dot' || e.kind === 'own' || e.cooldown > 1 ? Math.min(1, p.each) : each, ENDS.step) / 10;
    const free = 3 + 7 * (1 - stuck + stuck * quick / 3);
    const boss = fight(BOSS * LIFE, p.d, p);
    const dry = p.dry && p.dry < boss;
    const s = {
      map: between(perPack, ENDS.map), boss: between(boss, ENDS.boss), alive: between(p.alive, ENDS.alive),
      move: clamp(Math.max(CARRY[e.carries] || 0, free)),
      ease: clamp(10 - 2 * e.also.length - 2.5 * e.needs.length - (e.cooldown > 1 ? 1.5 : 0) - (dry ? 2 : 0)),
    };
    AXES.forEach(k => { s[k] = Math.round(s[k] * 10) / 10; });
    const avg = AXES.reduce((a, k) => a + s[k], 0) / AXES.length, least = Math.min(...AXES.map(k => s[k]));
    return { key: p.key, scores: s, avg: Math.round(avg * 10) / 10, least, tier: TIERS.find(t => avg >= t[1] && least >= t[2])[0], perPack, boss, each, phys: p.phys, elem: p.elem, stuck, dry: !!dry };
  }

  // one plan for rate(), out of the calculator's figures. x: the skill's entry in calc.json. The same sums as tools/rate-inputs.py and treeplan.py
  function plan(x, f, key) {
    const k = x.rate, still = k.kind === 'army' || k.kind === 'own';
    const use = f.cost * (k.kind === 'dot' && x.holds ? Math.min(f.speed, 1 / x.holds) : f.speed) - f.regen, dry = use > 0 ? f.mana / use : 9999;
    const big = Math.exp(f.mh.slice(0, 4).reduce((a, v) => a + Math.log(Math.max(v, 1)), 0) / 4);
    return { key: key || 'yours', d: f.d, alive: Math.round(Math.sqrt(Math.max(f.ehp, 1) * big)), each: still ? x.time : f.speed ? x.time * x.speed / f.speed : 1, mana: Math.round(f.mana), regen: f.regen,
      dry: dry < 9999 ? dry : null, wait: k.cooldown > 1 && f.speed ? 1 / f.speed : null, phys: Math.round(f.mh[0]), elem: Math.round(Math.min(f.mh[1], f.mh[2], f.mh[3])) };
  }

  function rate(e) {
    if (e.skip) return { skip: e.skip };
    const at = t => TIERS.findIndex(x => x[0] === t);
    const both = e.plans.map(p => one(e, p)).sort((a, b) => at(a.tier) - at(b.tier) || b.avg - a.avg), best = both[0];
    // the same tree with a plain white weapon in hand
    const plan = e.plans.find(p => p.key === best.key), white = e.kept ? one(e, Object.assign({}, plan, { d: plan.d * e.kept })) : null;
    const next = TIERS[at(best.tier) - 1] || null;
    return Object.assign({ floor: e.floor, other: both[1] || null, good: GOOD.filter(g => best.scores[g[0]] >= g[1] && at(best.tier) > 2).map(g => g[0]), kept: e.kept, white, next: next && { tier: next[0], avg: next[1], least: next[2], low: AXES.filter(k => best.scores[k] < next[2]), short: best.avg < next[1] } }, best);
  }
  return { rate, one, plan, AXES, TIERS, ENDS, LIFE, MAGIC, RARE, BOSS, CARRY, GOOD, PACK, WALK, FETCH };
});
