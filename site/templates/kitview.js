/* kitview.js: puts a build's kit (content/builds/kits) into words and into the rows of its gear table. */
'use strict';
const W = require('./words');
const B = W.BUILDS;
const WORD = { Trap: 'trap', Targe: 'targe', Buckler: 'buckler', 'Crest Shield': 'crest shield', 'Tower Shield': 'tower shield' };
for (const k of ['Dagger', 'Claw', 'Flail', 'Spear', 'Quarterstaff', 'Bow', 'Crossbow', 'Wand', 'Sceptre', 'Talisman', 'Quiver']) WORD[k] = k.toLowerCase();
WORD.Staff = 'staff'; WORD.Focus = 'focus';
for (const k of ['Sword', 'Axe', 'Mace']) { WORD[`One Hand ${k}`] = `one-handed ${k.toLowerCase()}`; WORD[`Two Hand ${k}`] = `two-handed ${k.toLowerCase()}`; }
const word = k => { if (!WORD[k]) throw new Error(`no word for the kind of weapon "${k}"`); return WORD[k]; };
const many = k => (k === 'Staff' ? 'staves' : word(k) + 's');
const cap = s => s[0].toUpperCase() + s.slice(1);

// nameOf(name): a unique item as the page writes it. kindOf(name): the kind of weapon a unique is, or nothing for a plain kind
function hold(set, nameOf, kindOf) {
  const one = ({ main, off }) => {
    if (!main) return 'no weapon'; // a skill that asks for empty hands
    const u = kindOf(main);
    if (off && off === main) return u ? `two ${nameOf(main)}, ${many(u)}` : `two ${many(main)}`;
    const first = u ? `${nameOf(main)}, a ${word(u)}` : `a ${word(main)}`;
    if (!off) return first;
    return `${first}${u ? ', and' : kindOf(off) ? ', and' : ' and'} ${kindOf(off) ? nameOf(off) : `a ${word(off)}`} in the second slot`;
  };
  const lines = [set].concat(set.alt || []).map(one), text = lines.join(`, ${B.or} `);
  return kindOf(set.main) && set.off !== set.main ? text : cap(text);
}

// k: {holds: {slot: {name, trade}}, sets, pair, other: {n, text, trade}}. page: the rows of the skill's own gear table
function rows(page, k) {
  const two = k.sets.length > 1, at = k.other ? 1 - k.other.n : 0, out = [];
  for (const g of page) {
    const h = k.holds[g.slot];
    let r = h ? { slot: g.slot, label: g.label, text: h.name, card: h.name, trade: h.trade } : g.slot === 'ring2' && k.holds.ring1 ? Object.assign({}, g, { apart: true }) : g;
    if (g.slot === 'weapon' && two) r = Object.assign({}, r, { label: B.set(at + 1) });
    out.push(r);
    if (g.slot === 'weapon' && !page.some(x => x.slot === 'offhand')) {
      const o = k.holds.offhand;
      if (o) out.push({ slot: 'offhand', label: B.secondSlot, text: o.name, card: o.name, trade: o.trade });
      else if (k.pair) out.push({ slot: 'offhand', label: B.secondSlot, text: B.sameAgain });
      else if (WORD[k.sets[at].off]) out.push({ slot: 'offhand', label: B.secondSlot, text: cap(`a ${word(k.sets[at].off)}`) });
    }
  }
  // a worn unique whose slot the skill's own table has no row for still gets its row
  const LABEL = { body: 'Body armour', helmet: 'Helmet', gloves: 'Gloves', boots: 'Boots', belt: 'Belt', amulet: 'Amulet', ring1: 'Ring', ring2: 'Ring' };
  for (const [slot, h] of Object.entries(k.holds)) if (LABEL[slot] && !out.some(r => r.slot === slot)) out.push({ slot, label: LABEL[slot], text: h.name, card: h.name, trade: h.trade });
  if (k.other) out.push({ slot: 'otherset', label: B.set(k.other.n + 1), text: k.other.text, trade: k.other.trade });
  return out;
}
module.exports = { hold, rows, word };
