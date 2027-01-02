/*
  sets.mjs: Combos. For every skill the calculator counts, which uniques do more together than apart, two to four of them. Worked out beforehand, because it takes about a minute a skill.
  Every figure is Path of Building's, at level 70, on our finished tree, with the character dressed as the calculator opens it: ordinary Life and Resistances sit on the plain pieces, so a unique takes them off.
  The search itself takes the Resistances as found on the other pieces, so that sets are told apart by what they do; what each one leaves you short of, and what that costs until you find it, is measured at the end.
  Each piece is held against a good rare in its place: a plain piece with the two lines on it that do most (as site/static/calc/uniques.js makes one).
  Pairs to start from: data/unique-links.json (tools/links.py). --late adds those of uniques above level 65, which that tool leaves out.

  node site/build.js first, and WIW_WORK=<work folder> (tools/README.md). Parts carry on where they stopped.
  node tools/sets.mjs --late 0/4 <folder>   |   --late-join <folder>      into data/unique-links.json
  node tools/sets.mjs --find 0/4 <folder> [skill ...]   |   --join <folder>      into data/sets.json
*/
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module'; import { spawn } from 'child_process'; import { createInterface } from 'readline'; 
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), CALC = path.join(ROOT, 'docs', 'assets', 'calc'), json = (...p) => JSON.parse(fs.readFileSync(path.join(...p), 'utf8')), PAIRS = path.join(ROOT, 'data', 'unique-links.json');
const LV = 70, LINK = 1.04, MORE = 1.05, MOST = 4, LEAST = 1.1, KEEP = 0.7, EACH = 1.03; // the level; what a piece must gain by the ones beside it; what the whole must gain by being together; the largest set; the least a set is worth over good rares; the least it leaves of staying alive; the least each piece of it is worth
const list = v => (Array.isArray(v) ? v : []), [how, ...rest] = process.argv.slice(2), skills = json(CALC, 'skills.json'), U = json(CALC, 'uniques.json').filter(u => !/Flask|Charm|Jewel/.test(u.t) && u.r <= LV), BY = new Map(U.map(u => [u.n, u])), pairs = json(PAIRS), NOT = new Set(pairs.not.map(p => p.slice(0, 2).sort().join('|')));
const fine = f => f && !f.err && f.d > 0, need = createRequire(import.meta.url), RATE = need('../site/static/rate.js'), live = (x, f) => RATE.plan(x, f).live, pays = (f, was) => !(f.sp < 0 && f.sp < Math.min(0, was.sp || 0)), shape = t => t.replace(/[\d.]+/g, '#'), links = n => list(pairs.links[n]).filter(m => BY.has(m));

