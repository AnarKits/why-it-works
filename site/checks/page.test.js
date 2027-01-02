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
  const v = await visit('index.html#comet'); await v.ready('Comet'); await v.p.click('[data-k="todo"]'); await v.p.waitForSelector('#c-todo ol'); /* a panel under a press is drawn a moment after the finger lifts (paint, in calc.js): reading at once failed on a busy machine, 31 Dec 2026 */ const t = await v.p.innerText('#c-todo'); assert.match(t, /Take \d\d passives/); assert.ok(t.split('\n').length > 6); await v.p.waitForSelector('#c-todo .cx-step i', { timeout: 60000 }); const l = await v.p.$$eval('#c-todo li:nth-child(2) .cx-step > b', b => b.map(x => +x.textContent.replace(/,/g, ''))); assert.ok(l.length > 8 && l[l.length - 1] > l[0] * 2, l.join()); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// ---------- finding things ----------
it('one wrong letter still finds the name, and it is offered, not opened', async () => {
  const v = await visit(); await v.p.waitForFunction(() => document.querySelector('#c-doors li a')); for (const [typed, name] of [['coment', 'Comet'], ['lightning arow', 'Lightning Arrow'], ['sprak', 'Spark']]) { await v.p.fill('#c-skill', typed); assert.match(await v.p.textContent('#c-skill-none'), new RegExp('Did you mean ' + name)); }
  await v.p.click('#c-skill-none button'); assert.ok(await v.p.isVisible('#c-doors a[href$="#spark"]')); await v.p.goto(base + 'builds.html'); await v.p.fill('#q', 'coment'); assert.match(await v.p.innerText('.search'), /Did you mean[\s\S]*Comet/); await v.p.press('#q', 'Enter'); await v.p.waitForTimeout(200); assert.match(v.p.url(), /builds/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('combos: a unique you type shows the skills it goes with and the catch, and opening one gives the damage it promised', async () => {
  const v = await visit(); await v.p.waitForFunction(() => document.querySelector('#c-doors li a')); await v.p.fill('#c-skill', 'bursting'); await v.p.waitForSelector('.cb-hit'); assert.match(await v.p.innerText('#c-combo-hits'), /Bursting Decay\s+Ring/); await v.p.press('#c-skill', 'Enter'); await v.p.waitForSelector('.cb-card'); assert.ok(!(await v.p.isVisible('.own-doors')));
  await v.p.click('.cb-row:has-text("Viper Strike")'); const card = await v.p.innerText('.cb-card'); assert.match(card, /Viper Strike with these (two|three|four)/); assert.match(card, /The catch: .*Resistance.*every second.*Needs level \d\d/s); const said = +(await v.p.innerText('.cb-row.is-on .cb-d')).replace(/\D/g, '');
  await v.p.click('.cb-card .btn'); await v.p.waitForFunction(() => /Opened with the set on/.test(document.getElementById('c-state').textContent), null, { timeout: 60000 }); const got = +(await v.p.innerText('#fig-d')).replace(/\D/g, ''); assert.ok(Math.abs(got / said - 1) < 0.02, `${said} promised, ${got} there`); assert.match(await v.p.evaluate(() => location.hash), /^#viper-strike~70\.[\w-]{100,}/, 'its address holds the whole build'); assert.deepStrictEqual(v.wrong, []); await v.end();
});
it('combos: a skill by name shows its sets, and other letters bring the skills back', async () => {
  const v = await visit('', { width: 390, height: 844 }); await v.p.waitForFunction(() => document.querySelector('#c-doors li a')); await v.p.fill('#c-skill', 'viper strike'); await v.p.click('.cb-hit'); assert.match(await v.p.innerText('#c-combo'), /Sets that lift Viper Strike[\s\S]* \+ /); assert.ok(await v.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing runs off the side'); await v.p.fill('#c-skill', 'spark'); assert.ok(await v.p.isVisible('#c-doors a[href$="#spark"]')); assert.ok(!(await v.p.isVisible('#c-combo'))); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the search on the items page finds the items we have worked out', async () => {
  const v = await visit('items.html'); for (const n of ['doedre’s tenure', 'The Hallowed Monarch']) { await v.p.fill('#q', n); assert.ok(await v.p.isVisible('#all-items .tl-rows li:not([hidden])'), n); } await v.p.fill('#q', 'hallowed monrach'); assert.match(await v.p.textContent('#match-say'), /Did you mean The Hallowed Monarch/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a term in a tooltip opens what the game says of it, one inside that opens too, Back returns, and the list of what carries it opens', async () => {
  const v = await visit('name.html#abyssus'), P = v.p, name = () => P.textContent('.float .gcard-name'); await P.waitForSelector('#np-card .gt'); const was = await P.evaluate(() => scrollY);
  await P.click('#np-card .gt[data-term="Critical Hits"]'); assert.strictEqual(await name(), 'Critical Hits'); assert.ok(!(await P.isVisible('.float-back'))); assert.strictEqual(await P.evaluate(() => scrollY), was, 'the page stays where it is');
  assert.strictEqual(await P.locator('.float .gt[data-term="Critical Hits"]').count(), 0, 'a term does not lead to itself');
  const next = P.locator('.float .gt').first(), to = await next.getAttribute('data-term'); await next.click(); assert.strictEqual(await name(), to); await P.click('.float-back'); assert.strictEqual(await name(), 'Critical Hits');
  await P.keyboard.press('Tab'); assert.ok(await P.evaluate(() => !!document.activeElement.closest('.float')), 'the keys stay in the card');
  assert.match(await P.textContent('.float .gt-all'), /^All \d+ that name it$/); await P.click('.float .gt-all'); await P.waitForFunction(() => document.getElementById('np-name').textContent === 'Critical Hits' && !document.getElementById('np-on').hidden); assert.ok(!(await P.isVisible('.float')), 'the card does not stay over the list'); assert.ok(await P.locator('#np-on a[href="name.html#abyssus"]').count(), 'and the item is on the list');
  await P.goBack(); await P.waitForFunction(() => document.getElementById('np-name').textContent === 'Abyssus'); assert.ok(!(await P.isVisible('#np-on'))); assert.ok(await P.isVisible('#np-card'));
  assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('on a phone a term opens as a sheet, an unknown one says so, and an old link to "Mentions" finds the new page', async () => {
  const v = await visit('name.html#term-shock', { width: 390, height: 844, touch: true }), P = v.p; await P.waitForSelector('#np-on li'); await P.locator('#np-card .gt').first().tap(); await P.waitForSelector('.float.is-sheet[open]'); await P.tap('.float-close'); assert.ok(!(await P.isVisible('.float')));
  assert.ok(await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing runs off the side');
  assert.ok(await P.evaluate(() => document.getElementById('np-card').getBoundingClientRect().top < document.getElementById('np-on').getBoundingClientRect().top), 'what it means comes before the list');
  await P.goto(base + 'name.html#term-nothing-of-the-kind'); await P.reload(); await P.waitForSelector('#np-say:not([hidden])'); assert.ok(await P.isVisible('#np-hatch')); assert.ok(!(await P.isVisible('#np-on')));
  await P.goto(base + 'items.html?items=says%20Fire'); await P.waitForURL(/name\.html#term-fire-damage$/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a support gem is found on its list by tag, opens with the words of the game and no request to work it out, and the search finds it', async () => {
  const v = await visit('supports.html'), P = v.p; await P.click('.tag[data-tag="Fire"]'); await P.waitForFunction(() => document.querySelectorAll('#all-supports .tl-rows li:not([hidden])').length > 20 && document.querySelectorAll('#all-supports .tl-rows li:not([hidden])').length < 80);
  await P.click('#all-supports a[href="name.html#searing-flame-ii"]'); await P.waitForSelector('#np-card .gcard'); await P.waitForSelector('#np-card .gt');
  assert.strictEqual(await P.textContent('#np-name'), 'Searing Flame II'); assert.strictEqual(await P.textContent('#np-kind'), 'Support gem. Fire'); assert.match(await P.textContent('#np-card'), /75% more Magnitude of Ignite inflicted with Supported Skills/);
  assert.ok((await P.evaluate(() => document.querySelector('#np-card .gcard').getBoundingClientRect().left)) < 200, 'with nothing beside it, the card stands at the left');
  for (const id of ['#np-ask', '#np-hatch', '#np-say', '#np-have']) assert.ok(!(await P.isVisible(id)), id + ' is not for a gem'); assert.strictEqual(await P.getAttribute('#np-back', 'href'), 'supports.html#all-supports');
  await P.goto(base + 'supports.html'); await P.goto(base + 'name.html#brutality-ii'); await P.waitForSelector('#np-card .gcard'); assert.match(await P.textContent('#np-used'), /helps \d+ skills/, 'a gem a worked page uses says where'); assert.strictEqual(await P.textContent('#np-card .gl-prop'), 'Cost Multiplier: 120%', 'and what stands above its lines');
  await P.goto(base + 'items.html'); await P.goto(base + 'name.html#abyssus'); await P.waitForSelector('#np-card .gcard'); assert.ok(!(await P.evaluate(() => !!document.querySelector('script[src*="names-words-support"]'))), 'an item does not wait for the gems\' words');
  await P.fill('#q', 'searing fl'); await P.waitForSelector('#q-list li a'); assert.match(await P.textContent('#q-list'), /Searing Flame/);
  assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the full tree on a phone says what is left to spend, and has an Undo', async () => {
  const v = await visit('index.html#lightning-arrow~41.', { width: 390, height: 844 }); await v.ready('Lightning Arrow'); await v.p.evaluate(() => document.querySelector('#c-pass-on .own-act').click()); await v.ready(); const n = await taken(v); await v.p.evaluate(() => document.getElementById('c-map-open').click()); assert.match(await v.p.innerText('#c-map-sum'), /\d+ of \d+/); await v.p.click('[data-k="map-undo"]'); await v.p.waitForFunction(t => document.getElementById('c-pass-n').textContent !== t, n); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the gold line stays while you walk it, a press on it follows it, and the strip says what it costs', async () => {
  const v = await visit('index.html#viper-strike'); await v.ready('Viper Strike'); await atLevel(v, 16); await found(v, '^19 to take next'); const way = () => v.p.evaluate(() => (/The path ahead: (.*)\.$/.exec(document.querySelector('#c-map canvas').getAttribute('aria-label')) || [])[1] || ''), stops = (await way()).split(', '); assert.ok(stops.length >= 3, stops.join());
  await v.p.fill('#c-hunt', stops[1]); await v.p.press('#c-hunt', 'Enter'); await v.p.waitForTimeout(600); const n = +(/\d+/.exec(await v.p.textContent('#c-node-say')) || [1])[0], box = () => v.p.evaluate(() => JSON.stringify(document.getElementById('c-node').getBoundingClientRect())), was = await box();
  // from here the row is looked at in every frame: it must never go, and the page must not jump
  await v.p.evaluate(() => { window.seen = []; const p = document.getElementById('c-path'), c = document.querySelector('#c-map canvas'), look = () => { window.seen.push([p.hidden ? '' : p.textContent, Math.round(c.getBoundingClientRect().top + scrollY)]); window.raf = requestAnimationFrame(look); }; look(); });
  await v.p.click('[data-k="node-do"]'); await v.p.waitForFunction(k => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0] === k, n); await v.ready(); await v.p.waitForTimeout(1500);
  const seen = await v.p.evaluate(() => { cancelAnimationFrame(window.raf); return window.seen; }), said = [...new Set(seen.map(x => x[0]))]; assert.deepStrictEqual(said, ['19 to take next', `${19 - n} to take next`], 'the rest of the line is there at once'); assert.strictEqual(new Set(seen.map(x => x[1])).size, 1, 'the tree does not move under your hand');
  assert.deepStrictEqual((await way()).split(', '), stops.slice(2), 'and it goes on where it went'); assert.strictEqual(await box(), was, 'the strip is where it was, and as big'); assert.match(await v.p.textContent('#c-node'), new RegExp(stops[1]), 'and still about the passive you took'); assert.strictEqual(await v.p.evaluate(() => document.activeElement.tagName), 'CANVAS'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('before a skill is picked you can say your level and press a class name on the tree', async () => {
  const v = await visit('index.html'); await v.p.waitForFunction(() => document.querySelectorAll('#c-who option').length > 20 && document.querySelector('#c-map canvas').width > 300); await v.p.waitForTimeout(800); const r = await v.p.evaluate(() => { const b = document.querySelector('#c-map canvas').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  let hit = null; for (let g = -60; g < 60 && !hit; g += 3) { const x = r[0] + r[2] / 2 + Math.cos(g * Math.PI / 180) * r[3] * 0.335, y = r[1] + r[3] / 2 + Math.sin(g * Math.PI / 180) * r[3] * 0.335; await v.p.mouse.move(x, y); if (await v.p.evaluate(() => document.querySelector('#c-map canvas').style.cursor === 'pointer')) { await v.p.mouse.click(x, y); hit = await v.p.inputValue('#c-who'); } }
  assert.match(hit || '', /^\w+\|None$/, 'a class name can be pressed'); await v.p.fill('#c-who-level', '20'); await v.p.press('#c-who-level', 'Tab'); assert.match(await v.p.textContent('#c-who-info'), /0 of 23 passive points/); await v.p.fill('#c-skill', 'Comet'); await v.p.press('#c-skill', 'Enter'); await v.ready('Comet'); assert.strictEqual((await v.says()).level, '20', 'the level you said is the level it opens at'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a passive taken in the list under the tree costs what it says, you go on typing there, and a new level keeps your undo', async () => {
  const v = await visit('index.html#viper-strike'); await v.ready('Viper Strike'); await atLevel(v, 16); await found(v, '^19 to take next'); assert.strictEqual(await v.p.textContent('#c-state'), '', 'a new level says nothing when nothing of yours was at stake');
  const last = await v.p.evaluate(() => /The path ahead: (.*)\.$/.exec(document.querySelector('#c-map canvas').getAttribute('aria-label'))[1].split(', ').pop()); await v.p.fill('#c-pass-find', last); const n = +(/\d+/.exec(await v.p.textContent('#c-pass-hits .cx-tag')) || [1])[0]; assert.strictEqual(await v.p.textContent('#c-pass-hits .own-act'), 'Take'); await v.p.press('#c-pass-find', 'Enter');
  await v.p.waitForFunction(k => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0] === k, n); await v.ready(); assert.strictEqual(await v.p.evaluate(() => document.activeElement.id), 'c-pass-find');
  await atLevel(v, 18); assert.strictEqual(await v.p.evaluate(() => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0]), n); await v.p.click('#c-undo'); await v.p.waitForFunction(() => /^0/.test(document.getElementById('c-points').textContent)); assert.strictEqual((await v.says()).level, '18'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

const PHONE = { width: 390, height: 844, touch: true }, spent = v => v.p.evaluate(() => +document.getElementById('c-map-sum').textContent.match(/^(\d+) /)[1]), mid = v => v.p.evaluate(() => { const r = document.querySelector('#c-map canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
it('on a phone a tap takes a passive and a second tap gives it back, and a finger held on one only shows it', async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(SEEN); const v = await visitIn(c, 'index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.evaluate(() => document.getElementById('c-map-open').click()); await v.p.fill('#c-hunt', 'Heavy Ammunition'); await v.p.press('#c-hunt', 'Enter'); await v.p.waitForTimeout(1300);
  const n = await spent(v), strip = () => v.p.innerText('#c-node'); await v.p.keyboard.press('Escape'); assert.doesNotMatch(await strip(), /Heavy Ammunition/, 'the strip is empty again'); assert.match(await strip(), /Tap a passive/); await v.p.waitForTimeout(100);
  // the finger goes down on the passive itself: a press beside it is a press on nothing
  const [x, y] = await v.p.evaluate(() => { const m = window.__map, r = document.querySelector('#c-map canvas').getBoundingClientRect(); let w = null; m.all.forEach(o => { if (o.n === 'Heavy Ammunition' && !o.asc) w = m.where(o.id); }); return [r.left + w[0], r.top + w[1]]; });
  const d = await v.p.context().newCDPSession(v.p), go = type => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await go('touchStart'); await v.p.waitForTimeout(700); assert.match(await strip(), /Heavy Ammunition/, 'held, it says what it does'); await go('touchEnd'); await v.p.waitForTimeout(400); assert.strictEqual(await spent(v), n, 'and lifting the finger takes nothing');
  await v.p.touchscreen.tap(x, y); await v.p.waitForFunction(k => +document.getElementById('c-map-sum').textContent.match(/^(\d+) /)[1] > k, n); assert.match(await strip(), /Heavy Ammunition/); assert.ok(await v.p.isVisible('[data-k="map-undo"]'), 'Undo is one press away'); assert.strictEqual(await v.p.locator('#c-node button').filter({ hasText: /^Take|Close/ }).count(), 0, 'no menu'); await v.ready(); const more = await spent(v);
  await v.p.waitForTimeout(500); await v.p.touchscreen.tap(x, y); /* as a person would: a second tap right after the first is taken for a slip */ await v.p.waitForFunction(k => +document.getElementById('c-map-sum').textContent.match(/^(\d+) /)[1] < k, more); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// the picture's own view, for the tests that move it: the page keeps it to itself, so it is caught as it is made
const SEEN = () => { let f; Object.defineProperty(window, 'WIW_MAP', { get: () => f, set: g => { f = (...a) => (window.__map = g(...a)); } }); }, view = v => v.p.evaluate(() => { const o = window.__map.view(); return [o.x, o.y, o.k, scrollY]; });
it('on a phone one finger moves the tree, the page scrolls from beside it, and a drag never takes a passive or opens the tree', async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(SEEN); const v = await visitIn(c, 'index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); await v.p.waitForTimeout(900);
  const [x, y] = await mid(v), full = () => v.p.evaluate(() => document.getElementById('c-map').classList.contains('is-full')), n = await taken(v), a = await view(v), d = await v.p.context().newCDPSession(v.p);
  const drag = async (x, y) => { const go = (type, k) => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - k }] }); await go('touchStart', 0); for (let k = 20; k <= 200; k += 20) { await go('touchMove', k); await v.p.waitForTimeout(16); } await go('touchEnd'); await v.p.waitForTimeout(700); };
  await drag(x, y); await v.p.waitForTimeout(1500); const b = await view(v); assert.ok(b[1] > a[1] + 50, 'the tree moved under the finger'); assert.strictEqual(b[3], a[3], 'and the page stayed'); assert.strictEqual(b[2], a[2], 'no nearer, no further'); assert.strictEqual(await full(), false); await v.p.waitForTimeout(500); assert.strictEqual(await taken(v), n, 'the drag took nothing');
  const r = await v.p.evaluate(() => { const r = document.querySelector('#c-map canvas').getBoundingClientRect(); return [r.right, innerWidth, r.height, innerHeight]; }); assert.ok(r[1] - r[0] >= 56, 'room for a finger beside the tree: ' + (r[1] - r[0])); assert.ok(r[3] - r[2] >= 120, 'and the tree never fills the screen');
  await drag(r[0] + (r[1] - r[0]) / 2, y); const e = await view(v); assert.ok(e[3] > b[3] + 100, 'beside the tree the page scrolls'); assert.deepStrictEqual(e.slice(0, 3), b.slice(0, 3), 'and the tree stays');
  await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); const p = await mid(v); await v.p.touchscreen.tap(p[0], p[1]); await v.p.waitForTimeout(300); assert.strictEqual(await full(), false, 'a tap is for taking, not for opening'); assert.ok(await v.p.isVisible('#c-node'), 'and the strip is under the tree'); assert.ok(await v.p.isVisible('#c-map-in') && await v.p.isVisible('#c-map-open'), 'nearer, further and full screen are at hand'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a finger the browser never says was lifted does not leave the tree able only to zoom', async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(SEEN); const v = await visitIn(c, 'index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); await v.p.waitForTimeout(900);
  const [x, y] = await mid(v), d = await c.newCDPSession(v.p), lost = (px, py) => v.p.evaluate(([x, y]) => document.querySelector('#c-map canvas').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 900, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: x, clientY: y })), [px, py]);
  const drag = async () => { const go = (type, k) => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - k }] }); await go('touchStart', 0); for (let k = 20; k <= 160; k += 20) { await go('touchMove', k); await v.p.waitForTimeout(16); } await go('touchEnd'); await v.p.waitForTimeout(700); };
  await lost(x - 60, y - 60); const a = await view(v); await drag(); const b = await view(v); assert.strictEqual(b[2], a[2], 'one finger does not zoom'); assert.ok(b[1] > a[1] + 50, 'it moves the tree');
  await lost(x - 60, y - 60); await v.p.evaluate(() => window.dispatchEvent(new Event('blur'))); const e = await view(v); await drag(); const f = await view(v); assert.strictEqual(f[2], e[2]); assert.ok(f[1] > e[1] + 50); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('the wheel zooms the tree once the pointer has moved onto it, and a reader scrolling the page, fast or slow, down or up, is never caught by it', async () => {
  const c = await browser.newContext({ viewport: { width: 1280, height: 900 } }); await c.addInitScript(SEEN); const v = await visitIn(c, 'index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.evaluate(() => scrollTo(0, 0)); await v.p.waitForTimeout(900);
  const top = await v.p.evaluate(() => document.querySelector('#c-map canvas').getBoundingClientRect().top), a = await view(v);
  // a roll that begins above the tree goes on moving the page when the tree comes under the pointer
  await v.p.mouse.move(500, top - 30); for (let i = 0; i < 4; i++) { await v.p.mouse.wheel(0, 80); await v.p.waitForTimeout(60); } await v.p.waitForTimeout(200); const b = await view(v); assert.ok(b[3] >= a[3] + 300, 'the page went on scrolling: ' + b[3]); assert.strictEqual(b[2], a[2], 'and the tree was left alone');
  // the pointer moves on the tree: with no press first, the wheel is the tree's
  await v.p.waitForTimeout(600); await v.p.mouse.move(520, top - 30 + 40); await v.p.mouse.wheel(0, -300); await v.p.waitForTimeout(200); const e = await view(v); assert.ok(e[2] > b[2] * 1.2, 'nearer'); assert.strictEqual(e[3], b[3], 'and the page stayed');
  // as far out as it goes it holds the page for a moment, so that the page does not jump, and a roll that goes on without a rest still gets down the page
  for (let i = 0; i < 6; i++) { await v.p.mouse.wheel(0, 400); await v.p.waitForTimeout(20); } const f = await view(v); assert.ok(f[2] < a[2], 'all the way out'); assert.strictEqual(f[3], b[3], 'the page did not jump when the tree ran out');
  for (let i = 0; i < 14; i++) { await v.p.mouse.wheel(0, 100); await v.p.waitForTimeout(100); } await v.p.waitForTimeout(200); const g = await view(v); assert.ok(g[3] > f[3] + 600, 'someone who keeps rolling reaches the rest of the page: ' + g[3]); assert.strictEqual(g[2], f[2]);
  // back up the page one notch at a time, the pointer still: the tree comes under it and is left alone, also when the pointer is said to have moved to where it already was
  for (let i = 0; i < 16; i++) { await v.p.mouse.wheel(0, -100); await v.p.waitForTimeout(450); if (i % 5 === 4) await v.p.mouse.move(520, top - 30 + 40); } const h = await view(v); assert.ok(h[3] <= 200, 'the page came all the way back up, the tree passing under the pointer: ' + g[3] + ', then ' + h[3]); assert.strictEqual(h[2], g[2], 'and the tree was not brought nearer'); assert.deepStrictEqual(v.wrong, []); await v.end();
  // before a class is picked the tree fills the window: the wheel is the page's
  const w = await visitIn(await browser.newContext({ viewport: { width: 1280, height: 800 } }).then(async x => { await x.addInitScript(SEEN); return x; }), 'index.html'); await w.p.waitForFunction(() => window.__map && window.__map.view().w); await w.p.waitForTimeout(1500); const k = (await view(w))[2];
  await w.p.mouse.move(600, 380); await w.p.mouse.move(640, 420); for (let i = 0; i < 4; i++) { await w.p.mouse.wheel(0, 100); await w.p.waitForTimeout(100); } await w.p.waitForTimeout(200); const z = await view(w); assert.ok(z[3] >= 300, 'the page moved at once: ' + z[3]); assert.strictEqual(z[2], k, 'and the tree stayed as it was'); assert.deepStrictEqual(w.wrong, []); await w.end();
});

// a finger that goes up the screen by 100, from here: how far the page went and whether the tree moved
const swipe = async (v, x, y) => { const d = v.cdp = v.cdp || await v.p.context().newCDPSession(v.p), go = (type, k) => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - k }] }), a = await view(v); await go('touchStart', 0); for (let k = 10; k <= 100; k += 10) { await go('touchMove', k); await v.p.waitForTimeout(16); } await go('touchEnd'); await v.p.waitForTimeout(900); const b = await view(v); return [b[3] - a[3], b[0] !== a[0] || b[1] !== a[1]]; };
const box = (v, s) => v.p.evaluate(s => { const e = document.querySelector(s), b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom, on: !!(b.width && b.height) && getComputedStyle(e).visibility !== 'hidden' }; }, s), full = (v, yes) => v.p.evaluate(y => document.getElementById(y ? 'c-map-open' : 'c-map-full').click(), yes).then(() => v.p.waitForTimeout(1000));
it('on a phone the page scrolls from the strip and from a margin a finger fits in, the opened tree is the bigger one and keeps your place, and the strip stands clear of what you tapped', async () => {
  const v = await treeAt('index.html#viper-strike', 'Viper Strike', PHONE); await atLevel(v, 16); await found(v, '^19 to take next'); await settled(v); await centre(v);
  const nb = await box(v, '#c-node-b'), s1 = await swipe(v, nb.x + nb.w / 2, nb.y + nb.h / 2 + 40); assert.ok(s1[0] > 50, 'a finger on the strip moves the page: ' + s1[0]); await centre(v);
  const cv = await box(v, '#c-map canvas'), pic = await box(v, '.calc-map-pic'); assert.ok(pic.r - cv.r >= 56, 'the margin beside the tree: ' + (pic.r - cv.r)); const s2 = await swipe(v, cv.r + 16, cv.y + cv.h * 0.6); assert.ok(s2[0] > 50, 'a finger just beside the tree moves the page: ' + s2[0]); assert.strictEqual(s2[1], false, 'and not the tree'); await centre(v);
  // moved by hand, the tree is where you left it when it opens and when it closes
  await swipe(v, cv.x + cv.w / 2, cv.y + cv.h / 2); const at = await view(v); await full(v, true); const open = await view(v), big = await box(v, '#c-map canvas'); assert.deepStrictEqual(open.slice(0, 3), at.slice(0, 3), 'opened where you were looking');
  assert.ok(big.h >= cv.h + 200 && big.w > cv.w, `opened, the tree has far more room: ${cv.w}x${cv.h}, then ${big.w}x${big.h}`); assert.strictEqual((await box(v, '#c-node')).on, false, 'with nothing tapped the strip takes none of it');
  // a passive low on the picture: the strip comes up under it, not over it
  const low = (await inView(v, 20)).sort((p, q) => q[3] - p[3])[0]; assert.ok(low[3] > big.b - 120, 'one near the foot of the picture'); await v.p.touchscreen.tap(low[2], low[3]); await v.p.waitForTimeout(900); await v.ready(); await v.p.waitForTimeout(600); const strip = await box(v, '#c-node'), now = await posOf(v, low[0]);
  assert.ok(strip.on, 'the strip is there'); assert.strictEqual((await stripSays(v))[0], low[1]); assert.ok(now[1] < strip.y - 8, `and what it is about is above it: ${Math.round(now[1])} over ${Math.round(strip.y)}`); assert.deepStrictEqual(await box(v, '#c-map canvas'), big, 'the picture kept its size');
  // Give back and Undo are a finger high and do not run into each other
  const hit = s => v.p.evaluate(s => { const e = document.querySelector(s), b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return [document.elementFromPoint(x, y - 26) === e, document.elementFromPoint(x, y + 14) === e, b.left, b.right]; }, s), back = await hit('#c-node-do button'), undo = await hit('#c-node-undo');
  assert.deepStrictEqual(back.slice(0, 2).concat(undo.slice(0, 2)), [true, true, true, true], 'each is pressed anywhere in 40 from top to bottom'); assert.ok(undo[2] - back[3] >= 16, 'with room between them: ' + (undo[2] - back[3]));
  const there = await view(v); await full(v, false); assert.deepStrictEqual((await view(v)).slice(0, 3), there.slice(0, 3), 'closed where you were looking'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a small phone gets more tree by opening it, a phone on its side has the strip beside the tree, and two fingers bring the tree nearer before a class is picked', async () => {
  const apart = (a, b) => a.r <= b.x || b.r <= a.x || a.b <= b.y || b.b <= a.y;
  let v = await treeAt('index.html#viper-strike', 'Viper Strike', { width: 360, height: 640, touch: true }); await centre(v); const a = await box(v, '#c-map canvas'); await full(v, true); const b = await box(v, '#c-map canvas'); assert.ok(b.h >= a.h && b.w > a.w, `opened it is the bigger tree: ${a.w}x${a.h}, then ${b.w}x${b.h}`); assert.deepStrictEqual(v.wrong, []); await v.end();
  v = await treeAt('index.html#viper-strike', 'Viper Strike', { width: 844, height: 390, touch: true }); await centre(v); assert.ok(apart(await box(v, '#c-node'), await box(v, '#c-map canvas')), 'on its side the strip is not on the tree'); assert.ok((await box(v, '#c-map canvas')).w >= 440, 'and the tree keeps most of the width');
  await full(v, true); const n = await box(v, '#c-node'); for (const s of ['#c-map canvas', '#c-hunt', '#c-map-sum']) assert.ok(apart(n, await box(v, s)), 'opened, the strip is not on ' + s); assert.ok((await box(v, '#c-map canvas')).h >= 200, 'and the tree has room'); assert.deepStrictEqual(v.wrong, []); await v.end();
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(SEEN); v = await visitIn(c, 'index.html'); await v.p.waitForFunction(() => window.__map && window.__map.view().w); await v.p.waitForTimeout(1500);
  const r = await box(v, '#c-map canvas'), x = r.x + r.w / 2, y = r.y + r.h / 2, d = await c.newCDPSession(v.p), two = (type, k) => d.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x - 30 - k, y, id: 0 }, { x: x + 30 + k, y, id: 1 }] }), k = (await view(v))[2];
  await two('touchStart', 0); for (let i = 10; i <= 100; i += 10) { await two('touchMove', i); await v.p.waitForTimeout(16); } await two('touchEnd'); await v.p.waitForTimeout(600); assert.ok((await view(v))[2] > k * 1.5, 'two fingers apart bring the tree nearer'); assert.strictEqual(await v.p.evaluate(() => visualViewport.scale), 1, 'and the page is not blown up'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// the tree's own blocks and what stands above it, looked at in every frame while a passive is pointed at, taken and given back: none may move or change size, and the page stays where it is.
// The panels beside the tree and under it may grow with what they hold, but none gets smaller, and none hides any of what it holds
const TREE = ['.cx-head', '#c-state', '#c-tree', '#c-tree > .panel-head', '#c-map', '.own-stage', '#c-pick', '.calc-map-pic', '#c-map canvas', '#c-node', '#c-path', '#c-whole'], ROUND = ['#c-out', '#c-most', '#c-hand', '#c-gems', '#c-count', '#c-gear', '#c-pass', '#c-late'];
const still = async (v, name, act, blocks) => {
  await v.p.evaluate(([B, R]) => { const at = s => { const e = document.querySelector(s), b = e && e.getBoundingClientRect(); return !b || !b.width && !b.height ? 'not there' : [b.left + scrollX, b.top + scrollY, b.width, b.height].map(Math.round).join(); }; window.seen = {}; window.high = {}; const look = () => { B.concat('the page').forEach(s => { const t = s === 'the page' ? 'scrolled ' + Math.round(scrollY) : at(s), l = window.seen[s] = window.seen[s] || []; if (l[l.length - 1] !== t) l.push(t); }); R.concat('the page').forEach(s => { const h = s === 'the page' ? document.documentElement.scrollHeight : Math.round(document.querySelector(s).getBoundingClientRect().height), l = window.high[s] = window.high[s] || []; if (l[l.length - 1] !== h) l.push(h); }); window.raf = requestAnimationFrame(look); }; look(); }, [blocks || TREE, ROUND]);
  await act(); await v.p.waitForTimeout(300); await v.ready(); await settled(v); await v.p.waitForTimeout(800); const [seen, high, cut] = await v.p.evaluate(R => { cancelAnimationFrame(window.raf); return [window.seen, window.high, R.filter(s => { const e = document.querySelector(s); return e.scrollHeight > e.clientHeight + 1; })]; }, ROUND);
  const moved = Object.keys(seen).filter(k => seen[k].length > 1).map(k => `${k}: ${seen[k].join(' -> ')}`); assert.deepStrictEqual(moved, [], name); assert.ok(!Object.values(seen).some(l => l[0] === 'not there'), 'every block is on the page: ' + JSON.stringify(seen));
  assert.deepStrictEqual(Object.keys(high).filter(k => high[k].some(h => h < high[k][0])).map(k => `${k}: ${high[k].join(' -> ')}`), [], name + ': nothing got smaller'); assert.deepStrictEqual(cut, [], name + ': nothing is cut off');
};
for (const [size, how] of [[{ width: 1280, height: 1000 }, 'a wide screen'], [{ width: 390, height: 844, touch: true }, 'a phone']]) it(`nothing at the tree or above it moves or changes size, and no panel round it gets smaller or hides what it holds, when a passive is pointed at, taken and given back, on ${how}`, async () => {
  const v = await visit('index.html#viper-strike', size); await v.ready('Viper Strike'); await atLevel(v, 16); await found(v, '^19 to take next'); await settled(v); await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); await v.p.waitForTimeout(500);
  const r = await v.p.evaluate(() => { const b = document.querySelector('#c-map canvas').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }), off = [r[0] + r[2] - 4, r[1] + 4], can = () => v.p.evaluate(() => document.querySelector('#c-map canvas').style.cursor === 'pointer' && /point/.test(document.getElementById('c-node-say').textContent)); let at = null; await v.p.mouse.move(off[0], off[1]);
  for (let y = r[1] + 40; y < r[1] + r[3] - 40 && !at; y += 8) for (let x = r[0] + (size.touch ? 10 : 340); x < r[0] + r[2] - 20 && !at; x += 8) { await v.p.mouse.move(x, y); if (await can()) at = [x, y]; } assert.ok(at, 'a passive that can be taken is in view'); await v.p.mouse.move(off[0], off[1]); await v.p.waitForTimeout(300); const n = await points(v), press = () => (size.touch ? v.p.touchscreen.tap(at[0], at[1]) : v.p.mouse.click(at[0], at[1]));
  if (!size.touch) await still(v, 'pointed at', () => v.p.mouse.move(at[0], at[1], { steps: 4 })); assert.strictEqual(await v.p.locator('#c-node button').filter({ hasText: /^Take|Close/ }).count(), 0, 'pointing brings up no menu');
  await still(v, 'taken', press); const more = await points(v); assert.ok(more > n, `one press took it: ${n}, then ${more}`); assert.ok(await v.p.isVisible('[data-k="map-undo"]'), 'Undo is in view');
  await still(v, 'given back', press); assert.ok(await points(v) < more, 'the next press gave it back');
  await still(v, 'undone', () => v.p.click('[data-k="map-undo"]')); assert.strictEqual(await points(v), more); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// a passive by its name, the tree brought to it, and whether a block shows all it holds
const named = (v, n) => v.p.evaluate(n => { let r; window.__map.all.forEach(x => { if (!x.asc && x.x !== undefined && x.n === n && r === undefined) r = x.id; }); return r; }, n);
const goTo = async (v, id) => { await v.p.evaluate(i => window.__map.show(i), id); await v.p.waitForTimeout(1300); return posOf(v, id); }, whole = (v, s) => v.p.evaluate(s => { const e = document.querySelector(s); return e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1; }, s);
it('typing in the search box of the tree, and going through what it found, moves nothing, and what it found is said in full', async () => {
  const v = await treeAt('index.html#viper-strike', 'Viper Strike', { width: 1280, height: 1000 }); await atLevel(v, 16); await settled(v); await centre(v); const all = TREE.concat('#c-map > .cx-bar', '#c-gems'), said = () => v.p.textContent('#c-hunt-say');
  const seen = async () => { const a = await box(v, '#c-hunt-say'), m = await box(v, '#c-map'); assert.ok(a.on && a.x >= m.x && a.r <= m.r && a.y >= m.y && a.b <= m.b && await whole(v, '#c-hunt-say'), 'the answer is in view, all of it: ' + JSON.stringify(a)); };
  await still(v, 'typed', () => v.p.fill('#c-hunt', 'damage'), all); assert.match(await said(), /^[\d,]+ found\. Press Enter to go to the first\.$/); await seen();
  await still(v, 'gone to the first', () => v.p.press('#c-hunt', 'Enter'), all); assert.match(await said(), /^1 of [\d,]+: /); await seen();
  await still(v, 'emptied', () => v.p.fill('#c-hunt', ''), all); assert.strictEqual(await said(), ''); assert.deepStrictEqual(v.wrong, []); await v.end();
  // the opened tree on a phone: the picture keeps its size while you type
  const w = await treeAt('index.html#viper-strike', 'Viper Strike', PHONE); await atLevel(w, 16); await settled(w); await full(w, true); const at = async () => JSON.stringify([await box(w, '#c-map > .cx-bar'), await box(w, '#c-map canvas')]), was = await at();
  await w.p.fill('#c-hunt', 'damage'); await w.p.waitForTimeout(500); assert.match(await w.p.textContent('#c-hunt-say'), /found/); assert.strictEqual(await at(), was, 'the opened tree stays as it was'); const a = await box(w, '#c-hunt-say'); assert.ok(a.on && a.x >= 0 && a.r <= 390 && await whole(w, '#c-hunt-say'), 'and the answer is in view: ' + JSON.stringify(a)); assert.deepStrictEqual(w.wrong, []); await w.end();
});
it('on a phone a passive given back with what hung on it moves nothing, and the strip says what went with it', async () => {
  const v = await treeAt('index.html#viper-strike', 'Viper Strike', PHONE); await atLevel(v, 16); await settled(v); await centre(v); const far = await named(v, 'Mindful Awareness'), by = await named(v, 'Nimble Hands');
  let at = await goTo(v, far); await v.p.touchscreen.tap(at[0], at[1]); await v.p.waitForTimeout(500); await v.ready(); await settled(v); assert.ok(await v.p.evaluate(l => l.every(i => window.__map.taken.has(i)), [far, by]), 'the far one is taken, with the one on the way'); await centre(v); at = await goTo(v, by);
  await still(v, 'given back with what hung on it', () => v.p.touchscreen.tap(at[0], at[1]), TREE); assert.ok(!(await v.p.evaluate(l => l.some(i => window.__map.taken.has(i)), [far, by])), 'both went back');
  assert.match(await v.p.textContent('#c-node-b'), /Also given back, because it was the way there: Mindful Awareness\./, 'the strip says what went with it'); assert.strictEqual(await v.p.textContent('#c-state'), ''); assert.deepStrictEqual(v.wrong, []); await v.end();
});
for (const [size, how] of [[{ width: 1280, height: 1000 }, 'a wide screen'], [PHONE, 'a phone']]) it(`after work on the tree the panels under it show all they hold, and a fold pressed next stays under the pointer, on ${how}`, async () => {
  const v = await treeAt('index.html#viper-strike', 'Viper Strike', size); await atLevel(v, 16); await settled(v); await centre(v); const tap = (x, y) => (size.touch ? v.p.touchscreen.tap(x, y) : v.p.mouse.click(x, y));
  for (const n of ['Mindful Awareness', 'Shadewalk']) { const at = await goTo(v, await named(v, n)); await tap(at[0], at[1]); await v.p.waitForTimeout(500); await v.ready(); } await settled(v); await v.p.waitForTimeout(500);
  // one is given back: its row goes from the list, which keeps its height for now
  const high = () => v.p.evaluate(() => document.getElementById('c-pass').getBoundingClientRect().height), h1 = await high(), back = await posOf(v, await named(v, 'Shadewalk')); await tap(back[0], back[1]); await v.p.waitForTimeout(500); await v.ready(); await settled(v); await v.p.waitForTimeout(500); assert.strictEqual(await high(), h1, 'the list kept its height');
  for (const s of ['#c-out', '#c-most', '#c-hand', '#c-gems', '#c-count', '#c-gear', '#c-pass', '#c-late']) assert.ok(await whole(v, s), s + ' shows all it holds'); assert.ok(await v.p.evaluate(() => { const l = document.querySelectorAll('#c-pass li'), r = document.getElementById('c-pass').getBoundingClientRect(); return l.length > 0 && Array.from(l).every(e => { const b = e.getBoundingClientRect(); return !b.height || b.top >= r.top && b.bottom <= r.bottom; }); }), 'the taken passives are listed in view');
  for (const s of ['#c-late .cx-foldb', '#c-most [data-lens="a"]']) { await v.p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'end' }), s); await v.p.waitForTimeout(500); const a = await box(v, s); await tap(a.x + Math.min(30, a.w / 2), a.y + a.h / 2); await v.p.waitForTimeout(600); const b = await box(v, s); assert.ok(Math.abs(b.y - a.y) <= 1, `${s} stayed under the pointer: ${a.y}, then ${b.y}`); if (/late/.test(s)) assert.ok(await high() < h1, 'and the list above it let go of the room it no longer needs'); }
  assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('on a phone the tree is drawn sharp, the strip is on the passive just tapped, and more points than you have moves nothing and is said in red', async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await c.addInitScript(SEEN); const v = await visitIn(c, 'index.html#viper-strike'); await v.ready('Viper Strike'); await atLevel(v, 16); await found(v, '^19 to take next'); await settled(v); await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); await v.p.waitForTimeout(600);
  assert.deepStrictEqual(await v.p.evaluate(() => { const cv = document.querySelector('#c-map canvas'); return [cv.width, cv.height]; }), await v.p.evaluate(() => { const r = document.querySelector('#c-map canvas').getBoundingClientRect(); return [Math.round(r.width) * 2, Math.round(r.height) * 2]; }), 'two dots of the picture for each of the screen');
  const near = () => v.p.evaluate(() => { const m = window.__map, r = document.querySelector('#c-map canvas').getBoundingClientRect(), l = []; m.all.forEach(n => { const w = !n.asc && !n.attr && n.x !== undefined && n.t === 'Normal' && !m.taken.has(n.id) && m.where(n.id); if (w && w[0] > 30 && w[1] > 30 && w[0] < r.width - 30 && w[1] < r.height - 90) l.push([n.n, r.left + w[0], r.top + w[1]]); }); return l; }), name = () => v.p.evaluate(() => (document.querySelector('#c-node-h b') || {}).textContent || '');
  const lay = () => v.p.evaluate(() => { const t = document.getElementById('c-tree').getBoundingClientRect().top; return ['#c-tree > .panel-head', '.calc-map-pic', '#c-node', '#c-path', '#c-whole'].map(s => { const b = document.querySelector(s).getBoundingClientRect(); return [s, Math.round(b.top - t), Math.round(b.height)].join(); }); }), was = await lay();
  // two taps, the second while the first is still being worked out: the strip is on the second at once, and no ring is drawn round the picture
  const a = (await near())[0]; await v.p.touchscreen.tap(a[1], a[2]); await v.p.waitForTimeout(120); assert.strictEqual(await name(), a[0]); const b = (await near()).find(x => x[0] !== a[0] && Math.hypot(x[1] - a[1], x[2] - a[2]) > 60); await v.p.touchscreen.tap(b[1], b[2]); await v.p.waitForTimeout(120); assert.strictEqual(await name(), b[0], 'the strip says the one just tapped');
  assert.strictEqual(await v.p.evaluate(() => document.querySelector('#c-map canvas').matches(':focus-visible')), false, 'a finger leaves no ring round the tree'); await v.ready();
  // far more than level 16 has: the count turns red in the line it had, and nothing in the tree's panel moves
  for (let i = 0; i < 12 && await points(v) <= 19; i++) { const l = await near(), x = l[l.length - 1 - i % l.length]; await v.p.touchscreen.tap(x[1], x[2]); await v.p.waitForTimeout(250); await v.ready(); } await settled(v); await v.p.waitForTimeout(500);
  assert.ok(await points(v) > 19, 'more points than there are: ' + await points(v)); assert.ok(await v.p.evaluate(() => document.getElementById('c-points').classList.contains('is-cost')), 'said in red'); assert.match(await v.p.textContent('#c-points'), /^\d+ points spent, about \d+ too many\.$/, 'and in words'); assert.match(await v.p.textContent('#c-map-sum'), /^\d+ passive points, \d+ too many/); assert.deepStrictEqual(await lay(), was, 'the tree panel is laid out as it was'); assert.deepStrictEqual(v.wrong, []); await v.end();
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

// the owner, 2 January 2027: one heat on passives, gems and gear. What does more is never cooler, and a pick no sum can judge is not shown as doing nothing
it('heat: every gem and piece worn is as hot as what goes without it, by the same colours', async () => {
  const go = /href="(index\.html#[^"]+)"/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'docs', 'build-charged-slash-master-at-arms.html'), 'utf8'))[1].replace(/&amp;/g, '&');
  const v = await visit(go); await v.ready(); await v.p.waitForFunction(() => document.querySelectorAll('#c-slots .heat').length >= 4 && document.querySelectorAll('#c-gears .heat').length >= 9, null, { timeout: 90000 });
  const read = id => v.p.$$eval(`#${id} .heat`, l => l.map(e => ({ h: e.classList.contains('is-unread') ? -1 : Number((/\bh(\d)\b/.exec(e.className) || [0, 'NaN'])[1]), t: e.textContent, hot: getComputedStyle(e).getPropertyValue('--hot').trim() })));
  const gems = (await read('c-slots')).map(g => Object.assign(g, { much: Number((/−([\d.]+)%/.exec(g.t) || [0, 0])[1]) })), gear = await read('c-gears');
  for (const g of gems.concat(gear)) assert.ok(g.h >= -1 && g.h <= 6, g.t);
  const weighed = gems.filter(g => g.h >= 0).sort((a, b) => a.much - b.much); weighed.forEach((g, i) => { if (i) assert.ok(g.h >= weighed[i - 1].h, `${g.t} is cooler than ${weighed[i - 1].t}`); });
  assert.ok(gems.filter(g => g.h < 0).every(g => !g.much), 'a gem with a figure is weighed');
  assert.strictEqual(gear.find(g => /^Weapon/.test(g.t)).h, 6, 'without its weapon an attack is nothing');
  // the figure is the new line's, not the piece's: it stands beside the line (the cold reader took a bright +25% for praise of the piece)
  await v.p.waitForFunction(() => document.querySelector('#c-gears .cx-v.is-gain'), null, { timeout: 90000 }); assert.ok(await v.p.$$eval('#c-gears .cx-gearrow', l => l.filter(r => r.querySelector('.cx-v.is-gain')).every(r => r.querySelector('.cx-v').getBoundingClientRect().top >= r.querySelector('.cx-on').getBoundingClientRect().bottom - 1)));
  // on a phone the colours are explained before the tree is opened
  await v.p.setViewportSize({ width: 390, height: 844 }); assert.deepStrictEqual(await v.p.evaluate(() => ['.k-heat', '.k-unread', '.k-star'].map(q => document.querySelector('.cx-key ' + q).getClientRects().length > 0)), [true, true, false]);
  const byStep = new Map(); gems.concat(gear).filter(g => g.h >= 0).forEach(g => { if (byStep.has(g.h)) assert.strictEqual(byStep.get(g.h), g.hot); byStep.set(g.h, g.hot); }); assert.ok(byStep.size > 1);
  assert.deepStrictEqual(v.wrong, []); await v.end();
});

// the owner, 1 January 2027: it put a unique in every slot. Now a few that beat a good rare, one a slot, and never in place of the piece that gives the skill
const finds = async slug => {
  const go = /href="([^"]+)"[^>]*>\s*(?:<[^>]+>)*Open this tree/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'docs', `build-${slug}.html`), 'utf8'))[1].replace(/&amp;/g, '&');
  const v = await visit(go); await v.ready(); await v.p.evaluate(() => { for (let n = document.getElementById('c-uq-all'); n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true; document.getElementById('c-uq-all').click(); });
  await v.p.waitForFunction(() => document.querySelector('#c-uqs .cx-held-foot'), null, { timeout: 150000 }); const l = await v.p.evaluate(() => [...document.querySelectorAll('#c-uqs .cx-gear')].map(r => [r.querySelector('.cx-slot, span').textContent, r.querySelector('.cx-v').textContent, /Without it the rest comes to/.test(r.textContent), /You walk/.test(r.textContent)]).filter(r => !r[3]));
  const set = l.filter(r => r[2]), alone = l.filter(r => !r[2]); assert.ok(l.length && alone.length <= 3, JSON.stringify(l)); assert.notStrictEqual(set.length, 1, 'no set of one'); for (const g of [set, alone]) assert.strictEqual(new Set(g.map(r => r[0])).size, g.length, 'one a slot'); alone.forEach(r => assert.ok(parseFloat(r[1].replace('+', '')) >= 3, JSON.stringify(r))); assert.deepStrictEqual(v.wrong, []); await v.end(); return l;
};
it('the unique finder names at most three or one set, one a slot, and leaves alone the helmet the skill comes from', async () => { assert.ok(!(await finds('radiant-grief-ritualist')).some(r => r[0] === 'Helmet')); });
it('the unique finder lets go of its button when something else takes the engine', async () => {
  const v = await visit('index.html#spark~65.'); await v.ready(); await v.p.evaluate(() => { for (let n = document.getElementById('c-uq-all'); n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true; for (let n = document.getElementById('c-pob'); n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true; }); const name = await v.p.textContent('#c-uq-all');
  await v.p.evaluate(() => document.getElementById('c-uq-all').click()); await v.p.waitForFunction(() => /Tried \d\d/.test(document.getElementById('c-uq-say').textContent), null, { timeout: 60000 }); await v.p.evaluate(() => document.getElementById('c-pob').click());
  await v.p.waitForFunction(t => document.getElementById('c-uq-all').textContent === t, name, { timeout: 20000 }); assert.deepStrictEqual(v.wrong, []); await v.end();
});
it('the unique finder shows a set that only works together, and says what each piece is there for', async () => {
  const v = await visit('index.html#ice-strike~65.'); await v.ready(); await v.p.evaluate(() => { for (let n = document.getElementById('c-uq-all'); n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true; document.getElementById('c-uq-all').click(); });
  await v.p.waitForFunction(() => /We tried/.test(document.getElementById('c-uqs').textContent), null, { timeout: 150000 }); const t = await v.p.evaluate(() => [...document.querySelectorAll('#c-uqs > li')].map(l => l.textContent)); assert.ok(t.some(x => /wear these 2 together instead: \+\d+% damage/.test(x)), t.join(' | ')); const leo = t.find(x => x.includes('Leopold\'s Applause') && /^Gloves/.test(x)); assert.match(leo, /Without it the rest comes to/);
  await v.p.evaluate(() => [...document.querySelectorAll('#c-uqs .cx-gearrow')].find(b => b.textContent.includes('Leopold')).click()); await v.p.waitForSelector('#c-uqs .cx-uqbody', { state: 'attached' }); assert.deepStrictEqual(v.wrong, []); await v.end();
});
it('early uniques: a level 1 caster is shown Lifesprig and the fast boots, and speed stays out of staying alive', async () => {
  const v = await visit('index.html#entangle~1.'); await v.ready(); await v.p.evaluate(() => { for (let n = document.getElementById('c-uq-all'); n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true; document.getElementById('c-uq-all').click(); });
  await v.p.waitForFunction(() => /We tried/.test(document.getElementById('c-uqs').textContent), null, { timeout: 110000 }); const rows = await v.p.$$eval('#c-uqs .cx-gear', l => l.map(x => x.textContent)), at = n => rows.find(t => t.includes(n)) || '';
  assert.match(at('Lifesprig'), /\+\d+%/); assert.match(at('Seven-League Step'), /You walk 27% faster.*21% less.*nothing against a hit that lands/);
  assert.match(await v.p.textContent('#fig-walk b'), /^[+\u2212]?\d+%$/); await v.p.click('#fig-walk'); await v.p.waitForFunction(() => /Not part of staying alive.*(less|more) from it/.test((document.querySelector('#fig-walk + .cx-why') || {}).textContent), null, { timeout: 10000 }); assert.deepStrictEqual(v.wrong, []); await v.end();
});
it('the unique finder sets a unique weapon against a good rare, not the plain one we assume', async () => { const w = (await finds('glacial-lance-tactician')).find(r => r[0] === 'Weapon'); assert.ok(!w || parseFloat(w[1].slice(1)) < 40, String(w)); }); // a plain spear made one look 59% better
it('a unique with a line nothing in the build sets off says what it needs, and one that is served stays quiet', async () => {
  const v = await visit('index.html#radiant-grief-ritualist~65.'); await v.ready(); await v.p.waitForFunction(() => [...document.querySelectorAll('#c-look-list li')].some(l => l.textContent.includes('Ashcaller')), null, { timeout: 90000 });
  const l = await v.p.evaluate(() => [...document.querySelectorAll('#c-look-list li')].map(x => x.textContent)); assert.match(l.find(t => t.includes('Ashcaller')), /needs a Fire Infusion, and nothing added here gives that: .The next 3 Fire Spells/); assert.ok(!l.some(t => /^(Solerai|Blackflame)/.test(t)), l.join(' | '));
  if (!(await v.p.evaluate(() => document.getElementById('c-look').open))) await v.p.click('#c-look > summary'); if (process.env.WIW_SHOT) await (await v.p.$('#c-look')).screenshot({ path: process.env.WIW_SHOT }); await v.p.click('#c-look-list button:has-text("Show it")'); await v.p.waitForTimeout(400); assert.match(await v.p.evaluate(() => document.activeElement.dataset.k || ''), /^gear-Weapon/, 'its row is open'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

const kept = v => v.p.evaluate(() => JSON.parse(localStorage.getItem('wiw-characters') || '[]').map(x => x.name)), again = async (v, at) => { const c = v.p.context(); await v.p.close(); const n = await visitIn(c, at); return n; };
it('the build you left is there when you come back, a link you only look at does not take its place, and a new start stays empty', async () => {
  let v = await visit('index.html#lightning-arrow~41.'); await v.ready('Lightning Arrow'); await v.p.waitForTimeout(400); assert.deepStrictEqual(await kept(v), [], 'a link is only looked at');
  await v.p.click('#c-pass-on .own-act'); await v.ready(); const a = await v.says(); assert.deepStrictEqual(await kept(v), ['Lightning Arrow, level 41 Ranger']);
  v = await again(v, 'index.html#comet'); await v.ready('Comet'); assert.deepStrictEqual(await kept(v), ['Lightning Arrow, level 41 Ranger']);
  v = await again(v); await v.ready('Lightning Arrow'); assert.deepStrictEqual(await v.says(), a, 'the same build, to the point');
  await v.p.click('#c-again'); const bare = () => v.p.waitForFunction(() => document.getElementById('calc').classList.contains('is-bare')); await bare(); await v.p.reload(); await v.p.waitForFunction(() => document.querySelector('#c-who option[value^="Witch"]')); await v.p.waitForTimeout(400); await bare();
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
  await v.p.fill('#c-hunt', 'Raw Power'); await v.p.press('#c-hunt', 'Enter'); await v.p.click('[data-k="node-do"]'); await v.p.waitForFunction(() => !/^0/.test(document.getElementById('c-points').textContent)); await v.ready(); await found(v, '^\\d+ to take next'); const some = await points(v), left = +/^\d+/.exec(await path2(v))[0]; assert.ok(some > 0 && some + left <= 27 && left > 0, `${some} taken, ${left} ahead`);
  const hash = (await v.says()).hash; await v.p.reload(); await v.ready('Comet'); await found(v, '^\\d+ to take next'); assert.strictEqual(await points(v), some, 'a link keeps them'); assert.strictEqual((await v.says()).hash, hash);
  await atLevel(v, 65); await found(v, 'Take \\d+'); assert.strictEqual(await points(v), some, 'they stay yours at 65'); await v.p.click('[data-k=path-go]'); await v.p.waitForFunction(() => document.getElementById('c-path').hidden && /^88/.test(document.getElementById('c-points').textContent)); await v.ready(); assert.strictEqual((await v.says()).damage, full.damage, 'the switch ends at the finished tree');
  assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('a picked build puts its own items aside while you level, and brings them back with the change', async () => {
  const v = await visit('build-agnar-assassin.html'), to = await v.p.getAttribute('.glance-go a', 'href'); await v.p.goto(base + to); await v.ready('Eviscerate'); const full = await v.says();
  await atLevel(v, 24); await found(v, '^\\d+ to take next'); assert.strictEqual(await points(v), 0); assert.ok(!/The Pandemonius/.test(await v.p.textContent('#c-gear')), 'an amulet for later is not worn yet'); const low = await v.says(); assert.notStrictEqual(low.damage, full.damage);
  await atLevel(v, 80); await v.p.waitForFunction(() => /^88/.test(document.getElementById('c-points').textContent)); assert.match(await v.p.textContent('#c-gear'), /The Pandemonius/, 'nothing was taken, so the whole build is back'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

// what stands under the tree, top to bottom: what changes most often comes first, what changes late is folded, and the way out is at the foot
it('under the tree come the gems, then the gear, then what changes late in the game, folded until opened, and a new start is at the foot', async () => {
  for (const size of [undefined, PHONE]) {
    const v = await visit('index.html#lightning-arrow~41.', size); await v.ready('Lightning Arrow'); await v.p.click('#c-pass-on .own-act'); await v.ready();
    const at = await v.p.evaluate(() => ['c-tree', 'c-gems', 'c-gear', 'c-pass', 'c-late', 'c-again'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.left)]; }));
    at.slice(1).forEach((a, i) => assert.ok(a[0] > at[i][0] || a[0] === at[i][0] && a[1] > at[i][1], `in order: ${JSON.stringify(at)}`));
    const seen = i => v.p.evaluate(j => { const e = document.getElementById(j); return e.getClientRects().length > 0 && e.getBoundingClientRect().height > 0; }, i);
    assert.ok(await seen('c-slots') && await seen('c-gears'), 'gems and gear are open'); assert.ok(!(await seen('c-asc')) && !(await seen('c-anoint')) && !(await seen('c-nothing')), 'the late ones are folded');
    await v.p.click('#c-late .cx-foldb'); assert.ok(await seen('c-asc') && await seen('c-anoint') && await seen('c-nothing'), 'and open at a press');
    assert.strictEqual(await v.p.evaluate(() => document.querySelector('.calc-sure p').textContent), 'Our sums, one skill at a time. Runs in your browser; nothing is sent.'); assert.strictEqual(await v.p.evaluate(() => document.querySelectorAll('.calc-sure p').length), 1);
    assert.strictEqual((await kept(v)).length, 1); await v.p.click('#c-kept-foot summary'); await v.p.click('#c-kept-foot-list li button:last-child'); assert.deepStrictEqual(await kept(v), [], 'Forget is at the foot too');
    await v.p.click('#c-again'); await v.p.waitForFunction(() => document.getElementById('calc').classList.contains('is-bare')); assert.ok(!(await seen('c-again')), 'nothing to start again from');
    assert.deepStrictEqual(v.wrong, []); await v.end();
  }
});

// ---------- taking and giving back: what a press may do ----------
// where a passive is on the screen, the passives in view that are not taken yet, and the spots of the picture a given distance from the edge of the nearest dot
const posOf = (v, id) => v.p.evaluate(i => { const r = document.querySelector('#c-map canvas').getBoundingClientRect(), w = window.__map.where(i); return w && [r.left + w[0], r.top + w[1]]; }, id);
const inView = (v, left) => v.p.evaluate(l => { const m = window.__map, r = document.querySelector('#c-map canvas').getBoundingClientRect(), o = []; m.all.forEach(n => { const w = !n.asc && !n.attr && !n.hid && n.x !== undefined && n.t === 'Normal' && !m.taken.has(n.id) && m.where(n.id); if (w && w[0] > l && w[1] > 30 && w[0] < r.width - 30 && w[1] < r.height - 30) o.push([n.id, n.n, r.left + w[0], r.top + w[1]]); }); return o; }, left || 30);
const gapAt = (v, lo, hi, left) => v.p.evaluate(([lo, hi, l]) => { const m = window.__map, r = document.querySelector('#c-map canvas').getBoundingClientRect(), all = []; m.all.forEach(n => { const w = !n.asc && !n.hid && n.x !== undefined && n.t !== 'ClassStart' && m.where(n.id); if (w) all.push(w); }); for (let y = 40; y < r.height - 40; y += 3) for (let x = l; x < r.width - 40; x += 3) { let d = 1e9; for (const w of all) d = Math.min(d, Math.hypot(w[0] - x, w[1] - y) - w[2]); if (d > lo && d < hi) return [r.left + x, r.top + y]; } return null; }, [lo, hi, left || 40]);
const treeAt = async (hash, name, size) => { const c = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: !!size.touch, isMobile: !!size.touch }); await c.addInitScript(SEEN); const v = await visitIn(c, hash); await v.ready(name); return v; }, centre = async v => { await v.p.evaluate(() => document.querySelector('.calc-map-pic').scrollIntoView({ block: 'center' })); await v.p.waitForTimeout(700); };
const stripSays = v => v.p.evaluate(() => [(document.querySelector('#c-node-h b') || {}).textContent || '', document.getElementById('c-node-say').textContent, document.getElementById('c-node-do').textContent]);

it('with the mouse a press takes what it lands on and nothing else: not empty space, not a hand that trembles, not a second press right after the first', async () => {
  const v = await treeAt('index.html#viper-strike', 'Viper Strike', { width: 1280, height: 1000 }); await atLevel(v, 16); await found(v, '^19 to take next'); await settled(v); await centre(v); const l = await inView(v, 340), cost = async x => { await v.p.mouse.move(x[2], x[3]); await v.p.waitForTimeout(120); const s = (await stripSays(v))[1]; return /^1 point/.test(s) ? 1 : +(/^(\d+) points/.exec(s) || [0, 0])[1]; };
  // four wiggles of two pixels while the button is down: still a click
  let a = null, k = 0; for (const x of l) { k = await cost(x); if (k === 1) { a = x; break; } } assert.ok(a, 'a passive one point away is in view'); const n = await points(v); await v.p.mouse.down(); for (const [dx, dy] of [[2, 0], [2, 2], [0, 2], [0, 0]]) await v.p.mouse.move(a[2] + dx, a[3] + dy); await v.p.mouse.up();
  await v.p.waitForFunction(k => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0] === k, n + 1); await v.ready(); await settled(v); await v.p.waitForTimeout(300);
  // of one of yours the strip says what you would lose, in words, and that figure is its first line
  assert.match(await v.p.textContent('#c-node-b .calc-worth'), /^Without it:/, 'the loss is said to be one'); assert.ok(await v.p.evaluate(() => document.getElementById('c-node-b').firstElementChild.classList.contains('calc-node-sum')), 'what it is worth comes first in the strip');
  // twice in a row on one that is far: it is taken, way and all, and one Undo gives every point back
  let b = null; for (const x of await inView(v, 340)) { k = await cost(x); if (k > 1) { b = x; break; } } assert.ok(b, 'a passive some points away is in view'); const m = await points(v); await v.p.mouse.dblclick(b[2], b[3]); await v.p.waitForTimeout(700); await v.ready(); assert.strictEqual(await points(v), m + k, 'the second press of a double click did nothing'); assert.ok(await v.p.evaluate(i => window.__map.taken.has(i), b[0]), 'and the passive itself is yours');
  await v.p.click('[data-k="map-undo"]'); await v.ready(); assert.strictEqual(await points(v), m, 'one Undo for one take');
  // pointed at one you have not pressed, then onto the strip to read the rest of it: the strip stays on it
  const e = (await inView(v, 340)).find(x => x[0] !== a[0] && x[0] !== b[0]); await v.p.mouse.move(e[2], e[3]); await v.p.waitForTimeout(150); assert.strictEqual((await stripSays(v))[0], e[1]); const s = await v.p.evaluate(() => { const r = document.getElementById('c-node-b').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await v.p.mouse.move(s[0], s[1]); await v.p.waitForTimeout(200); assert.strictEqual((await stripSays(v))[0], e[1], 'the pointer on the strip leaves it as it was'); await v.p.mouse.move(700, 20); await v.p.waitForTimeout(200); assert.notStrictEqual((await stripSays(v))[0], e[1], 'and off it, the strip lets go');
  // far out, where the dots are small: a press beside one is a press on nothing
  await v.p.evaluate(() => window.__map.zoom(0.2)); await v.p.waitForTimeout(300); const g = await gapAt(v, 3.4, 5.4, 340); assert.ok(g, 'a spot just off a dot'); const was = await points(v); await v.p.mouse.move(g[0], g[1]); await v.p.waitForTimeout(100); assert.notStrictEqual(await v.p.evaluate(() => document.querySelector('#c-map canvas').style.cursor), 'pointer', 'the pointer does not offer it');
  await v.p.mouse.click(g[0], g[1]); await v.p.waitForTimeout(600); await v.ready(); assert.strictEqual(await points(v), was, 'nothing was taken'); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('on a phone a tap beside the passives takes nothing, and where they lie closer than a fingertip a tap shows the passive with Take', async () => {
  const v = await treeAt('index.html#viper-strike', 'Viper Strike', PHONE); await atLevel(v, 16); await found(v, '^19 to take next'); await settled(v); await centre(v); const n = await points(v);
  assert.ok((await view(v))[2] > 0.08, 'the tree opens near enough for a finger'); const g = await gapAt(v, 14, 20, 20); assert.ok(g, 'a spot a finger wide from every dot'); await v.p.touchscreen.tap(g[0], g[1]); await v.p.waitForTimeout(700); await v.ready(); assert.strictEqual(await points(v), n, 'a tap on empty space takes nothing');
  await v.p.click('#c-map-out'); await v.p.click('#c-map-out'); await v.p.waitForTimeout(300); assert.ok((await view(v))[2] < 0.07, 'two steps out the dots touch'); const a = (await inView(v, 20))[0]; await v.p.touchscreen.tap(a[2], a[3]); await v.p.waitForTimeout(700); await v.ready();
  assert.strictEqual(await points(v), n, 'so a tap takes nothing'); const s = await stripSays(v); assert.strictEqual(s[0], a[1], 'it shows which one was meant'); assert.match(s[1], /point/, 'with its cost'); assert.strictEqual(s[2], 'Take');
  await v.p.tap('[data-k="node-do"]'); await v.p.waitForFunction(k => +(/^\d+/.exec(document.getElementById('c-points').textContent) || [0])[0] > k, n); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('an ascendancy passive pressed while sums run waits its turn, a full ascendancy says so in the strip, and every taken one says how it goes back', async () => {
  const v = await treeAt('index.html#lightning-arrow~41.', 'Lightning Arrow', { width: 1280, height: 1000 }); await settled(v);
  // no ascendancy yet: the note under the advice takes you to where one is picked
  assert.match(await v.p.textContent('#c-still'), /No ascendancy is picked/); await v.p.click('[data-k="most-asc"]'); assert.ok(await v.p.evaluate(() => document.getElementById('c-late').classList.contains('is-open') && document.activeElement.dataset.k === 'asc-name'), 'the chooser is open and under the keyboard'); assert.ok(await v.p.isVisible('[data-k="asc-name"]'));
  await v.p.selectOption('#c-who', 'Ranger|Deadeye'); await v.p.waitForFunction(() => document.getElementById('c-who').value === 'Ranger|Deadeye' && !document.getElementById('calc').classList.contains('is-busy')); await v.ready(); await v.p.waitForTimeout(1800); await centre(v);
  const A = { chase: 23508, more: 12033, eye: 24226, way: 37336, either: 42416 }, lit = () => v.p.evaluate(() => window.__map.lit.size), hit = async id => { const q = await posOf(v, id); await v.p.mouse.move(q[0], q[1]); await v.p.mouse.down(); await v.p.mouse.up(); }, calm = async () => { await v.p.waitForTimeout(250); await v.ready(); await v.p.waitForTimeout(200); };
  const q = await posOf(v, A.chase); await v.p.mouse.move(q[0], q[1]); await v.p.waitForTimeout(200); assert.deepStrictEqual((await stripSays(v)).slice(0, 3), ['Thrilling Chase', '4 points', ''], 'pointed at, it says its cost and offers no button');
  await hit(A.chase); await hit(A.more); await calm(); assert.strictEqual(await lit(), 8, 'both were taken, the second pressed while the first was worked out');
  await hit(A.eye); await calm(); assert.strictEqual(await lit(), 8); let s = await stripSays(v); assert.strictEqual(s[0], 'Bullseye'); assert.strictEqual(s[1], 'No points left. Give one back first.', 'why nothing happened is in the strip'); assert.strictEqual(s[2], '', 'and Take is not offered');
  await hit(A.way); await calm(); s = await stripSays(v); assert.strictEqual(await lit(), 8); assert.match(s[1], /^Yours, on the way to (Thrilling Chase|Endless Munitions)\.$/, 'one that came on the way says to what: ' + s[1]);
  // one that asks for a choice: chosen, it has a Give back, and a press on it gives it back
  await v.p.click('[data-k="map-undo"]'); await calm(); await v.p.click('[data-k="map-undo"]'); await calm(); assert.strictEqual(await lit(), 0); await hit(A.either); await calm(); await v.p.click('#c-node-b .calc-node-a button'); await calm(); const had = await lit(); assert.ok(had > 0, 'the choice took it');
  assert.strictEqual((await stripSays(v))[2], 'Give back'); await v.p.waitForTimeout(500); await hit(A.either); await calm(); assert.ok(await lit() < had, 'pressed again, it is given back'); assert.match(await v.p.textContent('#c-last-say'), /given back/); assert.deepStrictEqual(v.wrong, []); await v.end();
});

it('with the keyboard an attribute chosen in the strip and the last Undo keep your place, and a passive you went to is read out', async () => {
  const v = await treeAt('index.html#lightning-arrow~41.', 'Lightning Arrow', { width: 1280, height: 1000 }); await settled(v); const on = () => v.p.evaluate(() => { const a = document.activeElement; return [a.tagName, a.textContent, a.getAttribute('aria-pressed')]; });
  await v.p.fill('#c-hunt', 'attribute'); let s = []; for (let i = 0; i < 12 && !/point/.test(s[1]); i++) { await v.p.press('#c-hunt', 'Enter'); await v.p.waitForTimeout(700); s = await stripSays(v); } assert.match(s[1], /point/, 'an attribute passive that is not yours yet');
  await v.p.waitForFunction(() => /Damage|neither/.test(document.getElementById('c-node-live').textContent)); const said = await v.p.textContent('#c-node-live'); assert.ok(said.includes(s[0]) && said.includes(s[1]), 'the passive you went to is said, with its cost and what it is worth: ' + said); assert.strictEqual(await v.p.getAttribute('#c-node-live', 'aria-live'), 'polite');
  const name = await v.p.evaluate(() => { const b = document.querySelector('#c-node-b button[aria-pressed="false"]'); b.focus(); return b.textContent; }); await v.p.keyboard.press('Enter'); await v.p.waitForTimeout(300); assert.deepStrictEqual(await on(), ['BUTTON', name, 'true'], 'the keyboard is still on the attribute it chose');
  await v.p.focus('[data-k="node-do"]'); await v.p.keyboard.press('Enter'); await v.p.waitForTimeout(300); await v.ready(); await v.p.focus('[data-k="map-undo"]'); await v.p.keyboard.press('Enter'); await v.p.waitForTimeout(300); await v.ready(); await v.p.waitForTimeout(300);
  assert.strictEqual(await v.p.evaluate(() => document.getElementById('c-node-undo').classList.contains('is-none')), true, 'that was the last Undo'); assert.strictEqual((await on())[0], 'CANVAS', 'and the keyboard is on the tree, not lost'); assert.deepStrictEqual(v.wrong, []); await v.end();
});
