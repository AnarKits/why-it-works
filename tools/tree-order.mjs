/*
  tree-order.mjs: puts the points of every finished tree in data/calc.json and data/others.json in the order to take them, the road that gives most for its points first.
  The calculator opens a skill at any level with as many of them, from the front, as that level has points. Run it after new finished trees.

  node site/build.js first. node tools/tree-order.mjs --part 0/4 <out.json>  (carries on where it stopped)   |   node tools/tree-order.mjs --join <out.json> ...
*/
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url'; import { start, unpack } from '../site/static/calc/engine.mjs';
const require = createRequire(import.meta.url), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'docs', 'assets', 'calc'), FILES = ['calc.json', 'others.json'].map(f => path.join(ROOT, 'data', f)), made = FILES.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), calc = Object.assign({}, ...made), [how, ...rest] = process.argv.slice(2);
const list = v => (Array.isArray(v) ? v : []), plain = i => +String(i).split(':')[0], pointsAt = l => (l >= 65 ? 88 + l - 65 : l - 1 + ([[61, 20], [54, 16], [46, 12], [33, 8], [16, 4]].find(q => l >= q[0]) || [0, 0])[1]);
if (how === '--part') {
  const [k, of] = rest[0].split('/').map(Number), out = rest[1], got = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
  const e = await start({ pack: await unpack(fs.readFileSync(path.join(OUT, 'engine.bin'))), wasmBinary: fs.readFileSync(path.join(OUT, 'lua.wasm')) });
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(OUT, 'todo.js'), 'utf8'), ctx); const { CALC: C } = require('../site/templates/words');
  for (const slug of Object.keys(calc).filter((_, i) => i % of === k)) {
    if (got[slug]) continue; const x = calc[slug], hard = x.sets.hard; e.job(x.job, 65); const web = new Map(e.ask({ cmd: 'tree' }).nodes.map(n => [n.id, n]));
    const D = ctx.window.WIW_TODO({ C, list, plain, say: t => t, setOf: b => (b.tree === 'none' ? [] : hard), web: () => web, ask: async q => e.ask(q), truly: f => f.ehp, care: s => s[0] - 1 }), r = await D.find({ zero: {}, tree: 'hard' }, () => true);
    const at = new Map(hard.map(i => [plain(i), i])), order = r && r.ways.flatMap(w => w.ids).concat(r.loose || []).map(i => at.get(i)); if (!order || order.length !== hard.length) { console.log(slug, 'left as it was'); got[slug] = { order: hard }; continue; }
    const by = {}; for (const l of [20, 41, 52]) { e.job(x.job, l); const n = pointsAt(l), s = x.sets.steps, f = e.ask({ cmd: 'eval', sets: [order.slice(0, n), s.length <= n ? s : [], order.slice(0, s.length)] }); by[l] = f.map(q => [q.d, q.ehp, Math.max(0, q.rs - q.str), Math.max(0, q.rd - q.dex), Math.max(0, q.ri - q.int)].map(v => Math.round(v * 10) / 10)); }
    got[slug] = { order, by }; fs.writeFileSync(out, JSON.stringify(got));
  }
} else if (how === '--join') {
  const got = Object.assign({}, ...rest.map(f => JSON.parse(fs.readFileSync(f, 'utf8')))); let n = 0; Object.keys(calc).forEach(s => { const o = got[s] && got[s].order; if (!o || o.slice().sort().join() !== calc[s].sets.hard.slice().sort().join()) throw Error(s + ': run its part again'); calc[s].sets.hard = o; n++; }); FILES.forEach((f, i) => fs.writeFileSync(f, JSON.stringify(made[i]) + (/\n$/.test(fs.readFileSync(f, 'utf8')) ? '\n' : ''))); console.log(n, 'trees in order');
} else console.log('--part k/n <out.json>, or --join <out.json> ...');
