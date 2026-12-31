/* route.test.js: holds the search behind the gold line to its word, on small made-up trees, and the lines worked out beforehand to the real one. */
// the search behind the gold line (site/static/calc/route.js), on a small tree where the best answer can be told by eye, and the lines worked out with it (data/gold-lines.json)
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
require('../static/calc/route.js'); const DATA = path.join(__dirname, '..', '..', 'data'), read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')), ASKS = /if you |not Poisoned/i;

// a tree of: name -> [neighbours, damage in %, survival in %, words, kind]. Damage and survival are each added up, as increases are
function tree(T, more, side) {
  const id = Object.fromEntries(Object.keys(T).map((k, i) => [k, i + 1])), web = new Map(Object.entries(T).map(([k, [l, d, a, words, t]]) => [id[k], { id: id[k], n: k, l: l.map(x => id[x]), d, a, sd: words ? [words] : [], t: t || (/^[A-Z]/.test(k) ? 'Notable' : 'Normal'), start: k === 'start' }])); web.forEach(n => n.l.forEach(k => { const o = web.get(k); if (!o.l.includes(n.id)) o.l.push(n.id); })); let sets = 0;
  const sum = s => ({ d: 100 + s.reduce((n, i) => n + web.get(+i).d, 0), a: 100 + s.reduce((n, i) => n + web.get(+i).a, 0) });
  const S = globalThis.WIW_ROUTE(Object.assign({ web, ask: async q => { if (q.cmd === 'trylines') return q.tries.map(l => ({ d: 100 + 90 * l.filter(s => /Unique/.test(s)).length, a: 100 + 60 * l.filter(s => /Mana before/.test(s)).length })); sets += q.sets.length; return q.sets.map(s => Object.assign(sum(s), side && q.through && s.some(i => /Curse/.test(web.get(+i).sd)) ? { through: true } : {})); }, mark: i => i, truly: f => f.a, list: v => v || [], on: () => true, asks: ASKS, kept: new Set(), weapon: 'dagger', zero: sum([]), frail: 0, points: 10, lens: 'd' }, more));
  return { S, id, names: l => l.map(i => web.get(i).n).join(' '), ids: l => l.split(' ').map(k => id[k]), sets: () => sets };
}

test('it looks past a poor first step to the better road', async () => {
  const t = tree({ start: [['a', 'b'], 0, 0], a: [['A'], 0, 0], A: [[], 8, 0], b: [['c'], 0, 0], c: [['d'], 0, 0], d: [['B'], 0, 0], B: [[], 40, 0] });
  assert.strictEqual(t.names((await t.S.grow([], 4)).ids), 'b c d B');
});

test('of two roads as short as each other, the one through passives worth having is walked', async () => {
  // x and y do nothing, p and q add damage, and both pairs lead to Big in three points
  const T = { start: [['x', 'p'], 0, 0], x: [['y'], 0, 0], y: [['Big'], 0, 0], p: [['q'], 5, 0], q: [['Big'], 5, 0], Big: [[], 30, 0] };
  for (const turn of [0, 1]) { const U = turn ? Object.fromEntries(Object.entries(T).reverse()) : T, t = tree(U); assert.strictEqual(t.names((await t.S.grow([], 3)).ids), 'p q Big'); }
});

test('a road one point longer through passives worth having beats the shortest road through nothing', async () => {
  // the short road gives 10 for each point, the long one 11, and a first step alone only 5
  const T = { start: [['x', 'p'], 0, 0], x: [['y'], 0, 0], y: [['Big'], 0, 0], p: [['q'], 5, 0], q: [['r'], 5, 0], r: [['Big'], 5, 0], Big: [[], 30, 0] }, t = tree(T);
  assert.strictEqual(t.names((await t.S.grow([], 4)).ids), 'p q r Big');
});

test('a branch that turns out poor is pulled up again, and what you have already taken never is', async () => {
  // the short road is better for each point, and leaves one too few for the long one
  const T = { start: [['a', 'b'], 0, 0], a: [['A'], 0, 0], A: [[], 14, 0], b: [['c'], 1, 0], c: [['d'], 1, 0], d: [['B'], 1, 0], B: [['C'], 22, 0], C: [[], 22, 0] }, t = tree(T);
  const all = await t.S.grow([], 5); const best = await t.S.mend(all, [], 5, 3, 3); assert.ok(best.w >= all.w); assert.strictEqual(best.ids.length, 5); assert.ok(t.names(best.ids).includes('C'), t.names(best.ids));
  const mine = t.ids('a A'), g = await t.S.mend(await t.S.grow(mine, 6), mine, 6, 3, 3); assert.ok(mine.every(i => g.ids.includes(i)));
});

