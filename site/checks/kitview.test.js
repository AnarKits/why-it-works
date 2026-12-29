/* kitview.test.js: how a kit reads on its build's page. site/test/index.js runs it. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const V = require('../templates/kitview');
const SLOTS = { Agnar: 'Two Hand Sword', Greentusk: 'One Hand Sword', Riptide: 'Spear' };
const say = set => V.hold(set, n => n, n => SLOTS[n]);

test('what each weapon set holds, in words a player uses', () => {
  assert.strictEqual(say({ main: 'Bow' }), 'A bow');
  assert.strictEqual(say({ main: 'Axe'.replace('Axe', 'Two Hand Axe') }), 'A two-handed axe');
  assert.strictEqual(say({ main: 'Agnar' }), 'Agnar, a two-handed sword');
  assert.strictEqual(say({ main: 'Dagger', off: 'Dagger' }), 'Two daggers');
  assert.strictEqual(say({ main: 'Two Hand Sword', off: 'Two Hand Sword' }), 'Two two-handed swords');
  assert.strictEqual(say({ main: 'Greentusk', off: 'Greentusk' }), 'Two Greentusk, one-handed swords');
  assert.strictEqual(say({ main: 'One Hand Sword', off: 'Greentusk' }), 'A one-handed sword, and Greentusk in the second slot');
  assert.strictEqual(say({ main: 'Riptide', off: 'Sceptre' }), 'Riptide, a spear, and a sceptre in the second slot');
  assert.strictEqual(say({ main: 'Staff', alt: [{ main: 'Wand', off: 'Focus' }] }), 'A staff, or a wand and a focus in the second slot');
  assert.strictEqual(say({ main: 'Trap' }), 'A trap');
  assert.throws(() => say({ main: 'Banana' }), /Banana/);
});

test('every slot a kit fills gets its row: a named item replaces the rare, a second hand and the other weapon set are added', () => {
  const page = [{ slot: 'weapon', label: 'Weapon', text: 'rare' }, { slot: 'helmet', label: 'Helmet', text: 'rare' }, { slot: 'ring1', label: 'Ring', text: 'rare' }, { slot: 'ring2', label: 'Second ring', text: 'rare' }];
  const trade = { url: 'x' };
  const rows = V.rows(page, { holds: { helmet: { name: 'Blood Price', trade }, offhand: { name: 'Greentusk', trade } }, sets: [{ main: 'Agnar' }, { main: 'One Hand Sword', off: 'Greentusk' }], other: { n: 1, text: 'Two daggers', trade } });
  assert.deepStrictEqual(rows.map(r => r.slot), ['weapon', 'offhand', 'helmet', 'ring1', 'ring2', 'otherset']);
  assert.strictEqual(rows[0].label, 'Weapon Set 1');
  assert.strictEqual(rows[2].card, 'Blood Price');
  assert.strictEqual(rows[5].label, 'Weapon Set 2');
  assert.strictEqual(rows[5].text, 'Two daggers');
  const pair = V.rows(page, { holds: {}, sets: [{ main: 'Dagger', off: 'Dagger' }], pair: true });
  assert.strictEqual(pair[1].slot, 'offhand'); assert.strictEqual(pair[0].label, 'Weapon');
  assert.strictEqual(V.rows(page, { holds: {}, sets: [{ main: 'Spear', off: 'Sceptre' }] })[1].text, 'A sceptre');
  const noHelm = V.rows(page.filter(r => r.slot !== 'helmet'), { holds: { helmet: { name: 'Blood Price', trade } }, sets: [{ main: 'Bow' }] });
  assert.strictEqual((noHelm.find(r => r.slot === 'helmet') || {}).card, 'Blood Price', 'a worn unique has its row even where the skill\'s own table has none for that slot');
  assert.ok(V.rows(page, { holds: { ring1: { name: 'X', trade } }, sets: [{ main: 'Bow' }] }).find(r => r.slot === 'ring2').apart, 'the second ring is not "the same again" as a unique');
});