need('../site/static/calc/ordinary.js'); const PLAIN = globalThis.WIW_ORDINARY, W = process.env.WIW_WORK;
// a skill as the calculator opens it at this level (choose, in calc.js), on our finished tree
async function open(slug) {
  const x = skills[slug], f = path.join(W, `sets-${process.pid}.json`), sup = list(x.job.steps).filter(s => s.kind === 'support').map(s => s.name).slice(0, 5), job = { ...x.job, steps: list(x.job.steps).filter(s => s.kind !== 'support' || sup.includes(s.name)) }, wait = []; fs.writeFileSync(f, JSON.stringify(job));
  const p = spawn(path.join(W, 'ljsrc/src/luajit'), [path.join(ROOT, 'tools/sums/treeserver.lua'), f, String(LV)], { cwd: path.join(W, 'pob/src/src'), env: { ...process.env, WIW_ARMOUR: '1' }, stdio: ['pipe', 'pipe', 'ignore'] }), next = () => new Promise((a, b) => wait.push([a, b])); createInterface({ input: p.stdout }).on('line', l => { const w = wait.shift(); if (w) w[0](JSON.parse(l)); }); p.on('exit', () => wait.forEach(w => w[1](Error('the engine stopped'))));
  const hello = await next(), set = x.sets.hard, ask = q => { const r = next(); p.stdin.write(JSON.stringify({ set, ...q }) + '\n'); return r; }, L = x.job.levels[LV] || hello.made, worn = { ...L.start, ...L.items }; Object.keys(hello.worn || {}).forEach(k => { worn[k] = 'Rarity: NORMAL\n' + hello.worn[k]; }); const own = new Set(Object.entries(worn).filter(([, raw]) => /^Rarity: UNIQUE/.test(raw)).map(([s]) => s));
  const on = PLAIN.dress(worn, list(L.mods), LV), items = Object.fromEntries(Object.entries(on.own).filter(([k, v]) => v !== worn[k])); if (x.far) await ask({ cmd: 'distance', tenths: 61 }); const RES = /^\+\d+% to all Elemental Resistances$/, off = raw => raw.split('\n').filter(l => !RES.test(l)).join('\n'), res = Object.fromEntries(Object.entries(items).map(([s, raw]) => [s, raw.split('\n').find(l => RES.test(l)) || '']));
  const found = () => ask({ cmd: 'change', supports: sup, extra: { gem: null, add: [], off: [] }, mods: on.lines.concat(`+${PLAIN.resists(LV)}% to all Elemental Resistances`), items: Object.fromEntries(Object.entries(items).map(([s, raw]) => [s, off(raw)])) }), real = () => ask({ cmd: 'change', mods: on.lines, items }), now = (await found()).now; // the Resistances as found elsewhere, and as they are
  // {"name\nslot": figures} with these pieces on already, and what was there before
  const weigh = async (on, raws) => { const q = sup.length ? { supports: sup } : {}, r = (await ask({ cmd: 'weigh', worlds: [{ on, raws: raws.map(o => o.raw) }], ...q })).worlds[0], out = new Map([['', r.base]]); raws.forEach((o, i) => list((list(r.items)[i] || {}).tries).forEach(t => { if (fine(t.f) && !own.has(t.slot)) out.set(o.n + '\n' + t.slot, t.f); })); return out; };
  const together = async sets => { const q = sup.length ? { supports: sup } : {}, out = []; for (let i = 0; i < sets.length; i += 30) out.push(...(await ask({ cmd: 'together', sets: sets.slice(i, i + 30), ...q })).f); return out; };
  return { x, ask, weigh, together, own, now, real, res, end: () => { p.stdin.end(); fs.unlinkSync(f); } };
}
async function rares(o) {
  const found = await o.ask({ cmd: 'lines' }), out = {}; for (const [s, p] of Object.entries(found)) { if (o.own.has(s) || /^Jewel/.test(s)) continue;
    const has = new Set(p.raw.split('\n').map(shape)), l = list(p.lines).map(k => k.text).filter(t => !t.every(k => has.has(shape(k)))), r = list(await o.ask({ cmd: 'wear', slot: s, raws: [p.raw].concat(l.map(t => p.raw + '\n' + t.join('\n'))) }));
    const best = l.map((t, i) => ({ t, v: fine(r[i + 1]) && fine(r[0]) ? r[i + 1].d / r[0].d : 0 })).sort((a, b) => b.v - a.v).slice(0, 2).filter(k => k.v > 1.003); out[s] = [p.raw].concat(best.map(k => k.t.join('\n'))).join('\n'); }
  if (out['Ring 1'] && !o.own.has('Ring 2')) out['Ring 2'] = out['Ring 1']; return out;
}
const parts = (out, f) => { const [k, of] = rest[0].split('/').map(Number); fs.mkdirSync(out, { recursive: true }); return Object.keys(skills).filter(f).filter((_, i) => i % of === k).filter(s => !fs.existsSync(path.join(out, s + '.json'))); };