test('words about a stun only settle a tie, and only where the weapon cannot live off one', async () => {
  const T = { start: [['A', 'B'], 0, 0], A: [[], 10, 0, '15% increased Stun Buildup'], B: [[], 10, 0] }, first = async more => { const t = tree(T, more); return t.names((await t.S.grow([], 1)).ids); };
  assert.strictEqual(await first(), 'B'); assert.strictEqual(await first({ weapon: 'mace' }), 'A'); T.A[1] = 20; assert.strictEqual(await first(), 'A', 'a better sum still wins');
});

test('the nearer a hit comes to killing you, the more goes into staying alive', async () => {
  const T = { start: [['A', 'C'], 0, 0], A: [['B'], 8, 0], B: [[], 8, 0], C: [['D'], 0, 10], D: [[], 0, 10] }, first = async frail => { const t = tree(T, { frail, points: 20 }); return t.names((await t.S.grow([], 2)).ids); };
  assert.strictEqual(await first(0), 'A B'); assert.match(await first(1), /C/);
});

test('staying alive counts for more the fewer hits you last, and for more in a fight at arm\'s length', async () => {
  const T = { start: [['A', 'C'], 0, 0], A: [['B'], 8, 0], B: [[], 8, 0], C: [['D'], 0, 10], D: [[], 0, 10] }, first = async (lasts, safe) => { const t = tree(T, { lasts, safe, points: 20 }); return t.names((await t.S.grow([], 2)).ids); };
  const near = globalThis.WIW_ROUTE.safe({ tags: ['Attack', 'Melee', 'Strike'] }), far = globalThis.WIW_ROUTE.safe({ tags: ['Spell', 'Projectile'] }), totem = globalThis.WIW_ROUTE.safe({ tags: ['Melee', 'Totem'] }), build = globalThis.WIW_ROUTE.safe({ name: 'Rake' }, { rake: { name: 'Rake', tags: ['Melee'] } });
  assert.ok(near.x0 > far.x0); assert.deepStrictEqual(totem, far); assert.deepStrictEqual(build, near);
  assert.strictEqual(await first(30, near), 'A B'); assert.match(await first(5, near), /C/); assert.match(await first(9, near), /C/); assert.strictEqual(await first(9, far), 'A B'); assert.match(await first(3, far), /C/);
});

test('damage that empties your Mana counts for less than damage you can keep up', async () => {
  const T = { start: [['A', 'B'], 0, 0], A: [[], 30, 0], B: [[], 20, 0] }, first = async steady => { const t = tree(T, { steady }); return t.names((await t.S.grow([], 1)).ids); };
  assert.strictEqual(await first(f => f.d), 'A'); assert.strictEqual(await first(f => (f.d > 125 ? 80 : f.d)), 'B');
});

test('what helps only against a boss counts for half, and what needs Mana for half where it runs out', async () => {
  const T = { start: [['A', 'B'], 0, 0], A: [[], 90, 0, '90% increased Damage with Hits against Rare and Unique Enemies'], B: [[], 45, 0] }, first = async (t, n) => t.names((await t.S.grow([], n || 1)).ids);
  assert.strictEqual(await first(tree(T)), 'B'); T.B[1] = 25; assert.strictEqual(await first(tree(T)), 'A');
  const M = { start: [['A', 'B'], 0, 0], A: [[], 0, 60, '20% of Damage is taken from Mana before Life'], B: [[], 32, 0] }, o = { frail: 1, points: 40 }; assert.strictEqual(await first(tree(M, o)), 'A'); assert.strictEqual(await first(tree(M, Object.assign({ dries: () => true }, o))), 'B');
});

test('one point at the end of a branch is weighed again too, and an attribute asked for later is not forgotten', async () => {
  const t = tree({ start: [['A', 'B', 'C'], 0, 0], A: [[], 1, 0], B: [[], 9, 0], C: [[], 9, 0] }), g = await t.S.mend({ ids: t.ids('C A'), f: { d: 110, a: 100 }, w: Math.log(1.1) }, [], 2, 3, 3); assert.strictEqual(t.names(g.ids), 'C B');
  const spread = globalThis.WIW_ROUTE.spread; assert.deepStrictEqual(Array.from(spread([1, 2, 3, 4], 2, [10, 50, 10], [15, 20, 10], [15, 60, 20]).values()), [1, 2, 3, 2], 'today first, then the most that is still to come'); assert.deepStrictEqual(Array.from(spread([1, 2], 3, [9, 9, 9], [5, 5, 5]).values()), [3, 3]);
});

