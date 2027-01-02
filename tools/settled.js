#!/usr/bin/env node
/*
  Presses "Make the best changes for me" on every build's own calculator link, as a visitor would, and writes down what it still finds: data/settled.json.
  A template is settled when the button finds less than LEAST more. site/test/index.js fails when a build's link has changed since it was pressed here,
  or when one that isn't settled has no reason in content/builds/unsettled.json.
  usage: node site/build.js, then NODE_PATH=$(npm root -g) node tools/settled.js [build ...]     (no names: only those whose link has changed; "all": every one, about 10 minutes)
*/
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), DOCS = path.join(ROOT, 'docs'), OUT = path.join(ROOT, 'data', 'settled.json'), AT_ONCE = 3;
const linkOf = slug => { const f = path.join(DOCS, `build-${slug}.html`), m = fs.existsSync(f) && /href="(index\.html#[^"]+)"/.exec(fs.readFileSync(f, 'utf8')); return m ? m[1].replace(/&amp;/g, '&') : ''; };
const stamp = link => crypto.createHash('sha1').update(link).digest('hex').slice(0, 12);
module.exports = { linkOf, stamp };
if (require.main !== module) return;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'builds', 'builds.json'), 'utf8')).builds.map(b => b.slug).filter(linkOf), was = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const all2 = all.filter(s => !/#own~/.test(linkOf(s))); // one that opens with no figure has nothing to press for
const asked = process.argv.slice(2), todo = asked[0] === 'all' ? all2 : asked.length ? asked : all2.filter(s => !was[s] || was[s].link !== stamp(linkOf(s)));
const server = http.createServer((q, r) => { const f = path.join(DOCS, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b || ''); }); });
const mine = {}, save = () => { Object.assign(was, fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}, mine); fs.writeFileSync(OUT, '{\n' + all.filter(s => was[s]).map(s => `${JSON.stringify(s)}: ${JSON.stringify(was[s])}`).join(',\n') + '\n}\n'); }; // two of these may run at once

async function press(browser, root, slug) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } }), link = linkOf(slug);
  try {
    await p.goto(root + link); const ready = () => p.waitForFunction(() => /a second(?: of one Minion)?\s+[\d,]+/i.test(document.body.innerText), null, { timeout: 60000 }); await ready(); await p.waitForTimeout(3000);
    const look = () => p.evaluate(() => ({ d: Number((/a second(?: of one Minion)?\s+([\d,]+)/i.exec(document.body.innerText) || [0, '0'])[1].replace(/,/g, '')), gems: [...document.querySelectorAll('#c-slots .cx-gemrow .wn-t')].map(e => e.innerText.trim()) }));
    const before = await look(); await p.getByRole('button', { name: 'Make the best changes for me' }).click();
    await p.waitForFunction(() => /All of it together|We found nothing to change/i.test(document.body.innerText), null, { timeout: 170000 }); const after = await look();
    const steps = await p.evaluate(() => { const t = document.body.innerText, i = t.indexOf('Make the best changes for me'), j = t.search(/All of it together|We found nothing to change/i); return t.slice(i + 29, j).replace(/\s*\n\s*/g, ' ').trim(); });
    return { link: stamp(link), d: before.d, found: Math.round((after.d / before.d - 1) * 1000) / 10, ...(steps && !/^We found/.test(steps) ? { steps } : {}) };
  } finally { await p.close(); }
}
server.listen(0, async () => {
  const browser = await require('playwright').chromium.launch(), root = `http://localhost:${server.address().port}/`, queue = todo.slice(); let bad = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let s; (s = queue.shift());) { try { was[s] = mine[s] = await press(browser, root, s); save(); console.log(s, was[s].d, `+${was[s].found}%`, was[s].steps || ''); } catch (e) { bad++; console.log(s, 'FAILED', e.message.split('\n')[0]); } } }));
  await browser.close(); server.close(); process.exitCode = bad ? 1 : 0;
});
