/*
  kit.js: is what a build holds, wears and presses something the game allows?

  A build's kit (content/builds/kits/<build>.json) is the one list of its weapon sets, its named uniques by slot,
  its support gems and what its skills need. The page is written from it and the sums wear it, so the two cannot disagree.
  check() holds a kit to the game's own rules, which tools/game-rules.lua reads out of Path of Building into data/game-rules.json:

    hands       a weapon set is one the game lets you hold (Path of Building, Classes/ItemsTab.lua, "Weapon 2")
    slot        one thing in each slot, and each thing in a slot of its kind
    weapon      every skill has a weapon set that meets the gem's own "Requires" line
    support     each support fits its skill (Path of Building's rule, copied and tested against its answers), one of a
                Category to a skill, one copy to a skill, a Lineage support once in the build
    name        every name is the game's
    class       the ascendancy is one of the build's class
    ascendancy  the passives are this ascendancy's and fit in eight points with the passives on the way to them
    level       nothing is worn or pressed before the level it asks for
    fuel        a skill that spends something (a Frenzy Charge, a Parried enemy, a Corpse) says where it comes from
    spirit      what lasting skills keep of Spirit is counted, and anything past the build's own Spirit says where it comes from
    text, loop  what the page says is worn or pressed is in the kit

  Nothing here is a fact typed from memory: where the game's data does not settle a thing, the rule is not made.
*/
'use strict';
const fs = require('fs');
const path = require('path');

const SLOTS = { Helmet: 'Helmet', 'Body Armour': 'Body Armour', Gloves: 'Gloves', Boots: 'Boots', Belt: 'Belt', Amulet: 'Amulet', 'Ring 1': 'Ring', 'Ring 2': 'Ring', Jewel: 'Jewel' };
const SHIELDS = ['Buckler', 'Targe', 'Crest Shield', 'Tower Shield'];
const OFF_ONLY = ['Quiver', 'Focus', ...SHIELDS];
// "Martial Weapons can be used to Attack. Axes, Bows, Claws, Crossbows, Daggers, Flails, Maces, Quarterstaves, Spears, Swords, Talismans and Traps" (the game's glossary)
const MARTIAL = ['One Hand Axe', 'Two Hand Axe', 'Bow', 'Claw', 'Crossbow', 'Dagger', 'Flail', 'One Hand Mace', 'Two Hand Mace', 'Quarterstaff', 'Spear', 'One Hand Sword', 'Two Hand Sword', 'Talisman', 'Trap'];
const SWORDS = ['One Hand Sword', 'Two Hand Sword'];
// what a skill spends, by the mark the game's data puts on it, and the word its source has to carry
const FUEL = { SkillConsumesFrenzyChargesOnUse: 'frenzy charge', SkillConsumesEnduranceChargesOnUse: 'endurance charge', SkillConsumesPowerChargesOnUse: 'power charge', SkillConsumesParried: 'parr',
  ConsumesFullyBrokenArmour: 'armour', TargetsDestructibleCorpses: 'corpse', TargetsDestructibleRareCorpses: 'corpse', ConsumesInfusion: 'infusion', ConsumesRage: 'rage',
  SkillConsumesFreeze: 'fr', SkillConsumesIgnite: 'ignit', SkillConsumesShock: 'shock', SkillConsumesBleeding: 'bleed' };
const CAMPAIGN_SPIRIT = 60; // the site's own count, as tools/sums/level.lua has it

/** What a name in a weapon set is: a kind of weapon, shield, quiver or focus, or a unique of one of those kinds. */
function thing(name, R) {
  if (name == null) return null;
  const u = R.uniques[name];
  if (u) return { name, type: u.t, unique: true, base: R.bases[u.b] || {}, level: u.q[0] };
  if (R.weapons[name] || OFF_ONLY.includes(name) || name === 'Sceptre') return { name, type: name, base: baseOf(name, R) };
  return undefined;
}
// the tags every base of a type shares (a sword is a sword whichever one it is)
function baseOf(type, R) {
  const all = Object.values(R.bases).filter(b => b.t === type);
  return { t: type, h: all.every(b => b.h === 2) ? 2 : all.every(b => b.h === 1) ? 1 : undefined, k: (all[0] || {}).k, one: all.length > 0 && all.every(b => b.one) || undefined };
}
const kindOf = t => /Sword/.test(t.type) ? 'sword' : /Axe/.test(t.type) ? 'axe' : /Mace/.test(t.type) ? 'mace' : null;
const isWeapon = (t, R) => !!R.weapons[t.type] || t.type === 'Sceptre';
const oneHanded = (t, R) => t.type === 'Sceptre' || (R.weapons[t.type] || {}).one === true;