test('what cannot be counted on is left out, and so is what a gem beside the main one makes of a passive', async () => {
  const t = tree({ start: [['A', 'B', 'C'], 0, 0], A: [[], 90, 0, 'more Poison on targets that are not Poisoned'], B: [[], 90, 0, 'Damage if you have moved'], C: [[], 5, 0] }); assert.strictEqual(t.names((await t.S.grow([], 1)).ids), 'C');
});

test('staying alive by way of a gem beside the main one is not counted, whenever it was asked', async () => {
  const T = { start: [['A', 'B'], 0, 0], A: [[], 0, 60, 'increased Magnitude of Curses'], B: [[], 5, 0] }, u = tree(T, { frail: 1, points: 40 }, true);
  assert.strictEqual(u.names((await u.S.grow([], 1)).ids), 'B'); const both = await u.S.grow(u.ids('A'), 1); assert.ok(both.w < (await u.S.grow(u.ids('B'), 1)).w, 'nor for one you hold already');
});

test('a repair works round what you hold, even where it is something the search would not pick', async () => {
  const t = tree({ start: [['K'], 0, 0], K: [['L'], 0, 0, 'Damage if you have moved'], L: [['a', 'b'], 0, 0, 'Damage if you have moved'], a: [['A'], 0, 0], A: [[], 3, 0], b: [['B'], 0, 0], B: [[], 30, 0] }), mine = t.ids('K L');
  const g = await t.S.mend({ ids: mine.concat(t.ids('a A')), f: { d: 103, a: 100 }, w: Math.log(1.03) }, mine, 4, 3, 3); assert.strictEqual(t.names(g.ids), 'K L b B');
});

test('travel passives first fill the attribute you are short of', () => {
  const m = globalThis.WIW_ROUTE.spread([1, 2, 3, 4, 5], 2, [50, 80, 16], [62, 62, 27]); assert.deepStrictEqual([...m.values()].sort(), [1, 1, 1, 3, 3]); assert.deepStrictEqual([...globalThis.WIW_ROUTE.spread([1, 2], 3, [70, 70, 70], [62, 62, 27]).values()], [3, 3]);
});

test('asked twice, the engine is asked once', async () => { const t = tree({ start: [['A', 'B'], 0, 0], A: [[], 9, 0], B: [[], 5, 0] }); await t.S.grow([], 2); const n = t.sets(); await t.S.grow([], 2); assert.strictEqual(t.sets(), n); });

test('every skill has a line, and each point of it can be taken when its turn comes', () => {
  const lines = read('gold-lines.json'), map = read('tree-map.json'), skills = JSON.parse(fs.readFileSync(path.join(DATA, '..', 'docs', 'assets', 'calc', 'skills.json'), 'utf8')), T = JSON.parse(fs.readFileSync(path.join(DATA, '..', 'docs', 'assets', 'calc', 'tree.json'), 'utf8')), by = new Map(T.nodes.map(n => [n.id, n])), near = new Map();
  T.nodes.forEach(n => (n.e || []).forEach(([to]) => [[n.id, to], [to, n.id]].forEach(([a, b]) => { if (!near.has(a)) near.set(a, new Set()); near.get(a).add(b); }))); assert.ok(map.nodes.length);
  for (const [slug, x] of Object.entries(skills)) {
    const l = (lines[slug] || []).map(i => +String(i).split(':')[0]), got = new Set(T.nodes.filter(n => (n.c || []).includes(x.job.class)).map(n => n.id)); assert.ok(l.length >= 75 && l.length <= 83, `${slug}: ${l.length} points`); assert.strictEqual(new Set(l).size, l.length, slug); assert.ok(got.size, slug);
    l.forEach((i, k) => { assert.ok(Array.from(near.get(i) || []).some(j => got.has(j)), `${slug}: point ${k + 1}, ${(by.get(i) || {}).n}, hangs on nothing`); got.add(i); assert.ok(!((by.get(i) || {}).sd || []).some(s => /not Poisoned/.test(s)), slug); });
  }
});
