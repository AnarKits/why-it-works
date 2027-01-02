/*
  rate.js: scores how a build should play, out of its numbers. One file for both sides: build.js runs it when the pages are made,
  and a page can run it again with other numbers.

  Five scores, each 0 to 10. 10 and 0 are set below, and what lies between is spread by ratio: each time the time halves, the score goes up by the same amount.
  A skill gets no tier: that is for whole builds (site/templates/buildscore.js). Skills are put in order by the three scores that
  win fights, so one that is only easy and safe never comes out on top.
*/
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.WIW_RATE = make(); })(this, function () {
  'use strict';
  // Life of an ordinary monster at level 65 (Path of Building's table), and how many times that a boss has (the game's own rarity line)
  const LIFE = 6555, BOSS = 29;
  const WALK = 2, FETCH = 1; // ours: seconds of walking between packs, seconds your Minions take to reach one
  // the packs a skill is tried on: how many stand in one, and the share of them that are Magic or have a Rare monster. What each monster takes is worked out for each skill ("foes")
  const STAGES = [{ level: 60, sizes: [3, 5], magic: 0.17, rare: 0.08 }, { level: 65, sizes: [3, 6], magic: 0.17, rare: 0.18 }, { level: 79, sizes: [4, 6], magic: 0.25, rare: 0.27 }]; // made by tools/foes.mjs from data/foes.csv
  const ENDS = { map: [3.3, 18], boss: [8, 180], alive: [9800, 1950], step: [0.25, 2.5] }; // [scores 10, scores 0]
  const AXES = ['map', 'boss', 'alive', 'move', 'ease'], FIGHT = ['map', 'boss', 'alive'];
  const CARRY = { along: 6, to: 5, back: 5 }; // Moving starts here when the skill itself moves you
  const GOOD = [['boss', 8], ['map', 7.5]]; // a score this high earns a mention
  const clamp = v => Math.max(0, Math.min(10, v));
  const between = (v, [best, worst]) => clamp(10 * Math.log(v / worst) / Math.log(best / worst));

  // how long a fight of this much Life takes, with what Mana you have: once it's empty you use the skill only as fast as it comes back
  function fight(life, d, p) {
    if (!p.dry || life / d <= p.dry) return life / d;
    const share = p.regen / (p.regen + p.mana / p.dry);
    return p.dry + (life - d * p.dry) / (d * share);
  }

  // the Mana Flasks by level: [level, Mana a use, seconds a use lasts, uses in a full one] (Path of Building's data/bases/flask.lua)
  const FLASKS = [[60, 310, 3, 7], [50, 285, 3.5, 7], [40, 185, 2, 7], [30, 165, 2.5, 7], [23, 165, 3.5, 7], [16, 110, 2.5, 7], [10, 90, 2.5, 7], [4, 70, 3, 6], [1, 50, 2, 6]];
  // damage a second as it holds up over so many seconds, with the Mana you have and one plain flask of your level, half full: how full it is when the fight starts is our guess
  function held(p, secs, level) {
    if (!p.dry || p.dry >= secs) return p.d; const f = FLASKS.find(q => level >= q[0]), use = p.mana / p.dry, last = (p.mana + (f ? f[1] * Math.min(f[3] / 2, secs / f[2]) : 0)) / use;
    return last >= secs ? p.d : p.d * (last + p.regen / (p.regen + use) * (secs - last)) / secs;
  }
  // skills that go on by themselves, or are pressed now and then: how often they are pressed isn't in the figures, so neither is what they cost
  const alone = x => x.rate.kind === 'army' || x.rate.skip === 'est' && (x.tags || []).some(t => /^(Minion|Totem|Sustained)$/.test(t));

  function one(e, p) {
    const over = e.kind === 'dot' || e.kind === 'army' || e.kind === 'own';
    const each = e.cooldown > 1 ? p.wait || e.cooldown : p.each;
    // Damage beyond what kills a monster is wasted
    const uses = life => over ? life / (p.d * each) : Math.max(1, life / (p.d * each));
    // the share of the time your feet are stuck
    const busy = e.kind === 'army' ? 0 : e.kind === 'dot' || e.kind === 'own' ? Math.min(1, p.each / Math.max(e.lasts, p.each)) : e.cooldown > 1 ? Math.min(1, 1 / each) : 1;
    const stuck = busy * (1 - e.moving / 100);
    // a skill that runs past its target hits a lone enemy with only some of its blows (ratings.json: "lone")
    const alone = p.d * (e.lone || 1);
    // how many of a pack one use catches: a blast covers its share of the ground, and what hits so many hits no more than stand there
    const caught = n => Math.max(1, e.share ? e.reach * n / 6 : Math.min(n, e.reach));
    // each stage: every size of pack as often as the next. A Rare monster stands among ordinary ones and is fought last, alone
    const packs = STAGES.map((g, i) => {
      const [plain, magic, rare] = e.foes[i], clear = (n, life) => (n ? each * uses(life) * n / caught(n) : 0); let sum = 0;
      for (let n = g.sizes[0]; n <= g.sizes[1]; n++) sum += (1 - g.magic - g.rare) * clear(n, plain) + g.magic * clear(n, magic) + g.rare * clear(n - 1, plain);
      return WALK + (e.kind === 'army' ? FETCH : 0) + sum / (g.sizes[1] - g.sizes[0] + 1) * (0.5 + 0.5 * stuck) + g.rare * rare / alone;
    });
    // the stages count the same: a skill as good in one as it is bad in another comes out in the middle
    const perPack = Math.exp(packs.reduce((a, v) => a + Math.log(v), 0) / packs.length);
    // a short stop between steps is not the same as standing still for three seconds
    const quick = between(e.kind === 'dot' || e.kind === 'own' || e.cooldown > 1 ? Math.min(1, p.each) : each, ENDS.step) / 10;
    const free = 3 + 7 * (1 - stuck + stuck * quick / 3);
    const boss = fight(BOSS * LIFE, alone, p);
    const dry = p.dry && p.dry < boss;
    const s = {
      map: between(perPack, ENDS.map), boss: between(boss, ENDS.boss), alive: between(p.alive, ENDS.alive),
      move: clamp(Math.max(CARRY[e.carries] || 0, free)),
      ease: clamp(10 - 2 * e.also.length - 2.5 * e.needs.length - (e.cooldown > 1 ? 1.5 : 0) - (dry ? 2 : 0)),
    };
    AXES.forEach(k => { s[k] = Math.round(s[k] * 10) / 10; });
    // the weakest of the three counts twice: a skill that clears slowly isn't saved by being hard to kill
    const three = FIGHT.map(k => s[k]), order = (three.reduce((a, v) => a + v, 0) + Math.min(...three)) / 4;
    return { key: p.key, scores: s, fight: Math.round(order * 100) / 100, perPack, packs, boss, each, phys: p.phys, elem: p.elem, stuck, dry: !!dry };
  }

  // how many one use catches once a change has made it wider or sent it on to more: the ground it covers goes by the square of its width, and each chain, pierce, fork, projectile
  // or split lost reaches one fewer. One gained is not counted: whether a second enemy stands where it goes is not known, and a grenade gains nothing by piercing. was, now: what Path of Building says one use touches (cov, treeserver.lua). An estimate, for choosing between changes only: the button's list words what comes of it as “about”, and no score on a page uses it
  function caught(reach, was, now) { const A = was || {}, B = now || {}; let r = reach; if (A.r && B.r) r *= (B.r / A.r) ** 2; else if (A.a && B.a) r *= Math.min(1, B.a / A.a); /* no width known: only a loss is counted */ for (const k of ['c', 'p', 'k', 's', 'many']) r += Math.min(0, (B[k] || 0) - (A[k] || 0)); return Math.max(1, Math.min(6, r)); }

  // what is left of you when something you wear takes Life every second: counted five seconds into the fight, with no flask drunk and nothing leeched. Our own yardstick, on the careful side. No drain: all of it
  const SPELL = 5, left = f => { const gone = f && f.lr < 0 && f.life > 0 ? -f.lr * SPELL / (f.life + (f.es || 0)) : 0; return Math.max(0.05, 1 - gone); };

  // one plan for rate(), out of the calculator's figures. x: the skill's entry in calc.json. The same sums as tools/rate-inputs.py and treeplan.py
  function plan(x, f, key) {
    const k = x.rate, still = k.kind === 'army' || k.kind === 'own';
    const use = f.cost * (k.kind === 'dot' && x.holds ? Math.min(f.speed, 1 / x.holds) : f.speed) - f.regen, dry = use > 0 ? f.mana / use : 9999;
    const stay = left(f), big = Math.exp(f.mh.slice(0, 4).reduce((a, v) => a + Math.log(Math.max(v, 1)), 0) / 4);
    return { key: key || 'yours', d: f.d, live: Math.sqrt(Math.max(f.ehp, 1) * big) * stay, alive: Math.round(Math.sqrt(Math.max(f.ehp, 1) * big) * stay), // live: the same, not rounded, for telling two trees apart
      each: still ? x.time : f.speed ? x.time * x.speed / f.speed : 1, mana: Math.round(f.mana), regen: f.regen,
      dry: dry < 9999 ? dry : null, wait: k.cooldown > 1 && f.speed ? 1 / f.speed : null, phys: Math.round(f.mh[0]), elem: Math.round(Math.min(f.mh[1], f.mh[2], f.mh[3])) };
  }

  function rate(e) {
    if (e.skip) return { skip: e.skip };
    const both = e.plans.map(p => one(e, p)).sort((a, b) => b.fight - a.fight), best = both[0];
    // the same tree with a plain white weapon in hand
    const plan = e.plans.find(p => p.key === best.key), white = e.kept ? one(e, Object.assign({}, plan, { d: plan.d * e.kept })) : null;
    return Object.assign({ floor: e.floor, other: both[1] || null, good: GOOD.filter(g => best.scores[g[0]] >= g[1]).map(g => g[0]), kept: e.kept, white }, best);
  }
  return { rate, one, caught, plan, held, alone, AXES, FIGHT, ENDS, LIFE, STAGES, BOSS, CARRY, GOOD, WALK, FETCH };
});
