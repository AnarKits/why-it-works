/* ordinary.test.js: the plain gear we guess, and who is fought at which level (site/static/calc/ordinary.js). */
'use strict';
const test = require('node:test'), assert = require('node:assert'); require('../static/calc/ordinary.js'); const O = globalThis.WIW_ORDINARY;
const LINES = ['+450 to maximum Life', '+150 to maximum Mana', '40% increased Mana Regeneration Rate', '+60 to Spirit', '+30 to Dexterity'], sum = (own, re) => Object.values(own).reduce((n, r) => n + [...String(r).matchAll(re)].reduce((m, x) => m + +x[1], 0), 0);
const ARM = { 'Weapon 1': 'Rarity: RARE\nStand-in Weapon\nBow', 'Body Armour': 'Rarity: NORMAL\nVest', Helmet: 'Rarity: NORMAL\nCap', Gloves: 'Rarity: NORMAL\nWraps', Boots: 'Rarity: NORMAL\nShoes' };

test('the pieces hold all of the Life, Mana and Resistances between them, and nothing else is touched', () => {
  const r = O.dress(ARM, LINES, 65); assert.strictEqual(sum(r.own, /\+(\d+) to maximum Life/g), 450); assert.strictEqual(sum(r.own, /\+(\d+) to maximum Mana/g), 150); assert.strictEqual(sum(r.own, /(\d+)% increased Mana Reg/g), 40); assert.strictEqual(sum(r.own, /\+(\d+)% to all Elemental/g), 135);
  assert.deepStrictEqual(r.lines, ['+60 to Spirit', '+30 to Dexterity']); assert.strictEqual(r.own['Weapon 1'], ARM['Weapon 1']); assert.ok(Object.keys(r.own).filter(k => k !== 'Weapon 1').every(k => /\nStand-in\n/.test(r.own[k]))); assert.strictEqual(ARM.Helmet, 'Rarity: NORMAL\nCap', 'what was given is not changed');
});
test('a piece we did not guess is left as it is', () => {
  const ring = 'Rarity: UNIQUE\nA Ring\nIron Ring', r = O.dress(Object.assign({ 'Ring 1': ring }, ARM), LINES, 65); assert.strictEqual(r.own['Ring 1'], ring); assert.strictEqual(sum(r.own, /\+(\d+) to maximum Life/g), 450);
});
test('in the campaign the enemy is a few levels under you and the act has taken its share. From 65 both are as they were', () => {
  assert.deepStrictEqual(O.stage(65), {}); assert.deepStrictEqual(O.stage(1), { enemyLevel: 1, resistancePenalty: 0 });
  let was = -1; for (let l = 1; l < 65; l++) { const s = O.stage(l); assert.ok(l - s.enemyLevel >= 0 && l - s.enemyLevel <= 4, String(l)); assert.ok(s.resistancePenalty <= 0 && s.resistancePenalty >= -50); assert.ok(O.resists(l) >= was); was = O.resists(l); }
});