/** null when the game lets these two be held together, else the reason it does not. Path of Building: ItemsTab.lua, IsItemValidForSlot. */
function hands(main, off, flags, R) {
  const a = thing(main, R), b = thing(off, R), has = f => (flags || []).includes(f);
  if (a === undefined) return `"${main}" is not a kind of weapon or a unique the game has`;
  if (b === undefined) return `"${off}" is not a kind of weapon, shield, quiver or focus, or a unique the game has`;
  if (!a) return 'the first slot is empty';
  if (!isWeapon(a, R)) return `a ${a.type} cannot go in the first slot: it holds a weapon`;
  if (!b) return null;
  if (a.type === 'Bow') return b.type === 'Quiver' || has('Arcane Archery') && b.type === 'Wand' ? null : `a Bow takes only a Quiver beside it, not a ${b.type}`;
  if (a.type === 'Talisman' && has('Lord of the Wilds')) return b.type === 'Sceptre' && !b.unique ? null : `a Talisman takes only a plain Sceptre beside it, with Lord of the Wilds`;
  if (a.type === 'Staff' && has('Instruments of Power')) return b.type === 'Focus' ? null : `a Staff takes only a Focus beside it, with Instruments of Power`;
  const giant = has("Giant's Blood"), heavy = t => ['sword', 'axe', 'mace'].includes(kindOf(t));
  if (!(oneHanded(a, R) || giant && heavy(a))) return `a ${a.type} takes both hands${heavy(a) ? " (unless the build has Giant's Blood)" : ''}`;
  if ([...SHIELDS, 'Focus', 'Sceptre'].includes(b.type)) return null;
  if (isWeapon(b, R) && oneHanded(b, R) && b.type !== 'Wand') return a.type === 'Wand' || a.type === 'Sceptre' ? `a ${a.type} cannot be paired with a second weapon` : b.type === 'Spear' ? 'a Spear cannot go in the second slot' : null;
  if (giant && heavy(b)) return null;
  return `a ${b.type} cannot go beside a ${a.type}${heavy(b) ? " (unless the build has Giant's Blood)" : ''}`;
}

/** Does this weapon set meet a gem's "Requires" line (data/game-rules.json: gems[name].weapon)? No line, no demand. */
function wields(req, set, R) {
  if (!req) return true;
  const a = thing(set.main, R), b = thing(set.off, R), dual = k => a && b && k(a) && k(b);
  const one = word => {
    word = word.trim();
    if (word === 'Dual Swords') return dual(t => SWORDS.includes(t.type));
    if (word === 'Dual Daggers') return dual(t => t.type === 'Dagger');
    if (word === 'Dagger & Parrying Shield') return !!a && !!b && a.type === 'Dagger' && ['Buckler', 'Targe'].includes(b.type);
    if (word === 'Armoured Shield') return !!b && SHIELDS.includes(b.type) && b.type !== 'Buckler';
    if (word === 'Any Shield') return !!b && SHIELDS.includes(b.type);
    if (word === 'Buckler' || word === 'Targe') return !!b && b.type === word;
    if (word === 'Unarmed') return !a;
    const any = /^Any (non-Talisman )?(Melee )?Martial Weapon( or Unarmed)?$/.exec(word);
    if (any) return !a ? !!any[3] : MARTIAL.includes(a.type) && !(any[1] && a.type === 'Talisman') && !(any[2] && !(R.weapons[a.type] || {}).melee);
    return !!a && a.type === word;
  };
  return req.split(',').some(one);
}

