/*
  The practice packs: what a skill's Mapping score is tried on. data/foes.csv is the chart; change it there.

  node tools/foes.mjs                       works the chart out for every skill, from what was measured last time (seconds)
  node tools/foes.mjs --measure             measures every skill in the engine first, at each stage of the chart (minutes). Needed after new skills, trees or a new engine
  node tools/foes.mjs --check <mods.json>   holds the chart against an export of the game's modifiers (repoe-fork.github.io/poe2; read to check, never copied in)

  The measuring goes to data/foes.json: what each skill's damage comes to on a monster of the stage's level, and what is left of it against
  65% and 75% of each Resistance (penetration makes the first part of one cost nothing, so where it starts to count is read off the two) and twice the Armour or Evasion. The working out puts "foes" beside each skill in ratings.json, calc.json and setups.json:
  for each stage, how much Life an ordinary, a Magic and a Rare monster have, counted in the damage the scores use (that against a boss), and how packs come.
  Every way the modifiers can fall is counted once, by its chance.
*/
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), at = f => ROOT + f, read2 = f => readFileSync(at(f), 'utf8'), read = f => JSON.parse(read2(f));
const KEYS = ['what', 'name', 'where', 'chance', 'does', 'value', 'words', 'watch'];
const chart = readFileSync(at('data/foes.csv'), 'utf8').trim().split('\n').slice(1).map((l, i) => { const c = l.split(','); if (c.length !== KEYS.length) throw Error(`row ${i + 2}: a comma too many or too few`); return Object.fromEntries(KEYS.map((k, j) => [k, c[j]])); });
const of = w => chart.filter(r => r.what === w), TYPES = ['Fire', 'Cold', 'Lightning', 'Chaos'], share = s => { const [a, b] = s.split('/'); return a / (b || 1); };
const only = (w, name, stage) => +(of(w).find(r => r.name === name && (!r.where || r.where === stage)) || {})[w === 'packs' ? 'chance' : 'value'];
const stages = of('stage').map(r => ({ name: r.name, level: +r.where, sizes: r.value.split('-').map(Number) }));

if (process.argv[2] === '--check') {
  const M = JSON.parse(readFileSync(process.argv[3], 'utf8')); let bad = 0; const say = t => { bad++; console.log(t); };
  for (const r of chart.filter(r => r.watch && r.watch !== 'pool')) { const [id, rest] = r.watch.split(':'), cut = rest.lastIndexOf('='), s = M[id] && M[id].stats.find(x => x.id === rest.slice(0, cut)); if (!s || s.min !== +rest.slice(cut + 1)) say(`${r.name}: wants ${r.watch}, finds ${s ? s.min : 'nothing'}`); }
  for (const r of of('pool')) { const g = new Set(); for (const [k, x] of Object.entries(M)) if (x.domain === 'monster' && /^(prefix|suffix)$/.test(x.generation_type) && x.required_level <= 65 && !/^Player|Hidden/.test(k)) { const w = x.spawn_weights.find(s => s.tag === r.name || s.tag === 'default'); if (w && w.weight > 0) g.add(x.groups[0] || k); } if (g.size !== +r.value) say(`${r.name} can roll ${g.size}, the chart says ${r.value}`); }
  console.log(chart.length, 'rows,', bad, 'to look at'); process.exit(bad ? 1 : 0);
}

const calc = read('data/calc.json');
if (process.argv[2] === '--measure') {
  const P = new URL('../site/static/calc/', import.meta.url), { start, unpack } = await import(new URL('engine.mjs', P));
  const e = await start({ pack: await unpack(readFileSync(new URL('engine.bin', P))), wasmBinary: readFileSync(new URL('lua.wasm', P)) }), out = {}, none = { enemyFireResist: 0, enemyColdResist: 0, enemyLightningResist: 0, enemyChaosResist: 0, enemyArmour: '', enemyEvasion: '' };
  const [part, parts] = (process.argv[3] || '0/1').split('/').map(Number);
  for (const [i, x] of Object.entries(calc).filter((_, k) => k % parts === part)) {
    e.job(x.job, 65); const set = x.sets.hard, d = () => e.ask({ cmd: 'eval', sets: [set] })[0].d, boss = d();
    out[i] = stages.map(s => {
      const on = o => { e.ask({ cmd: 'config', input: { enemyIsBoss: 'None', enemyLevel: s.level, ...none, ...o } }); return d(); }, base = on({}), left = o => Math.round(on(o) / base * 1e4) / 1e4;
      const t = e.ask({ cmd: 'foe' });
      return [Math.round(base / boss * 1e4) / 1e4, ...TYPES.map(k => [65, 75].map(v => left({ [`enemy${k}Resist`]: v }))), left({ enemyArmour: t.armour * 2 }), left({ enemyEvasion: t.evasion * 2 })];
    });
  }
  writeFileSync(parts > 1 ? process.argv[4] : at('data/foes.json'), JSON.stringify(out)); if (parts > 1) process.exit(0);
}

