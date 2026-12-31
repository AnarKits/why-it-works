/*
  page.test.js: opens the finished calculator in a real browser and uses it, so that a redesign can't break it while every other test passes.
  It checks what the page does and the figures it shows, never how it looks. Run it after a build:  node --test site/checks/page.test.js
  It needs Playwright and Chromium. Without them it says it was skipped, which is not a pass.
*/
'use strict';

const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), DOCS = path.join(ROOT, 'docs');
let play = null; try { play = require('playwright'); } catch (e) { /* said below */ }
const TYPE = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', wasm: 'application/wasm', woff2: 'font/woff2' };

let server, browser, base;
test.before(async () => {
  if (!play) return;
  server = http.createServer((q, r) => fs.readFile(path.join(DOCS, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html')), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[q.url.split(/[?#]/)[0].split('.').pop()] || 'text/html', 'cache-control': 'no-store' }); r.end(d); }));
  await new Promise(y => server.listen(0, '127.0.0.1', y)); base = `http://127.0.0.1:${server.address().port}/`; browser = await play.chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.close(); });

// one visitor, with a page of their own. Anything the page throws fails the test
const LONG = 90000;
async function visit(at, size) {
  return visitIn(await browser.newContext({ viewport: size || { width: 1280, height: 900 }, acceptDownloads: true, hasTouch: !!(size && size.touch), isMobile: !!(size && size.touch) }), at);
}
// the same visitor in a new tab, as on another day
async function visitIn(c, at) {
  const p = await c.newPage(), wrong = []; p.on('pageerror', e => { if (!/^Transition was (aborted|skipped)/.test(e.message)) wrong.push(e.message); }); /* a busy browser may leave out the slide from page to page: nothing is lost by it */ p.setDefaultTimeout(LONG); await p.goto(base + (at || 'index.html'));
  const V = {
    p, wrong, end: () => c.close(),
    // the build is on the page and nothing you asked for is still being worked out
    ready: name => p.waitForFunction(n => { const b = document.getElementById('calc'); return b.classList.contains('is-open') && !b.classList.contains('is-busy') && (!n || document.getElementById('c-name').textContent === n) && document.querySelector('#c-figs').textContent.trim(); }, name, { timeout: LONG }),
    says: () => p.evaluate(() => ({ name: document.getElementById('c-name').textContent, who: document.getElementById('c-who').value, level: document.getElementById('c-level').value, damage: ((document.getElementById('c-bar').textContent.match(/[\d,]{3,}/) || [])[0] || ''), points: document.getElementById('c-pass-n').textContent, hash: location.hash })),
    open: async (hash, name) => { await p.evaluate(h => { location.hash = h; }, hash); await V.ready(name); },
    undo: async name => { assert.ok(await p.isVisible('#c-undo'), 'there is an Undo to press'); await p.click('#c-undo'); await V.ready(name); }
  };
  return V;
}
const it = (name, f) => test(name, { skip: play ? false : 'Playwright is not installed here', timeout: 170000, concurrency: false }, f);
const CODE = () => fs.readFileSync(path.join(ROOT, 'site', 'test', 'own-character.xml'), 'utf8');

it('the calculator still gives the figures it gave, and a link brings the same build back', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); const a = await v.says();
  assert.strictEqual(a.damage, '1,870', 'Lightning Arrow at level 41, against a boss of level 38'); assert.strictEqual(a.level, '41');
  await v.p.click('#c-pass-on .own-act'); await v.ready(); const b = await v.says(); assert.notStrictEqual(b.damage, a.damage, 'a passive given back changes the damage'); assert.notStrictEqual(b.hash, a.hash);
  await v.p.reload(); await v.ready(); assert.deepStrictEqual(await v.says(), b, 'the link holds the change');
  assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('another class, and Undo brings the first one back with every point', async () => {
  const v = await visit('index.html#lightning-arrow'); await v.ready('Lightning Arrow'); const a = await v.says(), to = await v.p.evaluate(() => Array.from(document.querySelectorAll('#c-who option')).find(o => /^Witch\|/.test(o.value)).value);
  await v.p.selectOption('#c-who', to); await v.p.waitForFunction(t => document.getElementById('c-who').value === t && !document.getElementById('calc').classList.contains('is-busy'), to); const b = await v.says(); assert.notStrictEqual(b.damage, a.damage);
  await v.undo('Lightning Arrow'); assert.deepStrictEqual(await v.says(), a); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a pasted character takes the place of a build, and Undo brings the build back', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.click('#c-pass-on .own-act'); await v.ready(); const a = await v.says();
  await v.p.evaluate(t => { document.getElementById('c-code').value = t; document.getElementById('c-load').click(); }, CODE()); await v.p.waitForFunction(() => !document.getElementById('c-own').hidden); await v.ready(); const b = await v.says(); assert.notStrictEqual(b.name + b.damage, a.name + a.damage);
  await v.undo(a.name); assert.deepStrictEqual(await v.says(), a);
  await v.undo(a.name); assert.strictEqual((await v.says()).damage, '1,870', 'and the steps before it are still there'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a skill chosen beside a pasted character, and Undo brings the character back', async () => {
  const v = await visit(); await v.p.waitForFunction(() => document.querySelector('#c-who option[value^="Witch"]')); await v.p.evaluate(t => { document.getElementById('c-code').value = t; document.getElementById('c-load').click(); }, CODE()); await v.ready(); const a = await v.says();
  await v.p.evaluate(() => { document.querySelector('#c-doors a[href$="#ice-shot"]').click(); }); await v.ready('Ice Shot');
  await v.undo(a.name); assert.deepStrictEqual(await v.says(), a); assert.ok(!(await v.p.evaluate(() => document.getElementById('c-own').hidden)), 'its own skills are there to choose from'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the link to the page you are on leaves the build alone', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); const a = await v.says();
  await v.p.click('.bar-nav a[href="index.html"]'); await v.p.waitForTimeout(600); await v.ready('Lightning Arrow'); assert.deepStrictEqual(await v.says(), a);
  await v.p.click('.bar-nav a[href="builds.html"]'); await v.p.waitForURL(/builds\.html/); await v.p.click('.bar-nav a[href^="index.html"]'); await v.ready('Lightning Arrow'); assert.deepStrictEqual(await v.says(), a, 'and from another page it comes back to it'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the file we make for the game opens here again, at its own level', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); const [d] = await Promise.all([v.p.waitForEvent('download'), v.p.evaluate(() => document.getElementById('c-game').click())]), f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'respekit-')), 'one.build'); await d.saveAs(f); await v.ready();
  await v.p.setInputFiles('#c-file-in', f); await v.p.waitForFunction(() => !document.getElementById('c-own').hidden, null, { timeout: 60000 }); await v.ready(); const s = await v.p.evaluate(() => ({ says: document.getElementById('c-state').textContent, who: document.getElementById('c-who').value })); assert.match(s.says, /41/); assert.match(s.who, /^Ranger/); fs.rmSync(path.dirname(f), { recursive: true }); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// ---------- links ----------
const zlib = require('zlib'), pack = o => zlib.deflateSync(Buffer.from(JSON.stringify(o))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unpack = t => JSON.parse(zlib.inflateSync(Buffer.from(t.replace(/-/g, '+').replace(/_/g, '/'), 'base64')).toString());
const taken = v => v.p.evaluate(() => document.getElementById('c-pass-n').textContent);

it('a shared link holds its own passives, so a better tree of ours never changes it', async () => {
  const v = await visit('index.html#lightning-arrow'); await v.ready('Lightning Arrow'); await v.p.click('#c-pass-on .own-act'); await v.ready(); const a = await v.says(), s = unpack(a.hash.split('.').pop()); assert.ok(Array.isArray(s.w) && s.w.length > 60, 'the passives themselves are in it'); await v.end();
  // the same link, on a day when our tree for the skill is another one
  const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(LONG); await p.route('**/calc/skills.json', async r => { const x = await r.fetch(), j = await x.json(); j['lightning-arrow'].sets.hard = j['lightning-arrow'].sets.tough; await r.fulfill({ response: x, json: j }); });
  await p.goto(base + 'index.html' + a.hash); await p.waitForFunction(() => document.getElementById('calc').classList.contains('is-open') && !document.getElementById('calc').classList.contains('is-busy')); assert.strictEqual(((await p.textContent('#c-bar')).match(/[\d,]{3,}/) || [])[0], a.damage, 'the same damage'); assert.strictEqual(await p.textContent('#c-pass-n'), a.points, 'the same passives'); await c.close();
});

it('a link with passives the game no longer has opens with the rest, and says so', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.click('#c-pass-on .own-act'); await v.ready(); const a = await v.says(), s = unpack(a.hash.split('.').pop()); s.w.push('999999'); await v.end();
  const w = await visit('index.html#lightning-arrow~41.' + pack(s)); await w.ready('Lightning Arrow'); const b = await w.says(); assert.strictEqual(b.points, a.points); assert.strictEqual(b.damage, a.damage); assert.match(await w.p.textContent('#c-state'), /1 passive/); assert.deepStrictEqual(w.wrong, []); await w.end();
});

it('a tree with no skill opens with what still exists', async () => {
  const v = await visit(); await v.p.waitForFunction(() => document.querySelector('#c-who option[value^="Witch"]')); await v.end(); const T = JSON.parse(fs.readFileSync(path.join(DOCS, 'assets/calc/tree.json'))), at = T.nodes.find(n => (n.c || []).includes('Ranger')), next = T.nodes.filter(n => n.a === undefined && !n.lock && ((at.e || []).some(e => e[0] === n.id) || (n.e || []).some(e => e[0] === at.id)))[0];
  const w = await visit('index.html#own~' + pack({ k: 'Ranger', p: [next.id, 999999] })); await w.p.waitForFunction(() => document.getElementById('calc').classList.contains('is-draft')); assert.match(await w.p.textContent('#c-who-info'), /^\D*1 of 88/); assert.match(await w.p.textContent('#c-who-info'), /1 passive /); await w.end();
});

it('the link you copy holds the build even when you changed nothing', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.evaluate(() => { window.__c = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__c = t; return Promise.resolve(); } } }); }); await v.p.click('#c-link'); await v.p.waitForFunction(() => window.__c); const u = await v.p.evaluate(() => window.__c); assert.ok(unpack(u.split('.').pop()).w.length > 10); const a = await v.says(); await v.end();
  const w = await visit(u.slice(base.length)); await w.ready('Lightning Arrow'); const b = await w.says(); assert.strictEqual(b.damage, a.damage); assert.strictEqual(b.points, a.points); assert.ok(!(await w.p.isVisible('#c-reset')), 'it opens as unchanged'); await w.end();
});

// ---------- advice ----------
const helps = v => v.p.evaluate(() => Array.from(document.querySelectorAll('#c-helps > li')).map(l => l.innerText.replace(/\s*\n+\s*/g, ' | ')));
const settled = v => v.p.waitForFunction(() => { const s = document.getElementById('c-still').textContent; return !document.getElementById('calc').classList.contains('is-busy') && s && !/^Still/.test(s); }, null, { timeout: LONG });

it('the advice puts what you can use first, and folds the rest with what is missing', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await settled(v); const l = await helps(v), cut = l.findIndex(x => /not usable yet/i.test(x)); assert.ok(cut > 0 && cut <= 3, 'three at most, and the rest folded: ' + l.join(' // ')); assert.ok(!l.slice(0, cut).some(x => /more than you have/.test(x)), 'none of the first ones asks for more than you have');
  await v.p.click('[data-k="help-later"]'); await v.p.waitForFunction(() => (document.querySelector('[data-k="help-later"]') || { getAttribute: () => '' }).getAttribute('aria-expanded') === 'true'); const all = await helps(v); const no = all.slice(cut + 1).map(x => /more than you have/.test(x)); assert.ok(no.includes(true) && !no.slice(no.indexOf(true)).includes(false), 'what you can’t use yet comes last: ' + all.slice(cut + 1).join(' // ')); assert.ok(all.some(x => /\d+ (Spirit|Intelligence) more than you have/.test(x)), 'what is missing is named'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('Resistances far too low are the first advice, also while you look at damage', async () => {
  const v = await visit(); await v.p.waitForFunction(() => document.querySelector('#c-who option[value^="Witch"]')); await v.p.evaluate(t => { document.getElementById('c-code').value = t; document.getElementById('c-load').click(); }, CODE()); await v.ready(); await v.p.waitForFunction(() => /Resistance/.test((document.querySelector('#c-helps > li') || {}).textContent || ''), null, { timeout: LONG }); const l = await helps(v); assert.match(l[0], /staying alive/i); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a passive for Minions on a bow is called what it is', async () => {
  const v = await visit('index.html#lightning-arrow~65.'); await v.ready('Lightning Arrow'); await v.p.fill('#c-pass-find', 'Grip of Evil'); await v.p.click('#c-pass-hits .own-act'); await v.ready(); await v.p.waitForFunction(() => /Minions/.test(document.getElementById('c-look-list').textContent), null, { timeout: LONG }); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('someone whose points went astray is offered our own finished tree, and it does what it said', async () => {
  // every point of this Huntress was taken on a walk to nowhere (tools/coach.mjs)
  const v = await visit('index.html#cull-the-weak~65.eJwtUrtuG0EM_BWB9RXk8rHkdQFSxIWB9IIKAVYMIcYpkOU0hv894FwqgnezM8MhP-k3rfTjY3vcL-_vtNCDVtpu24UW-kPr8UjP126O5BEutJBojqSFrKK61xTT7nVa0EIhwl1VjIsWcjad3XtlV3etrqM8R_cVjvdpDH537v8ixl1K2ECr0vAhI_u7MlvDTFzbjmSCbsRMyHOOxoWpD9B7ABeWBfuzupaAVrjgdqR7wFVmu7Hh3DRuJi1XZf3ZtQoqmbmrG8KxCm9YqI-AaqgjjAyEYZXdeyR4BufAFFpD91AcfBYM1xza8mYO3MiqsU8RsMWKZajyHqIFQ8-HGvA6kaIVQp8B-LAcDQueCE9DALP6H27OCbuaO22M0XQ6jff3bA76KMVNKMYJHQ7eObEL32mDHa6kEs_Fw2zfmSJN94KNCkyvHAW8OXjUA9MKD-xcdCZk0w18wrqfVOIUZQZuwFO46HQ6LfRK65Gez6_b9df18nL4dr-cD0-00M_77e22vV5eDt8_7ufH9bYdnui00JXWz6-F3mg9nhb6S-v4-gfwt6Hq'); await v.ready('Cull The Weak'); const before = +(await v.says()).damage.replace(/,/g, ''); await v.p.click('#c-better'); const li = v.p.locator('#c-better-found li', { hasText: 'our own finished tree' }); await li.waitFor({ timeout: 120000 });
  const said = /\+([\d,]+)%/.exec(await li.innerText())[1].replace(/,/g, ''); assert.ok(+said > 300, said); await li.locator('.calc-node-a button').last().click(); await v.p.waitForFunction(d => { const m = document.getElementById('c-bar').textContent.match(/[\d,]{3,}/); return m && +m[0].replace(/,/g, '') > d * 3; }, before, { timeout: 60000 });
  const now = +(await v.says()).damage.replace(/,/g, ''); assert.ok(Math.abs(now / before - 1 - said / 100) < 0.03, `${before} to ${now}, said ${said}`); assert.deepStrictEqual(v.wrong, []); await v.end();
});
it('what to do in the game lists the whole tree of a build that is not your own character', async () => {
  const v = await visit('index.html#comet'); await v.ready('Comet'); await v.p.click('[data-k="todo"]'); const t = await v.p.innerText('#c-todo'); assert.match(t, /Take \d\d passives/); assert.ok(t.split('\n').length > 6); await v.p.waitForSelector('#c-todo .cx-step i', { timeout: 60000 }); const l = await v.p.$$eval('#c-todo li:nth-child(2) .cx-step > b', b => b.map(x => +x.textContent.replace(/,/g, ''))); assert.ok(l.length > 8 && l[l.length - 1] > l[0] * 2, l.join()); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// ---------- finding things ----------
it('one wrong letter still finds the name, and it is offered, not opened', async () => {
  const v = await visit(); await v.p.waitForFunction(() => document.querySelector('#c-doors li a')); for (const [typed, name] of [['coment', 'Comet'], ['lightning arow', 'Lightning Arrow'], ['sprak', 'Spark']]) { await v.p.fill('#c-skill', typed); assert.match(await v.p.textContent('#c-skill-none'), new RegExp('Did you mean ' + name)); }
  await v.p.click('#c-skill-none button'); assert.ok(await v.p.isVisible('#c-doors a[href$="#spark"]')); await v.p.goto(base + 'builds.html'); await v.p.fill('#q', 'coment'); assert.match(await v.p.innerText('.search'), /Did you mean[\s\S]*Comet/); await v.p.press('#q', 'Enter'); await v.p.waitForTimeout(200); assert.match(v.p.url(), /builds/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the search on the items page finds the items we have worked out', async () => {
  const v = await visit('items.html'); for (const n of ['doedre’s tenure', 'The Hallowed Monarch']) { await v.p.fill('#q', n); assert.ok(await v.p.isVisible('#all-items .tl-rows li:not([hidden])'), n); } await v.p.fill('#q', 'hallowed monrach'); assert.match(await v.p.textContent('#match-say'), /Did you mean The Hallowed Monarch/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the full tree on a phone says what is left to spend, and has an Undo', async () => {
  const v = await visit('index.html#lightning-arrow~41.', { width: 390, height: 844 }); await v.ready('Lightning Arrow'); await v.p.evaluate(() => document.querySelector('#c-pass-on .own-act').click()); await v.ready(); const n = await taken(v); await v.p.evaluate(() => document.getElementById('c-map-open').click()); assert.match(await v.p.innerText('#c-map-sum'), /\d+ of \d+/); await v.p.click('[data-k="map-undo"]'); await v.p.waitForFunction(t => document.getElementById('c-pass-n').textContent !== t, n); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the gold line stays while you walk it, a press on it follows it, and the card says where it leads', async () => {
  const v = await visit('index.html#viper-strike'); await v.ready('Viper Strike'); await atLevel(v, 16); await found(v, '^19 to take next'); const way = () => v.p.evaluate(() => (/The path ahead: (.*)\.$/.exec(document.querySelector('#c-map canvas').getAttribute('aria-label')) || [])[1] || ''), stops = (await way()).split(', '); assert.ok(stops.length >= 3, stops.join());
  await v.p.fill('#c-hunt', stops[1]); await v.p.press('#c-hunt', 'Enter'); await v.p.waitForTimeout(600); const n = +(/\d+/.exec(await v.p.textContent('#c-node .is-main')) || [1])[0];
  // from here the row is looked at in every frame: it must never go, and the page must not jump
  await v.p.evaluate(() => { window.seen = []; const p = document.getElementById('c-path'), c = document.querySelector('#c-map canvas'), look = () => { window.seen.push([p.hidden ? '' : p.textContent, Math.round(c.getBoundingClientRect().top + scrollY)]); window.raf = requestAnimationFrame(look); }; look(); });
  await v.p.click('#c-node .is-main'); assert.ok(await v.p.isHidden('#c-node'), 'the card is out of the way'); await v.p.waitForFunction(k => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0] === k, n); await v.ready(); await v.p.waitForTimeout(1500);
  const seen = await v.p.evaluate(() => { cancelAnimationFrame(window.raf); return window.seen; }), said = [...new Set(seen.map(x => x[0]))]; assert.deepStrictEqual(said, ['19 to take next', `${19 - n} to take next`], 'the rest of the line is there at once'); assert.strictEqual(new Set(seen.map(x => x[1])).size, 1, 'the tree does not move under your hand');
  assert.deepStrictEqual((await way()).split(', '), stops.slice(2), 'and it goes on where it went'); assert.strictEqual(await v.p.evaluate(() => document.activeElement.tagName), 'CANVAS'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('before a skill is picked you can say your level and press a class name on the tree', async () => {
  const v = await visit('index.html'); await v.p.waitForFunction(() => document.querySelectorAll('#c-who option').length > 20 && document.querySelector('#c-map canvas').width > 300); await v.p.waitForTimeout(800); const r = await v.p.evaluate(() => { const b = document.querySelector('#c-map canvas').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  let hit = null; for (let g = -60; g < 60 && !hit; g += 3) { const x = r[0] + r[2] / 2 + Math.cos(g * Math.PI / 180) * r[3] * 0.335, y = r[1] + r[3] / 2 + Math.sin(g * Math.PI / 180) * r[3] * 0.335; await v.p.mouse.move(x, y); if (await v.p.evaluate(() => document.querySelector('#c-map canvas').style.cursor === 'pointer')) { await v.p.mouse.click(x, y); hit = await v.p.inputValue('#c-who'); } }
  assert.match(hit || '', /^\w+\|None$/, 'a class name can be pressed'); await v.p.fill('#c-who-level', '20'); await v.p.press('#c-who-level', 'Tab'); assert.match(await v.p.textContent('#c-who-info'), /0 of 23 passive points/); await v.p.fill('#c-skill', 'Comet'); await v.p.press('#c-skill', 'Enter'); await v.ready('Comet'); assert.strictEqual((await v.says()).level, '20', 'the level you said is the level it opens at'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a passive taken in the list under the tree costs what it says, you go on typing there, and a new level keeps your undo', async () => {
  const v = await visit('index.html#viper-strike'); await v.ready('Viper Strike'); await atLevel(v, 16); await found(v, '^19 to take next'); assert.strictEqual(await v.p.textContent('#c-state'), '', 'a new level says nothing when nothing of yours was at stake');
  const last = await v.p.evaluate(() => /The path ahead: (.*)\.$/.exec(document.querySelector('#c-map canvas').getAttribute('aria-label'))[1].split(', ').pop()); await v.p.fill('#c-pass-find', last); const n = +(/\d+/.exec(await v.p.textContent('#c-pass-hits .own-act')) || [1])[0]; await v.p.press('#c-pass-find', 'Enter');
  await v.p.waitForFunction(k => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0] === k, n); await v.ready(); assert.strictEqual(await v.p.evaluate(() => document.activeElement.id), 'c-pass-find');
  await atLevel(v, 18); assert.strictEqual(await v.p.evaluate(() => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0]), n); await v.p.click('#c-undo'); await v.p.waitForFunction(() => /^0/.test(document.getElementById('c-points').textContent)); assert.strictEqual((await v.says()).level, '18'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

const PHONE = { width: 390, height: 844, touch: true }, spent = v => v.p.evaluate(() => +document.getElementById('c-map-sum').textContent.match(/(\d+) of/)[1]), mid = v => v.p.evaluate(() => { const r = document.querySelector('#c-map canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
it('on a phone the button is beside the passive, and a second tap on the passive takes it', async () => {
  const v = await visit('index.html#lightning-arrow~41.', PHONE); await v.ready('Lightning Arrow'); await v.p.evaluate(() => document.getElementById('c-map-open').click()); await v.p.fill('#c-hunt', 'Heavy Ammunition'); await v.p.press('#c-hunt', 'Enter'); await v.p.waitForTimeout(1300); const n = await spent(v), [x, y] = await mid(v);
  const r = await v.p.evaluate(() => { const c = document.getElementById('c-node').getBoundingClientRect(), b = document.querySelector('#c-node .is-main').getBoundingClientRect(); return { l: c.left, r: c.right, t: c.top, b: c.bottom, by: (b.top + b.bottom) / 2, h: b.height, wide: innerWidth }; });
  assert.ok(Math.abs(r.by - y) < 110, `the button is ${Math.round(Math.abs(r.by - y))} pixels from the passive`); assert.ok(r.h >= 44 && r.l >= 0 && r.r <= r.wide && !(y > r.t && y < r.b), JSON.stringify(r) + ' and the passive itself is not covered');
  await v.p.touchscreen.tap(x, y); await v.p.waitForFunction(k => +document.getElementById('c-map-sum').textContent.match(/(\d+) of/)[1] > k, n); assert.ok(await v.p.isHidden('#c-node'), 'the card is out of the way again'); assert.ok(await v.p.isVisible('[data-k="map-undo"]')); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('scrolling past the tree on a phone does not open it, and a tap does', async () => {
  const v = await visit('index.html#lightning-arrow~41.', PHONE); await v.ready('Lightning Arrow'); await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); const [x, y] = await mid(v), full = () => v.p.evaluate(() => document.getElementById('c-map').classList.contains('is-full')), from = await v.p.evaluate(() => scrollY);
  const d = await v.p.context().newCDPSession(v.p); const go = (type, k) => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - k }] }); await go('touchStart', 0); for (let k = 20; k <= 260; k += 20) { await go('touchMove', k); await v.p.waitForTimeout(16); } await go('touchEnd'); await v.p.waitForTimeout(300); assert.strictEqual(await full(), false); assert.ok(await v.p.evaluate(() => scrollY) > from + 100, 'the page scrolled'); await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); const p = await mid(v); await v.p.touchscreen.tap(p[0], p[1]); await v.p.waitForTimeout(300); assert.strictEqual(await full(), true); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the gold stars are the few that help most, move with the goal, and can be hidden', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); const alt = () => v.p.getAttribute('#c-map canvas', 'aria-label'), starred = () => v.p.waitForFunction(() => /Gold stars:/.test(document.querySelector('#c-map canvas').getAttribute('aria-label')), null, { timeout: LONG });
  await starred(); await settled(v); const a = await alt(); assert.ok(a.match(/\+[\d.]+%/g).length <= 5, a); await v.p.click('[data-k="help-later"]'); await v.p.waitForSelector('[data-k="help-later"][aria-expanded="true"]'); assert.ok((await helps(v)).some(x => /Lets you survive a bigger hit/.test(x)), 'one that keeps you alive is among them, and says so'); await v.p.click('[data-lens="a"]'); await v.p.waitForFunction(t => document.querySelector('#c-map canvas').getAttribute('aria-label') !== t, a, { timeout: LONG });
  await v.p.click('[data-k="gold-off"]'); assert.doesNotMatch(await alt(), /Gold stars/); await v.p.click('[data-k="gold-all"]'); await starred(); assert.strictEqual(await v.p.getAttribute('[data-k="gold-all"]', 'aria-pressed'), 'true'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the builds narrow to a class and sort by a score, and only one with its letter is sorted', async () => {
  const v = await visit('builds.html'), seen = () => v.p.evaluate(() => Array.from(document.querySelectorAll('.tcard')).filter(c => c.offsetParent).map(c => [c.dataset.cls, +c.dataset.boss, !!c.closest('.tl-still')])), heads = () => v.p.evaluate(() => Array.from(document.querySelectorAll('.tl-tier h2')).filter(h => h.offsetParent).map(h => h.textContent));
  const all = await seen(); assert.ok(all.length >= 28); await v.p.click('.tl-cls [data-cls="Duelist"]'); const few = await seen(); assert.ok(few.length >= 3 && few.length < all.length && few.every(c => c[0] === 'Duelist')); await v.p.click('.tl-cls [data-cls="Huntress"]'); assert.deepStrictEqual(await heads(), ['B', 'Still working on'], 'a letter with nothing under it goes');
  await v.p.click('.tl-cls [data-cls=""]'); await v.p.click('.tl-by [data-by="boss"]'); const l = (await seen()).filter(c => !c[2]).map(c => c[1]); assert.deepStrictEqual(l, l.slice().sort((a, b) => b - a)); assert.strictEqual((await seen()).length, all.length); await v.p.click('.tl-cls [data-cls="Witch"]'); assert.ok((await seen()).every(c => c[0] === 'Witch'));
  // the corner names stand clear of the words beside them
  await v.p.click('.tl-by [data-by="all"]'); await v.p.click('.tl-cls [data-cls=""]'); const out = await v.p.evaluate(() => Array.from(document.querySelectorAll('.tcard')).filter(c => { const s = c.querySelector('.star').getBoundingClientRect(); return Array.from(c.querySelectorAll('.star-tag')).some(t => { const r = t.getBoundingClientRect(); return r.right > s.right + 0.5 || r.left < s.left - 0.5 || r.top < s.top - 0.5 || r.bottom > s.bottom + 0.5; }); }).length); assert.strictEqual(out, 0);
  await v.p.click('.tcard-main'); await v.p.waitForURL(/build-/); await v.p.click('.glance-go a'); await v.ready(); assert.match(await v.p.textContent('#c-points'), /^88 of 88/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('an item you already wear is not offered again', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); const ring = 'Item Class: Rings\nRarity: Rare\nDoom Turn\nSapphire Ring\n--------\nItem Level: 40\n--------\n+30% to Cold Resistance (implicit)\n--------\n+60 to maximum Life'; await v.p.evaluate(t => { const i = document.getElementById('c-item'); for (let n = i; n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true; i.value = t; i.dispatchEvent(new Event('input')); }, ring);
  await v.p.waitForSelector('#c-weigh button.btn', { state: 'attached' }); await v.p.evaluate(() => document.querySelector('#c-weigh button.btn').click()); await v.p.waitForFunction(() => /You wear this/.test(document.getElementById('c-weigh').textContent), null, { timeout: 20000 }); assert.deepStrictEqual(v.wrong, []); await v.end();
});

const kept = v => v.p.evaluate(() => JSON.parse(localStorage.getItem('wiw-characters') || '[]').map(x => x.name)), again = async (v, at) => { const c = v.p.context(); await v.p.close(); const n = await visitIn(c, at); return n; };
it('the build you left is there when you come back, a link you only look at does not take its place, and a new start stays empty', async () => {
  let v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.waitForTimeout(400); assert.deepStrictEqual(await kept(v), [], 'a link is only looked at');
  await v.p.click('#c-pass-on .own-act'); await v.ready(); const a = await v.says(); assert.deepStrictEqual(await kept(v), ['Lightning Arrow, level 41 Ranger']);
  v = await again(v, 'index.html#comet'); await v.ready('Comet'); assert.deepStrictEqual(await kept(v), ['Lightning Arrow, level 41 Ranger']);
  v = await again(v); await v.ready('Lightning Arrow'); assert.deepStrictEqual(await v.says(), a, 'the same build, to the point');
  await v.p.click('.own-acts button:last-child'); const bare = () => v.p.waitForFunction(() => document.getElementById('calc').classList.contains('is-bare')); await bare(); await v.p.reload(); await v.p.waitForFunction(() => document.querySelector('#c-who option[value^="Witch"]')); await v.p.waitForTimeout(400); await bare();
  await v.p.click('#c-kept-list button'); await v.ready('Lightning Arrow'); assert.deepStrictEqual(await v.says(), a); assert.strictEqual((await kept(v)).length, 1, 'one character, kept once'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a pasted character comes back with what you changed on it, from another page and on another day, until you press Forget', async () => {
  let v = await visit(); await v.p.waitForFunction(() => document.querySelector('#c-who option[value^="Witch"]')); await v.p.evaluate(t => { document.getElementById('c-code').value = t; document.getElementById('c-load').click(); }, CODE()); await v.ready();
  const size = () => v.p.evaluate(() => localStorage.getItem('wiw-characters')); await v.p.waitForFunction(() => localStorage.getItem('wiw-characters')); const was = await size();
  await v.p.click('#c-pass-on .own-act'); await v.p.waitForFunction(w => localStorage.getItem('wiw-characters') !== w, was); await v.ready(); const a = await v.says();
  await v.p.click('.bar-nav a[href="builds.html"]'); await v.p.waitForURL(/builds\.html/); await v.p.click('.bar-nav a[href^="index.html"]'); await v.ready(a.name); assert.deepStrictEqual(await v.says(), a, 'from another page');
  v = await again(v); await v.ready(a.name); assert.deepStrictEqual(await v.says(), a, 'on another day'); assert.strictEqual((await kept(v)).length, 1);
  await v.p.click('#c-other'); await v.p.click('#c-kept-list li button:last-child'); assert.deepStrictEqual(await kept(v), []); v = await again(v); await v.p.waitForTimeout(800); assert.ok(await v.p.evaluate(() => document.getElementById('calc').classList.contains('is-bare')), 'forgotten is forgotten'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a memory that can’t be read never stops the page from opening', async () => {
  for (const bad of ['{', '[{"name":"x","at":"javascript:1"},{"name":1}]', '[{"name":"Old","at":"#comet~41.zzz","id":"a"}]']) {
    const v = await visit(); await v.p.evaluate(t => localStorage.setItem('wiw-characters', t), bad); const n = await again(v); if (/Old/.test(bad)) await n.ready('Comet'); else { await n.p.waitForFunction(() => document.querySelector('#c-who option[value^="Witch"]')); assert.ok(await n.p.evaluate(() => document.getElementById('calc').classList.contains('is-bare'))); } assert.deepStrictEqual(n.wrong, []); await n.end();
  }
});

it('a Witch presses her class and sees her 21 skills, with only the weapons she has skills for', async () => {
  const v = await visit('skills.html'), rows = () => v.p.evaluate(() => Array.from(document.querySelectorAll('.tl-rows li')).filter(l => l.offsetParent).length); assert.strictEqual(await rows(), 0, 'nothing is poured out before you choose');
  await v.p.click('[data-tag="class Witch"]'); assert.strictEqual(await rows(), 21); assert.deepStrictEqual(await v.p.evaluate(() => Array.from(document.querySelectorAll('[data-one="holds"]')).filter(c => c.offsetParent).map(c => c.dataset.tag)), ['holds Sceptre', 'holds Staff']);
  await v.p.click('[data-tag="class Monk"]'); assert.strictEqual(await rows(), 19, 'another class takes its place'); await v.p.reload(); assert.strictEqual(await rows(), 19, 'and the address keeps it');
  await v.p.click('.look a[href="items.html"]'); await v.p.waitForURL(/items\.html/); assert.match(await v.p.textContent('.bar-nav [aria-current]'), /Look up/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the menu never runs under the search box', async () => {
  const v = await visit('spectres.html'); for (const w of [390, 720, 900, 960, 1024, 1100, 1240, 1280, 1440]) { await v.p.setViewportSize({ width: w, height: 800 }); const [a, b, wide] = await v.p.evaluate(() => { const l = Array.from(document.querySelectorAll('.bar-nav a')).pop().getBoundingClientRect(), s = document.querySelector('.bar .search').getBoundingClientRect(); return [l, s, document.documentElement.scrollWidth].map(x => (x.right ? { l: x.left, r: x.right, t: x.top, b: x.bottom } : x)); }); assert.ok(a.r <= b.l || a.t >= b.b || a.b <= b.t, `${w}: ${JSON.stringify([a, b])}`); assert.ok(wide <= w, w + ' wide: ' + wide); } await v.end();
});

// ordinary gear: what we guess sits in the slots, so a real piece takes the place of one
const RING = 'Item Class: Rings\nRarity: Rare\nDoom Loop\nIron Ring\n--------\nItem Level: 60\n--------\n+25% to Fire Resistance\n+20% to Cold Resistance\n+20% to Lightning Resistance\n';
const paste = (v, t) => v.p.evaluate(x => { const i = document.getElementById('c-item'); i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); }, t);
it('a ring with Resistances is worth something in the campaign, and the page says once what it guessed', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); assert.strictEqual((await v.says()).damage, '1,870');
  const g = await v.p.evaluate(() => ({ guess: document.querySelectorAll('#c-gears .is-guess').length, said: (document.getElementById('calc').innerText.match(/our guess/g) || []).length, boxes: document.getElementById('c-as').textContent })); assert.ok(g.guess >= 8, `${g.guess} pieces are marked`); assert.strictEqual(g.said, 1); assert.doesNotMatch(g.boxes, /Your (other )?gear .*(Life|Fire)/);
  await paste(v, RING); await v.p.waitForFunction(() => document.querySelector('#c-weigh .cx-tryline .is-gain'), null, { timeout: LONG }); assert.match(await v.p.textContent('#c-weigh .cx-tryline'), /\+/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a real piece takes the place of the guessed one, a link holds it, and taking it off brings the guess back', async () => {
  const v = await visit('index.html#lightning-arrow'); await v.ready('Lightning Arrow'); const a = await v.p.textContent('#c-figs'), n = await v.p.locator('#c-gears .is-guess').count();
  await paste(v, RING); await v.p.waitForSelector('#c-weigh .cx-try .btn'); await v.p.click('#c-weigh .cx-try .btn'); await v.ready(); const b = await v.p.textContent('#c-figs'); assert.notStrictEqual(b, a, 'its share of Life went with it'); assert.strictEqual(await v.p.locator('#c-gears .is-guess').count(), n - 1);
  await v.p.reload(); await v.ready(); assert.strictEqual(await v.p.textContent('#c-figs'), b); assert.strictEqual(await v.p.locator('#c-gears .is-guess').count(), n - 1); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a link from before the guesses sat on the pieces still opens, and counts them once', async () => {
  const v = await visit('index.html#lightning-arrow'); await v.ready('Lightning Arrow'); const life = await v.p.textContent('#c-figs'); await v.p.click('#c-pass-on .own-act'); await v.ready(); const a = await v.p.textContent('#c-figs');
  const old = await v.p.evaluate(async () => {
    const [head, code] = [location.hash.slice(0, location.hash.indexOf('.') + 1), location.hash.slice(location.hash.indexOf('.') + 1)], turn = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
    const s = JSON.parse(new TextDecoder().decode(await turn(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate')))); delete s.v; s.l = ['+900 to maximum Life', '+300 to maximum Mana'].concat(s.l, '+135% to all Elemental Resistances');
    return head + btoa(Array.from(await turn(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('deflate')), c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  });
  await v.p.goto('about:blank'); await v.p.goto(base + 'index.html' + old); await v.ready(); assert.strictEqual(await v.p.textContent('#c-figs'), a); assert.notStrictEqual(a, life); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a copy for Path of Building carries our guesses as pieces marked as stand-ins, not as hidden lines', async () => {
  const v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(Error('no')); document.getElementById('c-pob').click(); }); await v.p.waitForFunction(() => document.getElementById('c-pob-code').value, null, { timeout: LONG });
  const xml = require('zlib').inflateSync(Buffer.from(await v.p.inputValue('#c-pob-code'), 'base64url')).toString(), rest = xml.replace(/<Item\b[\s\S]*?<\/Item>/g, ''); assert.ok((xml.match(/Stand-in/g) || []).length >= 8); assert.doesNotMatch(rest, /to maximum Life|to all Elemental Resistances/); assert.match(xml, /enemyLevel" number="38"/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('nine skill slots to fill, no tenth, and a link brings them back', async () => {
  const v = await visit('index.html#armour-piercing-rounds'); await v.ready(); const a = await v.says(), slots = k => v.p.$$eval('#c-also .gslot' + (k || ''), l => l.length), add = async n => { const had = await v.p.$$eval('#c-also .cx-as li', l => l.length); await v.p.evaluate(() => { const s = document.querySelector('#c-also .gslot.is-free'); if (s.getAttribute('aria-expanded') !== 'true') s.click(); }); await v.p.waitForSelector('[data-k=slot-any]', { state: 'attached' }); await v.p.evaluate(x => { const s = document.querySelector('[data-k=slot-any]'); s.value = x; s.dispatchEvent(new Event('change')); }, n); await v.p.waitForFunction(k => document.querySelectorAll('#c-also .cx-as li').length > k && !document.getElementById('calc').classList.contains('is-busy'), had); };
  assert.deepStrictEqual([await slots('.is-free'), await slots('.is-shut'), await slots()], [8, 4, 13]); for (const n of ['Barrage', 'Frost Bomb', 'Leap Slam', 'Ice-Tipped Arrows', 'Comet', 'Spark', 'Fireball', 'Voltaic Mark']) await add(n);
  assert.strictEqual(await slots('.is-free'), 0, 'full'); assert.strictEqual((await v.says()).damage, a.damage, 'none of them runs all the time, so the figures stay'); assert.match(await v.p.textContent('#c-also'), /9 of 9/);
  await v.p.reload(); await v.ready(); assert.match(await v.p.textContent('#c-also'), /9 of 9/); assert.strictEqual(await slots('.is-shut'), 4);
  await v.p.evaluate(() => document.querySelector('[data-k="beside-Comet"]').click()); await v.p.waitForFunction(() => /8 of 9/.test(document.getElementById('c-also').textContent)); assert.strictEqual(await slots('.is-free'), 1);
  await v.p.selectOption('#c-who', 'Mercenary|Gemling Legionnaire'); await v.p.waitForFunction(() => /8 of 12/.test(document.getElementById('c-also').textContent)); assert.strictEqual(await slots(), 16, 'Gemling Legionnaire goes to sixteen'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a gem in a slot that helps the main one is drawn to it and counted, and either can be the main one', async () => {
  const v = await visit('index.html#entangle'); await v.ready('Entangle'); const a = await v.says(), put = async n => { await v.p.evaluate(() => { const s = document.querySelector('#c-also .gslot.is-free'); if (s.getAttribute('aria-expanded') !== 'true') s.click(); }); await v.p.waitForSelector('[data-k=slot-any]', { state: 'attached' }); await v.p.evaluate(x => { const s = document.querySelector('[data-k=slot-any]'); s.value = x; s.dispatchEvent(new Event('change')); }, n); await v.p.waitForFunction(x => document.querySelector(`[data-k="beside-${x}"]`) && !document.getElementById('calc').classList.contains('is-busy'), n); };
  await put('Thunderstorm'); await v.p.waitForSelector('#c-also .gwire path', { state: 'attached', timeout: LONG }); const b = await v.says(); assert.notStrictEqual(b.damage, a.damage); assert.match(await v.p.textContent('#c-also'), /Overgrown\. Twice as many vines hold each enemy/); assert.strictEqual(await v.p.$$eval('#c-also .gwire .is-off', l => l.length), 0);
  await v.p.evaluate(() => document.querySelector('[data-k="main-Thunderstorm"]').click()); await v.ready('Thunderstorm'); await v.p.waitForSelector('[data-k="main-Entangle"]', { state: 'attached', timeout: LONG }); assert.match(await v.p.textContent('#c-points'), /^88 of 88/, 'the tree stays'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

const jewelRow = v => v.p.evaluate(() => { const l = Array.from(document.querySelectorAll('#c-helps .cx-help.is-jewel:not(.is-old)'))[0]; return l ? { name: l.querySelector('.cx-name > span').textContent, lines: Array.from(l.querySelectorAll('.cx-words')).map(x => x.textContent), where: l.querySelector('.cx-where').textContent, v: parseFloat(l.querySelector('.cx-v').textContent.slice(1)) } : null; });
it('a jewel worth looking for is named with its lines, and using it spends no point more than you have', async () => {
  const v = await visit('index.html#earthshatter'); await v.ready(); const open = () => v.p.evaluate(() => { const b = document.querySelector('[data-k=help-later]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); return !!document.querySelector('#c-helps .cx-help.is-jewel:not(.is-old)'); }), a = await v.says();
  await v.p.waitForFunction(() => { const b = document.querySelector('[data-k=help-later]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); return !!document.querySelector('#c-helps .cx-help.is-jewel:not(.is-old)'); }, null, { timeout: LONG }); await open();
  const j = await jewelRow(v); assert.match(j.name, /^(Time-Lost )?(Ruby|Emerald|Sapphire)$/); assert.ok(j.lines.length >= 1 && j.lines.length <= 2 && j.lines.every(l => !/\(\d/.test(l)), 'one roll, not a range: ' + j.lines.join()); assert.ok(!/from Mana before Life/.test(j.lines.join())); assert.match(j.where, /in your empty jewel socket/); assert.ok(j.v > 0.4);
  await v.p.evaluate(() => document.querySelector('#c-helps .cx-help.is-jewel:not(.is-old) .cx-act').click()); await v.p.waitForFunction(h => location.hash !== h && !document.getElementById('calc').classList.contains('is-busy'), a.hash); const b = await v.says(), n = s => +s.replace(/\D/g, ''); assert.ok(n(b.damage) > n(a.damage), `${a.damage} to ${b.damage}`); assert.match(await v.p.textContent('#c-points'), /^88 of 88/);
  await v.p.reload(); await v.ready(); assert.strictEqual((await v.says()).damage, b.damage, 'a link keeps it'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a point given back for a jewel takes nothing else with it, where the rest hangs from the socket', async () => {
  const v = await visit('index.html#blood-hunt'); await v.ready(); const a = await v.says(), n = s => +s.replace(/\D/g, ''); await v.p.waitForFunction(() => { const b = document.querySelector('[data-k=help-later]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); return !!document.querySelector('#c-helps .cx-help.is-jewel:not(.is-old)'); }, null, { timeout: LONG });
  await v.p.evaluate(() => document.querySelector('#c-helps .cx-help.is-jewel:not(.is-old) .cx-act').click()); await v.p.waitForFunction(h => location.hash !== h && !document.getElementById('calc').classList.contains('is-busy'), a.hash); assert.match(await v.p.textContent('#c-points'), /^88 of 88/); const b = await v.says(); assert.ok(n(b.damage) > n(a.damage), `${a.damage} to ${b.damage}`); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the damage opens to what is left of it on an enemy that resists it, only for those who ask', async () => {
  const v = await visit('index.html#essence-drain'); await v.ready(); await v.p.click('#fig-d'); await v.p.waitForSelector('[data-k=fig-resist]', { timeout: LONG }); assert.strictEqual(await v.p.$$eval('#c-figs .cx-hits li', l => l.length), 0, 'shut until asked'); await v.p.click('[data-k=fig-resist]'); await v.p.waitForSelector('#c-figs .cx-hits li');
  const l = await v.p.$$eval('#c-figs .cx-hits li b', l => l.map(b => +b.textContent.replace(/\D/g, ''))); assert.strictEqual(l.length, 4); assert.ok(l[0] > l[1] && l[1] > l[2] && l[2] > l[3] && l[3] > 0, l.join()); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// the path through the tree: what it says, and the level put in by hand
const path2 = v => v.p.evaluate(() => { const p = document.getElementById('c-path'); return p.hidden ? '' : p.textContent; }), points = v => v.p.evaluate(() => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0]), found = (v, say) => v.p.waitForFunction(r => new RegExp(r).test(document.getElementById('c-path').textContent) && !document.getElementById('calc').classList.contains('is-busy'), say);
const atLevel = async (v, n) => { await v.p.evaluate(k => { const f = document.getElementById('c-level'); f.value = k; f.dispatchEvent(new Event('change')); }, n); await v.p.waitForFunction(k => !document.getElementById('calc').classList.contains('is-busy') && location.hash.includes('~' + k + '.'), n); await v.ready(); };

it('a build at a lower level is a path to follow: you take the points, other gear bends it, and at the end it shows what to change', async () => {
  const v = await visit('index.html#comet'); await v.ready('Comet'); const full = await v.says(); assert.strictEqual(await path2(v), '', 'nothing ahead of a finished tree'); await atLevel(v, 24); await found(v, '^27 to take next'); assert.strictEqual(await points(v), 0, 'no point is taken for you');
  const way = () => v.p.evaluate(() => (/The path ahead: (.*)\.$/.exec(document.querySelector('#c-map canvas').getAttribute('aria-label')) || [])[1] || ''), plain = await way(); assert.ok(plain.split(', ').length > 2, plain); await v.p.evaluate(() => { document.getElementById('c-line').value = '400% increased Spell Damage'; document.getElementById('c-add').click(); }); await v.p.waitForFunction(w => { const l = document.querySelector('#c-map canvas').getAttribute('aria-label'); return !document.getElementById('calc').classList.contains('is-busy') && /The path ahead: /.test(l) && !l.includes(w); }, 'The path ahead: ' + plain); assert.notStrictEqual(await way(), plain, 'gear full of spell damage makes other passives worth more'); await v.undo('Comet'); await found(v, '^27 to take next');
  await v.p.fill('#c-hunt', 'Raw Power'); await v.p.press('#c-hunt', 'Enter'); await v.p.click('#c-node .is-main'); await v.p.waitForFunction(() => !/^0/.test(document.getElementById('c-points').textContent)); await v.ready(); await found(v, '^\\d+ to take next'); const some = await points(v), left = +/^\d+/.exec(await path2(v))[0]; assert.ok(some > 0 && some + left <= 27 && left > 0, `${some} taken, ${left} ahead`);
  const hash = (await v.says()).hash; await v.p.reload(); await v.ready('Comet'); await found(v, '^\\d+ to take next'); assert.strictEqual(await points(v), some, 'a link keeps them'); assert.strictEqual((await v.says()).hash, hash);
  await atLevel(v, 65); await found(v, 'Take \\d+'); assert.strictEqual(await points(v), some, 'they stay yours at 65'); await v.p.click('[data-k=path-go]'); await v.p.waitForFunction(() => document.getElementById('c-path').hidden && /^88/.test(document.getElementById('c-points').textContent)); await v.ready(); assert.strictEqual((await v.says()).damage, full.damage, 'the switch ends at the finished tree');
  assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a picked build puts its own items aside while you level, and brings them back with the change', async () => {
  const v = await visit('build-agnar-assassin.html'), to = await v.p.getAttribute('.glance-go a', 'href'); await v.p.goto(base + to); await v.ready('Eviscerate'); const full = await v.says();
  await atLevel(v, 24); await found(v, '^\\d+ to take next'); assert.strictEqual(await points(v), 0); assert.ok(!/The Pandemonius/.test(await v.p.textContent('#c-gear')), 'an amulet for later is not worn yet'); const low = await v.says(); assert.notStrictEqual(low.damage, full.damage);
  await atLevel(v, 80); await v.p.waitForFunction(() => /^88/.test(document.getElementById('c-points').textContent)); assert.match(await v.p.textContent('#c-gear'), /The Pandemonius/, 'nothing was taken, so the whole build is back'); assert.deepStrictEqual(v.wrong, []); await v.end();
});
