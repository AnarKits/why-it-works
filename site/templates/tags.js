/*
  tags.js: the tags the home page's two lists are browsed by, and the rows they stand in.

  A skill's tags are the game's own, as data/names.json holds them in "sub". A unique item's are
  its slot, and which of a short list of the game's terms its own lines name: those tags are on a
  name only because the game's data or the game's wording says so. One tag is ours: the item raised
  a skill we have worked out by a tenth or more (data/uniques-tried.json).
*/
'use strict';

const SKILL_ROWS = [
  ['Damage', ['Fire', 'Cold', 'Lightning', 'Physical', 'Chaos']],
  ['Kind', ['Attack', 'Spell', 'Minion', 'Companion', 'Warcry', 'Buff', 'Aura', 'Herald', 'Curse', 'Mark', 'Totem', 'Trap', 'Grenade', 'Shapeshift', 'Travel', 'Meta']],
  ['How it hits', ['Area', 'Projectile', 'Melee', 'Strike', 'Slam', 'Nova', 'Channelling', 'Chaining']],
];
const ITEM_ROWS = [
  ['Worn', ['Helmet', 'Body Armour', 'Gloves', 'Boots', 'Belt', 'Ring', 'Amulet']],
  ['Weapon', ['Bow', 'Crossbow', 'Spear', 'Quarterstaff', 'Staff', 'Wand', 'Sceptre', 'Dagger', 'Talisman', 'One Hand Mace', 'Two Hand Mace', 'One Hand Sword', 'Two Hand Sword']],
  ['Off hand', ['Quiver', 'Focus', 'Buckler', 'Crest Shield', 'Tower Shield', 'Targe']],
  ['Other', ['Jewel', 'Charm', 'Flask']],
];
// the tag, and the game's word or words that put it on an item
const MENTIONS = [
  ['Fire', /\bFire\b/], ['Cold', /\bCold\b/], ['Lightning', /\bLightning\b/], ['Physical', /\bPhysical\b/], ['Chaos', /\bChaos\b/],
  ['Attack', /\bAttacks?\b/], ['Spell', /\bSpells?\b/], ['Minion', /\bMinions?\b/], ['Critical', /\bCritical(ly)?\b/],
  ['Life', /\bLife\b/], ['Mana', /\bMana\b/], ['Energy Shield', /\bEnergy Shield\b/], ['Movement Speed', /\bMovement Speed\b/],
];
const RAISES = 'Raises a skill we’ve worked out';
const SAYS = 'says '; // keeps "Fire", the word on an item, apart from any slot

function tagsOf(n, card, best) {
  if (n.kind === 'Skill') return n.sub ? n.sub.split(', ') : [];
  const text = ((card && card.lines) || []).join('\n');
  return (best ? [RAISES] : []).concat(n.slot ? [n.slot] : [],MENTIONS.filter(m => m[1].test(text)).map(m => SAYS + m[0]));
}

// The rows of tags for a list: [{label, more, one, tags: [{key, label, n}]}]. Only tags some name has.
// A tag no row names goes under "More tags", so none is ever lost.
function rowsFor(names, items) {
  const count = new Map();
  names.forEach(n => n.tags.forEach(t => count.set(t, (count.get(t) || 0) + 1)));
  const left = new Set(count.keys());
  const pick = keys => keys.filter(k => count.has(k)).map(k => { left.delete(k); return { key: k, label: k.replace(SAYS, ''), n: count.get(k) }; });
  const rows = (items ? ITEM_ROWS : SKILL_ROWS).map(([label, keys]) => ({ label, one: items, tags: pick(keys) }));
  if (items) rows.unshift({ label: 'Tried', tags: pick([RAISES]) });
  if (items) rows.push({ label: 'Mentions', tags: pick(MENTIONS.map(m => SAYS + m[0])) });
  const rest = [...left].sort();
  if (rest.length) rows.push({ label: 'More tags', more: true, one: items, tags: pick(rest) });
  return rows.filter(r => r.tags.length);
}

module.exports = { tagsOf, rowsFor };