const support = (name, R) => { const g = R.gems[name + ' (support)'] || R.gems[name]; return g && g.sup ? g : null; };
const skill = (name, R) => { const g = R.gems[name]; return g && !g.sup ? g : null; };

// Path of Building's calcLib.doesTypeExpressionMatch: a list read left to right, OR, AND and NOT acting on what came before
function matches(expr, types, minion) {
  const stack = [];
  for (const t of expr) {
    if (t === 'OR') { const o = stack.pop(); stack[stack.length - 1] = stack[stack.length - 1] || o; }
    else if (t === 'AND') { const o = stack.pop(); stack[stack.length - 1] = stack[stack.length - 1] && o; }
    else if (t === 'NOT') stack[stack.length - 1] = !stack[stack.length - 1];
    else stack.push(types.has(t) || !!minion && minion.has(t));
  }
  return stack.some(Boolean);
}
/** Path of Building's calcLib.canGrantedEffectSupportActiveSkill, for a gem as it comes (no other support changing what it is). */
function fits(supportName, skillName, R) {
  const s = support(supportName, R), k = skill(skillName, R);
  if (!s || !k) return false;
  // a skill can have several parts (a trap is thrown, then its blast hits): Path of Building asks each part in turn, and the gem goes in if one says yes
  return [k, ...(k.also || [])].some(part => {
    if (part.noSupport) return false;
    const types = new Set(part.skillTypes || []), minion = !s.ignoreMinion && part.minionTypes ? new Set(part.minionTypes) : null;
    if (s.exc && matches(s.exc, types)) return false;
    return !s.req || matches(s.req, types, minion);
  });
}

/** The points a list of ascendancy passives costs with the passives on the way to them, and which of those were not named. */
function ascendancy(asc, names, R) {
  const A = R.ascendancies[asc]; if (!A) return { unknown: names.slice(), points: 0, also: [] };
  const N = A.nodes, start = String(A.start), taken = new Set([start]), unknown = [];
  for (const name of names) {
    const targets = Object.keys(N).filter(i => N[i].n === name);
    if (!targets.length) { unknown.push(name); continue; }
    const dist = new Map([...taken].map(i => [i, 0])), prev = new Map(), queue = [...taken];
    while (queue.length) { // the trees are small: plain relaxing until nothing changes
      const u = queue.shift();
      for (const v of N[u].l.map(String)) { const d = dist.get(u) + N[v].c; if (d < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, d); prev.set(v, u); queue.push(v); } }
    }
    let t = targets.filter(i => dist.has(i)).sort((x, y) => dist.get(x) - dist.get(y))[0];
    if (!t) { unknown.push(name); continue; }
    while (!taken.has(t)) { taken.add(t); t = prev.get(t); }
  }
  const got = [...taken].filter(i => i !== start);
  return { unknown, points: got.reduce((a, i) => a + N[i].c, 0), also: got.filter(i => N[i].t === 'Notable' && !names.includes(N[i].n)).map(i => N[i].n).sort() };
}

/** The name a passive has for another class: the same place on the tree, which some classes have under another name and wording (data/game-rules.json: switch). */
function passiveFor(name, from, to, R) {
  const nameFor = (v, cls) => (v.by[cls] || v).n;
  const v = Object.values(R.switch || {}).find(v => nameFor(v, from) === name);
  return v ? nameFor(v, to) : name;
}
/** null when a class has a passive of this name, else the class that does and what this class calls the same passive. */
function otherClass(name, cls, R) {
  const all = Object.values(R.switch || {});
  if (all.some(v => (v.by[cls] || v).n === name)) return null; // this class has one of this name
  for (const v of all) for (const [c, o] of Object.entries(v.by)) if (o.n === name) return { cls: c, here: (v.by[cls] || v).n };
  for (const v of all) if (v.n === name && v.by[cls]) return { cls: 'every other class', here: v.by[cls].n };
  return null;
}

