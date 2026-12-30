/*
  ordinary.js: what a character wears where you have told us nothing, and who it fights on the way through the campaign.

  Every empty slot holds a plain piece for its level, not good and not bad, with its own share of Life, Mana and Resistances. A real piece takes the
  plain one's place, share and all, so what it is worth shows. How much is worn in all is our judgement: one Resistance line on each piece early on, two by the end.
  The acts, their levels and what each costs in Resistances are the game's own, as Path of Building has them (Data/WorldAreas.lua, Modules/ConfigOptions.lua).
*/
(function (root) {
  'use strict';
  const SLOTS = ['Body Armour', 'Helmet', 'Gloves', 'Boots', 'Belt', 'Amulet', 'Ring 1', 'Ring 2'], BASE = { Belt: 'Rawhide Belt', Amulet: 'Crimson Amulet', 'Ring 1': 'Iron Ring', 'Ring 2': 'Iron Ring' };
  // all of it together, in +% to each of the three. 135 is what fills them at the end of the campaign
  const RESIST = [[1, 0], [14, 16], [30, 35], [41, 56], [52, 91], [65, 135]];
  // the level of the first area of each act, and of the endgame after them
  const ACTS = [1, 16, 33, 46, 54, 61, 65];
  // what stands for worn gear in a worked skill's lines, and the pieces that carry it
  const LINES = [
    { is: /^\+(\d+) to maximum Life$/, say: n => `+${n} to maximum Life`, on: SLOTS },
    { is: /^\+(\d+) to maximum Mana$/, say: n => `+${n} to maximum Mana`, on: ['Amulet', 'Ring 1', 'Ring 2', 'Belt'] },
    { is: /^(\d+)% increased Mana Regeneration Rate$/, say: n => `${n}% increased Mana Regeneration Rate`, on: ['Ring 1', 'Ring 2'] },
    { is: /^\+(\d+)% to all Elemental Resistances$/, say: n => `+${n}% to all Elemental Resistances`, on: SLOTS },
  ];
  const between = (level, t) => { let a = t[0]; for (const b of t) { if (level <= b[0]) return b[0] === a[0] ? b[1] : Math.round(a[1] + (b[1] - a[1]) * (level - a[0]) / (b[0] - a[0])); a = b; } return a[1]; };
  const resists = level => between(level, RESIST);

  // In the campaign the areas sit under the character: past 3 levels, and one more for every 16 of its own, they stop giving much experience. The middle of that is where it is taken to be
  function stage(level) {
    if (level >= 65) return {}; const foe = Math.max(1, level - Math.round((3 + Math.floor(level / 16)) / 2)), act = ACTS.filter(l => foe >= l).length;
    return { enemyLevel: foe, resistancePenalty: act === 1 ? 0 : -10 * (act - 1) };
  }

  // own: the text of what is worn, slot by slot. texts: a worked skill's lines. Gives the pieces with their shares on them, and the lines that are left
  const plain = raw => !raw || /^Rarity: NORMAL/.test(raw.trim()) || /^Stand-in$/m.test(raw);
  function dress(own, texts, level) {
    const worn = Object.assign({}, own), rest = [], give = {}, had = new Set(), free = SLOTS.filter(s => plain(worn[s])); if (!free.length) return { own: worn, lines: texts.slice() };
    texts.filter(t => !LINES[3].is.test(t)).concat(`+${resists(level)}% to all Elemental Resistances`).forEach(t => {
      const L = LINES.find(x => !had.has(x) && x.is.test(t)); if (!L) return rest.push(t); had.add(L); const n = +L.is.exec(t)[1], on = L.on.filter(s => free.indexOf(s) >= 0), to = on.length ? on : free, each = Math.floor(n / to.length);
      to.forEach((s, i) => { const v = each + (i < n - each * to.length ? 1 : 0); if (v) (give[s] = give[s] || []).push(L.say(v)); });
    });
    free.forEach(s => {
      const raw = (worn[s] || '').trim(), more = (give[s] || []).join('\n'); if (!more) return;
      worn[s] = /^Stand-in$/m.test(raw) ? raw + '\n' + more : `Rarity: RARE\nStand-in\n${raw ? raw.split('\n')[1] : BASE[s]}\nImplicits: 0\n${more}`;
    });
    return { own: worn, lines: rest };
  }
  root.WIW_ORDINARY = { stage, dress, resists, stands: t => LINES.some(l => l.is.test(t)) };
})(typeof window === 'undefined' ? globalThis : window);
