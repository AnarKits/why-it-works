/*
  tags.js: the tags the home page's two lists are browsed by, and the rows they stand in.

  A skill's tags are its class, what you hold, and the game's own, as data/names.json holds them in "sub". A unique item's are
  its slot. What an item's lines speak of is not a tag here: "Mentions" leads to the page of each term. One tag is ours: the item raised
  a skill we have worked out by a tenth or more (data/uniques-tried.json).
*/
'use strict';

const SKILL_ROWS = [
  ['Damage', ['Fire', 'Cold', 'Lightning', 'Physical', 'Chaos']],
  ['Kind', ['Attack', 'Spell', 'Minion', 'Companion', 'Warcry', 'Buff', 'Aura', 'Herald', 'Curse', 'Mark', 'Totem', 'Trap', 'Grenade', 'Shapeshift', 'Travel', 'Meta']],
  ['How it hits', ['Area', 'Projectile', 'Melee', 'Strike', 'Slam', 'Nova', 'Channelling', 'Chaining']],
];
// a support gem's tags are the game's own
const SUPPORT_ROWS = [
  ['Damage', ['Fire', 'Cold', 'Lightning', 'Physical', 'Chaos']],
  ['What it supports', ['Attack', 'Spell', 'Minion', 'Warcry', 'Totem', 'Curse', 'Mark', 'Trap', 'Grenade', 'Persistent', 'Buff', 'Trigger']],
  ['How it hits', ['Area', 'Projectile', 'Melee', 'Strike', 'Slam', 'Channelling', 'Chaining']],
];
const ITEM_ROWS = [
  ['Worn', ['Helmet', 'Body Armour', 'Gloves', 'Boots', 'Belt', 'Ring', 'Amulet']],
  ['Weapon', ['Bow', 'Crossbow', 'Spear', 'Quarterstaff', 'Staff', 'Wand', 'Sceptre', 'Dagger', 'Talisman', 'One Hand Mace', 'Two Hand Mace', 'One Hand Sword', 'Two Hand Sword']],
  ['Off hand', ['Quiver', 'Focus', 'Buckler', 'Crest Shield', 'Tower Shield', 'Targe']],
  ['Other', ['Jewel', 'Charm', 'Flask']],
];
// words an item's lines may hold: each is a link to every name that carries it (site/templates/terms.js)
const MENTIONS = ['Fire', 'Cold', 'Lightning', 'Physical', 'Chaos', 'Attack', 'Spell', 'Minion', 'Critical', 'Life', 'Mana', 'Energy Shield', 'Movement Speed'];
const RAISES = 'Raises a skill we’ve worked out';
const CLASS = 'class ', HOLDS = 'holds '; // the class our tree for the skill starts from, and what our build of it holds

function tagsOf(n, best) {
  if (n.kind === 'Skill') return (n.cls ? [CLASS + n.cls] : []).concat(n.holds ? [HOLDS + n.holds] : [], n.sub ? n.sub.split(', ') : []);
  if (n.kind === 'Support gem') return n.sub ? n.sub.split(', ') : [];
  return (best ? [RAISES] : []).concat(n.slot ? [n.slot] : []);
}

// The rows of tags for a list: [{label, more, one, tags: [{key, label, n}]}]. Only tags some name has.
// A tag no row names goes under "Other", so none is ever lost.
function rowsFor(names, items, supports) {
  if (supports) {
    const c = new Map(); names.forEach(n => n.tags.forEach(t => c.set(t, (c.get(t) || 0) + 1)));
    const rest = new Set(c.keys()), take = keys => keys.filter(k => c.has(k)).map(k => { rest.delete(k); return { key: k, label: k, n: c.get(k) }; });
    const out = SUPPORT_ROWS.map(([label, keys]) => ({ label, one: '', tags: take(keys) }));
    if (rest.size) out.push({ label: 'Other', more: true, one: '', tags: take([...rest].sort()) });
    return out.filter(r => r.tags.length);
  }
  const count = new Map();
  names.forEach(n => n.tags.forEach(t => count.set(t, (count.get(t) || 0) + 1)));
  const left = new Set(count.keys());
  const pick = keys => keys.filter(k => count.has(k)).map(k => { left.delete(k); return { key: k, label: [CLASS, HOLDS].reduce((s, p) => s.replace(p, ''), k), n: count.get(k) }; });
  const rows = (items ? ITEM_ROWS : SKILL_ROWS).map(([label, keys]) => ({ label, one: items ? 'slot' : '', more: !items, tags: pick(keys) }));
  if (!items) rows.unshift(...[['Class', CLASS], ['What you hold', HOLDS]].map(([label, p]) => ({ label, one: p.trim(), tags: pick([...count.keys()].filter(k => k.startsWith(p)).sort()) })));
  if (items) rows.unshift({ label: 'Tried', tags: pick([RAISES]) });
  const rest = [...left].sort();
  if (rest.length) rows.push({ label: 'Other', more: true, one: items ? 'slot' : '', tags: pick(rest) });
  return rows.filter(r => r.tags.length);
}

module.exports = { tagsOf, rowsFor, MENTIONS };