if (how === '--late') {
  const out = rest[1], late = U.filter(u => u.r > 65); for (const slug of parts(out, s => pairs.skills.includes(s))) {
    const o = await open(slug), one = await o.weigh({}, U), b = one.get('').d, got = []; for (const a of late) { const at = Array.from(one.keys()).find(k => k.startsWith(a.n + '\n')); if (!at) continue; const s = at.split('\n')[1], r = await o.weigh({ [s]: a.raw }, U.filter(u => u !== a)), A = r.get('').d / b; if (!(A > 0)) continue;
      r.forEach((f, k) => { const [n, t] = k.split('\n'), alone = one.get(k); if (k && t !== s && alone && f.d / b > MORE * A * alone.d / b && f.d / b > MORE * Math.max(1, A, alone.d / b) && !NOT.has([a.n, n].sort().join('|'))) got.push([a.n, n]); }); }
    o.end(); fs.writeFileSync(path.join(out, slug + '.json'), JSON.stringify(got)); console.log(slug, got.length);
  } process.exit(0);
}
if (how === '--late-join') { const L = new Map(Object.entries(pairs.links).map(([n, l]) => [n, new Set(l)])), add = (a, b) => L.set(a, (L.get(a) || new Set()).add(b)); fs.readdirSync(rest[0]).forEach(f => json(rest[0], f).forEach(([a, b]) => { add(a, b); add(b, a); })); pairs.links = Object.fromEntries(Array.from(L.keys()).sort().map(n => [n, Array.from(L.get(n)).sort()])); fs.writeFileSync(PAIRS, JSON.stringify(pairs, null, 0)); console.log(L.size, 'uniques with a partner'); }

