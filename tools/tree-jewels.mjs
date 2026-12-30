/*
  tree-jewels.mjs: the jewel that goes in each finished tree, for the skill pages and the build cards (data/tree-jewels.json).

  The calculator itself is opened on each tree and asked: what it names under "What to change next" is used, and what stands there afterwards is kept.
  So a page and the calculator never name two different jewels. A tree where no jewel beats the passives has none.

  node site/build.js first. Then:
    node tools/tree-jewels.mjs --part 0/4 <file>   one share of them (four can run at once; it goes on where it stopped)
    node tools/tree-jewels.mjs --join <file> ...   puts the shares together
  Run it again after new trees, new gear for a build, or a new engine.
*/
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DOCS = path.join(ROOT, 'docs'), OUT = path.join(ROOT, 'data', 'tree-jewels.json');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const read = hash => JSON.parse(zlib.inflateSync(Buffer.from(hash.split('~').pop().replace(/^[\dh]+\./, '').replace(/-/g, '+').replace(/_/g, '/'), 'base64')));
const [how, ...rest] = process.argv.slice(2);

if (how === '--join') {
  const all = { skills: {}, builds: {} }; rest.forEach(f => { const x = JSON.parse(fs.readFileSync(f)); Object.assign(all.skills, x.skills); Object.assign(all.builds, x.builds); });
  const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]])), n = o => Object.values(o).filter(Boolean).length;
  fs.writeFileSync(OUT, JSON.stringify({ skills: sorted(all.skills), builds: sorted(all.builds) }, null, 1) + '\n'); console.log(`skills ${n(all.skills)} of ${Object.keys(all.skills).length}, builds ${n(all.builds)} of ${Object.keys(all.builds).length}`);
} else if (how === '--part') {
  const [k, of] = rest[0].split('/').map(Number), { chromium } = require('playwright'), bare = require('../site/build').build({ outDir: fs.mkdtempSync(path.join(os.tmpdir(), 'tj-')) }).bare();
  const jobs = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'calc.json')))).map(slug => ['skills', slug, `index.html#${slug}`])
    .concat(bare.map(([slug, to]) => ['builds', slug, to]).filter(j => !/#own~/.test(j[2]))).filter((_, i) => i % of === k);
  const server = http.createServer((q, r) => { const f = path.join(DOCS, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const browser = await chromium.launch(), out = fs.existsSync(rest[1]) ? JSON.parse(fs.readFileSync(rest[1])) : { skills: {}, builds: {} }, keep = () => fs.writeFileSync(rest[1], JSON.stringify(out)), page = await browser.newPage();
  // only the steps a jewel rests on, so that a tree takes seconds
  await page.route('**/ahead.js', r => { const t = fs.readFileSync(path.join(DOCS, 'assets/calc/ahead.js'), 'utf8'), a = 'for (const [what, go] of l) {'; if (t.split(a).length !== 2) throw Error('ahead.js has changed'); r.fulfill({ contentType: 'text/javascript', body: t.replace(a, a + " if (!/^(mine|near|path|jewel)$/.test(what)) continue; if (what === 'jewel') setTimeout(() => { const w = () => (Q.known().done.jewel ? document.body.dataset.jewel = 'done' : setTimeout(w, 50)); w(); });") }); });
  for (const [kind, slug, to] of jobs) {
    if (slug in out[kind]) continue;
    await page.goto('about:blank'); await page.goto(`http://127.0.0.1:${server.address().port}/${to}`); await page.waitForFunction(() => document.body.dataset.jewel === 'done', null, { timeout: 90000 }); await page.waitForTimeout(150);
    const figure = () => page.evaluate(() => +document.querySelector('#fig-d').textContent.replace(/[+\u2212-][\d.]+%.*$/, '').replace(/\D/g, '')), row = await page.evaluate(() => { const b = document.querySelector('[data-k=help-later]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); return !!document.querySelector('.cx-help.is-jewel .cx-act'); });
    if (!row) { out[kind][slug] = null; keep(); console.log(slug, '-'); continue; }
    const was = await figure(), from = await page.evaluate(() => location.hash); await page.evaluate(() => document.querySelector('.cx-help.is-jewel .cx-act').click()); await page.waitForFunction(h => location.hash !== h && !document.getElementById('calc').classList.contains('is-busy'), from);
    const s = read(await page.evaluate(() => location.hash)), old = from.includes('~') ? read(from) : { i: {}, p: [] }, slot = Object.keys(s.i).find(i => /^Jewel /.test(i) && !(old.i || {})[i]), raw = s.i[slot].split('\n'), had = new Set((old.p || []).flatMap(p => p[1]).map(String)), now = s.p.flatMap(p => p[1]).map(String);
    out[kind][slug] = { name: raw[1], lines: raw.slice(raw.findIndex(l => /^Implicits/.test(l)) + 1), slot, take: now.filter(i => !had.has(i)), give: (s.c || []).map(String).filter(i => !(old.c || []).map(String).includes(i)).concat(Array.from(had).filter(i => !now.includes(i))), was, d: await figure() }; keep(); console.log(slug, JSON.stringify(out[kind][slug]));
  }
  await browser.close(); server.close();
} else console.log('--part k/n <file>, or --join <file> ...');