/** The first character level a skill can be had at: its Tier is the lowest level its gem comes at (see docs/sources in the build notes). */
function unlock(name, R) { const g = R.gems[name]; return g && g.tier > 0 ? Math.max(1, R.gemLevel[g.tier - 1] || 1) : 1; }
/** The gem level a character of this level can use: the highest one whose own level is not above it. */
const gemLevelAt = (level, R) => R.gemLevel.reduce((best, need, i) => need <= level ? i + 1 : best, 1);
/** Path of Building's calcLib.getGemStatRequirement ("In-game formula"): what a gem asks of an attribute at the character level its gem level asks. */
function gemAsk(charLevel, share) { if (!share) return 0; const r = Math.round((5 + (charLevel - 3) * 1.7) * Math.pow(share / 100, 0.9)) + 4; return r < 8 ? 0 : r; }

function spirit(kit, R) {
  const rows = (kit.spirit || []).map(n => ({ name: n, spirit: (R.gems[n] || {}).spirit || 0 }));
  return { rows, asked: rows.reduce((a, r) => a + r.spirit, 0) };
}

/** Everything read once: the rules, the game's own wording by name, and the names of every unique. */
function context(root) {
  const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
  const R = read('data/game-rules.json'), words = new Map(), kinds = new Map();
  for (const p of read('concept/lists/pieces.json')) {
    if (!p.name) continue;
    words.set(p.name, (words.get(p.name) || '') + ' ' + (p.lines || []).join(' / '));
    kinds.set(p.name, (kinds.get(p.name) || new Set()).add(p.kind));
  }
  const grants = t => [...new Set(Object.values(R.bases).filter(b => b.t === t && b.grants).map(b => 'Grants Skill: ' + b.grants))].join(' / ');
  return { R, kinds, text: name => (words.get(name) || '') + (R.weapons[name] || OFF_ONLY.includes(name) || name === 'Sceptre' ? ' ' + grants(name) : ''),
    uniqueNames: Object.keys(R.uniques).sort((a, b) => b.length - a.length) };
}

const heldOf = kit => (kit.sets || []).flatMap(s => [s.main, s.off, ...(s.alt || []).flatMap(h => [h.main, h.off])]).filter(Boolean);
const wornOf = kit => (kit.wear || []).map(w => w.item);
/** Every skill the build presses or keeps on: its listed skills, the kit's extra ones, and the lasting ones. */
const skillsOf = (kit, build) => [...new Set([...(build.parts || []).map(p => p.name), ...(kit.also || []), ...(kit.spirit || [])])];
/** Skills that come with what is held or worn ("Grants Skill: Parry"), which the build may press without a gem. */
function granted(kit, ctx, build) {
  const out = new Set();
  for (const n of [...heldOf(kit), ...wornOf(kit), ...((build || {}).nodes || []).map(x => x.name)]) for (const m of ctx.text(n).matchAll(/Grants Skill: (?:Level \([\d-]+\) |Level \d+ )?([^/]+?)(?= \/|$)/g)) out.add(m[1].trim());
  return out;
}

/** What the kit asks of Strength, Dexterity and Intelligence at its level: the most any one thing asks, and five for each support added up. */
function asks(kit, { build }, ctx) {
  const R = ctx.R, rows = [], lose = [], sup = { str: 0, dex: 0, int: 0 }, gl = gemLevelAt(kit.level, R), at = R.gemLevel[gl - 1];
  for (const n of [...heldOf(kit), ...wornOf(kit)]) {
    const u = R.uniques[n]; if (!u) continue;
    // Giant's Blood: "Triple Attribute requirements of Martial Weapons" (Path of Building counts it the same way: GlobalWeaponAttributeRequirements)
    const x = (kit.flags || []).includes("Giant's Blood") && MARTIAL.includes(u.t) ? 3 : 1;
    rows.push({ name: n, level: u.q[0], str: u.q[1] * x, dex: u.q[2] * x, int: u.q[3] * x });
    for (const m of ctx.text(n).matchAll(/(?:^|\/ )-\(?(\d+)(?:-(\d+))?\)? to (Strength|Dexterity|Intelligence)/g)) lose.push({ name: n, attr: m[3].slice(0, 3).toLowerCase(), by: Math.max(+m[1], +(m[2] || 0)) });
  }
  for (const n of skillsOf(kit, build)) { const g = skill(n, R); if (g) rows.push({ name: n, gem: gl, str: gemAsk(at, g.attr[0]), dex: gemAsk(at, g.attr[1]), int: gemAsk(at, g.attr[2]) }); }
  for (const list of Object.values(kit.gems || {})) for (const n of list) { const g = support(n, R); if (g) { if (g.attr[0]) sup.str += 5; if (g.attr[1]) sup.dex += 5; if (g.attr[2]) sup.int += 5; } }
  const most = k => Math.max(sup[k], ...rows.map(r => r[k] || 0), 0);
  return { rows, lose, supports: sup, str: most('str'), dex: most('dex'), int: most('int') };
}

