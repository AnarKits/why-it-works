/*
  gold-line.mjs: each skill's line through the campaign, worked out beforehand: the points in the order to take them, up to level 64. One line, that only ever grows:
  each stretch of it is judged at the level its points come at, with plain gear and a boss of that level, exactly as the calculator opens the skill (choose, in calc.js),
  and nothing taken earlier is given back. The page starts from it and bends it to what is really worn (route.js, path.js).

  node site/build.js first. node tools/gold-line.mjs --part 0/4 <out.json> [slug,slug]  (carries on where it stopped)   |   node tools/gold-line.mjs --join <out.json> ...   |   node tools/gold-line.mjs --order [slug,slug]
  Run it after a change of route.js, of the engine or of the finished trees.
*/
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { createInterface } from 'readline'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { start, unpack } from '../site/static/calc/engine.mjs';
const require = createRequire(import.meta.url), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'docs', 'assets', 'calc'), FILE = path.join(ROOT, 'data', 'gold-lines.json'), [how, ...rest] = process.argv.slice(2);
require('../site/static/calc/ordinary.js'); require('../site/static/calc/route.js'); const PLAIN = globalThis.WIW_ORDINARY, RATE = require('../site/static/rate.js');
const list = v => (Array.isArray(v) ? v : []), plain = i => +String(i).split(':')[0], pointsAt = l => l - 1 + ([[61, 20], [54, 16], [46, 12], [33, 8], [16, 4]].find(q => l >= q[0]) || [0, 0])[1], KINDS = ['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'], AT = [12, 20, 31, 45, 57, 64];
const ASKS = new RegExp(/ASKS = \/(.*)\/i;/.exec(fs.readFileSync(path.join(ROOT, 'site/static/calc/calc.js'), 'utf8').replace(/\/i, [\s\S]*?;/, '/i;'))[1], 'i');
// Path of Building itself, where it is set up (WIW_WORK, tools/README.md): the same sums, two or three times as fast. Otherwise the page's own engine
const W = process.env.WIW_WORK, packed = W ? null : { pack: await unpack(fs.readFileSync(path.join(OUT, 'engine.bin'))), wasmBinary: fs.readFileSync(path.join(OUT, 'lua.wasm')) }; let shared = null, count = 0;
async function engine(job, lvl) {
  if (!W) { shared = shared || await start(packed); return { hello: shared.job(job, lvl), ask: async q => shared.ask(q), end() {} }; }
  const f = path.join(W, `gold-${process.pid}-${count++}.json`), wait = []; fs.writeFileSync(f, JSON.stringify(job)); const p = spawn(path.join(W, 'ljsrc/src/luajit'), [path.join(ROOT, 'tools/sums/treeserver.lua'), f, String(lvl)], { cwd: path.join(W, 'pob/src/src'), env: { ...process.env, WIW_ARMOUR: '1' }, stdio: ['pipe', 'pipe', 'ignore'] }), next = () => new Promise((a, b) => wait.push([a, b]));
  createInterface({ input: p.stdout }).on('line', l => { const w = wait.shift(); if (w) w[0](JSON.parse(l)); }); p.on('exit', () => wait.forEach(w => w[1](Error('the engine stopped')))); const hello = await next(); return { hello, ask: q => { const r = next(); p.stdin.write(JSON.stringify(q) + '\n'); return r; }, end() { p.stdin.end(); fs.unlinkSync(f); } };
}
// a skill at a level as the calculator opens it, with no passives
const EVERY = JSON.parse(fs.readFileSync(path.join(OUT, 'skills.json'), 'utf8'));
async function open(x, lvl) {
  const page = x.job.steps.filter(s => s.kind === 'support').map(s => s.name).slice(0, lvl < 41 ? 2 : 5), job = Object.assign({ combos: true }, x.job, { config: Object.assign({ enemyIsBoss: 'Boss' }, x.job.config), steps: x.job.steps.filter(q => q.kind !== 'support' || page.includes(q.name)) });
  const e = await engine(job, lvl), hello = e.hello, L = x.job.levels[lvl] || hello.made, own = Object.assign({}, L.start, L.items); Object.keys(hello.worn || {}).forEach(k => { own[k] = 'Rarity: NORMAL\n' + hello.worn[k]; }); const on = PLAIN.dress(own, list(L.mods), lvl), items = {}; Object.keys(on.own).forEach(k => { if (on.own[k] !== own[k]) items[k] = on.own[k]; });
  if (x.far) await e.ask({ cmd: 'distance', tenths: 20 }); const c = await e.ask({ cmd: 'config', input: PLAIN.stage(lvl) }); if (c.error) throw Error(c.error); const zero = (await e.ask({ cmd: 'change', supports: page, extra: { gem: null, add: [], off: [] }, mods: on.lines, items, set: [] })).now; if (zero.err) throw Error(zero.err);
  const web = new Map((await e.ask({ cmd: 'tree' })).nodes.map(n => [n.id, n])), taken = (await e.ask({ cmd: 'about', set: [] })).taken || {}, p = Math.max(0, ...KINDS.map(k => (taken[k] && taken[k].most ? taken[k].hit / taken[k].most : 0))), turn = zero.ri > zero.rs && zero.ri > zero.rd ? 3 : zero.rd > zero.rs ? 2 : 1;
  const mark = i => (web.get(i).attr ? i + ':' + turn : i), truly = f => RATE.plan(x, f).live, kept = new Set(x.sets.hard.concat(x.sets.tough).map(plain).filter(i => web.has(i))), known = new Map(), memo = {}, alone = !list((await e.ask({ cmd: 'runs', list: true, set: [] })).own).length;
  const route = (stray, safe) => globalThis.WIW_ROUTE({ lasts: p ? 1 / p : 0, safe: safe || globalThis.WIW_ROUTE.safe(x, EVERY), memo: safe ? { beside: memo.beside, part: memo.part, looked: memo.looked, split: memo.split } : memo,  web, ask: e.ask, mark, truly, list, on: () => true, asks: ASKS, kept, weapon: x.weapon, zero, frail: Math.max(0, Math.min(1, (p - 0.05) * 10)), points: pointsAt(lvl), lens: 'd', known, stray, steady: f => (RATE.alone(x) ? f.d : RATE.held(RATE.plan(x, f), 20, lvl)), dries: f => !RATE.alone(x) && (RATE.plan(x, f).dry || 20) < 20, mods: on.lines, alone });
  return { web, ask: e.ask, zero, truly, mark, kept, turn, isAttr: i => web.get(i).attr, end: e.end, near: route(), free: route(0.97), make: route, hits: p ? 1 / p : 0 };
}
if (how === '--part') {
  const [k, of] = rest[0].split('/').map(Number), out = rest[1], got = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {}, all = JSON.parse(fs.readFileSync(path.join(OUT, 'skills.json'), 'utf8')), some = rest[2] ? rest[2].split(',') : Object.keys(all);
  const before = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {}; // the line there was, to set the new one beside
  for (const slug of some.filter((_, i) => i % of === k)) {
    if (got[slug]) continue; const x = all[slug], t = Date.now(), full = new Set(x.sets.hard.map(plain)); let lines = [{ ids: [], sum: 0, by: {}, att: {} }], last, ahead = null;
    // besides the two best, some lines are planned from their end: the best tree at a later level first, and then the order to take it in. to: that tree, by: the step it is full at
    for (const k of [2, AT.length - 1]) { const l = AT[k], s = await open(x, l), n = pointsAt(l), a = await s.free.mend(await s.free.grow([], n), [], n, 4, 3, 1400), b = await s.near.mend(await s.near.grow([], n), [], n, 4, 3, 1400); lines.push({ ids: [], sum: 0, by: {}, att: {}, till: k, to: new Set((s.free.worth(a.f, a.ids) >= s.free.worth(b.f, b.ids) ? a : b).ids) }); s.end(); }
    lines.push({ ids: [], sum: 0, by: {}, att: {}, till: AT.length - 1, to: new Set(x.sets.hard.map(plain)) });
    ahead = W ? open(x, AT[0]) : null;
    // the best two lines so far are both carried on, each four ways: freely, towards the finished tree, through it alone, and in its own order
    for (const [z, l] of AT.entries()) {
      const s = W ? await ahead : await open(x, l), n = pointsAt(l), found = new Map(); if (W && AT[z + 1]) { ahead = open(x, AT[z + 1]); ahead.catch(() => {}); } last = s;
      for (const o of lines) {
        if (o.to) { const g = await s.free.grow(o.ids, n, o.to); found.set('to' + found.size, { g, from: o }); continue; }
        const ways = [await s.free.grow(o.ids, n), await s.near.grow(o.ids, n), await s.near.grow(o.ids, n, s.kept)]; { const ids = s.near.fit(o.ids, x.sets.hard.map(plain), n), g = (await s.near.sums([ids]))[0]; if (!g.err) ways.push({ ids, f: g, w: s.near.worth(g, ids) }); } if (!z) for (let i = 0; i < 2; i++) { const not = new Set(ways.filter((_, j) => j !== 2 && j !== 3).map(w => w.ids.find(s.near.named))); ways.push(await s.free.grow([], n, null, null, undefined, not)); }
        const best = Array.from(new Map(ways.sort((a, b) => b.w - a.w).map(w => [w.ids.slice().sort().join(), w])).values()).slice(0, z ? 2 : 3); for (const w of best) { const g = await s.free.mend(w, o.ids, n, 3, 3, 700); found.set(g.ids.slice().sort().join(), { g, from: o }); }
      }
      // a line is worth what it is at the end of the stretch, and as much again what it is on average on the way there
      for (const o of found.values()) { const had = o.from.ids; o.ids = await s.near.sorted(had, o.g.ids); const r = await s.near.sums(o.ids.slice(had.length).map((_, i) => o.ids.slice(0, had.length + i + 1))), w = r.map((f, i) => s.near.worth(f, o.ids.slice(0, had.length + i + 1))); o.sum = o.from.sum + (o.g.w + w.reduce((a, b) => a + b, 0) / Math.max(1, w.length)) / 2; }
      // at the end, every point that has to be given back counts against a line
      const cost = o => (z === AT.length - 1 ? 0.01 * o.g.ids.filter(i => !full.has(i)).length : 0), top = Array.from(found.values()).sort((a, b) => b.sum - cost(b) - a.sum + cost(a)), next = []; const old = x.sets.hard.slice(0, n).map(plain), f = (await s.near.sums([old]))[0];
      const most = Math.max(...top.map(o => o.g.w)), live = top.filter(o => z || o.g.w > most / 2); // a line that gives next to nothing for the first twelve levels is no line for someone new, wherever it ends
      const best = z === AT.length - 1 ? top.slice(0, 1) : live.slice(0, 2).map(o => ({ ...o, end: true })).concat(live.filter(o => o.from.to && o.from.till > z));
      for (const o of best) next.push({ to: o.end ? undefined : o.from.to, till: o.from.till, att: Object.assign({}, o.from.att, { [l]: ['str', 'dex', 'int', 'rs', 'rd', 'ri'].map(k => o.g.f[k] || 0) }), ids: o.ids, sum: o.sum, by: Object.assign({}, o.from.by, { [l]: [o.g.f.d / s.zero.d, s.truly(o.g.f) / s.truly(s.zero), f.err ? 0 : f.d / s.zero.d, f.err ? 0 : s.truly(f) / s.truly(s.zero), o.g.w, s.near.worth(f, old)].map(v => Math.round(v * 1000) / 1000) }) }); lines = next; s.end();
    }
    // its travel passives, stretch by stretch: the sums had all of them on the skill's own attribute
    const given = new Map(), end = lines[0]; const bare = l => { const v = end.att[l].slice(); v[last.turn - 1] -= 5 * end.ids.slice(0, pointsAt(l)).filter(last.isAttr).length; return v; };
    for (const [z, l] of AT.entries()) { const v = end.att[l], so = end.ids.slice(0, pointsAt(l)).filter(last.isAttr), old = so.filter(i => given.has(i)), have = v.slice(0, 3); have[last.turn - 1] -= 5 * so.length; old.forEach(i => { have[given.get(i) - 1] += 5; }); globalThis.WIW_ROUTE.spread(so.filter(i => !given.has(i)), last.turn, have, v.slice(3), have.map((h, j) => Math.max(...AT.slice(z).map(m => { const u = bare(m); return h + u[j + 3] - u[j] - (h - bare(l)[j]); })))).forEach((k, i) => given.set(i, k)); }
    // the figures that go out are summed once more, on the very points and attributes that go out, and beside them the finished tree's own first points
    const ids = end.ids.map(i => (given.has(i) ? i + ':' + given.get(i) : i)), by = {};
    for (const l of AT) { const s = await open(x, l), n = pointsAt(l), mine = ids.slice(0, n), old = x.sets.hard.slice(0, n).map(String), was = (before[slug] || []).slice(0, n), [f, g, h] = await s.ask({ cmd: 'eval', sets: [mine, old, was] }); if (f.err) throw Error(slug + ' at ' + l + ': ' + f.err); await s.near.sums([[]]); by[l] = [f.d / s.zero.d, s.truly(f) / s.truly(s.zero), g.err ? 0 : g.d / s.zero.d, g.err ? 0 : s.truly(g) / s.truly(s.zero), s.near.worth(f, mine.map(plain)), s.near.worth(g, old.map(plain)), was.length && !h.err ? s.near.worth(h, was.map(plain)) : 0].map(v => Math.round(v * 1000) / 1000); s.end(); }
    end.by = by; got[slug] = { ids, by }; fs.writeFileSync(out, JSON.stringify(got)); const under = Object.entries(end.by).filter(([, v]) => v[4] < v[5] - 0.03).map(([l]) => l); if (under.length) console.log(slug, 'is below the finished tree\'s own order at', under.join()); console.log(slug, Math.round((Date.now() - t) / 1000) + ' s', Object.entries(lines[0].by).map(([l, v]) => `${l}: x${v[0].toFixed(2)}/${v[1].toFixed(2)}`).join('  '));
  }
  process.exit(0);
} else if (how === '--prove') {
  // the proof: with so few points that every tree there is can be summed, how near does the search come to the best of them? node tools/gold-line.mjs --prove <out.json> [slug,slug] [most trees]
  const out = rest[0], got = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {}, all = JSON.parse(fs.readFileSync(path.join(OUT, 'skills.json'), 'utf8')), lines = JSON.parse(fs.readFileSync(FILE, 'utf8')), MOST = +rest[2] || 6000, key = l => l.slice().sort((a, b) => a - b).join();
  for (const slug of rest[1] ? rest[1].split(',') : JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'gold-test-set.json'), 'utf8'))) {
    if (got[slug]) continue; const x = all[slug], t = Date.now(); let s = await open(x, 12), R = s.free, layers = [new Map([['', []]])];
    // every tree of 1, 2, 3 ... points that hangs on to the start
    for (let total = 1; ; ) { const next = new Map(); for (const ids of layers[layers.length - 1].values()) { const has = new Set(ids); for (const i of R.start.concat(ids)) for (const k of R.around(i)) if (!has.has(k)) { const l = ids.concat(k), q = key(l); if (!next.has(q)) next.set(q, l); } } total += next.size; if (total > MOST || layers.length > 11) break; layers.push(next); }
    const k = layers.length - 1; s.end(); s = await open(x, Math.max(2, k + 1)); R = s.free; const sets = layers.flatMap(m => Array.from(m.values())), f = await R.sums(sets), w = new Map(sets.map((l, i) => [key(l), R.worth(f[i], l)])), W = l => w.get(key(l));
    // the best tree of k points, and the best way there: most worth added up over every point on the way
    const area = new Map([['', 0]]); for (let n = 1; n <= k; n++) for (const [q, l] of layers[n]) { let best = -1e9; for (const i of l) { const p = key(l.filter(j => j !== i)); if (area.has(p)) best = Math.max(best, area.get(p)); } area.set(q, best + w.get(q)); }
    const ends = Array.from(layers[k].values()), bestEnd = Math.max(...ends.map(W)), bestWay = Math.max(...ends.map(l => area.get(key(l)))), way = l => l.reduce((a, _, i) => a + W(l.slice(0, i + 1)), 0);
    const g = await R.grow([], k), mine = await R.sorted([], g.ids), m = await R.mend(g, [], k, 3, 3, 700), mended = await R.sorted([], m.ids), pub = lines[slug].slice(0, k).map(plain);
    // the plainest rival: always the one next passive that adds most
    const one = []; for (let n = 0; n < k; n++) { const has = new Set(one); let b = null; for (const i of R.start.concat(one)) for (const j of R.around(i)) if (!has.has(j) && (!b || W(one.concat(j)) > W(one.concat(b)))) b = j; one.push(b); }
    if (process.env.WIW_SHOW) { const web = s.web, nm = l => l.map((i, j) => `${web.get(i).n}${web.get(i).attr ? '*' : ''}${s.kept.has(i) ? '' : '!'} ${W(l.slice(0, j + 1)).toFixed(3)}`).join(' > '), top = ends.slice().sort((a, b) => area.get(key(b)) - area.get(key(a)))[0], back = []; for (let l = top; l.length;) { const i = l.slice().sort((p, q) => (area.get(key(l.filter(j => j !== q))) ?? -1e9) - (area.get(key(l.filter(j => j !== p))) ?? -1e9))[0]; back.unshift(i); l = l.filter(j => j !== i); } console.log('BEST', nm(back)); console.log('GROW', nm(mine)); console.log('STEP', nm(one)); }
    const r = v => Math.round(v * 1000) / 1000, inSet = l => w.has(key(l));
    got[slug] = { points: k, trees: sets.length, bestEnd: r(bestEnd), bestWay: r(bestWay), grow: [r(W(mine)), r(way(mine))], mend: [r(W(mended)), r(way(mended))], line: inSet(pub) ? [r(W(pub)), r(way(pub))] : null, step: [r(W(one)), r(way(one))] };
    fs.writeFileSync(out, JSON.stringify(got)); console.log(slug, JSON.stringify(got[slug]), Math.round((Date.now() - t) / 1000) + ' s'); s.end();
  }
  process.exit(0);
} else if (how === '--beside') {
  // two sets of lines beside each other, summed the same way: at the end of each stretch, and on average over every point of it. node tools/gold-line.mjs --beside <new.json,...> <out.json> [old.json,...]
  const read = l => Object.assign({}, ...l.split(',').map(f => { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return Object.fromEntries(Object.entries(d).map(([s, o]) => [s, o.ids || o])); })), A = read(rest[0]), B = rest[2] ? read(rest[2]) : JSON.parse(fs.readFileSync(FILE, 'utf8')), all = JSON.parse(fs.readFileSync(path.join(OUT, 'skills.json'), 'utf8')), out = rest[1], got = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
  for (const slug of Object.keys(A)) { if (got[slug] || !B[slug]) continue; const by = {}; let from = 0;
    for (const l of AT) { const s = await open(x(slug), l), n = pointsAt(l); await s.near.sums([[]]); const row = []; for (const ids of [A[slug], B[slug]]) { const sets = []; for (let k = from + 1; k <= n; k++) sets.push(ids.slice(0, k).map(String)); const f = []; for (let i = 0; i < sets.length; i += 24) f.push(...await s.ask({ cmd: 'eval', sets: sets.slice(i, i + 24) })); const w = f.map((g, i) => s.near.worth(g, sets[i].map(plain))), e = f[f.length - 1]; row.push(w[w.length - 1], w.reduce((a, b) => a + b, 0) / w.length, e.d / s.zero.d, s.truly(e) / s.truly(s.zero)); } by[l] = row.map(v => Math.round(v * 1000) / 1000); from = n; s.end(); }
    got[slug] = by; fs.writeFileSync(out, JSON.stringify(got)); console.log(slug, AT.map(l => `${l}: ${(by[l][0] - by[l][4] >= 0 ? '+' : '') + (by[l][0] - by[l][4]).toFixed(2)}/${(by[l][1] - by[l][5] >= 0 ? '+' : '') + (by[l][1] - by[l][5]).toFixed(2)}`).join('  ')); }
  process.exit(0); function x(s) { return all[s]; }
} else if (how === '--settings') {
  // the survival settings tried beside each other and beside the rule there is: node tools/gold-line.mjs --settings <out.json> slug,slug [level,level]
  const all = JSON.parse(fs.readFileSync(path.join(OUT, 'skills.json'), 'utf8')), out = rest[0], got = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {}, SETS = Object.assign({ now: null }, ...[6, 9, 12].flatMap(x0 => [2, 3, 4].map(B => ({ [x0 + '/' + B]: { x0, B } }))));
  for (const slug of rest[1].split(',')) for (const l of (rest[2] || '12,31,64').split(',').map(Number)) { const key = slug + '@' + l; if (got[key]) continue; const s = await open(all[slug], l), n = pointsAt(l), row = { hits: s.hits }; await s.near.grow([], 1);
    for (const [k, safe] of Object.entries(SETS)) { const R = safe ? s.make(undefined, safe) : s.near, g = await R.grow([], n); row[k] = { ids: g.ids.map(plain), d: g.f.d / s.zero.d, a: s.truly(g.f) / s.truly(s.zero) }; }
    s.end(); got[key] = row; fs.writeFileSync(out, JSON.stringify(got)); console.log(key, 'hits', row.hits.toFixed(1), Object.keys(SETS).map(k => `${k} x${row[k].d.toFixed(2)}/${row[k].a.toFixed(2)}`).join('  ')); }
  process.exit(0);
} else if (how === '--order') {
  // a build counted on a tree of its own has that tree as a heap: here it is put in the order to take it, best road first, so that it can be walked and compared (tools/calc/build-starts.py --join reads the file)
  const f = path.join(ROOT, 'data', 'build-orders.json'), got = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, all = JSON.parse(fs.readFileSync(path.join(OUT, 'skills.json'), 'utf8'));
  for (const slug of rest[0] ? rest[0].split(',') : Object.keys(all).filter(s => all[s].est && all[s].est.own)) { const x = all[slug], s = await open(x, 64), at = new Map(x.sets.hard.map(i => [plain(i), i])), ids = await s.near.sorted([], x.sets.hard.map(plain)); s.end(); if (ids.length !== at.size) throw Error(slug + ': not every point came along'); got[slug] = ids.map(i => at.get(i)); console.log(slug, ids.length); }
  fs.writeFileSync(f, JSON.stringify(got) + '\n'); process.exit(0);
} else if (how === '--join') {
  const got = Object.assign(fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {}, ...rest.map(f => Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(f, 'utf8'))).map(([s, o]) => [s, o.ids])))), all = Object.keys(JSON.parse(fs.readFileSync(path.join(OUT, 'skills.json'), 'utf8'))), none = all.filter(s => !got[s]); if (none.length) throw Error('no line for ' + none.join(', '));
  fs.writeFileSync(FILE, '{\n' + all.sort().map(s => JSON.stringify(s) + ':' + JSON.stringify(got[s])).join(',\n') + '\n}\n'); console.log(all.length, 'lines');
}
