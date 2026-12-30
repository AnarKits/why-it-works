/*
  coach.mjs: does the calculator's advice help a character that looks like none of our builds?

  Makes up characters: a skill no build of ours leads with, often on a class it isn't usual for, every point spent on a random walk, two poor supports, ordinary gear.
  Then opens the page as a visitor would and presses only what "What to change next" offers: the first of the three in view, then the second, then the third, and round again. Notes what each row promised and what it did.

  node site/build.js first. node tools/coach.mjs --part 0/4 <out.json> [presses] [level,level]   |   node tools/coach.mjs --tell <out.json> ...
*/
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DOCS = path.join(ROOT, 'docs'), json = f => JSON.parse(fs.readFileSync(path.join(DOCS, f), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const [how, ...rest] = process.argv.slice(2), CLASSES = ['Warrior', 'Duelist', 'Mercenary', 'Ranger', 'Huntress', 'Monk', 'Shadow', 'Sorceress', 'Witch', 'Druid'];
const dice = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// every point on a walk that goes nowhere in particular
function walk(nodes, cls, points, roll) {
  const at = new Map(nodes.map(n => [n.id, n])), near = new Map(nodes.map(n => [n.id, []])); nodes.forEach(n => (n.e || []).forEach(([t]) => { if (at.has(t)) { near.get(n.id).push(t); near.get(t).push(n.id); } }));
  const got = new Set(), out = []; let edge = nodes.filter(n => n.c && n.c.includes(cls)).flatMap(n => near.get(n.id)); const ok = n => n && !n.c && n.a === undefined && !n.lock && n.t !== 'Keystone' && n.t !== 'Socket';
  while (out.length < points) { edge = edge.filter(i => !got.has(i) && ok(at.get(i))); if (!edge.length) break; const last = edge.slice(-4), i = roll() < 0.7 ? last[Math.floor(roll() * last.length)] : edge[Math.floor(roll() * edge.length)]; got.add(i); out.push(at.get(i).o ? i + ':1' : String(i)); edge = edge.concat(near.get(i)); }
  return out;
}

function people(levels) {
  const calc = json('assets/calc/skills.json'), nodes = json('assets/calc/tree.json').nodes, lead = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'builds.json'), 'utf8')).builds.map(b => b.play.main)), roll = dice(20261230), slugs = Object.keys(calc).filter(s => !lead.has(calc[s].name) && calc[s].job && !/^skeletal/.test(s)).sort();
  const tests = [], step = slugs.length / 24; for (let k = 0; k < 24; k++) { const slug = slugs[Math.floor(k * step)], x = calc[slug], usual = x.job.class, cls = k % 3 ? CLASSES[Math.floor(roll() * 10)] : usual, level = levels[k % levels.length]; const pts = level >= 65 ? 88 + level - 65 : level - 1 + ([[61, 20], [54, 16], [46, 12], [33, 8], [16, 4]].find(q => level >= q[0]) || [0, 0])[1]; tests.push({ slug, name: x.name, cls, usual, level, pts, tree: walk(nodes, cls, pts, roll), gems: ['Magnified Area I', 'Prolonged Duration I'] }); }
  return tests;
}