/** Every rule this kit breaks, as [{rule, msg}]; an empty list when it breaks none. */
function check(kit, { build, play }, ctx) {
  const R = ctx.R, out = [], bad = (rule, msg) => out.push({ rule, msg });
  const flags = kit.flags || [], sets = kit.sets || [], skills = skillsOf(kit, build), free = granted(kit, ctx, build);

  // name
  for (const n of skills) if (!skill(n, R)) bad('name', `"${n}" is not a skill the game has`);
  for (const [k, list] of Object.entries(kit.gems || {})) for (const n of list) if (!support(n, R)) bad('name', `"${n}" (on ${k}) is not a support gem the game has`);
  for (const w of kit.wear || []) if (!R.uniques[w.item]) bad('name', `"${w.item}" is not a unique the game has`);
  for (const s of sets) for (const n of [s.main, s.off]) if (n != null && thing(n, R) === undefined) bad('name', `"${n}" is not a kind of weapon or a unique the game has`);
  for (const o of kit.optional || []) if (!R.uniques[o.item]) bad('name', `"${o.item}" is not a unique the game has`);
  for (const o of kit.others || []) for (const w of o.wear || []) if (!R.uniques[w.item]) bad('name', `"${w.item}" (${o.who}) is not a unique the game has`);

  // hands
  if (!sets.length) bad('hands', 'the kit has no weapon set');
  if (sets.length > 2) bad('hands', 'the game has two weapon sets');
  const keystones = [...(build.keystones || []), ...(play.keystones || [])];
  for (const f of flags) if (!keystones.includes(f) && !(build.nodes || []).some(n => n.name === f)) bad('hands', `"${f}" changes what may be held, and the build does not take it`);
  sets.forEach((s, i) => { for (const h of [s, ...(s.alt || [])]) { const why = !h.main && Object.keys(kit.gems || {}).length && (s.skills || Object.keys(kit.gems)).every(n => (skill(n, R) || {}).weapon === 'Unarmed') /* empty hands, because all of them ask for that */ || thing(h.main, R) === undefined || thing(h.off, R) === undefined ? null : hands(h.main, h.off, flags, R); if (why) bad('hands', `Weapon Set ${i + 1}: ${why}`); } });

  // slot
  for (const [who, wear] of [['', kit.wear || []], ...(kit.others || []).map(o => [o.who + ': ', o.wear || []])]) {
    const seen = new Set();
    for (const w of wear) {
      const u = R.uniques[w.item];
      if (!SLOTS[w.slot]) bad('slot', `${who}"${w.slot}" is not a slot (a weapon goes in a weapon set)`);
      else if (seen.has(w.slot)) bad('slot', `${who}two things in ${w.slot}`);
      else if (u && u.t !== SLOTS[w.slot]) bad('slot', `${who}${w.item} is a ${u.t}, not something for ${w.slot}`);
      seen.add(w.slot);
    }
  }

  // weapon
  for (const n of skills) {
    const g = skill(n, R); if (!g || !g.weapon) continue;
    const listed = sets.filter(s => (s.skills || []).includes(n)), where = listed.length ? listed : sets.filter(s => !s.skills);
    if (where.some(s => (s.alt || []).some(h => !wields(g.weapon, h, R)))) bad('weapon', `${n} asks for "${g.weapon}", which the other way to hold its weapon set does not give`);
    if (listed.some(s => !wields(g.weapon, s, R))) bad('weapon', `${n} asks for "${g.weapon}", which the weapon set it is listed under does not give`);
    else if (!where.some(s => wields(g.weapon, s, R))) bad('weapon', `${n} asks for "${g.weapon}", and no weapon set of the build ${listed.length || !sets.some(s => wields(g.weapon, s, R)) ? 'gives it' : 'lists it'}`);
  }
  for (const s of sets) for (const n of s.skills || []) if (!skills.includes(n) && !free.has(n)) bad('weapon', `Weapon Set lists ${n}, which is not a skill of the build`);

  // support, gems
  const lineage = new Map();
  for (const [k, list] of Object.entries(kit.gems || {})) {
    if (!skills.includes(k)) { bad('gems', `supports are listed for ${k}, which is not a skill of the build`); continue; }
    const fam = new Set(), same = new Set();
    for (const n of list) {
      const g = support(n, R); if (!g) continue;
      if (skill(k, R) && !fits(n, k, R)) bad('support', `${n} cannot support ${k}`);
      if (same.has(n)) bad('support', `${n} is on ${k} twice`); same.add(n);
      if (g.family) { if (fam.has(g.family)) bad('support', `${k} has two supports of the "${g.family}" kind`); fam.add(g.family); }
      if (g.lineage) { if (lineage.has(n) && lineage.get(n) !== k) bad('support', `${n} is a Lineage support: one copy in the build`); lineage.set(n, k); }
    }
  }

  // class, ascendancy
  const named = (build.nodes || []).map(n => n.name), later = kit.later || [];
  if (R.ascendancies[build.asc]) {
    if (R.ascendancies[build.asc].cls !== build.cls) bad('class', `the ${build.asc} is an ascendancy of the ${R.ascendancies[build.asc].cls}, and the build is a ${build.cls}`);
    for (const n of later) if (!named.includes(n)) bad('ascendancy', `"${n}" is set aside for later, and the build does not list it`);
    const a = ascendancy(build.asc, named.filter(n => !later.includes(n)), R);
    for (const n of a.unknown) bad('ascendancy', `"${n}" is not a passive of the ${build.asc}`);
    if (a.points > 8) bad('ascendancy', `the ascendancy passives cost ${a.points} points with the ones on the way to them, and a character has 8`);
  } else bad('name', `"${build.asc}" is not an ascendancy the game has`);

  // level
  const arrive = kit.arrive || {}, when = n => arrive[n] || kit.level;
  for (const n of [...heldOf(kit), ...wornOf(kit)]) { const u = R.uniques[n]; if (u && u.q[0] > when(n)) bad('level', `${n} asks for level ${u.q[0]}, and the kit has it at level ${when(n)}`); }
  for (const n of skills) if (unlock(n, R) > when(n)) bad('level', `${n} is a Tier ${R.gems[n].tier} skill, first had at level ${unlock(n, R)}, and the kit has it at level ${when(n)}`);
  for (const [n, lv] of Object.entries(arrive)) {
    if (![...heldOf(kit), ...wornOf(kit), ...skills].includes(n)) bad('level', `"${n}" is given a level to join at, and it is not a thing of the kit`);
    else if (!(lv > kit.level)) bad('level', `${n} is said to join at level ${lv}, which is not later than the kit's own level ${kit.level}`);
  }

  // fuel
  const sources = new Set([...skills, ...free, ...heldOf(kit), ...wornOf(kit), ...named, ...flags, ...keystones, ...(kit.passives || []), ...Object.values(kit.gems || {}).flat()]);
  for (const n of skills) for (const t of (skill(n, R) || {}).skillTypes || []) {
    const word = FUEL[t]; if (!word) continue;
    const e = (kit.needs || []).find(x => x.by === n && x.need.toLowerCase().includes(word));
    if (!e) bad('fuel', `${n} spends or needs something ("${t}" in the game's data), and the kit does not say where it comes from`);
  }
  for (const e of kit.needs || []) {
    if (!skills.includes(e.by) && !free.has(e.by)) { bad('fuel', `a need is given for ${e.by}, which is not a skill of the build`); continue; }
    if (e.skip) continue;
    const word = (e.word || Object.values(FUEL).find(w => e.need.toLowerCase().includes(w)) || e.need).toLowerCase();
    for (const from of [].concat(e.from || [])) {
      if (from === 'slain enemies' && word === 'corpse') { if ((play.loop && play.loop.boss || []).includes(e.by) && !e.boss) bad('fuel', `${e.by} is in the boss's loop, and a lone boss leaves no Corpse`); continue; }
      if (from === e.by) bad('fuel', `${e.by} cannot be its own source of ${e.need}`);
      else if (!sources.has(from)) bad('fuel', `${e.need} for ${e.by} is said to come from ${from}, which the build does not have`);
      else if (!ctx.text(from).toLowerCase().includes(word)) bad('fuel', `${e.need} for ${e.by} is said to come from ${from}, and the game's wording of ${from} does not mention it`);
    }
    if (!e.from || !e.from.length) bad('fuel', `${e.need} for ${e.by} has no source`);
  }

  // spirit
  for (const n of skills) if ((skill(n, R) || {}).spirit && !(kit.spirit || []).includes(n)) bad('spirit', `${n} keeps ${R.gems[n].spirit} Spirit and is left out of the kit's count`);
  const own = CAMPAIGN_SPIRIT + Math.max(0, ...sets.map(s => [s.main, s.off].map(n => thing(n, R)).filter(t => t && t.type === 'Sceptre').length ? 100 : 0));
  if (spirit(kit, R).asked > own && !kit.spiritFrom) bad('spirit', `the lasting skills keep ${spirit(kit, R).asked} Spirit, the build has ${own} of its own, and the kit does not say where the rest comes from`);

  // text, loop
  const inKit = new Set([...heldOf(kit), ...wornOf(kit), ...(kit.optional || []).map(o => o.item), ...(kit.others || []).flatMap(o => (o.wear || []).map(w => w.item))]);
  for (const n of play.items || []) if (!inKit.has(n)) bad('text', `the page names ${n}, and the kit neither wears it nor sets it aside as a choice`);
  const prose = JSON.stringify([build.lead, build.uniques, build.caution, build.missing, build.second, build.stepsNote, (build.parts || []).map(p => p.text), (build.nodes || []).map(n => n.text), play.swaps, play.best, play.worst, play.scales, play.lives, play.cost, play.check]);
  for (const n of ctx.uniqueNames) if (n.length > 4 && !inKit.has(n) && new RegExp('(^|[^A-Za-z])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z]|$)').test(prose) && !ctx.kinds.get(n).has('skill') && !ctx.kinds.get(n).has('passive_notable'))
    bad('text', `the page's words name ${n}, and the kit neither wears it nor sets it aside as a choice`);
  if (build.weapon != null || build.sets != null) bad('text', 'the weapon line is typed by hand: it is written from the kit');
  for (const which of ['on', 'pack', 'boss']) for (const n of (play.loop || {})[which] || []) if (!skills.includes(n) && !free.has(n)) bad('loop', `the ${which === 'on' ? 'kept-on list' : which + ' loop'} presses ${n}, which is not a skill of the build`);
  return out;
}