if (how === '--find') {
  const out = rest[1], only = rest.slice(2); for (const slug of parts(out, s => !only.length || only.includes(s))) {
    const t0 = Date.now(), o = await open(slug), R = await rares(o), good = Object.entries(R).map(([s, raw]) => ({ n: '=' + s, raw })), one = await o.weigh({}, U.concat(good)), base = one.get(''); if (!fine(base)) { o.end(); fs.writeFileSync(path.join(out, slug + '.json'), '{}'); continue; }
    // what a piece does over the good rare in its place, with these on already
    const over = (m, n, s) => { const f = m.get(n + '\n' + s), r = m.get('=' + s + '\n' + s); return fine(f) && fine(r) && pays(f, r) ? [f.d / r.d, live(o.x, f) / live(o.x, r)] : null; };
    const at = new Map(); one.forEach((f, k) => { const [n, s] = k.split('\n'); if (k && n[0] !== '=') { const v = over(one, n, s); if (v) at.set(n, (at.get(n) || []).concat({ n, s, v })); } });
    // a ring that copies the other is judged on its own beside a good rare, which is what it would copy
    for (const u of U.filter(u => /^Reflects opposite Ring$/m.test(u.raw))) for (const c of list(at.get(u.n))) { const other = c.s === 'Ring 1' ? 'Ring 2' : 'Ring 1'; if (!R[other]) continue; const v = over(await o.weigh({ [other]: R[other] }, [u].concat(good.filter(g => g.n === '=' + c.s))), u.n, c.s); if (v) c.v = v; }
    const pieces = n => at.get(n) || [], id = p => p.map(c => c.n).sort().join('|'), score = v => Math.log(v[0]) + 0.5 * Math.min(0, Math.log(v[1])), tops = Array.from(at.values()).map(l => l[0]).sort((a, b) => score(b.v) - score(a.v)).slice(0, 5).map(c => c.n), seen = new Set(), all = [];
    const grow = async sets => { const got = []; for (const w of sets) {
      const names = Array.from(new Set(w.p.flatMap(c => links(c.n)).concat(w.p.length > 1 ? tops : []))).filter(n => at.has(n) && !w.p.some(c => c.n === n || NOT.has([c.n, n].sort().join('|')))); if (!names.length) continue;
      const m = await o.weigh(Object.fromEntries(w.p.map(c => [c.s, BY.get(c.n).raw])), names.map(n => BY.get(n)).concat(good.filter(g => names.some(n => pieces(n).some(c => '=' + c.s === g.n))))); names.forEach(n => pieces(n).forEach(c => { if (w.p.some(q => q.s === c.s)) return; const v = over(m, n, c.s); if (!v || v[0] / c.v[0] < LINK || v[0] < EACH) return; const p = w.p.concat(c), k = id(p); if (seen.has(k)) return; seen.add(k); got.push({ p, v: [w.v[0] * v[0], w.v[1] * v[1]] }); })); } all.push(...got); return got; };
    const bestOf = (sets, n) => { const keep = new Set(), by = new Map(); sets.slice().sort((a, b) => score(b.v) - score(a.v)).forEach(s => s.p.forEach(c => { const l = by.get(c.n) || []; if (l.length < n) { l.push(s); by.set(c.n, l); keep.add(s); } })); return Array.from(keep); };
    let pool = await grow(Array.from(at.keys()).filter(n => links(n).length).map(n => ({ p: [pieces(n)[0]], v: pieces(n)[0].v }))); for (let n = 3; n <= MOST && pool.length; n++) pool = await grow(bestOf(pool, n === 3 ? 2 : 1));
    // the real thing: every piece on, each alone, and each changed for its rare
    const proved = []; for (const s of bestOf(all.filter(s => s.v[0] > LEAST), 2)) { let p = s.p; for (;;) {
      if (p.length < 2 || proved.some(q => id(q.p) === id(p))) break; const [w, n] = await o.together([c => BY.get(c.n).raw, c => R[c.s] || ''].map(of => Object.fromEntries(p.map(c => [c.s, of(c)])))); if (!fine(w) || !fine(n) || !pays(w, n)) break;
      // each piece changed for its rare with the others on, and without each of its lines: what it adds, and which line does the work
      const looked = []; for (const c of p) { const raw = BY.get(c.n).raw, l = raw.split('\n'), at = l.findIndex(t => /^Implicits: /.test(t)), from = at + 1 + +(l[at] || ': 0').split(': ')[1], own = l.map((_, i) => i).filter(i => i >= from), m = await o.weigh(Object.fromEntries(p.filter(q => q !== c).map(q => [q.s, BY.get(q.n).raw])), [{ n: 'all', raw }, { n: 'rare', raw: R[c.s] || '' }].filter(k => k.raw).concat(own.map(i => ({ n: '' + i, raw: l.filter((_, k) => k !== i).join('\n') })))), f = k => m.get(k + '\n' + c.s), full = f('all');
        const gone = own.map(i => ({ t: l[i], v: full && f(i) ? full.d / f(i).d : 1 })).sort((a, b) => b.v - a.v)[0]; looked.push({ v: full && f('rare') ? full.d / f('rare').d : 1, why: gone && gone.v > 1.02 ? gone.t : undefined }); }
      const worst = looked.map((k, i) => ({ i, v: k.v })).sort((a, b) => a.v - b.v)[0]; if (worst.v < EACH) { p = p.filter((_, i) => i !== worst.i); continue; }
      const gain = w.d / n.d, each = p.map(c => c.v[0]), apart = each.reduce((a, b) => a * b, 1), alive = live(o.x, w) / live(o.x, n); if (gain >= LEAST && gain > apart * MORE && gain > Math.max(...each) * MORE && alive >= KEEP) proved.push({ p: p.map((c, i) => ({ n: c.n, s: c.s, alone: each[i], why: looked[i].why })), gain, apart, alive, d: w.d, was: n.d, drain: w.lr < 0 ? -w.lr / w.life : 0, never: w.miss || {}, dry: [w, n].map(f => (RATE.alone(o.x) ? 999 : Math.round(RATE.plan(o.x, f).dry || 999))), r: Math.max(...p.map(c => BY.get(c.n).r)) }); break; } }
    // the same sets with the Resistances of the pieces they replace gone, as the calculator will open them
    if (proved.length) { await o.real(); const f = await o.together(proved.flatMap(s => [Object.fromEntries(s.p.map(c => [c.s, BY.get(c.n).raw])), Object.fromEntries(s.p.map(c => [c.s, R[c.s] + (o.res[c.s] ? '\n' + o.res[c.s] : '')]))])); proved.forEach((s, i) => { const [w, n] = [f[2 * i], f[2 * i + 1]]; s.first = live(o.x, w) / live(o.x, n); s.short = Object.fromEntries(Object.entries(w.miss || {}).filter(([k, v]) => v > Math.max((n.miss || {})[k] || 0, s.never[k] || 0)).map(([k, v]) => [k, v - (s.never[k] || 0)])); s.d = w.d; s.gain = w.d / n.d; }); }
    const single = Object.fromEntries(Array.from(at.entries()).map(([n, l]) => [n, l.sort((a, b) => b.v[0] - a.v[0])[0].v.map(v => +v.toFixed(3))]).filter(([, v]) => v[0] > 1.02)); proved.sort((a, b) => b.gain - a.gain);
    o.end(); fs.writeFileSync(path.join(out, slug + '.json'), JSON.stringify({ d: base.d, single, sets: proved })); console.log(slug, proved.length, 'sets', Math.round((Date.now() - t0) / 1000) + 's', proved.slice(0, 3).map(s => s.p.map(c => c.n).join(' + ') + ' x' + s.gain.toFixed(2)).join('; '));
  } process.exit(0);
}