if (how === '--part') {
  const [k, of] = rest[0].split('/').map(Number), out = rest[1], presses = +rest[2] || 6, all = people((rest[3] || '30,50,70').split(',').map(Number)).filter((_, i) => i % of === k), { chromium } = require('playwright');
  const server = http.createServer((q, r) => { const f = path.join(DOCS, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const browser = await chromium.launch(), done = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : [], seen = new Set(done.map(d => d.slug + d.level));
  for (const c of all) {
    if (seen.has(c.slug + c.level)) continue; const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), wrong = []; page.on('pageerror', e => wrong.push(String(e)));
    const code = zlib.deflateSync(JSON.stringify({ k: c.cls, t: 'none', p: [['Mine', c.tree]], g: c.gems, i: {}, l: [], v: 2 })).toString('base64url'), log = { ...c, tree: c.tree.length, steps: [] };
    const state = () => page.evaluate(() => ({ figs: Array.from(document.querySelectorAll('#c-figs li, #c-figs > *')).map(x => x.innerText.replace(/\s+/g, ' ')), points: document.getElementById('c-points').textContent, say: document.getElementById('c-state').textContent, still: document.getElementById('c-still').textContent, hash: location.hash }));
    const settle = () => page.waitForFunction(() => { const b = document.querySelector('[data-k=help-later]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); const t = document.getElementById('c-still'); return document.querySelector('#fig-d') && !document.getElementById('calc').classList.contains('is-busy') && t.textContent && !/Still|Looking|Trying/i.test(t.textContent) && !document.querySelector('#c-helps .is-old'); }, null, { timeout: 60000 }).then(() => true, () => false);
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/index.html#${c.slug}~${c.level}.${code}`); await page.waitForSelector('#fig-d', { timeout: 40000 });
      for (let n = 0; n <= presses; n++) {
        const t0 = Date.now(), ok = await settle(), s = await state(), rows = await page.evaluate(() => Array.from(document.querySelectorAll('#c-helps .cx-help:not(.is-old)')).map(li => { const a = li.querySelector('button.cx-act'); return { name: (li.querySelector('.cx-name') || {}).innerText.replace(/\s+/g, ' ').slice(0, 90), where: (li.querySelector('.cx-where') || {}).innerText.slice(0, 80), v: li.querySelector('.cx-v').textContent, act: a ? a.textContent : '', does: !!a && (!a.classList.contains('calc-free') || a.textContent === 'Show it'), show: !!a && a.textContent === 'Show it' }; }));
        const step = { ...s, ok, ms: Date.now() - t0, rows }; log.steps.push(step); if (n === presses) break; let i = n % 3; if (i > 2 || !(rows[i] || {}).does) i = rows.findIndex(r => r.does); if (i < 0) break; step.press = rows[i];
        await page.evaluate(i => document.querySelectorAll('#c-helps .cx-help:not(.is-old)')[i].querySelector('button.cx-act').click(), i);
        if (rows[i].show) { const found = '#c-better-found .calc-node-a button:last-child'; await page.waitForSelector(found, { state: 'attached', timeout: 60000 }); step.pressed = await page.evaluate(q => { const b = document.querySelector(q); b.click(); return b.textContent; }, found); }
        await page.waitForFunction(h => location.hash !== h && !document.getElementById('calc').classList.contains('is-busy'), s.hash, { timeout: 20000 });
      }
    } catch (e) { log.error = String(e).slice(0, 200); }
    log.wrong = wrong; done.push(log); fs.writeFileSync(out, JSON.stringify(done)); await page.close(); console.log(c.slug, c.level, log.steps.length, log.error || '');
  }
  await browser.close(); server.close();
}
else if (how === '--tell') {
  const all = rest.flatMap(f => JSON.parse(fs.readFileSync(f))), num = s => +String(s).replace(/,/g, '').match(/\d[\d.]*/)[0], fig = (s, k) => { const f = s.figs.find(x => x.startsWith(k)); return f ? num(f) : 0; }, mid = l => l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)], gain = v => { const n = parseFloat(v.replace('\u2212', '-').replace(/,/g, '')); return n / 100; };
  const ends = [], alive = [], off = [];
  for (const c of all) {
    const s = c.steps, d = s.map(x => fig(x, 'Damage')), a = s.map(x => fig(x, 'Staying alive')); console.log(`\n${c.name}, level ${c.level} ${c.cls}${c.cls === c.usual ? '' : ` (usually ${c.usual})`}: damage ${d.join(' > ')} | alive ${a.join(' > ')}${c.error ? ' | ' + c.error : ''}${c.wrong.length ? ' | PAGE ERROR ' + c.wrong[0] : ''}`);
    s.forEach((x, i) => { if (x.press && s[i + 1]) { const said = gain(x.press.v), rd = d[i + 1] / d[i] - 1, ra = a[i + 1] / a[i] - 1, near = Math.min(Math.abs(rd - said), Math.abs(ra - said)); if (near > 0.02 + said * 0.05) off.push([c.name, x.press.name, x.press.v, rd, ra]); console.log(`   ${x.press.v} ${x.press.name} (${x.press.where.split('\n')[0]}) -> damage ${(rd * 100).toFixed(1)}%, alive ${(ra * 100).toFixed(1)}%`); } else if (!x.press) console.log(`   ends with ${x.rows.length} rows left: ${x.rows.map(r => r.v + ' ' + r.name).join('; ').slice(0, 200)}${x.ok ? '' : ' (still working)'}`); });
    if (d.length > 1) { ends.push(d[d.length - 1] / d[0]); alive.push(a[a.length - 1] / a[0]); }
  }
  console.log(`\n${all.length} characters. Damage at the end over the start: least ${Math.min(...ends).toFixed(2)}, middle ${mid(ends).toFixed(2)}, most ${Math.max(...ends).toFixed(2)}. Staying alive: least ${Math.min(...alive).toFixed(2)}, middle ${mid(alive).toFixed(2)}, most ${Math.max(...alive).toFixed(2)}.\nRows that did not do what they said: ${off.length}`); off.forEach(o => console.log('  ', o[0], '|', o[1], o[2], '| damage', (o[3] * 100).toFixed(1), 'alive', (o[4] * 100).toFixed(1)));
} else console.log('--part k/n <out.json> [presses] [levels], or --tell <out.json> ...');