/** The weapon set a skill is used with: the one it is listed under, else the first whose weapon it can use. */
function setFor(name, kit, R) {
  const sets = kit.sets || [], g = skill(name, R);
  return sets.find(s => (s.skills || []).includes(name)) || sets.find(s => !s.skills && (!g || wields(g.weapon, s, R))) || sets[0] || {};
}

/** Where the job behind a build's figures (tools/sums/builds/<build>.json, or its lead skill's own job) wears something other than the kit says. */
function sameAsSums(kit, job, { build, main }, ctx) {
  const R = ctx.R, out = [], set = setFor(main, kit, R), arrive = kit.arrive || {};
  if (job.skill !== main) out.push(`the sums are for ${job.skill}, and the build's main skill is ${main}`);
  if (job.class !== build.cls) out.push(`the sums are for a ${job.class}, and the build is a ${build.cls}`);
  const want = (kit.gems || {})[main] || [], got = (job.steps || []).filter(s => s.kind === 'support' && !s.optional).map(s => s.name);
  for (const n of want) if (!got.includes(n)) out.push(`${n} is on the page and not in the sums`);
  for (const n of got) if (!want.includes(n)) out.push(`${n} is in the sums and not on the page`);
  for (const st of job.steps || []) { const o = st.kind === 'passive' && otherClass(st.name, job.class, R); if (o) out.push(`the sums take ${st.name}, which is the name ${o.cls === 'every other class' ? o.cls + ' has' : 'a ' + o.cls + ' has'} for that passive: a ${job.class} has it as ${o.here}`); }
  for (const [lv, L] of Object.entries(job.levels || {})) {
    const has = {};
    for (const [slot, raw] of [...Object.entries(L.start || {}), ...Object.entries(L.items || {})]) {
      const [rarity, name, base] = raw.split('\n');
      has[slot] = /UNIQUE/.test(rarity) ? { unique: name } : { type: (R.bases[base] || R.bases[name] || {}).t };
    }
    // the weapons in hand: the same unique, or the same kind where the kit asks for a kind
    for (const [slot, n] of [['Weapon 1', set.main], ['Weapon 2', set.off]]) {
      const t = thing(n, R), h = has[slot], early = t && t.unique && (arrive[n] || t.level) > +lv;
      if (!t && h) out.push(`level ${lv}: the sums hold a ${h.unique || h.type} in ${slot}, where the page has nothing`);
      else if (t && !h) { if (isWeapon(t, R) || slot === 'Weapon 1') out.push(`level ${lv}: the page holds ${n} in ${slot}, and the sums nothing`); }
      else if (t && t.unique && !early && h.unique !== n) out.push(`level ${lv}: the page holds ${n}, and the sums a ${h.unique || h.type}`);
      else if (t && h && !h.unique && h.type !== t.type) out.push(`level ${lv}: the page holds a ${t.type} in ${slot}, and the sums a ${h.type}`);
      else if (t && !t.unique && h.unique) out.push(`level ${lv}: the sums hold ${h.unique}, and the page a plain ${t.type}`);
    }
    for (const w of kit.wear || []) {
      const from = arrive[w.item] || Math.min(kit.level, +Object.keys(job.levels).pop());
      if (w.slot === 'Jewel' || +lv < Math.max(from, R.uniques[w.item] ? R.uniques[w.item].q[0] : 0)) continue; // jewels go in the tree, not in a slot
      if ((has[w.slot] || {}).unique !== w.item) out.push(`level ${lv}: the page wears ${w.item}, and the sums do not`);
    }
    for (const [slot, h] of Object.entries(has)) if (h.unique && !/^Weapon/.test(slot) && !(kit.wear || []).some(w => w.slot === slot && w.item === h.unique)) out.push(`level ${lv}: the sums wear ${h.unique}, and the page does not name it as worn`);
  }
  return out;
}

