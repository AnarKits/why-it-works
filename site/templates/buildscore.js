/*
  buildscore.js: scores a build out of what it does (content/builds/play.json), and gives it a tier.

  Every score starts from the same place and goes up or down two points for each sign, so anyone can count it again.
  The tier rests on the three scores that win fights: Mapping, Bossing and Survival. Being easy or cheap is shown and never lifts a tier.
*/
'use strict';

const AXES = ['map', 'boss', 'alive', 'ease', 'cost'], FIGHT = ['map', 'boss', 'alive'];
const START = 4, STEP = 2;
const SIGNS = {
  map: { pack: 1, chain: 1, away: 1, setup: -1 },
  boss: { burst: 1, keeps: 1, amp: 1, gaps: -1, ramp: -1 },
  alive: { pool: 1, armour: 1, heals: 1, away: 1, thin: -1, 'hard-weak': -1 },
  cost: { plain: 1, dear: -1 },
};
// [tier, average of the three, least of the three, needs proof]
const TIERS = [['S+', 9, 8, true], ['S', 8, 6, true], ['A', 7, 4, false], ['B', 6, 4, false], ['C', 5, 2, false], ['D', 0, 0, false]];
const PLAYED = 2; // percent of the ladder: under this too few play it to call it proven
// how many of all players run the build itself, in percent: its ascendancy's share, times the share of those who use its main skill. Null where nobody has counted the skill, or where we don't know which skill leads (unsure)
const reach = b => { const x = (b.parts || []).find(q => q.name === b.play.main); return b.pct && x && x.share && !b.play.unsure ? b.pct * x.share / 100 : null; };
const clamp = v => Math.max(1, Math.min(10, v));
const LADDER = { strong: 1, usual: 0, weak: -1 };

// counted: our sum holds all of the main skill's damage. An A needs something behind it beyond our own reading of the build: its players, how they fare on the ladder, or such a sum (the owner, 2 January 2027)
// figure: false for a build whose damage we could not count
// many: reach(b). A build this many people stay with works, whatever we could count of it (the owner, 30 December 2026). Few players say nothing against one
function score(p, pct, figure, many, counted) {
  const sum = (axis, from) => (p[axis] || []).reduce((a, k) => { if (!(k in SIGNS[axis])) throw new Error(`no such sign: ${axis} ${k}`); return a + STEP * SIGNS[axis][k]; }, from);
  const L = p.ladder || {};
  const scores = {
    map: clamp(sum('map', START)), boss: clamp(sum('boss', START)),
    alive: clamp(sum('alive', START) + STEP * (LADDER[L.hard] || 0)),
    ease: clamp(10 - 1.5 * (new Set(p.loop.boss).size - 1) - 1.5 * p.swaps),
    cost: clamp(sum('cost', 6) + STEP * (LADDER[L.solo] || 0)),
  };
  const avg = FIGHT.reduce((a, k) => a + scores[k], 0) / 3, least = Math.min(...FIGHT.map(k => scores[k]));
  const popular = many >= PLAYED, climbs = (L.top === 'usual' || L.top === 'strong') && pct >= PLAYED, proven = popular || climbs; // a crowd earns a letter; S asks that its players get to the top as well
  // fewer of its players get to the top, and Hardcore says nothing better of it: no higher than B
  const doubt = L.top === 'weak' && !(L.hard === 'usual' || L.hard === 'strong');
  // no figure from us and no proof from players: nothing backs an A
  const bare = figure === false && !proven, alone = counted === false && !proven && !p.ladder; // no figure at all; or nothing behind it but our own reading
  const i = TIERS.findIndex(t => avg >= t[1] - 1e-9 && least >= t[2] && (!t[3] || climbs) && (!(doubt || bare || alone) || t[1] < 7));
  return { scores, avg, least, proven, climbs, popular, doubt, bare, alone, tier: TIERS[i][0] };
}

module.exports = { score, reach, AXES, FIGHT, SIGNS, TIERS, START, STEP, PLAYED };