if (how === '--join') { // one file for the page: the sets of each skill, and for a unique with none the skills it does most for by itself
  const names = [], at = new Map(), no = n => { if (!at.has(n)) { at.set(n, names.length); const u = BY.get(n); names.push([n, u.s, u.t]); } return at.get(n); }, two = v => +v.toFixed(3), sets = {}, alone = {}, lacks = raw => raw.split('\n').filter(t => /^(You have no |You cannot |You can't |Cannot |Can't )/i.test(t)), all = [];
  for (const f of fs.readdirSync(rest[0]).sort()) { const j = json(rest[0], f), k = f.slice(0, -5); if (!j.sets) continue; if (j.sets.length) sets[k] = j.sets.map(s => ({ p: s.p.map(c => [no(c.n), c.s, two(c.alone), c.why || (/^Reflects opposite Ring$/m.exec(BY.get(c.n).raw) || [''])[0]]), g: two(s.gain), a: two(s.apart), l: two(s.alive), d: Math.round(s.d), r: s.r, ...(Object.keys(s.short).length ? { m: s.short, f: two(s.first) } : {}), ...(s.dry[0] < 20 && s.dry[0] < s.dry[1] ? { dry: s.dry[0] } : {}), ...(s.drain ? { x: two(s.drain) } : {}), ...(s.p.some(c => lacks(BY.get(c.n).raw).length) ? { no: s.p.flatMap(c => lacks(BY.get(c.n).raw).map(t => [no(c.n), t])) } : {}) })); Object.entries(j.single).forEach(([n, v]) => { if (v[1] >= KEEP) all.push([n, k, v[0]]); }); }
  all.sort((a, b) => b[2] - a[2]).forEach(([n, k, v]) => { const l = alone[no(n)] = alone[no(n)] || []; if (l.length < 6) l.push([k, v]); });
  fs.writeFileSync(path.join(ROOT, 'data', 'sets.json'), JSON.stringify({ about: 'Uniques that do more together than apart, for each skill: our own sums on Path of Building, level 70, each piece against a good rare in its place (tools/sets.mjs)', level: LV, names, sets, alone }).replace(/"sets":\{|\]\}\],|\}\],"/g, m => m + '\n'.repeat(m === '"sets":{' ? 1 : 0))); console.log(names.length, 'uniques,', Object.values(sets).flat().length, 'sets on', Object.keys(sets).length, 'skills');
}