/** Do the figures on a skill's own page hold for this build: the same class, and the same kind of weapon in hand (no unique one)? */
function pageHolds(name, kit, job, { build }, ctx) {
  if (!job || job.class !== build.cls) return false;
  const R = ctx.R, set = setFor(name, kit, R), L = job.levels['65'] || Object.values(job.levels).pop(), items = Object.assign({}, L.start, L.items);
  const typeIn = slot => { const r = items[slot] && items[slot].split('\n'); return !r ? null : /UNIQUE/.test(r[0]) ? 'unique ' + r[1] : (R.bases[r[2]] || R.bases[r[1]] || {}).t; };
  const typeOf = n => { const t = thing(n, R); return !t ? null : t.unique ? 'unique ' + n : t.type; };
  if (typeOf(set.main) !== typeIn('Weapon 1') && !(typeIn('Weapon 1') === null && typeIn('Weapon 2'))) return false; // a skill that hits with the shield is counted without a weapon
  const off = thing(set.off, R), had = typeIn('Weapon 2');
  return had ? typeOf(set.off) === had : !off || !isWeapon(off, R);
}

module.exports = { check, setFor, sameAsSums, pageHolds, hands, wields, fits, ascendancy, passiveFor, unlock, gemLevelAt, gemAsk, spirit, asks, context, thing, granted, skillsOf, SLOTS, FUEL, CAMPAIGN_SPIRIT };