// ---------- the chart, worked out ----------
const LIFE = read('data/monster-life.json'), measured = read('data/foes.json');
const choose = (n, k) => { if (k < 0 || k > n) return 0; let v = 1; for (let i = 0; i < k; i++) v *= (n - i) / (i + 1); return v; };
// every way a list of modifiers can fall: [chance, those that did]
const falls = (l, p) => { const out = []; for (let m = 0; m < 1 << l.length; m++) { const on = l.filter((_, i) => m >> i & 1), c = p(on, l); if (c > 0) out.push([c, on]); } return out; };
function life(id, n, who) { // what a monster of this kind takes, in damage of the kind the scores count
  const s = stages[n], [base, ...left] = measured[id][n], lost = TYPES.map((_, i) => { const [a, b] = left[i], each = Math.max(0, a - b) / 10; return { each, from: each ? 75 - (1 - b) / each : 75 }; });
  const maps = falls(of('map').filter(r => r.where === s.name && r.does !== 'note'), (on, l) => l.reduce((v, r) => v * (on.includes(r) ? share(r.chance) : 1 - share(r.chance)), 1));
  const k = who === 'plain' ? 0 : only('picks', who, s.name), pool = who === 'plain' ? 1 : only('pool', who), mine = who === 'plain' ? [] : of('monster').filter(r => r.does !== 'note' && (r.where === 'both' || r.where === who));
  const own = falls(mine, (on, l) => choose(pool - l.length, k - on.length) / choose(pool, k)), big = who === 'plain' ? 1 : 1 + only('size', who) / 100; let sum = 0;
  for (const [a, x] of maps) for (const [b, y] of own) {
    let l = big, armour = 0, evasion = 0; const res = [0, 0, 0, 0];
    for (const r of x.concat(y)) { const v = +r.value; if (r.does === 'life') l *= 1 + v / 100; else if (r.does === 'armour') armour += v; else if (r.does === 'evasion') evasion += v; else TYPES.forEach((t, i) => { if (r.does === t || r.does === 'elements' && i < 3) res[i] += v; }); }
    // 75% is the most a monster resists by default. Armour and Evasion fade by ratio: twice was measured, and what lies between is spread along it
    const through = Math.max(0.05, 1 - lost.reduce((v, p, i) => v + p.each * Math.max(0, Math.min(75, res[i]) - Math.max(0, p.from)), 0)) * left[4] ** Math.log2(1 + armour / 100) * left[5] ** Math.log2(1 + evasion / 100);
    sum += a * b * l / through;
  }
  return Math.round(LIFE[s.level - 1] * sum / base);
}
const packs = n => ({ sizes: stages[n].sizes, magic: only('packs', 'magic', stages[n].name) / 100, rare: only('packs', 'rare', stages[n].name) / 100 });
const foes = Object.fromEntries(Object.keys(measured).map(i => [i, stages.map((_, n) => ['plain', 'magic', 'rare'].map(w => life(i, n, w)))]));
// a monster of our own whose damage was never tried on these: the middle of all the skills
const usual = stages.map((_, n) => [0, 1, 2].map(w => { const l = Object.values(foes).map(f => f[n][w]).sort((a, b) => a - b); return l[l.length >> 1]; }));
const each = (list, id) => list.forEach(x => ['rated', 'plain'].forEach(k => { if (x[k] && typeof x[k] === 'object') x[k].foes = foes[id(x)] || usual; }));
const ratings = read('data/ratings.json'); for (const [i, e] of Object.entries(ratings.skills)) { if (!foes[i]) throw Error(`${i}: measure it first`); e.foes = foes[i]; if (e.reachFrom === 'radius') e.share = true; }
for (const [i, x] of Object.entries(calc)) { x.rate.foes = foes[i]; if (ratings.skills[i].share) x.rate.share = true; }
const js = read2('site/static/rate.js'), line = /const STAGES = .*?; \/\/ made/; if (!line.test(js)) throw Error('rate.js: nowhere to put the packs');
writeFileSync(at('site/static/rate.js'), js.replace(line, () => `const STAGES = [${stages.map((s, n) => { const p = packs(n); return `{ level: ${s.level}, sizes: [${p.sizes.join(', ')}], magic: ${p.magic}, rare: ${p.rare} }`; }).join(', ')}]; // made`));
const setups = read('data/setups.json'); each(setups.squire, x => x.slug); each(setups.magus, x => x.slug); each(setups.spectres.known, () => ''); for (const k of Object.keys(setups.spectres)) if (Array.isArray(setups.spectres[k]) && k !== 'known') each(setups.spectres[k], () => '');
writeFileSync(at('data/ratings.json'), JSON.stringify(ratings, null, 1)); writeFileSync(at('data/calc.json'), JSON.stringify(calc)); writeFileSync(at('data/setups.json'), JSON.stringify(setups, null, 1));
console.log(Object.keys(foes).length, 'skills. A usual one, in Life:', stages.map((s, n) => `${s.name} ${usual[n].join(' / ')}`).join('; '));
