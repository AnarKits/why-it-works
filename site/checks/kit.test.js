/*
  kit.test.js: the checks on what a build holds, wears and presses. site/test/index.js runs it.

  Each rule is first shown to work on a kit made wrong on purpose (a two-handed sword with a shield, two helmets,
  a skill no weapon of the build can use ...), and then all the real builds are held to the same rules.
  The rules themselves are the game's, read out of Path of Building into data/game-rules.json.
*/
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const K = require('./kit');

const ROOT = path.join(__dirname, '..', '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const R = read('data/game-rules.json');
const ctx = K.context(ROOT);

// a build that breaks no rule, to change one thing at a time
const BUILD = { slug: 'test', cls: 'Warrior', asc: 'Titan', parts: [{ name: 'Sunder' }, { name: 'Leap Slam' }], nodes: [{ name: 'Earthbreaker' }, { name: 'Ancestral Empowerment' }] };
const PLAY = { loop: { pack: ['Leap Slam', 'Sunder'], boss: ['Sunder'] }, items: [] };
const KIT = { level: 41, sets: [{ main: 'Two Hand Mace' }], wear: [], gems: { Sunder: ['Brutality II', 'Rapid Attacks II'] },
  needs: [{ by: 'Sunder', need: 'Fully Broken Armour', skip: 'the bonus for broken Armour is extra here' }, { by: 'Leap Slam', need: 'Fully Broken Armour', skip: 'the same' }] };
const merge = (a, b) => Object.assign({}, a, b);
const rulesOf = (kit, build, play) => K.check(merge(KIT, kit || {}), { build: merge(BUILD, build || {}), play: merge(PLAY, play || {}) }, ctx).map(p => p.rule);
const breaks = (rule, kit, build, play) => { const got = rulesOf(kit, build, play); assert.ok(got.includes(rule), `expected a "${rule}" problem, got [${got}]`); };
const passes = (kit, build, play) => assert.deepStrictEqual(K.check(merge(KIT, kit || {}), { build: merge(BUILD, build || {}), play: merge(PLAY, play || {}) }, ctx), []);

test('kit: the sound test build breaks no rule', () => passes());

test('kit: what may be held in two hands follows the game (Path of Building, ItemsTab.lua)', () => {
  const ok = (main, off, flags) => assert.strictEqual(K.hands(main, off, flags || [], R), null, `${main} + ${off}`);
  const no = (main, off, flags) => assert.ok(K.hands(main, off, flags || [], R), `${main} + ${off} should not be allowed`);
  no('Two Hand Sword', 'Tower Shield'); no('Two Hand Mace', 'Buckler'); no('Tower Shield', 'Tower Shield'); no('Buckler', 'One Hand Sword');
  ok('One Hand Sword', 'Tower Shield'); ok('One Hand Mace', 'Buckler'); ok('Spear', 'Buckler'); ok('One Hand Sword', 'Sceptre'); ok('Sceptre', 'Focus');
  no('One Hand Sword', 'Two Hand Sword'); no('Two Hand Sword', 'Two Hand Sword'); no('Two Hand Sword', 'One Hand Sword'); no('Agnar', 'Greentusk');
  ok('One Hand Sword', 'Two Hand Sword', ["Giant's Blood"]); ok('Two Hand Sword', 'Two Hand Sword', ["Giant's Blood"]); ok('Agnar', 'Greentusk', ["Giant's Blood"]);
  ok('Two Hand Sword', 'Tower Shield', ["Giant's Blood"]); no('Quarterstaff', 'Buckler', ["Giant's Blood"]); no('Two Hand Sword', 'Spear', ["Giant's Blood"]);
  ok('Bow', 'Quiver'); no('Bow', 'Buckler'); no('Crossbow', 'Quiver'); no('One Hand Sword', 'Quiver'); no('Bow', 'Bow');
  no('Staff', 'Focus'); ok('Staff', 'Focus', ['Instruments of Power']); ok('Wand', 'Focus'); no('Wand', 'Dagger'); no('Sceptre', 'One Hand Mace');
  ok('Dagger', 'Dagger'); ok('One Hand Sword', 'One Hand Sword'); ok('One Hand Mace', 'One Hand Axe'); no('One Hand Mace', 'Spear'); ok('Greentusk', 'Greentusk');
  ok('Two Hand Mace', null); ok('Bow', null); no(null, 'Tower Shield');
});

test('kit: a set the game would not let you hold is a "hands" problem', () => {
  breaks('hands', { sets: [{ main: 'Two Hand Mace', off: 'Tower Shield' }] });
  breaks('hands', { sets: [{ main: 'Tower Shield', off: 'Tower Shield' }] });
  breaks('hands', { sets: [{ main: 'One Hand Mace', off: 'Two Hand Mace' }] });
  passes({ sets: [{ main: 'One Hand Mace', off: 'Two Hand Mace' }], flags: ["Giant's Blood"] }, { keystones: ["Giant's Blood"] });
  breaks('hands', { sets: [{ main: 'Two Hand Mace' }, { main: 'Bow', off: 'Tower Shield' }] });
  breaks('hands', { sets: [{ main: 'Two Hand Mace' }, { main: 'Two Hand Mace' }, { main: 'Two Hand Mace' }] }); // the game has two weapon sets
});

test('kit: a passive that changes what may be held has to be one the build takes', () => {
  breaks('hands', { sets: [{ main: 'One Hand Mace', off: 'Two Hand Mace' }], flags: ["Giant's Blood"] });
});

test('kit: one thing in each slot, and each thing in a slot it fits', () => {
  breaks('slot', { wear: [{ slot: 'Helmet', item: 'Blood Price' }, { slot: 'Helmet', item: "Atziri's Disdain" }] });
  breaks('slot', { wear: [{ slot: 'Helmet', item: "Ryslatha's Coil" }] });
  breaks('slot', { wear: [{ slot: 'Ring 3', item: 'Polcirkeln' }] });
  breaks('slot', { wear: [{ slot: 'Gloves', item: 'Agnar' }] });
  passes({ level: 60, wear: [{ slot: 'Helmet', item: 'Blood Price' }, { slot: 'Belt', item: "Ryslatha's Coil" }, { slot: 'Ring 1', item: 'Polcirkeln' }, { slot: 'Ring 2', item: 'Polcirkeln' }] });
});

test('kit: every skill has a weapon set that can use it', () => {
  breaks('weapon', { sets: [{ main: 'Bow', off: 'Quiver' }] });
  breaks('weapon', { sets: [{ main: 'One Hand Sword', off: 'Tower Shield' }] }, { cls: 'Duelist', asc: 'Master at Arms', parts: [{ name: 'Cyclone' }], nodes: [] }, { loop: { pack: ['Cyclone'], boss: ['Cyclone'] } });
  const wield = (req, main, off) => K.wields(req, { main, off }, R);
  assert.ok(wield('Dual Swords, Two Hand Sword', 'Two Hand Sword', null)); assert.ok(wield('Dual Swords, Two Hand Sword', 'One Hand Sword', 'One Hand Sword'));
  assert.ok(!wield('Dual Swords, Two Hand Sword', 'One Hand Sword', 'Tower Shield')); assert.ok(!wield('Dual Swords', 'Two Hand Sword', null));
  assert.ok(wield('Dual Swords', 'Agnar', 'Greentusk')); assert.ok(!wield('Dual Swords', 'One Hand Sword', 'One Hand Mace'));
  assert.ok(wield('Armoured Shield', 'One Hand Mace', 'Tower Shield')); assert.ok(wield('Armoured Shield', 'One Hand Mace', 'Targe')); assert.ok(!wield('Armoured Shield', 'One Hand Mace', 'Buckler'));
  assert.ok(wield('Buckler, Targe', 'Spear', 'Buckler')); assert.ok(!wield('Buckler, Targe', 'Spear', 'Tower Shield')); assert.ok(wield('Any Shield', 'Spear', 'Buckler')); assert.ok(!wield('Any Shield', 'Spear', 'Focus'));
  assert.ok(wield('Dagger & Parrying Shield, Dual Daggers', 'Dagger', 'Buckler')); assert.ok(wield('Dagger & Parrying Shield, Dual Daggers', 'Dagger', 'Dagger')); assert.ok(!wield('Dagger & Parrying Shield, Dual Daggers', 'Dagger', null));
  assert.ok(wield('Any Martial Weapon', 'Quarterstaff', null)); assert.ok(!wield('Any Martial Weapon', 'Staff', null)); assert.ok(!wield('Any Martial Weapon', 'Wand', 'Focus'));
  assert.ok(wield('Any Melee Martial Weapon', 'Spear', null)); assert.ok(!wield('Any Melee Martial Weapon', 'Bow', 'Quiver')); assert.ok(!wield('Any non-Talisman Melee Martial Weapon', 'Talisman', null));
  assert.ok(wield('Spear, Bow, Crossbow', 'Crossbow', null)); assert.ok(wield('One Hand Mace, Two Hand Mace', 'Two Hand Mace', null)); assert.ok(!wield('Two Hand Sword', 'One Hand Sword', null));
  assert.ok(wield(undefined, 'Staff', null)); // a spell asks for no weapon
});

test('kit: a skill listed under a weapon set that cannot use it is a "weapon" problem, even if the other set could', () => {
  const b = { cls: 'Duelist', asc: 'Master at Arms', parts: [{ name: 'Cyclone' }, { name: 'Engage' }], nodes: [] }, p = { loop: { pack: ['Cyclone'], boss: ['Engage', 'Cyclone'] } };
  const needs = [{ by: 'Engage', need: 'Parried', from: 'Buckler' }]; // Engage spends Parried, and a Buckler brings Parry
  passes({ sets: [{ main: 'Two Hand Sword', skills: ['Cyclone'] }, { main: 'One Hand Sword', off: 'Buckler', skills: ['Engage'] }], gems: {}, needs }, b, p);
  breaks('weapon', { sets: [{ main: 'Two Hand Sword', skills: ['Engage'] }, { main: 'One Hand Sword', off: 'Buckler', skills: ['Cyclone'] }], gems: {}, needs }, b, p);
});

test('kit: our copy of "which support fits which skill" gives Path of Building\'s own answers', () => {
  const T = read('site/checks/support-truth.json'); let n = 0;
  for (const [s, k, want] of T.pairs) { n++; assert.strictEqual(K.fits(T.supports[s], T.skills[k], R) ? 1 : 0, want, `${T.supports[s]} on ${T.skills[k]}`); }
  assert.ok(n > 10000);
});

test('kit: support gems fit their skill, one of a kind to a skill, a Lineage support once', () => {
  breaks('support', { gems: { Sunder: ['Unleash'] } });
  breaks('support', { gems: { Sunder: ['Rapid Attacks I', 'Rapid Attacks II'] } });
  breaks('support', { gems: { Sunder: ['Brutality II'], 'Leap Slam': ['Brutality II', 'Brutality II'] } });
  breaks('gems', { gems: { Boneshatter: ['Brutality II'] } }); // supports for a skill the build does not have
  const lineage = Object.keys(R.gems).find(n => R.gems[n].lineage && K.fits(n, 'Sunder', R) && K.fits(n, 'Leap Slam', R));
  assert.ok(lineage, 'a Lineage support that fits both'); breaks('support', { gems: { Sunder: [lineage], 'Leap Slam': [lineage] } });
});

test('kit: a name the game does not have is a "name" problem', () => {
  breaks('name', { wear: [{ slot: 'Body Armour', item: "Kaom's Heart of Ages" }] });
  breaks('name', { sets: [{ main: 'Greatsword' }] });
  breaks('name', { gems: { Sunder: ['Melee Physical Damage'] } });
  breaks('name', {}, { parts: [{ name: 'Sunder' }, { name: 'Ground Slam' }] });
});

test('kit: ascendancy passives belong to the ascendancy and fit in eight points', () => {
  breaks('ascendancy', {}, { nodes: [{ name: 'Earthbreaker' }, { name: 'Answered Call' }] });
  assert.strictEqual(K.ascendancy('Titan', ['Earthbreaker', 'Ancestral Empowerment', 'Hulking Form', 'Mysterious Lineage'], R).points, 10);
  assert.strictEqual(K.ascendancy('Titan', ['Earthbreaker', 'Ancestral Empowerment', 'Mysterious Lineage'], R).points, 6);
  assert.deepStrictEqual(K.ascendancy('Titan', ['Hulking Form'], R).also, ['Colossal Capacity']); // the passive in front of it has to be taken too
  breaks('ascendancy', {}, { nodes: [{ name: 'Earthbreaker' }, { name: 'Ancestral Empowerment' }, { name: 'Hulking Form' }, { name: 'Mysterious Lineage' }] });
  passes({ later: ['Mysterious Lineage'] }, { nodes: [{ name: 'Earthbreaker' }, { name: 'Ancestral Empowerment' }, { name: 'Hulking Form' }, { name: 'Mysterious Lineage' }] });
  breaks('ascendancy', { later: ['Stone Skin'] }); // "later" names a passive the build does not list
});

test('kit: nothing is worn or pressed before its level', () => {
  breaks('level', { level: 31, wear: [{ slot: 'Helmet', item: "Atziri's Disdain" }] });
  breaks('level', { level: 60, wear: [{ slot: 'Helmet', item: 'Decree of Acuity' }] });
  breaks('level', { level: 23 }, { cls: 'Monk', asc: 'Martial Artist', parts: [{ name: 'Whirling Assault' }], nodes: [] }, { loop: { pack: ['Whirling Assault'], boss: ['Whirling Assault'] } });
  assert.strictEqual(K.unlock('Whirling Assault', R), 41); assert.strictEqual(K.unlock('Sandblast', R), 52); assert.strictEqual(K.unlock('Engage', R), 1); assert.strictEqual(K.unlock('Cast on Critical', R), 58);
});

test('kit: a skill that needs something says where it comes from', () => {
  const b = { cls: 'Duelist', asc: 'Master at Arms', parts: [{ name: 'Eviscerate' }, { name: 'Engage' }], nodes: [] }, p = { loop: { pack: ['Engage', 'Eviscerate'], boss: ['Engage', 'Eviscerate'] } };
  const sets = [{ main: 'One Hand Sword', off: 'Greentusk' }], gems = {}, parried = { by: 'Engage', need: 'Parried', from: 'Greentusk' };
  breaks('fuel', { level: 41, sets, gems, needs: [parried] }, b, p); // Eviscerate spends Frenzy Charges
  breaks('fuel', { level: 41, sets, gems, needs: [parried, { by: 'Eviscerate', need: 'Frenzy Charge', from: 'War Banner' }] }, b, p); // not a skill of the build
  breaks('fuel', { level: 41, sets, gems, needs: [parried, { by: 'Eviscerate', need: 'Frenzy Charge', from: 'Eviscerate' }] }, b, p); // it cannot feed itself
  breaks('fuel', { level: 41, sets, gems, needs: [{ by: 'Eviscerate', need: 'Frenzy Charge', from: 'Engage' }] }, b, p); // Engage spends Parried, and nothing is said to Parry
  breaks('fuel', { level: 41, sets: [{ main: 'Two Hand Sword' }], gems, needs: [parried, { by: 'Eviscerate', need: 'Frenzy Charge', from: 'Engage' }] }, b, p); // Greentusk is not held
  passes({ level: 41, sets, gems, needs: [parried, { by: 'Eviscerate', need: 'Frenzy Charge', from: 'Engage' }] }, b, p);
  breaks('fuel', { level: 41, sets, gems, needs: [parried, { by: 'Eviscerate', need: 'Frenzy Charge', from: 'Engage' }, { by: 'Engage', need: 'Corpse', from: 'Eviscerate' }] }, b, p); // Eviscerate's words say nothing of a Corpse
  const d = { cls: 'Witch', asc: 'Infernalist', parts: [{ name: 'Detonate Dead' }], nodes: [] }, corpse = [{ by: 'Detonate Dead', need: 'Corpse', from: 'slain enemies' }];
  passes({ level: 41, sets: [{ main: 'Sceptre' }], gems, needs: corpse }, d, { loop: { pack: ['Detonate Dead'], boss: [] } });
  breaks('fuel', { level: 41, sets: [{ main: 'Sceptre' }], gems, needs: corpse }, d, { loop: { pack: ['Detonate Dead'], boss: ['Detonate Dead'] } }); // a lone boss leaves no Corpse
});

test('kit: Spirit kept by lasting skills has to come from somewhere', () => {
  const b = { cls: 'Sorceress', asc: 'Stormweaver', parts: [{ name: 'Spark' }, { name: 'Archmage' }, { name: 'Cast on Critical' }], nodes: [] }, p = { loop: { pack: ['Spark'], boss: ['Spark'] } };
  assert.strictEqual(K.spirit({ spirit: ['Archmage', 'Cast on Critical'] }, R).asked, 200);
  const needs = [{ by: 'Spark', need: 'Cold Infusion', skip: 'the wider spray is extra' }];
  breaks('spirit', { level: 65, sets: [{ main: 'Staff' }], gems: {}, needs, spirit: ['Archmage', 'Cast on Critical'] }, b, p);
  passes({ level: 65, sets: [{ main: 'Staff' }], gems: {}, needs, spirit: ['Archmage', 'Cast on Critical'], spiritFrom: 'the rest from the body armour and the amulet' }, b, p);
  breaks('spirit', { level: 65, sets: [{ main: 'Staff' }], gems: {}, needs }, b, p); // a lasting skill of the build left out of the count
  passes({ level: 65, sets: [{ main: 'Sceptre', off: 'Focus' }], gems: {}, needs, spirit: ['Archmage'] }, merge(b, { parts: [{ name: 'Spark' }, { name: 'Archmage' }] }), p); // a sceptre brings 100 Spirit
});

test('kit: what the page says is worn or pressed is in the kit', () => {
  breaks('text', {}, {}, { loop: { pack: ['Sunder'], boss: ['Sunder'] }, items: ['Blood Price'] });
  passes({ level: 60, wear: [{ slot: 'Helmet', item: 'Blood Price' }] }, {}, { loop: { pack: ['Sunder'], boss: ['Sunder'] }, items: ['Blood Price'] });
  passes({ optional: [{ item: 'Blood Price', why: 'only once Life is high' }] }, {}, { loop: { pack: ['Sunder'], boss: ['Sunder'] }, items: ['Blood Price'] });
  breaks('loop', {}, {}, { loop: { pack: ['Sunder'], boss: ['Boneshatter', 'Sunder'] } });
  breaks('text', {}, { uniques: 'Chober Chaber is the usual mace.' });
  breaks('text', {}, { weapon: 'A two-handed mace' }); // weapon lines are written from the kit, never typed
});

test('kit: what the gear and gems ask of Strength, Dexterity and Intelligence is added up, uniques and supports included', () => {
  const n = K.asks({ level: 65, sets: [{ main: 'Riptide' }], wear: [{ slot: 'Belt', item: "Coward's Legacy" }], gems: { 'Glacial Lance': ['Rapid Attacks II', 'Brutality II', 'Heft'] } },
    { build: { cls: 'Mercenary', asc: 'Tactician', parts: [{ name: 'Glacial Lance' }], nodes: [] }, play: {} }, ctx);
  assert.ok(n.int >= 50); assert.ok(n.rows.some(r => r.name === 'Riptide' && r.int === 50 && r.dex === 71 && r.level === 51));
  assert.strictEqual(K.gemAsk(58, 50), 57); // Eviscerate at gem level 14 asks 57 Strength, as Path of Building shows it
  assert.deepStrictEqual(n.lose, [{ name: "Coward's Legacy", attr: 'str', by: 20 }]);
  assert.deepStrictEqual(n.supports, { str: 10, dex: 5, int: 0 }); // Brutality and Heft are Strength supports, Rapid Attacks a Dexterity one: five each
  assert.ok(n.dex >= 71 && n.str >= 29);
});

test('kit: a thing that joins later says the level, and that level is one it can be had at', () => {
  passes({ level: 31, wear: [{ slot: 'Helmet', item: "Atziri's Disdain" }], arrive: { "Atziri's Disdain": 40 } });
  breaks('level', { level: 31, wear: [{ slot: 'Helmet', item: "Atziri's Disdain" }], arrive: { "Atziri's Disdain": 38 } });
  breaks('level', { level: 41, arrive: { 'Leap Slam': 30 } }); // not later than the kit itself
  breaks('level', { level: 41, arrive: { Boneshatter: 52 } }); // not a thing of the kit
});

test('kit: another way to hold a weapon set is held to the same rules', () => {
  const b = { cls: 'Sorceress', asc: 'Stormweaver', parts: [{ name: 'Spark' }], nodes: [] }, p = { loop: { pack: ['Spark'], boss: ['Spark'] } }, needs = [{ by: 'Spark', need: 'Cold Infusion', skip: 'extra' }];
  passes({ sets: [{ main: 'Staff', alt: [{ main: 'Wand', off: 'Focus' }] }], gems: {}, needs }, b, p);
  breaks('hands', { sets: [{ main: 'Staff', alt: [{ main: 'Staff', off: 'Focus' }] }], gems: {}, needs }, b, p);
  breaks('weapon', { sets: [{ main: 'Two Hand Mace', alt: [{ main: 'Bow', off: 'Quiver' }] }] });
});

test('kit: a keystone the kit leans on may be named with the build or with how it plays', () => {
  passes({ sets: [{ main: 'One Hand Mace', off: 'Two Hand Mace' }], flags: ["Giant's Blood"] }, {}, { keystones: ["Giant's Blood"] });
});

test('kit: what a follower wears is its own set of slots, held to the same one-to-a-slot rule', () => {
  const others = [{ who: 'Your squire', wear: [{ slot: 'Body Armour', item: 'Irongrasp' }, { slot: 'Helmet', item: 'Crown of Eyes' }] }];
  passes({ level: 60, wear: [{ slot: 'Helmet', item: 'The Hallowed Monarch' }], others }, {}, { loop: { pack: ['Sunder'], boss: ['Sunder'] }, items: ['Irongrasp', 'Crown of Eyes', 'The Hallowed Monarch'] });
  breaks('slot', { others: [{ who: 'Your squire', wear: [{ slot: 'Helmet', item: 'Crown of Eyes' }, { slot: 'Helmet', item: 'The Hallowed Monarch' }] }] });
  breaks('name', { others: [{ who: 'Your squire', wear: [{ slot: 'Helmet', item: 'Crown of Thorns of Old' }] }] });
});

test('kit: the sums wear what the kit says: the same weapons, the same uniques, the same support gems', () => {
  const kit = { level: 60, sets: [{ main: 'Two Hand Mace' }], wear: [{ slot: 'Helmet', item: 'Blood Price' }], gems: { Sunder: ['Brutality II', 'Rapid Attacks II'] } }, b = merge(BUILD, {}), main = 'Sunder';
  const job = { skill: 'Sunder', class: 'Warrior', levels: { 41: { items: { 'Weapon 1': 'Rarity: RARE\nStand-in Weapon\nPointed Maul' } }, 65: { items: { 'Weapon 1': 'Rarity: RARE\nStand-in Weapon\nPointed Maul', Helmet: 'Rarity: UNIQUE\nBlood Price\nFierce Greathelm' } } },
    steps: [{ kind: 'item', slot: 'Weapon 1' }, { kind: 'item', slot: 'Helmet' }, { kind: 'support', name: 'Brutality II' }, { kind: 'support', name: 'Rapid Attacks II' }] };
  const same = (k, j) => K.sameAsSums(merge(kit, k || {}), merge(job, j || {}), { build: b, main }, ctx);
  assert.deepStrictEqual(same(), []);
  assert.ok(same({ gems: { Sunder: ['Brutality II', 'Heft'] } }).length); // the page names one gem and the sums count another
  assert.ok(same({ sets: [{ main: 'One Hand Mace', off: 'Tower Shield' }] }).length); // another weapon
  assert.ok(same({ wear: [] }).length); // the sums wear a unique the page does not name
  assert.ok(same({ wear: [...kit.wear, { slot: 'Belt', item: "Ryslatha's Coil" }] }).length); // the page names a unique the sums do not wear
  assert.ok(same({}, { class: 'Duelist' }).length); // counted on another class
  assert.deepStrictEqual(same({ arrive: { 'Blood Price': 65 } }), []); // worn at 65, as the kit says
  assert.ok(same({ level: 41, wear: [...kit.wear, { slot: 'Belt', item: "Coward's Legacy" }] }, { levels: { 41: job.levels[41] } }).length === 1); // a level 40 belt missing at 41; Blood Price asks for 51, so it is not missed there
  const two = merge(kit, { wear: [], sets: [{ main: 'One Hand Sword', off: 'One Hand Sword', skills: ['Cyclone'] }, { main: 'One Hand Sword', off: 'Greentusk', skills: ['Engage'] }], gems: { Cyclone: [] } });
  const j2 = { skill: 'Cyclone', class: 'Duelist', levels: { 65: { items: { 'Weapon 1': 'Rarity: RARE\nStand-in Weapon\nSanctuary Sword', 'Weapon 2': 'Rarity: RARE\nStand-in Weapon\nSanctuary Sword' } } }, steps: [] };
  const d2 = { build: merge(b, { cls: 'Duelist' }), main: 'Cyclone' };
  assert.deepStrictEqual(K.sameAsSums(two, j2, d2, ctx), []); // the set the main skill is used with is the one worn
  assert.ok(K.sameAsSums(two, merge(j2, { levels: { 65: { items: { 'Weapon 1': j2.levels[65].items['Weapon 1'] } } } }), d2, ctx).length); // one sword where the page says two
});

test('kit: a skill page\'s figures are used for a build only where the build holds the same weapon', () => {
  const two = { items: { 'Weapon 1': 'Rarity: RARE\nStand-in Weapon\nArming Longsword' } }, page = { skill: 'Engage', class: 'Duelist', levels: { 65: two }, steps: [] }, b = { cls: 'Duelist' };
  const holds = (set, cls) => K.pageHolds('Engage', { sets: [set] }, page, { build: { cls: cls || 'Duelist' } }, ctx);
  assert.ok(holds({ main: 'Two Hand Sword' }));
  assert.ok(!holds({ main: 'One Hand Sword', off: 'Greentusk' })); // Engage's page counts a two-handed sword
  assert.ok(!holds({ main: 'Agnar' })); // a unique weapon is not the rare the page counts
  assert.ok(!holds({ main: 'Two Hand Sword' }, 'Shadow')); // another class starts elsewhere on the tree
  assert.ok(!holds({ main: 'Two Hand Sword', off: 'Two Hand Sword' }));
  assert.ok(K.pageHolds('Ice Shot', { sets: [{ main: 'Bow', off: 'Quiver' }] }, { skill: 'Ice Shot', class: 'Ranger', levels: { 65: { items: { 'Weapon 1': 'Rarity: RARE\nStand-in Weapon\nMilitant Bow' } } }, steps: [] }, { build: { cls: 'Ranger' } }, ctx)); // a quiver is not counted on either
});

test('a skill an ascendancy passive of the build grants may be pressed', () => {
  const build = { cls: 'Sorceress', asc: 'Disciple of Varashta', parts: [{ name: 'Spark' }], nodes: [{ name: 'Kelari\'s Deception' }] };
  const play = { loop: { pack: ['Spark', 'Kelari\'s Deception'], boss: ['Spark'] } }, kit = { sets: [{ main: 'Wand' }], gems: {}, needs: [] };
  assert.ok(!K.check(merge(KIT, kit), { build: merge(BUILD, build), play: merge(PLAY, play) }, ctx).some(p => p.rule === 'loop'));
  assert.ok(K.check(merge(KIT, kit), { build: merge(BUILD, merge(build, { nodes: [] })), play: merge(PLAY, play) }, ctx).some(p => p.rule === 'loop'));
});

test('kit: a support fits a skill when it fits any part of it (a trap is thrown, and its blast is what hits)', () => {
  const R2 = { gems: { S: { sup: true, req: ['Hit'] }, Thrown: { skillTypes: ['ThrowsTrap'], also: [{ skillTypes: ['Hit', 'Area'] }] }, Plain: { skillTypes: ['ThrowsTrap'] },
    Shut: { skillTypes: ['ThrowsTrap'], also: [{ skillTypes: ['Hit'], noSupport: true }] }, No: { sup: true, req: ['Hit'], exc: ['Area'] } } };
  assert.ok(K.fits('S', 'Thrown', R2)); assert.ok(!K.fits('S', 'Plain', R2)); assert.ok(!K.fits('S', 'Shut', R2)); assert.ok(!K.fits('No', 'Thrown', R2));
  assert.ok(K.fits('Heft', 'Shrapnel Trap', R), 'Heft on Shrapnel Trap'); assert.ok(K.fits('Brutality II', 'Shrapnel Trap', R), 'Brutality II on Shrapnel Trap');
});

test('kit: a name the game uses for several gems or bases is read one way, the way a player meets it', () => {
  // the gem you can pick up, not the copy a unique item casts for you
  assert.strictEqual(R.gems.Spark.tier, 1); assert.strictEqual(R.gems['Ember Fusillade'].tier, 5);
  assert.ok(!R.gems.Spark.tags.includes('Trigger') && !R.gems['Ember Fusillade'].tags.includes('Trigger'));
  // Parry is four gems of one name: it comes with a buckler or targe, a sword or a dagger
  for (const w of ['Buckler', 'Targe', 'One Hand Sword', 'Two Hand Sword', 'Dagger']) assert.ok(R.gems.Parry.weapon.split(', ').includes(w), w);
  assert.ok(K.wields(R.gems.Parry.weapon, { main: 'One Hand Sword' }, R)); assert.ok(K.wields(R.gems.Parry.weapon, { main: 'One Hand Mace', off: 'Buckler' }, R));
  assert.ok(!K.wields(R.gems.Parry.weapon, { main: 'One Hand Mace' }, R));
  // a base named twice is kept at the level it is first found at (Path of Building, Data.lua: "best default first")
  assert.deepStrictEqual(R.bases['Studded Boots'].q, [28, 0, 39, 0]); assert.strictEqual(R.bases['Ornate Buckler'].q[0], 54);
  // kinds of skill carry the names the game has used since 1.0, never the old name for the same thing
  const old = ['MeleeSingleTarget', 'Triggers', 'Trapped', 'RequiresShield', 'Damage'];
  for (const [n, g] of Object.entries(R.gems)) for (const t of [g.skillTypes, g.req, g.exc, g.add, g.minionTypes, ...(g.also || []).map(a => a.skillTypes)].flat()) assert.ok(!old.includes(t), `${n}: ${t}`);
});

test('kit: an ascendancy is its own class\'s', () => {
  assert.strictEqual(R.ascendancies.Titan.cls, 'Warrior'); assert.strictEqual(R.ascendancies.Infernalist.cls, 'Witch');
  breaks('class', {}, { cls: 'Ranger' }); passes({}, { cls: 'Warrior' });
});

test('kit: Giant\'s Blood triples what a martial weapon asks of your attributes', () => {
  const kit = merge(KIT, { sets: [{ main: 'Agnar' }] }), ask = flags => K.asks(merge(kit, { flags }), { build: BUILD }, ctx).rows.find(r => r.name === 'Agnar');
  const [lv, str, dex, int] = R.uniques.Agnar.q; assert.ok(str + dex + int > 0);
  assert.deepStrictEqual([ask([]).str, ask([]).dex, ask([]).int], [str, dex, int]);
  assert.deepStrictEqual([ask(["Giant's Blood"]).str, ask(["Giant's Blood"]).dex, ask(["Giant's Blood"]).int], [str * 3, dex * 3, int * 3]);
  // armour is not a martial weapon
  const worn = K.asks(merge(KIT, { flags: ["Giant's Blood"], wear: [{ slot: 'Helmet', item: 'Irongrasp' }] }), { build: BUILD }, ctx).rows.find(r => r.name === 'Irongrasp');
  assert.deepStrictEqual([worn.str, worn.dex, worn.int], R.uniques.Irongrasp.q.slice(1));
});

test('kit: a passive keeps its place on the tree when the class changes, and takes that class\'s name for it', () => {
  assert.strictEqual(K.passiveFor('Primal Instinct', 'Huntress', 'Mercenary', R), 'Honed Instincts');
  assert.strictEqual(K.passiveFor('Honed Instincts', 'Mercenary', 'Huntress', R), 'Primal Instinct');
  assert.strictEqual(K.passiveFor('Heavy Ammunition', 'Huntress', 'Mercenary', R), 'Heavy Ammunition'); // the same for everyone
  // one name, two passives: a Huntress's Eagle Eye sits where the others have Vile Wounds, and their Eagle Eye is her Reflex Action
  assert.strictEqual(K.passiveFor('Eagle Eye', 'Huntress', 'Monk', R), 'Vile Wounds');
  assert.strictEqual(K.passiveFor('Eagle Eye', 'Ranger', 'Huntress', R), 'Reflex Action');
  assert.strictEqual(K.passiveFor('Ricochet', 'Mercenary', 'Duelist', R), 'Armed to the Teeth');
  // the sums may not take a passive under a name its class does not have
  const kit = { level: 60, sets: [{ main: 'Spear' }], gems: { 'Glacial Lance': [] } }, items = { 'Weapon 1': 'Rarity: RARE\nStand-in Weapon\nMassive Spear' };
  const job = name => ({ skill: 'Glacial Lance', class: 'Mercenary', levels: { 65: { items } }, steps: [{ kind: 'passive', name }] });
  const same = name => K.sameAsSums(kit, job(name), { build: { cls: 'Mercenary' }, main: 'Glacial Lance' }, ctx);
  assert.deepStrictEqual(same('Honed Instincts'), []); assert.deepStrictEqual(same('Heavy Ammunition'), []);
  assert.strictEqual(same('Primal Instinct').length, 1); assert.match(same('Primal Instinct')[0], /Honed Instincts/);
});
