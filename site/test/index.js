/*
  index.js: checks on the finished site. Run from the project folder:  node --test site/test/
  (It is named index.js so that this command finds it in every Node version from 20 on.)

  It makes the site afresh in a scratch folder with site/build.js and checks what came out:
  the sums can be keyed through on a calculator, no page asks another site for anything,
  every in-site link is relative, the game's own words are printed letter for letter, and
  the folder stays small enough to preview. It also says if docs/ is older than the data.
*/
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { build } = require('../build');
const P = require('../templates/parts');

const ROOT = path.join(__dirname, '..', '..');
const DATA = path.join(ROOT, 'data');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'why-it-works-'));
const made = build({ dataDir: DATA, outDir: OUT });
test.after(() => fs.rmSync(OUT, { recursive: true, force: true }));

function walk(dir, base) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + '/' + e.name : e.name;
    out = out.concat(e.isDirectory() ? walk(path.join(dir, e.name), rel) : [rel]);
  }
  return out.sort();
}
const files = walk(OUT, '');
const htmlFiles = files.filter(f => f.endsWith('.html'));
const html = Object.fromEntries(htmlFiles.map(f => [f, fs.readFileSync(path.join(OUT, f), 'utf8')]));
const pageFiles = fs.readdirSync(path.join(DATA, 'pages')).filter(f => f.endsWith('.json')).sort();
const pages = pageFiles.map(f => JSON.parse(fs.readFileSync(path.join(DATA, 'pages', f), 'utf8')));
const BUILDS = JSON.parse(fs.readFileSync(path.join(DATA, 'builds.json'), 'utf8'));
const SITE_BASE = '/why-it-works/'; // where the site lives on GitHub Pages; only 404.html writes it out
const NOTICE = "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.";

// every sum in a page file, wherever it sits: an object with a list of links and a result
function sumsIn(value, where, out) {
  if (Array.isArray(value)) value.forEach((v, i) => sumsIn(v, `${where}[${i}]`, out));
  else if (value && typeof value === 'object') {
    if (Array.isArray(value.links) && typeof value.result === 'number') out.push({ where, sum: value });
    for (const k of Object.keys(value)) if (k !== 'tree') sumsIn(value[k], `${where}.${k}`, out);
  }
  return out;
}
// keyed the way a person keys it: the first link starts the sum, each later link is done to the total
function keyThrough(links, field) {
  let total = null;
  for (const l of links) {
    const v = typeof l[field] === 'number' ? l[field] : Number(String(l[field]).replace(/,/g, ''));
    if (l.sign === 'start') total = v;
    else if (l.sign === '×') total *= v;
    else if (l.sign === '+') total += v;
    else if (l.sign === '÷') total /= v;
    else if (l.sign === '−') total -= v;
    else return NaN;
  }
  return total;
}

for (const page of pages) {
  test(`sums: every sum in ${page.slug}.json, keyed from the figures as shown, lands within 1 in 100 of its result as the page shows it`, () => {
    const sums = sumsIn(page, page.slug, []);
    const off = [];
    for (const { where, sum } of sums) {
      // what a reader keys in is the figure as the page shows it, with its thousands commas taken out
      const got = keyThrough(sum.links, 'shown');
      // the result as the page shows it: a damage figure under 100 to one decimal place, a "Staying alive" sum whole
      const shown = Number((/\.alive\b/.test(where) ? P.num(sum.result) : P.dmg(sum.result)).replace(/,/g, ''));
      const miss = Math.abs(got - shown) / Math.abs(shown || 1);
      if (!(miss <= 0.01)) off.push(`${where}: the links come to ${Number(got).toFixed(2)}, the page shows ${shown} (${(miss * 100).toFixed(2)} in 100 off)`);
    }
    assert.deepStrictEqual(off, [], `${off.length} of ${sums.length} sums miss`);
  });
}

const SETUP_PAGES = JSON.parse(fs.readFileSync(path.join(DATA, 'setup-pages.json'), 'utf8')); // the Minions you set up yourself

test('build: one page for each skill file and each item file, all listed under Look up', () => {
  const all = pages.map(p => p.slug).sort();
  assert.strictEqual(all.length, 106, 'a-hundred-six page files');
  assert.deepStrictEqual(made.built.slice().sort(), all);
  assert.deepStrictEqual(made.skipped, []);
  assert.deepStrictEqual(made.warnings, []);
  for (const p of pages) { assert.ok(html[p.slug + '.html'], `${p.slug}.html was made`); const list = html[p.kind === 'item' ? 'items.html' : 'skills.html'];
    assert.ok(list.includes(`href="${p.slug}.html"`), `${p.slug} is listed`); assert.ok(!list.includes(`href="name.html#${p.slug}"`), `${p.slug} is listed once`); }
  assert.ok(!html['tiers.html'] && !html['jewels.html'], 'the two pages that were dropped stay dropped');
  assert.ok(html['index.html'] && html['skills.html'] && html['items.html'] && html['name.html'] && html['how.html'] && html['404.html']);
  assert.strictEqual(fs.readFileSync(path.join(OUT, '.nojekyll'), 'utf8'), '');
});

test('docs/ holds fewer than 900 files', () => {
  assert.ok(files.length < 900, `${files.length} files`);
});

test('docs/ is what the page maker makes from the data as it is now', () => {
  const docs = path.join(ROOT, 'docs');
  assert.ok(fs.existsSync(docs), 'docs/ is missing: run "node site/build.js"');
  assert.deepStrictEqual(walk(docs, ''), files, 'the file lists differ: run "node site/build.js"');
  const stale = files.filter(f => !fs.readFileSync(path.join(docs, f)).equals(fs.readFileSync(path.join(OUT, f))));
  assert.deepStrictEqual(stale, [], 'these files are out of date: run "node site/build.js"');
});

test('links: nothing in a page starts with "/" or asks another site, except links that leave in a new tab', () => {
  const bad = [];
  for (const [file, text] of Object.entries(html)) {
    const tags = text.match(/<[a-zA-Z][^>]*\s(?:href|src|action|poster|srcset)=[^>]*>/g) || [];
    for (const tag of tags) {
      for (const m of tag.matchAll(/\s(href|src|action|poster|srcset)="([^"]*)"/g)) {
        const [, attr, to] = m;
        if (file === '404.html' && to.startsWith(SITE_BASE)) continue; // checked in its own test below
        if (file === '404.html' && !/^[a-z][a-z0-9+.-]*:/i.test(to)) bad.push(`404.html: ${attr}="${to}" is not written in full`);
        if (to.startsWith('/')) bad.push(`${file}: ${attr}="${to}" starts with a slash`);
        else if (/^[a-z][a-z0-9+.-]*:/i.test(to)) {
          const leaves = /^<a\s/.test(tag) && attr === 'href' && to.startsWith('https://') && /\starget="_blank"/.test(tag) && /\srel="noopener noreferrer"/.test(tag);
          if (!leaves) bad.push(`${file}: ${tag.slice(0, 140)}`);
        }
      }
    }
  }
  assert.deepStrictEqual(bad, []);
});

test('links: every page and file an in-site link names is there', () => {
  const missing = [];
  for (const [file, text] of Object.entries(html)) {
    for (const m of text.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(m[1])) continue; // a link that leaves the site
      let to = m[1].split(/[#?]/)[0];
      if (file === '404.html' && to.startsWith(SITE_BASE)) to = to.slice(SITE_BASE.length);
      if (to && !files.includes(to)) missing.push(`${file}: ${to}`);
    }
  }
  assert.deepStrictEqual([...new Set(missing)], []);
});

test('the stylesheet and the script ask no other site for anything', () => {
  const css = fs.readFileSync(path.join(OUT, 'assets/app.css'), 'utf8');
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) {
    assert.ok(/^fonts\/[a-z0-9-]+\.woff2$|^stars\.svg$/.test(m[1]), `the stylesheet asks for ${m[1]}`);
    assert.ok(files.includes('assets/' + m[1]), `${m[1]} is in the folder`);
  }
  assert.ok(!/@import|https?:/.test(css), 'no address in the stylesheet');
  for (const f of files.filter(x => x.endsWith('.js'))) {
    const js = fs.readFileSync(path.join(OUT, f), 'utf8');
    for (const word of ['fetch(', 'XMLHttpRequest', 'serviceWorker', 'sendBeacon', 'WebSocket', 'EventSource', 'import(', 'innerHTML', 'insertAdjacentHTML', 'document.write'])
      assert.ok(!js.includes(word) || word === 'fetch(' && ['assets/calc/calc.js', 'assets/calc/uniques.js', 'assets/calc/gear.js'].includes(f), `${f} uses ${word}`);
    // the three that load anything name a file of our own, written out
    for (const m of js.matchAll(/fetch\((.{0,40})/g)) assert.ok(/^'assets\/calc\/[a-z]+\.json'\)/.test(m[1]), `${f} fetches ${m[1]}`);
  }
  const inline = Object.values(html).join('\n').match(/<script(?![^>]*\ssrc=)[^>]*>[\s\S]*?<\/script>/g) || [];
  for (const s of inline) assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(s), 'an inline script reaches out');
});

test('the fonts are our own files: three, with each family\'s licence', () => {
  const fonts = files.filter(f => f.startsWith('assets/fonts/'));
  assert.strictEqual(fonts.filter(f => f.endsWith('.woff2')).length, 3);
  assert.strictEqual(fonts.filter(f => /LICENSE/.test(f)).length, 3);
});

test('names.js sets one global, names-words.js two, and nothing else', () => {
  for (const [file, name] of [['assets/names.js', ['WIW_NAMES']], ['assets/names-words.js', ['WIW_WORDS', 'WIW_TRIED']]]) {
    const window = {};
    vm.runInNewContext(fs.readFileSync(path.join(OUT, file), 'utf8'), { window });
    assert.deepStrictEqual(Object.keys(window), name);
  }
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(OUT, 'assets/names.js'), 'utf8'), { window });
  window.WIW_NAMES = JSON.parse(JSON.stringify(window.WIW_NAMES)); // made in another context: bring it into this one
  const source = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names;
  assert.strictEqual(window.WIW_NAMES.names.length, source.length);
  assert.deepStrictEqual(window.WIW_NAMES.names.filter(n => n.worked).map(n => n.slug).sort(), made.built.slice().sort(), 'a name is worked out only where its page was made');
});

test('no sum of a skill is at a level before its first gem, or with a unique item before it can be worn', () => {
  const K = require('../checks/kit'), R = JSON.parse(fs.readFileSync(path.join(DATA, 'game-rules.json'), 'utf8'));
  for (const p of pages.filter(x => x.kind === 'skill')) {
    for (const L of p.levels) assert.ok(L >= K.unlock(p.name, R), `${p.slug} shows level ${L}`);
    for (const [L, u] of Object.entries(p.uniques)) for (const r of u.rows) {
      assert.ok(R.uniques[r.name].q[0] <= Number(L), `${p.slug}: ${r.name} at level ${L}`);
    }
  }
  assert.ok(pages.some(p => p.kind === 'skill' && !p.levels.includes(41)));
});

test('a passive\u2019s card is the passive the tree takes, not another of the same name', () => {
  const T = new Map(JSON.parse(fs.readFileSync(path.join(DATA, 'tree.json'), 'utf8')).nodes.map(n => [n.id, n]));
  for (const s of ['earthrend', 'sandblast', 'skewer']) assert.deepStrictEqual(pages.find(p => p.slug === s).words.Devastation.lines, T.get(48006).sd, s);
  assert.strictEqual(pages.find(p => p.slug === 'staggering-palm').words['Staggering Palm'].kind, 'Skill');
  for (const n of T.values()) assert.ok(!(n.n === 'Strength' && (n.sd || []).includes('+5 to Strength')), 'an attribute passive lets you choose');
});

test('unique items: every worked skill was tried with them, and its data and the lookup agree', () => {
  const tried = JSON.parse(fs.readFileSync(path.join(DATA, 'uniques-tried.json'), 'utf8'));
  const skills = pages.filter(p => p.kind === 'skill');
  assert.strictEqual(tried.skills, skills.length, 'run tools/sums/run-uniques.sh for the new skill');
  const names = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names;
  for (const n of names.filter(x => x.kind === 'Unique item')) assert.ok(tried.items[n.slug], `${n.name} has neither a result nor a reason`);
  for (const p of skills) {
    for (const L of ['41', '52'].filter(l => p.levels.includes(Number(l)))) {
      const low = p.uniques[L].rows;
      assert.ok(low.length <= 5 && new Set(low.map(r => r.slot)).size === low.length, `${p.slug}: one item for each slot at level ${L}`);
      for (const r of low) assert.ok(tried.items[names.find(n => n.name === r.name && n.kind === 'Unique item').slug].low[L].top.gain >= Number(r.gain.slice(1, -1)), `${p.slug}: ${r.name} at level ${L}`);
    }
    const rows = p.uniques['65'].rows;
    assert.ok(rows.length <= 5 && new Set(rows.map(r => r.slot)).size === rows.length, `${p.slug}: one item for each slot, five at most`);
    for (const r of rows) {
      const t = tried.items[names.find(n => n.name === r.name && n.kind === 'Unique item').slug];
      assert.ok(t.on.some(u => u.slug === p.slug && `+${u.gain}%` === r.gain), `${p.slug}: ${r.name} says ${r.gain}, and the lookup does not`);
    }
  }
});

test('marked names: none is left as a raw mark, and each one that opens a card has its card on the page', () => {
  for (const [file, text] of Object.entries(html)) {
    assert.ok(!text.includes('{w:'), `${file} still holds a raw {w: mark`);
    const ids = new Set([...text.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
    const wanted = new Set([...text.matchAll(/\sdata-card="([^"]+)"/g)].map(m => m[1]));
    for (const id of wanted) assert.ok(ids.has(id), `${file}: no card with id ${id}`);
  }
  // and the other way round: a mark in the data either has a card or is printed as plain words
  for (const page of pages.filter(p => p.kind === 'skill')) {
    const top = Math.max(...page.levels), text = JSON.stringify([page.lead, page.plays, page.byLevel[top].fixes]);
    for (const m of text.matchAll(/\{w:([^}|]+)(?:\|([^}]*))?\}/g)) {
      const name = JSON.parse('"' + m[1] + '"');
      if (page.words[name]) assert.ok(html[page.slug + '.html'].includes(`data-card="card-${P.slug(name)}"`), `${page.slug}: ${name} opens its card`);
      else assert.ok(html[page.slug + '.html'].includes(P.esc(m[2] ? JSON.parse('"' + m[2] + '"') : name)), `${page.slug}: ${name} is printed as plain words`);
    }
  }
});

test('the game\'s own words are printed letter for letter', () => {
  for (const page of pages.filter(p => p.kind === 'skill')) {
    const text = html[page.slug + '.html'];
    for (const m of new Set([...text.matchAll(/class="gcard[^"]*" id="card-[^"]+" data-name="([^"]+)"/g)].map(x => x[1]))) {
      const card = Object.values(page.words).find(c => P.esc(c.name) === m);
      assert.ok(card, `${page.slug}: the card ${m} is in the page's words`);
      for (const line of card.lines || []) if (line) assert.ok(text.includes('>' + P.esc(line) + '</p>'), `${page.slug}: "${line}" is printed as the data holds it`);
    }
  }
});

test('no page shows an unfilled token', () => {
  for (const [file, text] of Object.entries(html)) {
    const seen = text.replace(/<script[\s\S]*?<\/script>/g, '').match(/\{[A-Za-z_]+\}/g);
    assert.strictEqual(seen, null, `${file}: ${seen}`);
  }
});

test('a skill page holds how it plays and what to try, one way to the calculator, and nothing of the old plan', () => {
  for (const page of pages.filter(p => p.kind === 'skill')) {
    const text = html[page.slug + '.html'], say = text.replace(/<script[\s\S]*?<\/script>|<div class="cards"[\s\S]*/g, ' ').replace(/<[^>]+>/g, ' ');
    assert.ok(text.includes('id="plays"') && text.includes('id="fixes"'), page.slug);
    assert.strictEqual((text.match(/class="skill-go"/g) || []).length, 1, page.slug);
    assert.ok(new RegExp(`class="skill-go"><a class="btn" href="index\\.html#${page.slug}["~]`).test(text), `${page.slug}: the button opens this skill`);
    assert.ok(!/id="(level|step)-|id="(tree|full)"|\blevel=\d/.test(text), `${page.slug}: something of the old plan is left`);
    assert.ok(!/\bstep \d|\b(our|the|these|every|its) steps?\b|\bon this page\b|\{\w+[.}]/i.test(say), `${page.slug}: ${(/.{40}(\bstep \d|\b(our|the|these|every|its) steps?\b|\bon this page\b|\{\w+[.}]).{20}/i.exec(say) || [])[0]}`);
    for (const f of page.byLevel[Math.max(...page.levels)].fixes) assert.ok(text.includes(P.esc(f.symptom)), `${page.slug}: ${f.symptom}`);
  }
});

test('the calculator has a trade search for the slots of every skill, each on the trade site and for a slot that is there', () => {
  const T = JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/trade.json'), 'utf8')), slots = ['Weapon 1', 'Weapon 2', 'Helmet', 'Body Armour', 'Gloves', 'Boots', 'Belt', 'Amulet', 'Ring 1', 'Ring 2'];
  T.urls.forEach(u => assert.ok(u.startsWith('https://www.pathofexile.com/trade2/search/poe2/'), u));
  for (const p of pages.filter(q => q.kind === 'skill')) { const by = T.skills[p.slug]; assert.deepStrictEqual(Object.keys(by).map(Number), p.levels, p.slug);
    for (const [l, s] of Object.entries(by)) { assert.ok(Object.keys(s).length >= 6, `${p.slug} ${l}`); for (const [k, i] of Object.entries(s)) assert.ok(slots.includes(k) && T.urls[i], `${p.slug} ${l} ${k}`); const w = p.byLevel[l].weapon; if (w && w.trade) assert.strictEqual(T.urls[s[/shield/i.test(w.trade.label) ? 'Weapon 2' : 'Weapon 1']], w.trade.url, p.slug); } }
});

test('our tree for a skill is in the order that does most first, so part of it is already a plan', () => {
  // tools/tree-order.mjs puts it in order; its first points must hang from the class's start, whatever level cuts it off
  const T = JSON.parse(fs.readFileSync(path.join(DATA, 'tree-map.json'), 'utf8')), at = new Map(T.nodes.map(n => [n.id, n])), near = new Map(T.nodes.map(n => [n.id, []])); T.nodes.forEach(n => (n.e || []).forEach(([k]) => { near.get(n.id).push(k); near.get(k).push(n.id); }));
  for (const [s, x] of Object.entries(CALC)) { const on = new Set(T.nodes.filter(n => n.c && n.c.includes(x.job.class)).map(n => n.id)), left = []; assert.ok(on.size, s);
    for (const id of x.sets.hard.map(i => +String(i).split(':')[0])) { assert.ok(at.has(id), `${s}: ${id}`); if (!near.get(id).some(k => on.has(k))) left.push(at.get(id).n); on.add(id); }
    assert.deepStrictEqual(left, [], `${s}: taken before the way to it`); }
});

test('every file the site is made of opens by saying what it is', () => {
  for (const [file, text] of Object.entries(html)) assert.ok(/^<!DOCTYPE html>\n<!-- .{20,} -->\n/.test(text), `${file} opens with a comment`);
  for (const f of files.filter(x => /\.(js|css)$/.test(x))) assert.ok(fs.readFileSync(path.join(OUT, f), 'utf8').startsWith('/*'), `${f} opens with a comment`);
  const site = path.join(ROOT, 'site');
  for (const f of walk(site, '').filter(x => /\.(js|css)$/.test(x))) {
    const text = fs.readFileSync(path.join(site, f), 'utf8').replace(/^#!.*\n/, '');
    assert.ok(text.startsWith('/*'), `site/${f} opens with a comment`);
  }
});

test('credits and licences have one page of their own: everyone is named there with the licence in full, and no other page speaks of licences', () => {
  const c = html['credits.html'], C = W.CREDITS, flat = s => s.replace(/\s+/g, ' ');
  for (const [n] of [C.pob, C.lua, C.utf8, C.repoe, C.ninja, C.road('', '')]) assert.ok(c.includes(`>${P.esc(n)}`), n);
  for (const f of ['assets/calc/LICENCES.txt', ...['saira', 'hanken-grotesk', 'bricolage-grotesque'].map(n => `assets/fonts/LICENSE-${n}.txt`)]) assert.ok(flat(c).includes(flat(P.esc(fs.readFileSync(path.join(OUT, f), 'utf8').trim()))), f);
  assert.ok(flat(c).includes(flat(P.esc(fs.readFileSync(path.join(__dirname, '..', '..', 'LICENSE'), 'utf8').trim()))), 'our own');
  for (const [f, text] of Object.entries(html)) if (f !== 'credits.html') assert.ok(!/MIT licen|Open Font|LICENCES\.txt|metaroad\.gg|github\.com\/PathOfBuilding/i.test(text), f);
});

test('the foot of every page says the game version and the date of the data, once', () => {
  assert.ok(P.DATED.v && P.DATED.date);
  for (const [f, text] of Object.entries(html)) assert.strictEqual(text.split(P.esc(W.dated(P.DATED.v, P.DATED.date))).length, 2, f);
});

test('every page carries Grinding Gear Games\' sentence word for word, as a line of its own in its foot, with the way to "How we work it out"', () => {
  assert.ok(htmlFiles.length >= 11, `${htmlFiles.length} pages`);
  for (const [file, text] of Object.entries(html)) {
    const foot = (/<footer[\s\S]*<\/footer>/.exec(text) || [''])[0];
    assert.ok(foot.includes(`<p class="foot-notice">${P.esc(NOTICE)}</p>`), `${file}: the notice is in the foot, alone in its line`);
    assert.ok(/href="[^"]*how\.html"/.test(foot), `${file}: the foot links to "How we work it out"`);
  }
  assert.ok(html['how.html'].includes('id="how-sure"') && html['how.html'].includes('id="lightly-reviewed"'), 'the two places status lines link to are on how.html');
});

test('404.html writes every address in full from the site\'s folder, and says so at its top', () => {
  const text = html['404.html'];
  assert.ok(/^<!DOCTYPE html>\s*<!--[\s\S]*?\/why-it-works\/[\s\S]*?-->/i.test(text), 'the comment at its top names the folder');
  const tos = [...text.matchAll(/\s(?:href|src|action)="([^"]*)"/g)].map(m => m[1]);
  assert.ok(tos.length > 10);
  for (const to of tos) assert.ok(to.startsWith(SITE_BASE) || to.startsWith('https://'), `"${to}" is written in full`);
  assert.ok(text.includes('There is no page at this address.'));
});

test('no page says "I have this": it is cut from version one', () => {
  for (const [file, text] of Object.entries(html)) assert.ok(!/I have this/i.test(text), file);
  const app = fs.readFileSync(path.join(OUT, 'assets/app.js'), 'utf8');
  assert.ok(!/I have this|localStorage|window\.open|\balert\(|\bconfirm\(|\bprompt\(|pushState/.test(app), 'the script opens no window itself and keeps nothing on the device');
  assert.deepStrictEqual(app.match(/sessionStorage[^;]*/g), ["sessionStorage.getItem('wiw-at') || ''"], 'it only reads which build the calculator had open in this tab');
});

test('"I played this": every skill and every item page has the plain link to the form, and the panel is printed once', () => {
  for (const p of pages) {
    const text = html[p.slug + '.html'];
    const links = (text.match(/<span class="played"[^>]*><a class="btn" href="https:\/\/github\.com\/AnarKits\/why-it-works\/issues\/new\?template=played\.yml" target="_blank" rel="noopener noreferrer">/g) || []).length;
    assert.strictEqual(links, 1, `${p.slug}: ${links} report links`);
    assert.strictEqual((text.match(/<template id="played-tpl"/g) || []).length, 1, `${p.slug}: one panel to copy`);
    assert.ok(!/<input type="radio"[^>]*\schecked/.test(text), `${p.slug}: no answer is picked for the reader`);
    assert.ok(!/labels=/.test(text), `${p.slug}: no label is asked for in a link`);
  }
});

// A small reader for the two GitHub issue forms: enough YAML for what these files use
// (keys, quoted words, lists of maps, lists of words in [ ]), and no more.
function readForm(file) {
  const text = fs.readFileSync(path.join(ROOT, '.github', 'ISSUE_TEMPLATE', file), 'utf8');
  assert.ok(text.startsWith('#'), `${file} opens with a comment`);
  const value = v => {
    v = v.trim();
    if (v === '') return undefined;
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (v.startsWith('[')) return JSON.parse(v);
    if (v.startsWith('"')) return JSON.parse(v);
    if (/^[a-z][a-z0-9_-]*$/.test(v)) return v; // a bare word, such as a field's type or id
    assert.fail(`${file}: a value that is not quoted: ${v}`);
  };
  const lines = text.split('\n').filter(l => l.trim() && !l.trim().startsWith('#')).map(l => ({ indent: l.length - l.trimStart().length, text: l.trim() }));
  let i = 0;
  function block(indent) {
    if (lines[i].text.startsWith('- ')) {
      const list = [];
      while (i < lines.length && lines[i].indent === indent && lines[i].text.startsWith('- ')) {
        const rest = lines[i].text.slice(2);
        if (/^[a-z_]+:/.test(rest)) { lines[i] = { indent: indent + 2, text: rest }; list.push(block(indent + 2)); }
        else { list.push(value(rest)); i++; }
      }
      return list;
    }
    const map = {};
    while (i < lines.length && lines[i].indent === indent && !lines[i].text.startsWith('- ')) {
      const m = /^([a-z_]+):(.*)$/.exec(lines[i].text);
      assert.ok(m, `${file}: cannot read "${lines[i].text}"`);
      i++;
      const v = value(m[2]);
      map[m[1]] = v !== undefined ? v : block(lines[i].indent);
    }
    return map;
  }
  const form = block(0);
  assert.strictEqual(i, lines.length, `${file}: read to its end`);
  return form;
}

for (const [file, label, ids] of [['played.yml', 'played', ['played', 'level', 'version', 'result', 'note']], ['ask.yml', 'asked', ['asked', 'playwith']]]) {
  test(`.github/ISSUE_TEMPLATE/${file} reads as a GitHub issue form: a name, a description, a body, and an id on each field that takes an answer`, () => {
    const form = readForm(file);
    assert.ok(typeof form.name === 'string' && form.name, 'name');
    assert.ok(typeof form.description === 'string' && form.description, 'description');
    assert.deepStrictEqual(form.labels, [label]);
    assert.ok(Array.isArray(form.body) && form.body.length, 'body');
    const seen = [];
    for (const field of form.body) {
      assert.ok(['input', 'textarea', 'dropdown', 'checkboxes', 'markdown'].includes(field.type), `type "${field.type}"`);
      assert.ok(field.attributes && typeof field.attributes === 'object', 'attributes');
      if (field.type === 'markdown') { assert.ok(field.attributes.value, 'a markdown block has its words'); continue; }
      assert.ok(/^[a-z][a-z0-9_-]*$/.test(field.id || ''), `a field that takes an answer has an id: ${JSON.stringify(field.attributes.label)}`);
      assert.ok(field.attributes.label, 'label');
      if (field.type === 'dropdown') assert.ok(Array.isArray(field.attributes.options) && field.attributes.options.length >= 2, 'options');
      seen.push(field.id);
    }
    assert.deepStrictEqual(seen, ids, 'the ids the site\'s links fill in');
    assert.strictEqual(new Set(seen).size, seen.length, 'no id twice');
  });
}

test('played.yml asks one thing that must be answered, with the two answers the site offers', () => {
  const form = readForm('played.yml');
  const must = form.body.filter(x => x.validations && x.validations.required === true);
  assert.deepStrictEqual(must.map(x => x.id), ['result']);
  assert.deepStrictEqual(must[0].attributes.options, ['It worked', "It didn't work"]);
});

test('the page maker stops, and names the sum, when a sum cannot be keyed through from the figures shown', () => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'why-it-works-data-'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'why-it-works-out-'));
  try {
    fs.cpSync(DATA, data, { recursive: true });
    const file = path.join(data, 'pages', 'doedres-tenure.json');
    const page = JSON.parse(fs.readFileSync(file, 'utf8'));
    page.sums[0].result = page.sums[0].result * 2;
    fs.writeFileSync(file, JSON.stringify(page));
    assert.throws(() => build({ dataDir: data, outDir: out }), /doedres-tenure\.json\.sums\[0\]/);
  } finally {
    fs.rmSync(data, { recursive: true, force: true });
    fs.rmSync(out, { recursive: true, force: true });
  }
});

// ---- Polish, after the first read ----

// the names as the site ships them, and the script's own matching code, run here as the browser runs it
function shipped() {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(OUT, 'assets/names.js'), 'utf8'), sandbox);
  const data = JSON.parse(JSON.stringify(sandbox.window.WIW_NAMES));
  const js = fs.readFileSync(path.join(OUT, 'assets/app.js'), 'utf8');
  const from = js.indexOf('  function lower(s) {'), to = js.indexOf('  NAMES.forEach(prep);');
  assert.ok(from !== -1 && to > from, 'the matching code is in app.js');
  const match = vm.runInNewContext('(function () {' + js.slice(from, to) + '; return { norm: norm, prep: prep, rankOf: rankOf, ranked: ranked }; })()');
  const hits = (list, typed) => list.filter(n => { match.prep(n); return match.rankOf(n, match.norm(typed)) !== -1; }).map(n => n.name);
  const order = (list, typed) => { list.forEach(match.prep); return Array.from(match.ranked(list, typed), n => n.name); };
  return { data, hits, order };
}

test('search: spaces, hyphens, apostrophes and capitals are ignored on both sides ("fire ball" finds Fireball, "doedres" finds Doedre\'s Tenure)', () => {
  const { data, hits } = shipped();
  assert.ok(hits(data.names, 'fire ball').includes('Fireball'), '"fire ball" finds Fireball');
  assert.ok(hits(data.names, 'FIREBALL').includes('Fireball'), 'capitals');
  assert.ok(hits(data.names, 'doedres').includes("Doedre's Tenure"), '"doedres" finds Doedre\'s Tenure');
  assert.ok(hits(data.names, "doedre's-tenure").includes("Doedre's Tenure"), 'a hyphen and an apostrophe typed');
  assert.ok(hits(data.names, 'lightningarrow').includes('Lightning Arrow'), 'no space typed');
  assert.ok(hits(data.names, 'elemental pen').includes('Elemental Penetration'), 'a support gem that is a step is found');
  assert.deepStrictEqual(hits(data.names.concat(data.also), 'zzqx'), [], 'and what is in no name finds nothing');
});

test('names that help a skill: all of data/names.json "also" reach the site, each with its card, and every link opens that skill in the calculator', () => {
  const { data } = shipped();
  const source = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8'));
  assert.strictEqual(data.also.length, source.also.length, 'every "also" entry is shipped');
  assert.ok(data.also.length >= 33, `${data.also.length} entries`);
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(OUT, 'assets/names-words.js'), 'utf8') + fs.readFileSync(path.join(OUT, 'assets/names-words-support.js'), 'utf8'), sandbox);
  let links = 0;
  for (const n of data.also.concat(data.names.filter(x => x.usedOn))) {
    assert.ok(n.usedOn.length, `${n.name} is used somewhere`);
    assert.ok(sandbox.window.WIW_WORDS[n.slug], `${n.name} has its wording card`);
    for (const u of n.usedOn) {
      const [file, id] = u.href.split('#');
      assert.strictEqual(file, 'index.html'); assert.ok(CALC[id], `${n.name}: ${u.href} opens a skill the calculator has`);
      links++;
    }
  }
  assert.ok(links >= data.also.length);
  assert.ok(!data.also.some(a => data.names.some(n => n.slug === a.slug)), 'no slug is both a name and a step');
});

test('how.html#how-sure is there, and every status line leads to it', () => {
  assert.ok(html['how.html'].includes('<section class="panel" id="how-sure"'), 'the part "How sure we are" carries the id');
  for (const p of pages.filter(q => q.kind !== 'skill')) assert.ok(html[p.slug + '.html'].includes('<a href="how.html#how-sure">'), `${p.slug}: its status leads there`);
  assert.ok(!/\blabels?\b/i.test(html['how.html'].replace(/<[^>]+>/g, ' ').replace(/aria-label/g, '')), 'how.html says "status", never "label"');
});

// ---- the game's own terms ----
const TERM = require('../static/terms'), TERMS = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'terms.json'), 'utf8'));
const shippedTerms = () => { const window = {}; vm.runInNewContext(fs.readFileSync(path.join(OUT, 'assets/terms.js'), 'utf8'), { window }); return JSON.parse(JSON.stringify(window.WIW_TERMS)); };
test('terms: a word opens the term the game means by it, an everyday word opens none, and a name is not cut up', () => {
  const read = TERM.reader(TERMS.words, TERMS.skills), got = l => read(l).filter(p => p[1]).map(p => p.join(' > '));
  assert.deepStrictEqual(got('Hits with this Weapon Penetrate 50% Cold Resistance against Frozen Enemies'), ['Hits > Hit Damage', 'Penetrate > Resistance Penetration', 'Cold Resistance > Resistances', 'Frozen > Freeze']);
  assert.deepStrictEqual(got('30% chance for Energy Shield Recharge to start when you Kill an Enemy'), ['Energy Shield Recharge > Energy Shield Recharge']);
  for (const l of ['Gain 5 Life per Skill', 'Damage Converted', 'A physical shock to cold hands', 'Allocates A Debt to Darkness', 'Grants Skill: Level (1-20) Supporting Fire', 'Using Supporting Fire again', 'Non-Shocking', 'Shocker']) assert.deepStrictEqual(got(l), [], l);
  for (const l of ['Hits, Hits and Cold Damage.', 'no term at all', '']) assert.strictEqual(read(l).map(p => p[0]).join(''), l, 'every letter is kept');
});
test('terms: the wrong links a reviewer found on 31 December 2026 stay put right', () => {
  const read = TERM.reader(TERMS.words, TERMS.skills), got = l => read(l).filter(p => p[1]).map(p => p.join(' > '));
  assert.deepStrictEqual(got('Can be modified while Corrupted'), ['Corrupted > Corrupted Items']); assert.match(TERMS.terms['Corrupted Items'][0], /Vaal Orb/);
  assert.deepStrictEqual(got('Create a Fragment of Divinity'), ['Fragment of Divinity > Fragment of Divinity']); assert.match(TERMS.terms.Possessed[0], /^Players possessed/);
  for (const l of ['Fire Area Spells summon a Spirit on use', 'lingers for 3 seconds after Shield is lost', 'Plant a seed of Fire inside an enemy', 'Storm length is 9 metres', 'manifest a Spirit of Solerai for a short time']) assert.ok(!got(l).some(x => /^(Spirit|Shield|Plant|Storm) /.test(x)), l);
  assert.ok(!got('Enemies in your Presence have 22% less Stun Threshold').some(x => /Stun/.test(x)));
  const T = shippedTerms(); for (const [t, s] of [['Storm Skills', 'rain-of-steel'], ['Plant Skills and Overgrowth', 'living-bomb'], ['Shields', 'bone-offering'], ['Spirit', 'raging-spirits'], ['Spirit', 'spirits-of-solerai'], ['Corruption', 'atziris-rule']]) assert.ok(!(T.on[t] || []).includes(s), `${s} is not under ${t}`);
});
test('terms: what the second reviewer found, reading every linked word on 31 December 2026, stays put right', () => {
  const read = TERM.reader(TERMS.words, TERMS.skills), got = l => read(l).filter(p => p[1]).map(p => p.join(' > '));
  for (const l of ['Fire an arrow that Chains', 'Leap back. Fire 3 bolts', 'Fire a bouncing Grenade']) assert.ok(!got(l).some(x => /^Fire /.test(x)), l + ': the verb');
  for (const l of ['Adds 3 to 5 Fire damage to Attacks', 'Fire Spells you cast', '+(20-30)% to Fire Resistance']) assert.ok(got(l).some(x => /^Fire/.test(x)), l + ': the element');
  for (const [l, w] of [['Consume a Corpse in your Presence', 'Consume'], ['Empowered Zombies take 30% less damage', 'Empowered'], ['Fragment duration is 6 seconds', 'Fragment'], ['Mark a Corpse with a profane rune', 'Mark'], ['inflicts Riven Armour', 'Armour'], ['You have Avatar of Fire', 'Fire'], ['Spears emerge within a 6 metre length cone', 'Spears'], ['You have Divine Strikes', 'Strikes']]) assert.ok(!got(l).some(x => x.startsWith(w + ' >')), l);
  assert.deepStrictEqual(got('an enemy with an Open Weakness'), ['Open Weakness > Weaknesses']); // the tag Pack was unlinked on that reading; the game's own list of tags opens Pack Companion for it, and that is followed since
});
test('terms: the explanations are Path of Building\u2019s, and every word, tag and link leads somewhere', () => {
  assert.match(TERMS.from, /Path of Building/); assert.ok(!/RePoE/i.test(JSON.stringify(TERMS)));
  const T = shippedTerms(), slugs = new Set(JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8')) && Object.keys(JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8'))));
  for (const t of Object.values(T.words)) assert.ok(T.terms[t], t);
  for (const t of Object.values(T.tags)) assert.ok(T.on[t], t);
  for (const [t, ls] of Object.entries(T.terms)) { assert.ok(ls.length, t); for (const l of ls) assert.ok(!/[[\]{}<>|]/.test(l), `${t}: ${l}`); }
  for (const [t, on] of Object.entries(T.on)) for (const s of on) assert.ok(slugs.has(s), `${t}: ${s}`);
  assert.ok(T.on.Shock.includes('spark') || T.on['Lightning Damage'].includes('spark')); assert.ok(T.on['Cold Damage'].includes('comet'), 'a gem carries its tags');
  const read = TERM.reader(T.words, T.skills), W2 = JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8')); // the page reads with the short list, the maker with the long one: they must agree
  const full = TERM.reader(TERMS.words, TERMS.skills); for (const c of Object.values(W2)) for (const l of c.lines) assert.deepStrictEqual(read(l), full(l), l);
});
test('terms: "Mentions" on the list of items leads to a page for each word, and none is a dead end', () => {
  const T = shippedTerms(), at = new Set([...Object.keys(T.terms), ...Object.keys(T.on)].map(t => 'term-' + TERM.slug(t))), go = [...html['items.html'].matchAll(/class="tag-go" href="name\.html#([^"]+)"/g)].map(m => m[1]);
  assert.strictEqual(go.length, 13); for (const g of go) assert.ok(at.has(g), g);
});

test('look-up: a name gives its own lines, a term its explanation, and what is not there is said to be not there', () => {
  const run = (...a) => require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'tools', 'lookup.js'), ...a], { encoding: 'utf8' });
  const a = run('abyssus'); assert.strictEqual(a.status, 0); assert.match(a.stdout, /^Abyssus\nUnique item/); assert.match(a.stdout, /Every Rage also grants 1% increased physical Damage Taken/); assert.match(a.stdout, /Game version \d/);
  const t = run('Shock'); assert.match(t.stdout, /A term of the game\n  Shock is an Ailment/);
  const no = run('Molten', 'Shield'); assert.strictEqual(no.status, 1); assert.match(no.stdout, /not in the library/); assert.ok(!/Shield Wall|Magma/.test(no.stdout), 'no near match is offered as the answer');
  assert.match(run('--find', 'leech').stdout, /Life Leech \(term\)/);
});

test('keystones: every one on the passive tree is in the library under its own name, in Path of Building\u2019s words', () => {
  const N = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names.filter(n => n.kind === 'Keystone'), C = JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8'));
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'concept', 'lists', 'pieces.json'), 'utf8')).filter(p => p.kind === 'passive_keystone');
  const T = JSON.parse(fs.readFileSync(path.join(DATA, 'tree.json'), 'utf8')).nodes.filter(n => n.t === 'Keystone');
  assert.strictEqual(P.length, 38); assert.deepStrictEqual(N.map(n => n.name).sort(), P.map(p => p.name).sort()); assert.deepStrictEqual([...new Set(T.map(n => n.n))].sort(), P.map(p => p.name).sort(), 'the same 38 the tree draws');
  for (const p of P) { const n = N.find(x => x.name === p.name); assert.deepStrictEqual(C[n.slug].lines, p.lines, p.name + ': letter for letter'); assert.strictEqual(C[n.slug].kind, 'Keystone'); assert.ok(p.lines.length, p.name); assert.ok(!n.worked && !C[n.slug].foot); }
  assert.deepStrictEqual(C['resolute-technique'].lines, ['Accuracy Rating is Doubled', 'Never deal Critical Hits']);
  const app = fs.readFileSync(path.join(ROOT, 'site', 'static', 'app.js'), 'utf8'); assert.match(app, /var stone = !!n && !step && n\.kind === 'Keystone', lib = gem \|\| stone;/, 'a keystone\u2019s page is its card, and never says it is "not worked out yet"');
  const PN = fs.readFileSync(path.join(OUT, 'assets', 'patch-names.js'), 'utf8'); assert.ok(!/name\.html#(conduit|oasis|resonance|bulwark)"/.test(PN), 'a patch note that says Conduit means the skill, so no keystone is linked from pasted notes');
  assert.match(app, /n\.kind === 'Keystone' \|\| n\.kind === WORDS\.kindSupport \|\| n\.to \|\| n\.see\) \? '' : WORDS\.notWorked/, 'a search row never calls a keystone "not worked out yet"'); assert.match(app, /'keystones'\.indexOf\(q\) === 0/, 'the word finds them');
});

test('a support gem\u2019s card reads the same on a worked page as on its own: no sentence is broken in two', () => {
  const C = JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8')), own = new Map(Object.values(C).filter(c => c.kind === 'Support gem').map(c => [c.name, c.lines]));
  let seen = 0; const walk = (x, f) => { if (Array.isArray(x)) x.forEach(v => walk(v, f)); else if (x && typeof x === 'object') { if (x.kind === 'Support gem' && Array.isArray(x.lines) && own.has(x.name)) { seen++; assert.deepStrictEqual(x.lines, own.get(x.name), `${f}: ${x.name}`); } Object.values(x).forEach(v => walk(v, f)); } };
  for (const f of fs.readdirSync(path.join(DATA, 'pages')).filter(f => f.endsWith('.json'))) walk(JSON.parse(fs.readFileSync(path.join(DATA, 'pages', f), 'utf8')), f);
  walk(JSON.parse(fs.readFileSync(path.join(DATA, 'builds.json'), 'utf8')), 'builds.json');
  assert.ok(seen > 300, 'the pages do carry such cards: ' + seen);
  // nor a unique item's or a passive's: a line never starts in lower case unless it stands under a heading that ends in a colon
  const broken = Object.values(C).filter(c => c.kind !== 'Skill' && !(c.lines || []).some(l => /:\s*$/.test(l))).flatMap(c => c.lines.slice(1).filter(l => /^[a-z]/.test(l)).map(l => c.name + ': ' + l)); assert.deepStrictEqual(broken, []);
  // and the eight broken before a capital letter, settled by hand in tools/make-pages.py
  const all = Object.values(C).flatMap(c => c.lines); for (const l of ['Poison applied by supported Skills also Breaks Armour equal to 30% of Poison damage', 'Supported Skills gain Glory equal to 5% of Life spent on other Skills', 'Remnants from Supported Skills have 25% increased effect', 'Remnants from Supported Skills have 40% increased effect', 'Gain a Power Charge when expending Combo with Supported Skills', 'Runically Boosted Skills Gain 20% of Damage as Extra Physical Damage', 'Inflict Sundered Armour on Knocking back enemies with Fully Broken Armour']) assert.ok(all.includes(l), l);
  assert.ok(all.some(l => /inflict Corrupted Blood on Hit equal to/.test(l))); assert.ok(C['stone-of-lazhwar'].lines.some(l => /^Lose 10% of your maximum Mana when you Block$/.test(l)), 'two sentences stay two');
  assert.ok(C['radiant-grief'].lines.includes('Increases and Reductions to Light Radius also apply to Ignite Magnitude')); assert.ok(own.get('Deliberation').includes('30% more Movement Speed penalty while using Supported Skills'));
});

test('support gems: every one Path of Building has is in the library with its own lines and tags, on a list of its own, and its words wait until one is opened', () => {
  const N = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names.filter(n => n.kind === 'Support gem'), C = JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8'));
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'concept', 'lists', 'pieces.json'), 'utf8')).filter(p => p.kind === 'support');
  const H = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'gem-heads.json'), 'utf8')), GONE = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'gems-gone.json'), 'utf8')).gone.flatMap(g => g.names), out = p => p.name === 'Mana Burst' || p.id in H.legacy || GONE.includes(p.name);
  const flatA = l => l.join(' ').replace(/\s+/g, ' ').trim(), menu = Object.fromEntries(fs.readFileSync(path.join(ROOT, 'concept', 'lists', 'menu-supports-1.0.txt'), 'utf8').trim().split('\n').map(l => [l.split('|')[0], l.split('|')[1].split(',')]));
  assert.strictEqual(GONE.length, 69); for (const n of GONE) { const p = P.find(x => x.name === n); assert.ok(p && p.tier === 0, n + ' is a gem Path of Building holds and says never drops'); }
  assert.strictEqual(Object.keys(H.legacy).length, 8); assert.ok(Object.values(H.legacy).includes('Bloodlust'));
  // three the game has and Path of Building does not yet: read elsewhere, and each card says so
  const A0 = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'gems-added.json'), 'utf8')), A = { foot: A0.foot, added: A0.added.filter(g => (g.kind || 'support') === 'support') };
  assert.deepStrictEqual(A.added.map(g => g.name), ['Break Endurance', 'Toxic Residue', 'Scattered Fragments']);
  // and one skill gem: Bind Spectre, which the game's menu offers and Path of Building holds only as the gem it turns into
  { const all = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names, AC = JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8')), S = A0.added.filter(g => g.kind === 'skill'), skills = Object.fromEntries(fs.readFileSync(path.join(ROOT, 'concept', 'lists', 'menu-skills-1.0.txt'), 'utf8').trim().split('\n').map(l => [l.split('|')[0], l.split('|')[1].split(',')]));
    assert.deepStrictEqual(S.map(g => g.name), ['Bind Spectre']); const b = all.find(n => n.name === 'Bind Spectre'), pob = JSON.parse(fs.readFileSync(path.join(ROOT, 'concept', 'lists', 'pieces.json'), 'utf8'));
    assert.ok(b && b.kind === 'Skill' && !b.worked && b.slug === 'bind-spectre'); assert.ok(skills[7].includes('Bind Spectre'), 'seen in the game\u2019s menu at tier 7'); assert.ok(!pob.some(p => p.name === 'Bind Spectre'), 'once Path of Building holds it, it comes out of gems-added.json');
    assert.deepStrictEqual(AC['bind-spectre'].lines, S[0].lines); assert.strictEqual(AC['bind-spectre'].foot, A0.foot); assert.match(S[0].read, /^https:\/\/poe2db\.tw\//); assert.deepStrictEqual(b.see, { file: 'spectres.html', text: 'Which monster to bind as a Spectre' });
    assert.strictEqual(all.filter(n => AC[n.slug] && AC[n.slug].foot).length, 4, 'no other card claims another source');
    const rd = f => fs.readFileSync(path.join(OUT, f), 'utf8'); assert.match(rd('assets/names.js'), /"slug":"bind-spectre"[^}]*"see":\{"file":"spectres\.html"/); assert.match(rd('name.html'), /id="np-see" hidden/); assert.ok(fs.existsSync(path.join(OUT, 'spectres.html'))); }
  for (const g of A.added) { assert.ok(!P.some(p => p.name === g.name), g.name + ' is not in Path of Building: once it is, it comes out of gems-added.json'); const n = N.find(x => x.name === g.name); assert.ok(n, g.name); assert.strictEqual(flatA(C[n.slug].lines), flatA(g.lines), g.name); assert.strictEqual(C[n.slug].foot, A.foot); assert.match(A.foot, /poe2db\.tw/); assert.match(g.read, /^https:\/\/poe2db\.tw\//); assert.ok(menu[g.tier].includes(g.name), g.name + ' was seen in the game\u2019s menu in that tier'); }
  assert.deepStrictEqual(C['toxic-residue'].req, ['Cost Multiplier: 120%']); assert.ok(!C['break-endurance'].req);
  assert.strictEqual(N.filter(n => C[n.slug].foot).length, 3, 'no other card claims another source');
  assert.strictEqual(N.length, P.length - 9 - GONE.length + A.added.length, 'all but the one the game marks as not in use, the eight Legacy gems and those the patch notes say are gone, and the three added'); assert.ok(N.length > 550); assert.ok(!N.some(n => n.name === 'Mana Burst' || n.name === 'Bloodlust' || n.name === 'Bleed I'));
  const flat = l => l.join(' ').replace(/\s+/g, ' ').trim();
  for (const p of P.filter(p => !out(p))) { const n = N.find(x => x.name === p.name); assert.ok(n, p.name); assert.strictEqual(flat(C[n.slug].lines), flat(p.lines), p.name + ': letter for letter'); assert.ok(C[n.slug].lines.length && !C[n.slug].lines.some(l => /^ | $|DNT/.test(l)), p.name); }
  assert.deepStrictEqual(C['close-combat-i'].lines.filter(l => /enemies within/.test(l) && /^[a-z]/.test(l)), [], 'a sentence the file broke in two is one line');
  assert.strictEqual(new Set(N.map(n => n.slug)).size, N.length, 'no two share an address');
  // what stands above the lines: Path of Building's figures, worded as its tooltip words them
  assert.match(H.from, /Path of Building/); assert.ok(Object.keys(H.heads).length > 250);
  for (const p of P.filter(p => !out(p))) assert.deepStrictEqual(C[N.find(x => x.name === p.name).slug].req || null, H.heads[p.id] || null, p.name);
  for (const h of Object.values(H.heads)) for (const l of h) assert.match(l, /^(Cost Multiplier: \d+%|Reservation Multiplier: \d+%|Cost & Reservation Multiplier: \d+%|Additional Reservation: \d+ Spirit|Cooldown Time: \d+\.\d\d sec( \(\d+ uses\))?)$/);
  assert.deepStrictEqual(C['brutality-ii'].req, ['Cost Multiplier: 120%']); assert.ok(!C['vanguard-i'].req && !C['vanguard-ii'].req, 'a figure that changes with the level is not given as one'); assert.ok(!C['searing-flame-ii'].req, 'a gem with none has no such line');
  const page = html['supports.html']; assert.strictEqual((page.match(/<li data-slug=/g) || []).length, N.length); assert.ok(page.includes('href="name.html#searing-flame-ii"'));
  for (const f of ['skills.html', 'items.html', 'supports.html']) assert.strictEqual((html[f].match(/<p class="look">.*?<\/p>/s)[0].match(/<a /g) || []).length, 3, f + ' has the three lists');
  const TT = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'terms.json'), 'utf8'));
  const read = f => fs.readFileSync(path.join(OUT, 'assets', f), 'utf8');
  const shippedTerms = {}; vm.runInNewContext(read('terms.js'), { window: shippedTerms, module: {} });
  const fire = shippedTerms.WIW_TERMS.on[TT.tags.Fire] || []; for (const n of N.filter(n => (n.sub || '').split(', ').includes('Fire'))) assert.ok(fire.includes(n.slug), n.name + ' is tagged Fire, so it is under that term');
  assert.ok(!read('names-words.js').includes('Supports any Skill that Hits, causing inflicted Ignites'), 'not with the words every name page waits for'); assert.ok(read('names-words-support.js').includes('Supports any Skill that Hits, causing inflicted Ignites'));
  assert.ok(!html['skills.html'].includes('name.html#searing-flame-ii') && !html['items.html'].includes('name.html#searing-flame-ii'), 'and on no other list');
});

test('tags: a gem tag carries the name the game gives it and opens what the game opens, and the links on support gems follow the words the game underlines', () => {
  const N = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names, all = new Set(N.flatMap(n => n.kind === 'Unique item' ? [] : (n.sub || '').split(', ')));
  for (const t of ['Area', 'Stages', 'Wolf', 'Active Blocking']) assert.ok(!all.has(t), t + ' is the word in the data, not the game\'s name for the tag');
  for (const t of ['AoE', 'Staged', 'Werewolf', 'Blocking']) assert.ok(all.has(t), t);
  for (const [t, name] of [['AoE', 'Area of Effect Skills'], ['Staged', 'Stage-Gaining Skills'], ['Duration', 'Duration Skills'], ['Lineage', 'Lineage Supports'], ['Pack', 'Pack Companion'], ['Werewolf', 'Werewolf Form']]) assert.strictEqual(TERMS.tags[t], name);
  assert.ok(html['skills.html'].includes('data-tag="AoE"') && html['supports.html'].includes('data-tag="AoE"'));
  const got = l => TERM.reader(TERMS.words, TERMS.skills)(l).filter(p => p[1]).map(p => p[0] + ' > ' + p[1]);
  for (const [l, w] of [['Supports Attacks that Hit.', 'Attacks > Attacks'], ['causing them to Consume the Parried Debuff on Hit', 'Consume > Effect Consumption'], ['Supports Crossbow Ammunition Skills', 'Crossbow Ammunition > Crossbow Ammunition Skills'], ['inflict Sundered Armour on targets', 'Sundered Armour > Sundered Armour'], ['causing them to Cull Rare and Unique targets', 'Cull > Culling Strike'], ['if you have a Cold Infusion', 'Cold Infusion > Elemental Infusions']]) assert.ok(got(l).includes(w), l + ' | ' + got(l).join(', '));
  for (const l of ['Consume a Corpse to create a cloud', 'Consumes a Corpse in your Presence', 'Consume a Power Charge to Trigger Creeping Chill', 'Supported Skills Consume all Endurance Charges on use']) assert.ok(!got(l).some(x => x.startsWith('Consume')), l);
});

// ---- after the review ----

test('the list of skills: each row says what the skill does, in its page\u2019s own sentence, and what you hold', () => {
  const rows = new Map([...html['skills.html'].matchAll(/<li data-slug="([^"]+)"[^>]*><a class="wrow".*?<\/li>/gs)].map(m => [m[1], m[0]]));
  for (const p of pages.filter(q => q.kind === 'skill')) {
    const row = rows.get(p.slug);
    assert.ok(row.includes(`<span class="wrow-kind">${P.esc(p.lead)}</span>`), `${p.slug}: its sentence`);
    if (p.weaponWord && p.status.label === 'paper') assert.ok(row.toLowerCase().includes(`<span class="wrow-status">${p.weaponWord}</span>`), `${p.slug}: its weapon`);
  }
});

test('search order: the name that was typed comes first, then names that start with it, then a word that starts with it, then the rest; worked names first only inside each group', () => {
  const { data, order } = shipped();
  assert.strictEqual(order(data.names, 'arc')[0], 'Arc', '"arc" ranks Arc first, not a worked name that only holds it');
  assert.ok(order(data.names, 'arc').includes('The Hallowed Monarch'), 'and still finds The Hallowed Monarch');
  assert.strictEqual(order(data.names, 'comet')[0], 'Comet', '"comet" ranks Comet first');
  assert.strictEqual(order(data.names, 'Lightning')[0], 'Lightning Arrow', 'inside a group a worked name comes first');
  assert.strictEqual(order(data.names, 'ice')[0], 'Ice Nova', 'two worked names: by name');
  const made = [
    { name: 'Zed Arcade', worked: true }, { name: 'Arc', worked: false }, { name: 'Arctic Howl', worked: false },
    { name: 'Monarch', worked: true }, { name: 'Arcane Worked', worked: true }, { name: 'Blue Arc', worked: false },
  ];
  assert.deepStrictEqual(order(made, 'arc'), ['Arc', 'Arcane Worked', 'Arctic Howl', 'Zed Arcade', 'Blue Arc', 'Monarch']);
});

test('the search box takes at most 60 letters on every page, and the script cuts a longer entry in the address', () => {
  for (const [file, text] of Object.entries(html)) if (file !== 'index.html') assert.ok(/<input id="q" name="q" type="text" maxlength="60"/.test(text), file);
  assert.ok(fs.readFileSync(path.join(OUT, 'assets/app.js'), 'utf8').includes('.slice(0, 60)'));
});

test('a damage figure under 100 is shown to one decimal place, always; from 100 up it is whole', () => {
  assert.strictEqual(P.dmg(28.6), '28.6');
  assert.strictEqual(P.dmg(42), '42.0');
  assert.strictEqual(P.dmg(99.3), '99.3');
  assert.strictEqual(P.dmg(100), '100');
  assert.strictEqual(P.dmg(2688), '2,688');
});

// ---- the two last small things ----

test('every page links the tab icon with a relative link, the file is in the folder, and docs/ holds one page for every worked name and every build', () => {
  assert.ok(files.includes('assets/icon.svg'), 'docs/assets/icon.svg is there');
  for (const [file, text] of Object.entries(html)) {
    const want = file === '404.html' ? /<link rel="icon" type="image\/svg\+xml" href="\/why-it-works\/assets\/icon\.svg">/ : /<link rel="icon" type="image\/svg\+xml" href="assets\/icon\.svg">/;
    assert.ok(want.test(text), file);
  }
  const icon = fs.readFileSync(path.join(OUT, 'assets/icon.svg'), 'utf8');
  assert.ok(icon.includes('#ffb020') && icon.includes('#a98bff') && !/<text|href|<image|<script/.test(icon), 'our own mark in its two colours, drawn and not typed, nothing fetched');
  const planner = files.filter(f => f.startsWith('planner/') && f.endsWith('.build')).length; // the trees' own files are counted by their own test
  assert.strictEqual(files.length - planner - files.filter(f => f.startsWith('assets/calc/')).length, 22 + 3 /* patch.html, its reader and its names */ + 1 /* the terms of the game */ + 2 /* supports.html and the support gems' words */ + pages.length + BUILDS.builds.length + 2 /* how.html and credits.html */, files.length + ' files');
});

test('unique items that share a name show their base after it on the home page; every other row stays as it is', () => {
  const all = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names.filter(n => n.kind === 'Unique item');
  const times = new Map();
  all.forEach(n => times.set(n.name, (times.get(n.name) || 0) + 1));
  const shared = all.filter(n => times.get(n.name) > 1);
  assert.ok(shared.length >= 3, 'the three Grand Spectrums share a name');
  for (const n of shared) assert.ok(new RegExp(`<li data-slug="${n.slug}"[^>]*><a href="name\\.html#${n.slug}">`).test(html['items.html']) && new RegExp(`name\\.html#${n.slug}">.*?<span>${n.name}<span class="nm-base">, ${n.sub}</span></span>`).test(html['items.html']), n.slug);
  assert.strictEqual((html['items.html'].match(/class="nm-base"/g) || []).length, shared.length, 'no other row carries a base');
});

test('home is browsed by tag: every tag the game gives a skill can be pressed, each count is right, and every name is listed once', () => {
  const pageOf = { 'all-skills': html['skills.html'], 'all-items': html['items.html'] };
  const un = s => s.replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const names = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'names.json'), 'utf8')).names;
  for (const [id, kind] of [['all-skills', 'Skill'], ['all-items', 'Unique item']]) {
    const page = pageOf[id], part = page.slice(page.indexOf(`id="${id}"`)).split('</section>')[0];
    const mine = names.filter(n => n.kind === kind);
    const rows = [...part.matchAll(/<li data-slug="([^"]+)"[^>]*data-tags="([^"]*)"/g)].map(m => ({ slug: m[1], tags: un(m[2]).split('|') }));
    assert.deepStrictEqual(rows.map(r => r.slug).sort(), mine.map(n => n.slug).sort(), `${id}: every name once`);
    const chips = new Map([...part.matchAll(/data-tag="([^"]+)"[^>]*>[^<]*<span class="tag-n">(\d+)/g)].map(m => [un(m[1]), +m[2]]));
    for (const [t, n] of chips) assert.strictEqual(rows.filter(r => r.tags.includes(t)).length, n, `${id}: ${t}`);
    for (const n of mine) for (const t of (kind === 'Skill' ? (n.sub || '').split(', ').filter(Boolean) : [n.slot])) assert.ok(chips.has(t), `${n.name}: ${t} can be pressed`);
  }
  assert.ok(!/class="az/.test(pageOf['all-skills'] + pageOf['all-items']), 'no list by letter is left');
});

// ---- the builds ----

const BS = require('../templates/buildscore'), PLAY = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'builds', 'play.json'), 'utf8'));
const STARTS = JSON.parse(fs.readFileSync(path.join(DATA, 'build-starts.json'), 'utf8')); // builds on a tree of their own, whose main skill has no page
const goOf = b => (html[`build-${b.slug}.html`].match(/class="glance-go"><a class="btn" href="index\.html#([a-z0-9-]+)~(?:65\.)?([\w-]+)"/)); // the page's one button: its skill, and its tree
const treeOf = (slug, s) => (s.t === 'none' ? [] : CALC[slug].sets[s.t].map(String).filter(i => !(s.c || []).map(String).includes(i))).concat(s.p.flatMap(p => p[1])); // a standard tree, less what was given back
const countedAll = b => { const R = JSON.parse(fs.readFileSync(path.join(DATA, 'ratings.json'), 'utf8')), x = R.builds[b.slug]; return !(x && x.no) && !(typeof x === 'string' && R.skills[x].floor); };
const buildR = b => BS.score(b.play, b.pct, b.sums !== false, BS.reach(b), countedAll(b));
test('the list of builds holds every build once, best tier first, with its dated source', () => {
  const text = html['builds.html'], list = text.slice(text.indexOf('id="tl-tiers"'), text.indexOf('id="tl-still"'));
  const named = t => [...t.matchAll(/<a class="tcard-main" href="build-([a-z0-9-]+)\.html"/g)].map(m => m[1]), order = named(list), still = named(text.slice(text.indexOf('id="tl-still"')));
  assert.deepStrictEqual(order.concat(still).sort(), BUILDS.builds.map(b => b.slug).sort()); assert.ok(order.length >= 10 && still.length);
  const at = order.map(s => BS.TIERS.findIndex(t => t[0] === buildR(BUILDS.builds.find(b => b.slug === s)).tier));
  assert.deepStrictEqual(at, [...at].sort((a, b) => a - b));
  assert.ok(html['credits.html'].includes(BUILDS.source.url) && text.includes(BUILDS.source.date));
  assert.ok(html['skills.html'].includes('href="builds.html"'), 'the home page leads to it');
});

test('a letter is earned: a tree to follow, and the damage counted or proof from players; the rest say what they lack, on the card and on their page', () => {
  const text = html['builds.html'], cut = text.indexOf('id="tl-still"'), card = s => (text.match(new RegExp(`href="build-${s}\\.html"[\\s\\S]*?</li>`)) || [''])[0], no = JSON.parse(fs.readFileSync(path.join(DATA, 'ratings.json'), 'utf8')).builds;
  for (const b of BUILDS.builds) {
    const page = html[`build-${b.slug}.html`], go = goOf(b), s = go && unzip(go[2]), earned = text.indexOf(`href="build-${b.slug}.html"`) < cut, r = buildR(b), figures = !!go && (go[1] !== 'own' || !!setupOfTest(b) && r.proven), counted = !(no[b.slug] || {}).no;
    assert.strictEqual(earned, figures && (counted || r.proven), b.slug); if (/counts one of the/.test(b.caution || '')) assert.ok(!counted, b.slug + ': its own page says only a part is counted, so ratings.json has to say so too'); assert.ok(card(b.slug).includes(`From level ${b.play.level}<`), b.slug);
    assert.strictEqual(/tcard-short/.test(card(b.slug)), !earned, b.slug); assert.strictEqual(/class="tier"/.test(page), earned, b.slug); assert.strictEqual(/class="glance-short"/.test(page), !earned, b.slug);
    assert.strictEqual((page.match(/class="glance-go"/g) || []).length, s ? 1 : 0, b.slug); if (!s) assert.ok(page.includes('No tree yet'), b.slug);
  }
});

test('the jewel in a finished tree is the one the calculator names, it earns its place, and a build\u2019s page says so', () => {
  const J = JSON.parse(fs.readFileSync(path.join(DATA, 'tree-jewels.json'), 'utf8')); let n = 0; assert.deepStrictEqual(Object.keys(J.skills), Object.keys(CALC).sort());
  for (const j of Object.values(J.skills).concat(Object.values(J.builds)).filter(Boolean)) { n++; assert.ok(j.d > j.was, j.slot); assert.strictEqual(j.take.length, j.give.length, j.slot); }
  assert.ok(n > 80); for (const [s, j] of Object.entries(J.builds)) { const go = goOf({ slug: s }), t = unzip(go[2]); assert.strictEqual(!!(t.i || {})[j ? j.slot : 'none'], !!j, s); }
  assert.ok(html['build-gas-arrow-infiltrator.html'].includes('Last, a jewel.'));
});

test('each build page names every part, prints the game\'s words for it, links worked skills and says what is missing', () => {
  for (const b of BUILDS.builds) {
    const text = html[`build-${b.slug}.html`], Y = b.play;
    const named = new Set([...b.parts, ...b.nodes, ...b.uniques].map(x => x.name).concat(Y.loop.on || [], Y.loop.pack, Y.loop.boss, Y.gems, Y.items, Y.gives || []));
    for (const n of named) {
      assert.ok(text.includes(P.esc(n)), `${b.slug}: ${n}`);
      for (const line of b.words[n].lines) assert.ok(text.includes(P.esc(line)), `${b.slug}: ${n}: ${line}`);
    }
    for (const x of b.parts) { const page = pages.find(p => p.kind === 'skill' && p.name === x.name); if (page) assert.ok(text.includes(`href="${page.slug}.html"`), `${b.slug} links ${x.name}`); }
    for (const x of b.parts.filter(q => q.from)) assert.ok(text.includes(P.esc(x.from.name)), `${b.slug}: ${x.name} is no gem, and the page says where it comes from`);
    assert.ok(b.missing.length && b.missing.every(m => text.includes(P.esc(m))), `${b.slug} says what is not worked out`);
    assert.ok(b.pct ? text.includes(BUILDS.source.date) : text.includes(P.esc(W.BUILDS.noShare)), `${b.slug} dates its share, or says it has none`);
  }
});

test('each build page opens with the star, the loop, and what it is good and bad at, before its skills', () => {
  for (const b of BUILDS.builds) {
    const text = html[`build-${b.slug}.html`], a = text.indexOf('id="glance"'), z = text.indexOf('id="build-skills"'), top = text.slice(a, z), Y = b.play;
    assert.ok(a > 0 && a < z, b.slug);
    for (const l of [Y.loop.pack, Y.loop.boss]) assert.ok((l.length >= 1 || Y.loop.on) && l.length <= 5, `${b.slug}: a loop is one to five presses`);
    for (const n of (Y.loop.on || []).concat(Y.loop.pack, Y.loop.boss, Y.best, Y.worst, Y.scales, Y.lives)) assert.ok(top.includes(P.esc(n)), `${b.slug}: ${n}`);
    // short phrases, no sentences
    for (const n of Y.best.concat(Y.worst, Y.scales, Y.lives)) assert.ok(n.split(' ').length <= 7 && !n.endsWith('.'), `${b.slug}: ${n}`);
    const words = top.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).length;
    assert.ok(words < 200, `${b.slug}: ${words} words before the skills`);
    assert.ok(!b.why && !text.includes('id="build-why"'), `${b.slug}: the long reading stays in the notes`);
  }
});
test('a build whose loop and gems came from a guide links it, and one without says the reading is ours', () => {
  for (const b of BUILDS.builds) {
    const text = html[`build-${b.slug}.html`];
    for (const u of b.play.guide) assert.ok(html['credits.html'].includes(`href="${P.esc(u)}"`), `${b.slug}: ${u}`); assert.ok(text.includes('href="credits.html#builds"'), b.slug);
    assert.ok(text.includes(P.esc(b.play.guide.length ? W.BUILDS.fromGuide : W.BUILDS.fromUs)), b.slug);
    assert.ok(!('check' in b.play), `${b.slug}: a guide's own ratings stay out of what the site ships`);
  }
  assert.ok(!fs.readFileSync(path.join(DATA, 'builds.json'), 'utf8').includes('"check"'));
});

test('builds: each figure on an ascendancy passive is the sums\u2019 own, and stands on the skill\u2019s finished steps', () => {
  let seen = 0;
  for (const b of BUILDS.builds) for (const n of b.nodes) for (const [skill, gain] of n.adds || []) {
    const page = pages.find(p => p.kind === 'skill' && p.name === skill);
    const d = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'ascendancy', page.slug + '.json'), 'utf8'));
    const rows = page.byLevel['65'].rows;
    assert.ok(Math.abs(d.plain / rows[rows.length - 1].dps - 1) < 0.01, `${b.slug}: ${skill} has changed since`);
    assert.strictEqual(d.ascendancy, b.asc);
    const more = path.join(DATA, 'sums', 'extras', page.slug + '.json');
    const e = fs.existsSync(more) && JSON.parse(fs.readFileSync(more, 'utf8'));
    const r = (e && e.rows.find(x => x.name === n.name)) || d.rows.find(x => x.name === n.name);
    if (e) assert.ok(Math.abs(e.plain / rows[rows.length - 1].dps - 1) < 0.01, `${b.slug}: ${skill} has changed since its extras were tried`);
    assert.strictEqual(gain, Math.round((r.dps / r.way - 1) * 100), `${b.slug}: ${n.name}`);
    if (r.with) assert.ok(html[`build-${b.slug}.html`].includes(P.esc(r.with.say)), `${n.name} says what it takes as true`);
    seen++;
  }
  assert.ok(seen >= 8, seen + ' figures'); // a build with sums of its own says what its passives do together, on its own tree
});

test('a unique item that gives a skill says so, and a low-level weapon with no gain says it was tried at level 65', () => {
  const look = JSON.parse(fs.readFileSync(path.join(DATA, 'uniques-tried.json'), 'utf8')).items;
  assert.deepEqual(look.mjolner.grants, ["Thundergod's Wrath"]);
  assert.ok(!look.bluetongue.grants, 'every sword gives Parry');
  assert.equal(look.trenchtimbre.early, 16);
  assert.ok(!look['akos-answer'].on.length && look['akos-answer'].low['41'].top.gain > 50, 'an item for the way up shows what it does there');
  assert.ok(look.benevolence.on.some(u => u.slug === 'engage'), 'one-handed swords are tried on sword skills');
  for (const [slug, t] of Object.entries(look)) assert.ok(!(t.early && t.on.length), slug);
});

test('skills that help: every worked skill was tried with them, the banner raises every attack and no spell, and each says its catch', () => {
  for (const p of pages.filter(p => p.kind === 'skill')) {
    const banner = p.helps.rows.find(r => r.name === 'War Banner');
    if (p.army) assert.ok(!banner, p.slug); // a sceptre’s player has no attacks to build its Glory with
    else if (p.use === 'attack') assert.ok(banner && banner.gain > (p.ready ? 20 : p.upFor ? 30 : 40), p.slug); else assert.ok(!banner, p.slug);
    for (const r of p.helps.rows) {
      assert.ok(r.gain >= 5 && r.text, `${p.slug}: ${r.name}`);
      assert.ok(!p.steps.some(s => s.name.includes(r.name)), `${p.slug}: ${r.name} is already a step`);
    }
    const look = JSON.parse(fs.readFileSync(path.join(DATA, 'uniques-tried.json'), 'utf8')).items;
    for (const r of p.helps.rows) assert.ok(look[r.name.toLowerCase().replace(/ /g, '-')].on.some(u => u.slug === p.slug && u.gain === r.gain), `${p.slug}: the lookup of ${r.name} disagrees`);
  }
});

test('a skill that spends charges says its damage lasts only as long as its strikes', () => {
  const burst = pages.filter(p => p.burst);
  assert.ok(burst.length, 'Eviscerate is one');
  for (const p of burst) {
    for (const L of Object.keys(p.byLevel)) for (const r of p.byLevel[L].rows) assert.ok(r.sum.links.some(l => l.key === 'strikes'), `${p.slug} ${L}: the strikes have a line in the sum`);
  }
  assert.ok(html['build-greatsword-master-at-arms.html'].includes('but only while its 9 strikes last'));
});

test('no page says "minutes seconds", counts down from -1, or shows a number that failed', () => {
  for (const [name, text] of Object.entries(html)) {
    const read = text.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, ' ');
    assert.ok(!/minutes seconds|from -1\b|\bNaN\b|\bundefined\b|\{[a-z]+[.}]/.test(read), name + ': ' + (read.match(/.{40}(minutes seconds|from -1\b|\bNaN\b|\bundefined\b|\{[a-z]+[.}]).{20}/) || [''])[0]);
  }
});

test('cards: no line of a skill\u2019s wording is the chopped end of a longer one', () => {
  const words = JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8'));
  const list = words.words || words;
  const names = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names;
  const skills = new Set(names.filter(n => n.kind === 'Skill').map(n => n.slug));
  assert.ok(skills.size > 50, 'the list of skills was found');
  const bad = Object.keys(list).filter(k => skills.has(k)).filter(k => JSON.stringify(list[k]).match(/"[a-z][^"]* [^"]*"(?!:)/));
  assert.deepStrictEqual(bad, []);
});

test('damage over time: its sums have no critical hits, chance to hit or cast time in them', () => {
  const over = pages.filter(p => p.overTime);
  assert.ok(over.length >= 2);
  for (const page of over) for (const { sum } of sumsIn(page, page.slug, []).filter(s => !/\.alive\b/.test(s.where)))
    assert.ok(!sum.links.some(l => ['crit', 'hitChance', 'time', 'hit'].includes(l.key)), page.slug);
});

test('Snipe: what its page says of Frozen enemies is what the sums say', () => {
  const last = id => { const r = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', id + '.json'), 'utf8')).levels['65'].rows; return r[r.length - 1].dps; };
  assert.ok(pages.find(p => p.slug === 'snipe').plays.note.includes('weaker, not stronger')); assert.ok(last('snipe-frozen') < last('snipe'));
});

test('the list of skills asks your class first, then what you hold, and the rest stands folded', () => {
  const text = html['skills.html'], O = JSON.parse(fs.readFileSync(path.join(DATA, 'others.json'), 'utf8')), all = Object.assign({}, O, CALC);
  const heads = [...text.matchAll(/<div class="tag-row"><span class="tag-label">([^<]+)</g)].map(m => m[1]); assert.deepStrictEqual(heads.slice(0, 2), ['Class', 'What you hold']);
  assert.ok(text.indexOf('<details class="tag-more">') < text.indexOf('>Damage</span>'), 'the other tags are folded away');
  const chips = [...text.matchAll(/data-tag="class ([^"]+)" data-one="class"[^>]*>[^<]*<span class="tag-n">(\d+)</g)].map(m => [m[1], +m[2]]); assert.strictEqual(chips.length, 10);
  chips.forEach(([c, n]) => assert.strictEqual(Object.values(all).filter(x => x.job.class === c).length, n, c)); assert.strictEqual(chips.reduce((a, c) => a + c[1], 0), Object.keys(all).length);
});
test('attributes: every skill page says what the weapon and gems ask for, and what is left for gear adds up', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'data', 'pages'))) {
    const page = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'pages', f), 'utf8'));
    if (page.kind !== 'skill') continue;
    const sums = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sums', f), 'utf8')).levels;
    for (const [lv, L] of Object.entries(sums)) {
      if (!page.levels.includes(+lv)) continue; // a level before the skill can be had is not on the page
      const a = L.asks;
      const have = { ...a.have, Str: a.have.Str - 5 * a.picks };
      const gaps = ['Str', 'Dex', 'Int'].map(k => Math.max(0, (a.need[k] || 0) - have[k]));
      let picks = gaps.reduce((n, g) => n + Math.floor(g / 5), 0);
      const rest = gaps.map(g => g % 5).sort((x, y) => y - x);
      let left = gaps.reduce((n, g) => n + g, 0);
      const full = Math.min(picks, a.picks);
      left -= 5 * full;
      for (let i = 0; i < a.picks - full && i < 3; i++) left -= rest[i];
      const line = JSON.stringify(page).match(new RegExp(`"The weapon and gems ask for","([^"]*)"`, 'g')) || [];
      const says = left ? new RegExp(`(only|bring) ${left} more\\.`) : /need none from gear/;
      assert.ok(gaps.every(g => !g) || line.some(t => says.test(t)), `${f} at ${lv}: ${left} left, ${line.join(' | ')}`);
    }
  }
});

test('builds: the second big sword and the warcry say what the sums say, and what they take as true', () => {
  const extra = (slug, id) => JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'extras', slug + '.json'), 'utf8')).rows.find(r => r.id === id);
  const gain = r => Math.round((r.dps / r.way - 1) * 100);
  const two = html['build-greatsword-master-at-arms.html'];
  const evis = extra('eviscerate', 'second-sword');
  assert.ok(two.includes(`${gain(evis)}% to Eviscerate`) && !/% to Engage/.test(two) && two.includes(`${evis.points} more points`));
  assert.ok(two.includes(`${evis.asks.need.Str} Strength and ${evis.asks.need.Dex} Dexterity`));
  assert.ok(two.includes('Triple Attribute requirements of Martial Weapons'), 'the passive opens in the game\u2019s own words');
  const titan = html['build-sunder-titan.html'];
  assert.ok(titan.includes(`${gain(extra('earthshatter', 'infernal-cry'))}% to Earthshatter`) && !/% to Sunder/.test(titan) && titan.includes('Brutality II'));
});

test('dagger skills: what a second dagger adds is what the sums say', () => {
  for (const slug of ['cobra-lash', 'viper-strike']) {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'extras', slug + '.json'), 'utf8'));
    const last = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', slug + '.json'), 'utf8')).levels['65'].rows.slice(-1)[0].dps;
    assert.ok(Math.abs(d.plain / last - 1) < 0.01, 'run run-extras.sh again: ' + slug);
    const r = d.rows.find(x => x.id === 'second-dagger'), g = pages.find(p => p.slug === slug).gear.find(x => x.slot === 'offhand');
    assert.ok(g.sub.includes(`${Math.round((r.dps / r.way - 1) * 100)}% more damage`), slug);
  }
});

test('skills that Poison: the hits and the Poison add up to the figure', () => {
  for (const slug of ['viper-strike', 'poisonburst-arrow']) {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', slug + '.json'), 'utf8'));
    for (const lv of Object.values(d.levels)) for (const r of lv.rows) {
      assert.ok(r.poison > 0 && r.hitDps > 0 && Math.abs(r.hitDps + r.poison - r.dps) < 0.01, slug);
      assert.ok(!/Low Tolerance/.test(r.name), 'it pays only on a target that is not Poisoned');
    }
  }
});

test('the dagger builds lead to the dagger attacks that are worked out', () => {
  for (const slug of ['dagger-chayula', 'dagger-assassin']) for (const to of ['viper-strike.html', 'cobra-lash.html']) assert.ok(html[`build-${slug}.html`].includes(`href="${to}"`), slug + ' to ' + to);
});

test('thrown and shot skills that lose damage with distance say to stand closer', () => {
  const dir = path.join(DATA, 'sums', 'extras');
  let n = 0;
  for (const f of fs.readdirSync(dir)) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const r = d.rows.find(x => x.id === 'six-metres');
    if (!r) continue;
    n++;
    assert.ok(r.dps < r.way && html[f.replace('.json', '.html')].includes('Stand closer first: it costs nothing.'), f);
  }
  assert.strictEqual(n, 19);
});

test('every worked skill shows each part of its own tooltip, and says which one the numbers count', () => {
  const all = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'tabs.json'), 'utf8'));
  assert.strictEqual(all.length, 104);
  for (const x of all) {
    const page = html[x.name.toLowerCase().replace(/'/g, '').replace(/ /g, '-') + '.html'];
    const own = page.slice(page.indexOf('class="parts"'));
    if (x.tabs.every(t => !t.lines.length)) { assert.ok(!page.includes('class="parts"'), x.name); continue; } // a Minion’s own tab holds no line of its own
    assert.strictEqual((own.match(/class="q part"/g) || []).length, x.tabs.filter(t => t.lines.length).length, x.name);
    assert.strictEqual((own.match(/class="part-counted"/g) || []).length, x.name === 'Poisonburst Arrow' ? 2 : 1, x.name);
    for (const t of x.tabs) for (const l of t.lines) assert.ok(own.includes(P.esc(l)), x.name + ': ' + l);
  }
});

test('every skill\u2019s card shows its tabs in the game\u2019s words, with nothing left half written', () => {
  const words = JSON.parse(fs.readFileSync(path.join(DATA, 'names-words.json'), 'utf8'));
  const own = new Map(['tabs.json', 'tabs-others.json'].flatMap(f => JSON.parse(fs.readFileSync(path.join(DATA, 'sums', f), 'utf8'))).map(x => [x.name, new Set(x.tabs.flatMap(t => t.lines))]));
  const cards = Object.values(words).filter(c => c.tabs);
  assert.ok(cards.length > 270, String(cards.length));
  for (const c of cards) for (const [label, lines] of c.tabs) {
    assert.ok(label && !/^Support\w+Player$/.test(label), c.name + ': ' + label);
    assert.ok(lines.length, c.name + ': ' + label);
    for (const l of lines) assert.ok(own.get(c.name).has(l) && !/[{}]|\w_\w/.test(l), c.name + ': ' + l);
  }
});

/* ---------- every point placed ---------- */

const TREES = path.join(DATA, 'sums', 'tree');
const treeNodes = new Map(JSON.parse(fs.readFileSync(path.join(DATA, 'tree.json'), 'utf8')).nodes.map(n => [n.id, n]));
const start = id => pages.find(p => p.slug === id).class;

test('full trees: every worked skill has one, it spends no more than its points, and every passive but the jewel\u2019s has a path', () => {
  const linked = (a, b) => treeNodes.get(a).l.includes(b) || treeNodes.get(b).l.includes(a);
  assert.strictEqual(fs.readdirSync(TREES).length, 104);
  for (const f of fs.readdirSync(TREES)) {
    const d = JSON.parse(fs.readFileSync(path.join(TREES, f), 'utf8'));
    const first = pages.find(p => p.slug === d.id).tree;
    assert.ok(first && start(d.id), d.id);
    for (const p of [...d.plans, d.plans[0].jewel].filter(Boolean)) {
      const all = p.order.flat();
      assert.ok(all.length <= d.budget && new Set(all).size === all.length, d.id);
      assert.deepStrictEqual([...all].sort((a, b) => a - b), [...p.path, ...p.ring].sort((a, b) => a - b), d.id);
      assert.ok(all.every(i => ['Normal', 'Notable', 'Socket'].includes(treeNodes.get(i).t)), `${d.id}: no keystones and no ascendancy`);
      assert.ok(p.by ? p.path.includes(p.by.socket) : p.ring.length === 0, `${d.id}: a ringed passive needs the jewel in its socket`);
      // take them in order: each passive with a path touches one already taken, or the class's start
      const have = new Set();
      for (const i of p.order.flat().filter(x => p.path.includes(x))) {
        const atStart = [...treeNodes.values()].some(n => n.t === 'ClassStart' && linked(i, n.id));
        assert.ok(atStart || [...have].some(h => linked(i, h)), `${d.id}: ${treeNodes.get(i).n} has no path to it when it is taken`);
        have.add(i);
      }
      const last = p.walk[p.walk.length - 1];
      assert.ok(Math.abs(last.d / p.figures.d - 1) < 1e-6 && last.points === all.length, `${d.id}: walking the tree ends on its figure`);
    }
  }
});

test('the third, fourth and fifth support say which orb opens their socket', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'content')).filter(f => f.endsWith('.json'))) {
    const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
    if (c.kind !== 'skill') continue;
    c.steps.filter(s => s.kind === 'support').forEach((s, i) => { if (i > 1) assert.ok(s.orb, `${f}: ${s.name} is support ${i + 1}`); });
  }
});

test('Gas Arrow: half its clouds are counted, on a line of its own, and nothing calls it a skill you can use alone', () => {
  const page = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'pages', 'gas-arrow.json'), 'utf8'));
  const text = fs.readFileSync(path.join(ROOT, 'docs', 'gas-arrow.html'), 'utf8');
  for (const lv of Object.values(page.byLevel)) for (const st of lv.rows) {
    const l = st.sum.links.find(x => x.key === 'other');
    assert.ok(l && l.shown === '0.50' && l.label === 'Clouds you set off', st.name);
  }
  assert.ok(!text.includes('The last figure is the gap'), 'the half is our count, not a gap');
  for (const b of ['pathfinder', 'infiltrator']) {
    const t = fs.readFileSync(path.join(ROOT, 'docs', `build-gas-arrow-${b}.html`), 'utf8');
    assert.ok(/counting every second cloud/.test(t) && !/2,018 damage a second at level 65, with this skill alone/.test(t), b);
  }
});

test('full trees: all the points do more than a few, and a jewel only where the two together come out ahead', () => {
  for (const page of pages.filter(p => p.kind === 'skill')) {
    const d = JSON.parse(fs.readFileSync(path.join(TREES, page.slug + '.json'), 'utf8'));
    const [hard] = d.plans, j = hard.jewel;
    assert.ok(hard.figures.d > d.page.figures.d, `${page.slug}: all the points do more than a few`);
    if (j) assert.ok(j.figures.d * j.alive > hard.figures.d * hard.alive * 1.02, page.slug);
  }
});

test('full trees: each file for the game\u2019s Build Planner holds the same passives as our tree, in the game\u2019s own layout', () => {
  const files = fs.readdirSync(path.join(DATA, 'planner'));
  for (const page of pages.filter(p => p.kind === 'skill')) for (const plan of page.full.plans) {
    assert.ok(files.includes(plan.file), plan.file);
    const b = JSON.parse(fs.readFileSync(path.join(DATA, 'planner', plan.file), 'utf8'));
    assert.deepStrictEqual(Object.keys(b), ['name', 'author', 'description', 'passives', 'skills']);
    assert.strictEqual(b.passives.length, plan.tree.steps[0].path.length, plan.file);
    assert.strictEqual(new Set(b.passives.map(x => x.id)).size, b.passives.length);
    for (const x of b.passives) assert.ok(/^[\w-]+$/.test(x.id) && x.level_interval[0] >= 1 && x.level_interval[0] <= 65 && x.level_interval[1] === 100, plan.file);
    assert.ok(b.skills.length && b.skills[0].id.startsWith('Metadata/Items/Gem'), plan.file);
    assert.ok(!/[{}<>]/.test(b.name + b.description + b.passives.map(x => x.additional_text || '').join('')), 'no stray marks the game would read as formatting');
    const picks = b.passives.filter(x => /^Allocate (Strength|Dexterity|Intelligence)/.test(x.additional_text || '')).length;
    assert.strictEqual(picks, plan.pick.reduce((s, [, k]) => s + k, 0), plan.file);
  }
  const own = Object.values(SETUP_PAGES).flatMap(s => s.full.plans);
  const classed = BUILDS.builds.filter(b => b.own);
  for (const b of classed) for (const plan of b.own.full.plans) {
    const t = html[`build-${b.slug}.html`], f = JSON.parse(fs.readFileSync(path.join(DATA, 'planner', plan.file), 'utf8'));
    assert.ok(t.includes(`href="planner/${plan.file}"`), plan.file);
    assert.strictEqual(f.passives.length, plan.tree.steps[0].path.length, plan.file);
    assert.ok(f.description.startsWith(b.cls + '. '), plan.file + ' is made for the class that plays it');
  }
  const linked = new Set(Object.values(html).flatMap(h => [...h.matchAll(/href="planner\/([^"]+)"/g)].map(m => m[1])));
  assert.deepStrictEqual(fs.readdirSync(path.join(OUT, 'planner')).sort(), [...linked].sort(), 'the site carries the files a page links to, and no other');
  assert.strictEqual(files.length, pages.filter(p => p.full).reduce((s, p) => s + p.full.plans.length, 0) + own.length + classed.reduce((s, b) => s + b.own.full.plans.length, 0), 'no file is left over');

});

test('builds: the ascendancy passives on the full tree are the sums\u2019 own figures, for no more than 8 points', () => {
  const builds = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'builds.json'), 'utf8')).builds;
  let seen = 0;
  for (const b of builds) for (const x of b.onTree) {
    seen++;
    const html = fs.readFileSync(path.join(ROOT, 'docs', `build-${b.slug}.html`), 'utf8');
    assert.ok(x.points > 0 && x.points <= 8, x.name);
    if (x.hit) { assert.strictEqual(x.with, x.d); assert.ok(html.includes(`${x.name} does ${Math.round(x.d).toLocaleString('en-US')} damage a second, with or without`), x.name); continue; } // passives whose worth is no damage
    const mixed = b.onTree.some(y => y.with < y.d) && b.onTree.some(y => y.with >= y.d);
    if (mixed) assert.ok(html.includes(`${x.name} ${x.with < x.d ? 'down' : 'up'} from`), x.name + ': says which way it goes');
    else assert.strictEqual(x.with < x.d, html.includes('on the full tree, they cost damage'), x.name + ': a loss is called one');
    assert.ok(html.replace(/ (up|down) from/g, ' from').includes(`${x.name} from ${Math.round(x.d).toLocaleString('en-US')} to ${Math.round(x.with).toLocaleString('en-US')}`), x.name);
  }
  assert.ok(seen >= 12, `${seen} seen`);
});

test('a skill that brings Minions counts them: one of them times how many the Spirit pays for', () => {
  const army = pages.filter(p => p.army);
  assert.ok(army.length >= 2);
  for (const p of army) {
    for (const L of Object.keys(p.byLevel)) p.byLevel[L].rows.forEach((r, i) => {
      assert.strictEqual(r.army.n, Math.floor((r.army.spirit + 0.5) / r.army.cost), `${p.slug} ${L} ${i}: as many as the Spirit pays for`);
      assert.ok(Math.abs(r.army.n * r.army.each - r.sum.result) <= Math.max(r.army.n, r.sum.result * 0.005), `${p.slug} ${L} ${i}`);
      assert.strictEqual(r.sum.links[r.sum.links.length - 1].key, 'army');
    });
  }
});

test('a support that adds far more than its line says gives the reason: the boss\u2019s Armour', () => {
  for (const p of pages.filter(p => p.kind === 'skill' && !p.army)) {
    const rows = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', p.slug + '.json'), 'utf8')).levels['65'].rows;
    rows.forEach((r, i) => {
      if (!i || !/Attunement/.test(r.name) || r.dps / rows[i - 1].dps < 1.3) return;
      const k = p.steps.findIndex(x => x.name === r.name);
      assert.ok(/Armour/.test(p.byLevel['65'].rows[k].why), `${p.slug}: ${r.name}`);
    });
  }
});

/* ---------- the star, the tiers and the gear lines ---------- */

const RATE = require('../static/rate');
const W = require('../templates/words');
const RATINGS = JSON.parse(fs.readFileSync(path.join(DATA, 'ratings.json'), 'utf8'));
const WEAR = JSON.parse(fs.readFileSync(path.join(DATA, 'wear.json'), 'utf8'));
const rated = Object.entries(RATINGS.skills).filter(([, e]) => !e.skip).map(([slug, e]) => [slug, e, RATE.rate(e)]);

test('skills: five scores from 0 to 10, no tier, and one that is only easy and safe never comes first', () => {
  assert.ok(rated.length > 60);
  for (const [slug, , r] of rated) {
    const s = Object.values(r.scores), three = ['map', 'boss', 'alive'].map(k => r.scores[k]);
    assert.ok(s.length === 5 && s.every(v => v >= 0 && v <= 10), slug);
    assert.ok(!('tier' in r) && !html[slug + '.html'].includes('tier-link') && !/class="tier"/.test(html[slug + '.html']), `${slug}: a skill has no tier`);
    assert.ok(Math.abs(r.fight - (three.reduce((a, b) => a + b, 0) + Math.min(...three)) / 4) < 0.006, slug);
  }
});
test('builds: the scores are counted from the signs, and only mapping, bossing and survival make a tier', () => {
  const S = JSON.parse(JSON.stringify(PLAY.builds['greatsword-master-at-arms']));
  const flip = o => BS.score(Object.assign({}, S, o), 23);
  assert.strictEqual(flip({ cost: [] }).tier, flip({}).tier, 'the price never moves a tier');
  assert.strictEqual(flip({ swaps: 3 }).tier, flip({}).tier, 'nor do extra buttons');
  // S needs proof: enough players, and as many of them at level 97 as in other builds
  assert.strictEqual(flip({}).tier, 'S');
  assert.strictEqual(BS.score(S, 0.5).tier, 'A'); assert.strictEqual(BS.score(S, null).tier, 'A');
  // a crowd on the build itself is proof, a crowd on its ascendancy alone is not, and few players never lower one
  const none = Object.assign({}, S, { ladder: null }); assert.strictEqual(BS.score(none, 23, false).proven, false); assert.ok(BS.score(none, 5, false, 3).proven); assert.strictEqual(BS.score(none, 5, false, 3).tier, 'A', 'S asks for more than a crowd'); assert.strictEqual(BS.score(S, 0.5, true, 0.1).tier, BS.score(S, 0.5).tier);
  assert.strictEqual(BS.reach({ pct: 5, play: { main: 'X' }, parts: [{ name: 'X', share: 60 }] }), 3); assert.strictEqual(BS.reach({ pct: 5, play: { main: 'X', unsure: true }, parts: [{ name: 'X', share: 60 }] }), null);
  assert.strictEqual(BS.score(S, 0.5, false).tier, 'B', 'no figure and too few players'); assert.strictEqual(BS.score(S, 23, false).tier, 'S', 'players prove it');
  assert.strictEqual(flip({ ladder: Object.assign({}, S.ladder, { top: 'weak' }) }).tier, 'B');
  // an A needs something beside our own reading: players, the ladder, or a sum that holds it all
  assert.strictEqual(BS.score(none, 0.5, true, null, false).tier, 'B'); assert.strictEqual(BS.score(none, 0.5, true, null, true).tier, 'A'); assert.strictEqual(BS.score(S, 0.5, true, null, false).tier, 'A', 'the ladder speaks for it'); assert.strictEqual(BS.score(none, 5, true, 3, false).tier, 'A', 'its players do');
  assert.strictEqual(buildR(BUILDS.builds.find(b => b.slug === 'arc-chronomancer')).tier, 'B');
  for (const b of BUILDS.builds) assert.strictEqual(html[`build-${b.slug}.html`].includes(`<dt>${W.BUILDS.damage}</dt><dd>${P.esc(W.BUILDS.noFigure)}`), b.sums === false && !buildR(b).proven, `${b.slug}: only a build with no figure at all says so`);
  assert.strictEqual(flip({ ladder: { top: 'weak', hard: 'usual', solo: 'usual' } }).tier, 'A', 'Hardcore speaks for it');
  for (const b of BUILDS.builds) {
    const r = buildR(b), three = ['map', 'boss', 'alive'].map(k => r.scores[k]), avg = three.reduce((a, v) => a + v, 0) / 3, low = Math.min(...three);
    assert.ok(BS.AXES.every(k => r.scores[k] >= 0 && r.scores[k] <= 10), b.slug);
    for (const k of ['map', 'boss', 'alive', 'cost']) for (const x of b.play[k]) assert.ok(x in BS.SIGNS[k], `${b.slug}: ${x}`);
    const meets = BS.TIERS.filter(t => avg >= t[1] - 1e-9 && low >= t[2] && (!/^S/.test(t[0]) || r.climbs) && (!(r.doubt || !r.proven && (b.sums === false || !countedAll(b) && !b.play.ladder)) || !/^[SA]/.test(t[0]))).map(t => t[0]);
    assert.strictEqual(r.tier, meets[0], b.slug);
    assert.ok(html[`build-${b.slug}.html`].includes(P.esc(W.BUILDS.starAlt(b.name, /class="glance-short"/.test(html[`build-${b.slug}.html`]) ? '' : r.tier, BS.AXES.map(k => [W.BUILDS.axes[k], r.scores[k]])))), `${b.slug}: the star`);
  }
});

test('tiers: standing still costs mapping and moving and never bossing; more damage never lowers a score', () => {
  for (const [slug, e] of rated) for (const p of e.plans) {
    const a = RATE.one(e, p), free = RATE.one(Object.assign({}, e, { moving: 100 }), p), more = RATE.one(e, Object.assign({}, p, { d: p.d * 1.5 })), tough = RATE.one(e, Object.assign({}, p, { alive: p.alive * 1.5 }));
    assert.strictEqual(free.scores.boss, a.scores.boss, slug);
    assert.ok(free.scores.map >= a.scores.map && free.scores.move >= a.scores.move, slug);
    for (const k of RATE.AXES) assert.ok(more.scores[k] >= a.scores[k] && tough.scores[k] >= a.scores[k], `${slug}: ${k}`);
  }
});

test('skills: every score rests on the skill\u2019s own full tree, and one with no scores says why', () => {
  for (const [slug, e] of Object.entries(RATINGS.skills)) {
    const tree = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'tree', slug + '.json'), 'utf8'));
    e.plans.forEach((p, i) => { assert.ok(Math.abs(p.d - tree.plans[i].figures.d) < 0.06, slug); assert.strictEqual(p.alive, Math.round(tree.plans[i].alive), slug); });
    const page = html[slug + '.html'];
    if (e.skip) { assert.ok(page.includes(P.esc(e.skip)), slug); continue; }
    const r = RATE.rate(e);
    assert.ok(page.includes(`Mapping ${r.scores.map}, Bossing ${r.scores.boss}, Survival ${r.scores.alive}, Moving ${r.scores.move}, Ease ${r.scores.ease}.`), `${slug}: the star`);
  }
});

test('tiers: a skill that can reach every enemy in a pack never maps worse than one that cannot, and moving follows the skill', () => {
  for (const [slug, e] of rated) {
    const p = e.plans[0], a = RATE.one(e, p);
    assert.ok(RATE.one(Object.assign({}, e, { reach: 6 }), p).scores.map >= a.scores.map, slug);
    assert.ok(a.scores.move >= 3, `${slug}: rooted scores 3, not less`);
    if (e.carries) assert.ok(a.scores.move >= RATE.CARRY[e.carries], slug);
    if (a.dry) assert.ok(p.dry < 60, `${slug}: called dry at ${p.dry} seconds`);
  }
});

test('tiers: Mana for damage over time is paid when it runs out, not on every cast you could make', () => {
  let n = 0;
  for (const slug of Object.keys(RATINGS.skills)) {
    const sums = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', slug + '.json'), 'utf8')).levels['65'].rows, row = sums[sums.length - 1];
    if (!row.dot || !row.duration) continue;
    n++;
    for (const plan of JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'tree', slug + '.json'), 'utf8')).plans) {
      const f = plan.figures, use = f.cost * Math.min(f.speed, 1 / row.duration) - f.regen, dry = use > 0 ? f.mana / use : 9999;
      assert.ok(Math.abs(plan.dry - dry) <= 0.01 * dry + 0.1, `${slug}: ${plan.dry} against ${dry}`);
    }
  }
  assert.ok(n >= 3);
});

test('tiers: a skill below A that is strong at one thing says so in the list and on its page', () => {
  const say = { boss: 'Good for bosses', map: 'Good for maps' };
  let n = 0;
  for (const [slug, , r] of rated) for (const g of r.good) { n++; assert.ok(html[slug + '.html'].includes(say[g]), slug); assert.ok(new RegExp(`<li data-slug="${slug}"(?:(?!</li>).)*${say[g]}`).test(html['skills.html']), slug); }
  assert.ok(n > 0 && html['skills.html'].includes(say.boss) && html['skills.html'].includes(say.map));
  for (const [slug, , r] of rated) if (['S+', 'S', 'A'].includes(r.tier)) assert.strictEqual(r.good.length, 0, slug);
});

test('gear: no line that only comes from the Genesis Tree', () => {
  // the calculator lists these for every ring and belt, but they only come on ones grown on that tree
  const ring = /Level of all|Critical|increased Spell Damage$|Energy Shield Recharge/, belt = /taken from Mana before Life|maximum Energy Shield$/;
  for (const [slug, w] of Object.entries(WEAR.skills)) for (const [slot, only] of [['ring1', ring], ['belt', belt]]) for (const l of w[slot].top.concat(w[slot].rest || [])) assert.ok(!only.test(l[0][0]), `${slug}: ${slot} ${l[0][0]}`);
});


test('gear: the lines on each piece are the measured ones, best first, and fit on one item', () => {
  for (const p of pages.filter(q => q.kind === 'skill')) {
    const w = WEAR.skills[p.slug], sums = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'wear', p.slug + '.json'), 'utf8'));
    assert.ok(w && (w.weapon || p.slug === 'shield-wall' && w.offhand) && w.boots && w.ring1, p.slug);
    const from = Object.values(sums.pieces).flatMap(x => x.lines);
    for (const [slot, x] of Object.entries(w)) {
      const kinds = x.top.map(l => from.find(f => f.t.join() === l[0].join()));
      assert.ok(kinds.every(Boolean), `${p.slug}: ${slot}`);
      for (const [k, most] of [['Prefix', 3], ['Suffix', slot === 'weapon' || slot === 'offhand' ? 3 : 1]]) assert.ok(kinds.filter(f => f.kind === k).length <= most, `${p.slug}: ${slot} asks for more than ${most} ${k}es`);
      const dmg = x.top.filter(l => l[1] > 0).map(l => l[1]);
      assert.deepStrictEqual(dmg, dmg.slice().sort((a, b) => b - a), `${p.slug}: ${slot}`);
      assert.ok(x.top.every(l => l[1] > 0 || l[2] > 0 || l[3]), `${p.slug}: ${slot} shows a line worth nothing`);
    }
  }
});

test('gear: a build whose tree is drawn also says what to wear for it, line by line', () => {
  let n = 0;
  for (const b of BUILDS.builds) {
    const page = html[`build-${b.slug}.html`], first = pages.find(p => p.kind === 'skill' && b.parts.some(x => x.name === p.name) && page.includes(`What to wear for ${p.name}`));
    assert.strictEqual(page.includes('id="full"'), page.includes('id="build-wear"') || page.includes('wear-panel'), b.slug);
    if (!first) continue;
    n++;
    assert.ok(page.includes(P.esc((b.own ? WEAR.builds[b.slug] : WEAR.skills[first.slug]).belt.top[0][0][0])), b.slug);
  }
  assert.ok(n > 2, `${n} builds`);
});

test('gear: at the ranked level each search asks for the lines on the page, by the trade site\u2019s own numbers', () => {
  const zlib = require('zlib');
  let n = 0;
  for (const p of pages.filter(q => q.kind === 'skill')) for (const slot of ['helmet', 'gloves', 'boots', 'belt', 'amulet', 'ring1']) {
    const s = WEAR.skills[p.slug][slot].search, t = p.byLevel['65'].gearTrade[slot], g = p.gear.find(x => x.slot === slot);
    if (!t || g.gain || g.card || /^Find/.test(t.label)) continue;
    const q = JSON.parse(zlib.gunzipSync(Buffer.from(t.url.split('/').pop(), 'base64url')));
    if (!s[1].length) { assert.ok(q.stats[0].filters.some(f => f.id === 'pseudo.pseudo_total_life'), p.slug); continue; }
    assert.deepStrictEqual(q.stats[0].filters.map(f => f.id), s[0].map(x => x[0]), `${p.slug}: ${slot}`);
    assert.deepStrictEqual(q.stats[1].filters.map(f => f.id), s[1].map(x => x[0]), `${p.slug}: ${slot}`);
    assert.ok(q.stats[1].value.min >= 1 && q.stats[1].value.min <= s[1].length && q.stats[2].filters.length === 3, `${p.slug}: ${slot}`);
    n++;
  }
  assert.ok(n > 400, `${n} searches`);
});

test('no page shows a broken character code to its reader', () => {
  for (const [f, t] of Object.entries(html)) assert.ok(!/&amp;(#\d|amp;|quot;|lt;|gt;)|isnsee|(^|[^&])#39;/.test(t), f);
});

/* ---------- the Minions a player sets up ---------- */
const SETUPS = JSON.parse(fs.readFileSync(path.join(DATA, 'setups.json'), 'utf8'));
const MIN = require('../templates/minions');

test('Minions you set up: every choice is the skill\u2019s own sum times the tree and the game\u2019s bonus, and none is ranked that we cannot score', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'loadouts.json'), 'utf8')), trees = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'setup-trees.json'), 'utf8'));
  for (const who of ['squire', 'magus']) {
    const t = trees[who], b = SETUPS.bonus[who];
    assert.ok(SETUPS[who].length >= 8, who);
    for (const x of SETUPS[who]) {
      const f = raw[who][x.slug], base = Math.max(f.with.d * (1 + b), f.less.d * (1 + 2 * b)) * t.inc * t.plans[0].d / t.before;
      assert.ok(Math.abs(base / x.rated.plans[0].d - 1) < 0.001, `${who} ${x.slug}`);
      assert.ok(x.supports.length <= SETUPS.sockets - 1 && x.supports.length >= 1, `${who} ${x.slug}`);
      assert.ok(html[x.slug + '.html'], x.slug);
      assert.strictEqual(!!x.unsure, RATINGS.skills[x.slug].needs.length > 0, `${x.slug}: a skill you must hold or charge gets no tier here`);
    }
    // supports the game keeps for skills "you use yourself", or bars from Minions, never help a skill a Minion uses
    for (const x of SETUPS[who]) for (const s of ['Acrimony', 'Considered Casting', 'Deliberation', 'Aftershock I', 'Aftershock II']) assert.ok(!x.supports.includes(s), `${who} ${x.slug}: ${s}`);
    const ranked = MIN.ranked(SETUPS[who]);
    assert.ok(ranked.length && ranked.every((a, i) => !i || ranked[i - 1].r.fight >= a.r.fight), `${who}: best first`);
  }
});

test('Minions you set up: a Spectre is listed only with a place to find it and a pace that is known', () => {
  const S = SETUPS.spectres, page = html['spectres.html'];
  for (const x of S.top) assert.ok(x.where.length && x.count === Math.floor(S.spirit / x.spirit) && x.d > 0, x.name);
  assert.deepStrictEqual(S.top.map(x => x.d), S.top.map(x => x.d).sort((a, b) => b - a));
  for (const x of S.unsure) assert.ok(!page.includes(`<span>${P.esc(x.name)}</span><span class="give-sub">`) || S.top.some(y => y.name === x.name), x.name);
  for (const f of ['squire.html', 'demon-magus.html']) assert.ok(html[f].includes('An estimate, not a sum') && html[f].includes(P.esc(W.MINIONS.sureHead)), f);
});

test('Spectres guides name: twenty, each one monster of Path of Building\u2019s, found by name, with who names it; a number only where it is in the list above, and that list\u2019s own number', () => {
  const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'spectres-named.json'), 'utf8')), S = SETUPS.spectres, L = S.named.list, page = html['spectres.html'], raw = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'spectres.json'), 'utf8'));
  assert.strictEqual(C.named.length, 20); assert.deepStrictEqual(L.map(x => x.name), C.named.map(x => x.name)); assert.strictEqual(new Set(L.map(x => x.slug)).size, 20);
  const names = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names, rowOf = x => (new RegExp(`<li[^>]*id="sp-${x.slug}"[\\s\\S]*?</li>`).exec(page) || [''])[0].replace(/<[^>]+>/g, ' ');
  const shown = [...(/<section class="panel" id="spectres"[\s\S]*?<\/section>/.exec(page)[0]).matchAll(/<li class="give give-plain"><span class="give-t"><span>([^<]+)</g)].map(m => m[1].replace(/&#39;/g, "'"));
  assert.strictEqual(shown.length, 16, 'the list above prints sixteen');
  for (const x of L) {
    const c = C.named.find(n => n.name === x.name), row = rowOf(x); assert.ok(row, x.name + ' has its row');
    assert.ok(x.count >= 1 && x.count === Math.floor(S.spirit / x.spirit), x.name + ': as many as the Spirit pays for'); assert.ok(row.includes(`${x.count} fit in ${S.spirit} Spirit, at ${x.spirit} each.`));
    assert.ok(c.for10.length + c.older.length >= 1, x.name + ' is named by someone'); for (const g of c.for10) { assert.match(g.url, /^https:\/\/(maxroll\.gg|www\.poe-vault\.com)\//, 'only a guide with an author is linked'); assert.ok(page.includes(`href="${g.url}"`)); }
    const n = names.find(n => n.kind === 'Spectre' && n.name === x.name); assert.ok(n && n.to === `spectres.html#sp-${x.slug}` && !n.worked, x.name + ' is found by name');
    // a number only for one of the sixteen printed above, and the number is its place as printed there
    const at = shown.indexOf(x.name) + 1, said = /In our list above: number (\d+) of 16\./.exec(row);
    if (x.state === 'top') { assert.ok(at && said && +said[1] === at, `${x.name}: says ${said && said[1]}, stands ${at}`); assert.ok(S.top.some(t => t.name === x.name && t.spirit === x.spirit), x.name + ': the one in the list above is this monster, at this Spirit'); }
    else { assert.ok(!said && !/number \d+/.test(row), x.name + ' is given no number'); assert.ok(!raw.top.some(t => t.name === x.name && t.spirit === x.spirit), x.name); }
    if (x.state === 'plain') { assert.deepStrictEqual(x.skills, []); assert.ok(row.includes('holds only its plain attack')); } if (x.state === 'low') assert.ok(x.skills.length);
    assert.strictEqual(row.includes('flags it as a recommended Spectre'), x.pob === true, x.name); assert.ok(!('pob' in c), 'the mark is read from Path of Building, never typed');
  }
  assert.ok(L.find(x => x.name === 'Vaal Guard').pob && L.find(x => x.name === 'Bladelash Transcendent').pob && !L.find(x => x.name === 'Plague Harvester').pob);
  assert.deepStrictEqual(L.filter(x => x.for10.length).map(x => x.name), ['Vaal Guard', 'Bladelash Transcendent', 'Plague Harvester', 'Chaos Zealot']); assert.deepStrictEqual(L.slice(0, 4).map(x => x.for10.length > 0), [true, true, true, true]);
  assert.ok(!/aoeah|mmoexp|ssegold|u4gm|odealo|currency seller/i.test(page + JSON.stringify(S.named)), 'a currency seller is never named or linked'); assert.strictEqual(names.filter(n => n.kind === 'Spectre').length, 20);
  assert.ok(page.includes('The Spectres guides name')); for (const n of C.notHeld) { assert.ok(page.includes(n.name)); assert.ok(!L.some(x => x.name === n.name)); }
  const app = fs.readFileSync(path.join(OUT, 'assets/app.js'), 'utf8'); assert.ok(app.includes("if (n && n.to) { window.location.replace(n.to); return; }")); assert.ok(app.includes("n.to ? n.to : 'name.html#'"));
  // a gem with a page of ours about it (Bind Spectre) is not called unworked, and nobody is asked to request it
  assert.ok(app.includes('what.hidden = step || !!n.see;') && app.includes('if (ask && (step || n.see)) ask.hidden = true;') && app.includes('say.hidden = step || !!n.see;'));
  // "How we work it out" counts names that have wording: the twenty monsters are not among them
  const how = html['how.html'].replace(/<[^>]+>/g, ' '), told = +(/can be searched here: ([\d,]+) names/.exec(how) || [])[1].replace(/,/g, ''); assert.strictEqual(told, names.length - 20); assert.ok(how.includes('Four gems the game has') && how.includes('Bind Spectre'));
});

test('search: the squire, the Demon Magus and Spectres are found, and lead to their place', () => {
  for (const p of P.PLACES) assert.ok(html[p.href], p.name);
});

test('a page speaks of the skill you opened: none of the three Minions is named on another\u2019s page, and no page points at another one\u2019s making', () => {
  const words = { 'squire.html': /squire/i, 'demon-magus.html': /demon magus/i, 'spectres.html': /spectre/i }, text = f => (/<main[\s\S]*<\/main>/.exec(html[f]) || [html[f]])[0].replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  for (const f of Object.keys(words)) for (const g of Object.keys(words)) assert.strictEqual(words[g].test(text(f)), f === g, `${g} on ${f}`);
  // the way back to the lists belongs to a wrong address, not to a name we know
  assert.ok(/<p id="np-all">/.test(html['name.html']) && fs.readFileSync(path.join(OUT, 'assets/app.js'), 'utf8').includes("$('#np-all').hidden = !!n;"));
  for (const f of Object.keys(html)) { const name = f.replace('.html', ''); if (!RATINGS.skills[name]) continue; assert.ok(!/page was gone over|squire|demon magus|spectre/i.test(text(f)), f); }
});

test('the squire page says what squire players run: where each share comes from, the game\u2019s own wording, our sums for Strength, and links the calculator opens at the same figure', async () => {
  const data = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', f), 'utf8')), PLAYED = data('squire-played.json'), KITS = data('sums/squire-kits.json'), MORE = data('others.json'), U = data('unique-items.json'), K = W.MINIONS.kit, h = html['squire.html'];
  for (const p of PLAYED.parts) assert.ok(h.includes(`<dt>${P.esc(K.parts[p.k])}</dt>`), p.k);
  for (const w of PLAYED.why) for (const l of w.lines) assert.ok(h.includes(`<q>${P.esc(l)}</q>`), l);
  assert.ok(h.includes('href="credits.html#squire"')); for (const s of PLAYED.sources.concat(PLAYED.shares)) assert.ok(html['credits.html'].includes(`href="${P.esc(s.url)}"`), s.url);
  for (const t of [K.how, K.left, K.one, K.twice, K.pillar, K.armour, K.self, K.blank, K.calcNote, K.older, K.olderWear, K.pickStr, K.own(14, 84, 250), K.ours(P.num(PLAYED.shares.count), PLAYED.shares.site, PLAYED.shares.read)]) assert.ok(h.includes(P.esc(t)), t);
  // the wording we quote is the item's own, as Path of Building's data has it
  for (const [n, l] of [['Crown of Eyes', 'Increases and Reductions to Spell damage also apply to Attacks'], ['Pillar of the Caged God', '10% increased Weapon Damage per 10 Strength'], ["Brutus' Lead Sprinkler", '5 to 10 Added Attack Fire Damage per 25 Strength'], ['Irongrasp', 'Iron Will']]) {
    assert.ok(U.find(u => u.n === n).raw.split('\n').includes(l), n); assert.ok(PLAYED.why.some(w => w.lines.includes(l) || w.from.includes(l)), l);
  }
  // one table, a row for each Strength, and no figure where the stand-in already has more Strength than the row
  assert.strictEqual((h.match(/<table class="kit-table">/g) || []).length, 1); assert.ok(h.includes('<div class="kit-wrap" tabindex="0" role="region"')); const tbl = /<table class="kit-table">[\s\S]*?<\/table>/.exec(h)[0]; assert.strictEqual((tbl.match(/<tr><th scope="row">/g) || []).length, KITS.strength.length); assert.ok(/<tr><th scope="row">100<\/th><td><\/td>/.test(tbl), 'a row below the stand-in\u2019s own Strength stays empty');
  // the cells are the sums: each one is the kit's figure over the rare weapon's, and the sentence about the maces says where they cross
  { const L = KITS.levels['65'], cell = (i, c, s) => `<td${L[i][c].by[s] >= L[i].rare.d ? ' class="kit-up"' : ''}>${L[i][c].by[s] == null ? '' : P.esc(K.pct(P.num(Math.round(100 * L[i][c].by[s] / L[i].rare.d))))}</td>`;
    for (const s of KITS.strength) assert.ok(tbl.includes(`<tr><th scope="row">${P.num(s)}</th>` + [['whirling-assault', 'wear'], ['sunder', 'wear'], ['sunder', 'both'], ['sunder', 'two']].map(([i, c]) => cell(i, c, s)).join('') + '</tr>'), 'row ' + s);
    const S2 = L.sunder, first = f => KITS.strength.find(s => f(s)), n = v => (v ? P.num(v) : v); assert.ok(S2.onewear, 'one mace with the two pieces is counted');
    assert.ok(h.includes(P.esc(K.pass(n(first(s => S2.both.by[s] != null && S2.both.by[s] > S2.wear.by[s])), n(first(s => S2.two.by[s] != null && S2.two.by[s] >= S2.rare.d)), n(first(s => S2.onewear.by[s] != null && S2.onewear.by[s] > S2.wear.by[s]) || 0)))), 'where the maces pass the rare one'); }
  // wording we have on disk elsewhere is the same there, under its own name
  { const read = (...f) => fs.readFileSync(path.join(__dirname, '..', '..', ...f), 'utf8'), from = n => PLAYED.why.find(w => w.from.startsWith(n)).lines;
    for (const l of from('Sturdy Ally')) assert.ok(read('data', 'setup-pages.json').includes(l), l); for (const l of from('Iron Will')) assert.ok(read('content', 'terms.json').includes(l), l);
    for (const l of from('Holyflame Link')) assert.ok(read('data', 'pages', 'the-hallowed-monarch.json').includes(l), l); assert.ok(U.find(u => u.n === 'Irongrasp').raw.split('\n').includes('+100 to Strength')); }
  for (const i of ['whirling-assault', 'tempest-bell', 'sunder']) for (const lv of ['52', '65']) { const k = KITS.levels[lv][i]; assert.ok(k.rare.d > 0 && k.wear.by['600'] > k.wear.by['300'] && k.both.by['1200'] > k.both.by['600'], i + lv); }
  // each link opens the squire's things, and the engine in the page gives the figure the table rests on
  const links = [...h.matchAll(/index\.html#([a-z-]+)~65\.([\w-]+)/g)]; assert.deepStrictEqual(links.map(l => l[1]), ['whirling-assault', 'sunder']);
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) });
  for (const [, slug, code] of links) {
    const s = JSON.parse(require('zlib').inflateSync(Buffer.from(code, 'base64url'))), x = CALC[slug] || MORE[slug], k = KITS.levels['65'][slug][s.i['Weapon 2'] ? 'both' : 'wear']; assert.strictEqual(s.q, 1); assert.strictEqual(!!s.i['Weapon 2'], slug === 'sunder'); assert.ok(!s.l.some(l => /more Damage/.test(l)) && s.i.Helmet.includes('Crown of Eyes') && s.i['Body Armour'].includes('Irongrasp'));
    e.job(x.job, 65); const r = e.ask({ cmd: 'change', set: [], supports: s.g, items: s.i, mods: s.l, extra: { gem: null, add: [], off: [] } }).now;
    assert.ok(Math.abs(r.str - 600) < 1 && Math.abs(r.d / k.by['600'] - 1) < 1e-3, `${slug}: ${r.d} for ${k.by['600']} at ${r.str} Strength`);
  }
  const src = fs.readFileSync(path.join(OUT, 'assets', 'calc', 'calc.js'), 'utf8'); assert.ok(src.includes('b.squire ? C.squire') && src.includes('q: b.squire ? 1 : undefined') && src.includes('hit: true, squire: b.squire') && src.includes('b.squire ? { skip: C.squireTier') && src.includes('!need.length || !!b.squire') && src.split('if (b.squire').length === 2 && src.includes('if ((b.squire || b.free) && !bad) b.start = b.now')); assert.ok(fs.readFileSync(path.join(OUT, 'assets', 'calc', 'todo.js'), 'utf8').includes('!b.zero || !!b.squire'));
  // the older tree and gear say they came before the Strength reading, and nothing on the page still says a pick doesn't matter
  assert.ok(!h.includes(P.esc(K.pickWas) + '<') && h.indexOf(P.esc(K.older)) > h.indexOf('id="full"') && h.indexOf(P.esc(K.olderWear)) > h.indexOf('id="wear"'));
  // the other skills are listed by name, since each figure is against the skill itself and no ranking
  const rest = [...h.matchAll(/<ul class="kit-rest">([\s\S]*?)<\/ul>/g)][0][1].replace(/<[^>]+>/g, '').split('%.').filter(Boolean).map(x => x.split(':')[0]); assert.ok(rest.length > 10); assert.deepStrictEqual(rest, rest.slice().sort((a, b) => a.localeCompare(b)));
  // the same share of Knights with a sceptre and a shield on the build page as here
  assert.ok(!html['build-squire-knight.html'].includes('on 56% of'));
  // the calculator shows the squire's Strength as one box, and its words are on the page
  const setup = fs.readFileSync(path.join(OUT, 'assets', 'calc', 'setup.js'), 'utf8'); assert.ok(src.includes('str: /^\\+(\\d+) to Strength$/') && setup.includes('C.theirStr') && W.CALC.theirStr && W.CALC.words.str);
  // the build's page carries what people run, and points at the sums
  const b = html['build-squire-knight.html']; assert.ok(b.includes('id="played"') && b.includes('squire.html#strength') && !b.includes('id="strength"'));
});

test('the squire and the demon: each has a tree and gear of its own, on its page and on its build, and only as many times as with none, never as damage', () => {
  const F = { squire: ['squire.html', 'build-squire-knight.html'], magus: ['demon-magus.html', 'build-demon-magus-infernalist.html'] };
  for (const [who, s] of Object.entries(SETUP_PAGES)) {
    const base = s.full.base, hard = s.full.plans.find(p => p.key === 'hard');
    for (const f of F[who]) {
      // an item's own wording, on its card, may speak of levels: that is the game's line and no claim of ours
      const t = html[f], main = /<main[\s\S]*<\/main>/.exec(t)[0].split('<div class="cards"')[0].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
      assert.strictEqual((t.match(/id="full"/g) || []).length, 1, f);
      for (const p of s.full.plans) { assert.ok(t.includes(`href="planner/${p.file}"`), p.file); assert.ok(!main.includes(P.num(p.d)), `${f}: the stand-in\u2019s damage is not theirs`); }
      assert.ok(main.includes(`\u00d7${+(hard.d / base.d).toFixed(1)}`), f);
      assert.ok(!/Charged Slash hits|Level of all|Added \w+ Damage/i.test(main), f);
      // on a build page, a slot where the build wears a unique names it and has no search for a rare
      const kb = BUILDS.builds.find(x => f === `build-${x.slug}.html`), SL = { Helmet: 'helmet', 'Body Armour': 'body', Gloves: 'gloves', Boots: 'boots', Belt: 'belt', Amulet: 'amulet', 'Ring 1': 'ring1' };
      const worn = new Set(kb ? (kb.kit.wear || []).map(w => SL[w.slot]) : []);
      for (const slot of Object.keys(s.wear)) if (s.trade[slot] && !worn.has(slot)) assert.ok(t.includes(P.esc(s.trade[slot].url)), `${f} ${slot}`);
    }
    for (const p of s.full.plans) {
      const b = JSON.parse(fs.readFileSync(path.join(DATA, 'planner', p.file), 'utf8'));
      assert.strictEqual(b.passives.length, p.tree.steps[0].path.length, p.file); assert.match(b.description, /standing in/);
    }
  }
});

test('builds: the tree and the gear on a build are for the skill it is rated on', () => {
  assert.ok(/What to wear for Essence Drain/.test(html['build-essence-drain-lich.html']) && !/What to wear for Contagion/.test(html['build-essence-drain-lich.html']));
  for (const f of Object.keys(html)) assert.ok(f === '404.html' || !html[f].replace(/<script[\s\S]*?<\/script>/g, '').includes('There is no page at this address'), f);
});

/* ---------- the calculator ---------- */
const CALC = JSON.parse(fs.readFileSync(path.join(DATA, 'calc.json'), 'utf8'));

test('calculator: every worked skill is on it, and starts with the scores its own page shows', () => {
  const page = html['index.html'];
  assert.deepStrictEqual(Object.keys(CALC).sort(), Object.keys(RATINGS.skills).sort());
  for (const [i, x] of Object.entries(CALC)) {
    assert.ok(page.includes(`href="index.html#${i}"`), i);
    const e = RATINGS.skills[i], tree = JSON.parse(fs.readFileSync(path.join(DATA, 'sums', 'tree', i + '.json'), 'utf8'));
    for (const k of Object.keys(x.rate)) assert.deepStrictEqual(x.rate[k], e[k], `${i} ${k}: run tools/calc/skills.py again`);
    if (e.skip) continue;
    const key = require('../static/rate').rate(e).key, m = html[i + '.html'].match(new RegExp(`index\\.html#${i}(?:~65\\.([\\w-]+))?"`)); assert.ok(m, i); // the link opens the tree that was rated
    assert.strictEqual(m[1] ? JSON.parse(require('zlib').inflateSync(Buffer.from(m[1], 'base64url'))).t : 'hard', key, i);
    tree.plans.forEach((p, n) => {
      const a = RATE.one(x.rate, RATE.plan(x, p.figures)), b = RATE.one(e, e.plans[n]);
      assert.strictEqual(a.tier, b.tier, i);
      for (const k of RATE.AXES) assert.ok(Math.abs(a.scores[k] - b.scores[k]) <= 0.15, `${i} ${k}`);
    });
  }
});

test('calculator: nothing pasted into it is read as page code, and nothing leaves the browser', () => {
  for (const f of files.filter(x => /^assets\/calc\/(calc|ordinary|sum|setup|also|every|todo|gear|uniques|anoint|nothing|best|runes|ahead|map|passives|search|star-draw|rate)\.js$|^assets\/calc\/(worker|engine)\.mjs$/.test(x))) {
    const t = fs.readFileSync(path.join(OUT, f), 'utf8').replace("'http://www.w3.org/2000/svg'", ''); // the name of a kind of drawing, not a place
    assert.ok(!/https?:\/\/|XMLHttpRequest|sendBeacon|WebSocket|document\.write|insertAdjacentHTML/.test(t), f);
    assert.ok(!/innerHTML/.test(t), f);
    // the page and its worker may ask for files: only the calculator's own
    for (const m of t.matchAll(/(?:\bfetch|(?<!\.)\bget)\(([^)]*)/g)) assert.ok(/^'(assets\/calc\/|engine\.bin|lua\.wasm)|^url(, say)?$|^m\.id$|^'content-length'$/.test(m[1]), `${f} asks for ${m[1]}`);
  }
  assert.match(fs.readFileSync(path.join(OUT, 'assets/calc/LICENCES.txt'), 'utf8'), /Copyright \(c\) 2016 David Gowor[\s\S]*Lua\.org[\s\S]*Xavier Wang/);
});

test('calculator: the packed engine gives the site\u2019s own figures, takes changes, and gives them back', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) });
  const near = (a, b, why) => assert.ok(Math.abs(a / b - 1) < 0.002, `${why}: ${a} for ${b}`);
  for (const i of ['sunder', 'ice-shot', 'skeletal-sniper', 'essence-drain']) {
    const x = CALC[i], set = x.sets.hard; e.job(x.job, 65);
    if (x.far) e.ask({ cmd: 'distance', tenths: 61 });
    near(e.ask({ cmd: 'eval', sets: [set] })[0].d, x.check[0], i);
    const supports = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), mods = x.job.levels['65'].mods.concat('+135% to all Elemental Resistances');
    const life = e.ask({ cmd: 'change', supports, mods: mods.concat('+100 to maximum Life', 'no such line'), set });
    assert.deepStrictEqual(life.lines.slice(-2), [true, false], i);
    const back = e.ask({ cmd: 'change', supports, mods, set }).now;
    near(back.d, x.check[0], i + ' back'); assert.ok(life.now.life > back.life + 90, i);
    const ring = e.ask({ cmd: 'change', items: { any: 'Item Class: Rings\nRarity: Rare\nGrim Loop\nRuby Ring\n--------\n+60 to maximum Life' }, set });
    assert.strictEqual(ring.items['Ring 1'], 'Grim Loop, Ruby Ring'); assert.ok(ring.now.life > back.life + 50);
    assert.strictEqual(e.ask({ cmd: 'change', items: { any: 'hello' }, set }).bad, 'unread');
    for (const lv of [41, 52, 65]) { // its page's own steps, at each level the page has
      e.job(x.job, lv); const page = pages.find(p => p.slug === i).byLevel[lv].rows; near(e.ask({ cmd: 'eval', sets: [x.sets.steps] })[0].d, x.early[lv], `${i} at ${lv}`);
      assert.ok(Math.abs(page[page.length - 1].dps - x.early[lv]) <= 0.06 * 1 + x.early[lv] * 0.001, `${i} at ${lv}: ${page[page.length - 1].dps} on its page`);
    }
  }
});

test('calculator: what the page asks of the passive tree holds for every kind of start', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) });
  for (const i of ['sunder', 'arc']) {
    e.job(CALC[i].job, 65); const nodes = new Map(e.ask({ cmd: 'tree' }).nodes.map(n => [n.id, n])), first = [...nodes.values()].filter(n => n.start);
    assert.strictEqual(first.length, 1, i);
    const set = CALC[i].sets.hard, has = new Set(set.map(x => +String(x).split(':')[0])), next = [...has].flatMap(k => nodes.get(k).l).find(k => nodes.has(k) && !has.has(k) && nodes.get(k).t === 'Normal' && !nodes.get(k).attr);
    assert.strictEqual(has.size, 88); assert.ok(next, i);
    const r = e.ask({ cmd: 'eval', sets: [set, set.concat(next)] }); assert.ok(r[0].d > 0 && r[1].d > 0 && !r[1].err, i);
  }
});

test('calculator: a pasted piece counts once, brings nothing of the piece before it, and leaves nothing behind', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) });
  const piece = (name, base, ...l) => `Rarity: Rare\n${name}\n${base}\n--------\n${l.join('\n')}`;
  const open = i => { const x = CALC[i], L = x.job.levels['65']; e.job(x.job, 65); const put = items => e.ask({ cmd: 'change', items, set: x.sets.hard }); return { put, own: Object.assign({}, L.start, L.items)['Weapon 1'], first: put({}).now }; };
  const same = (a, b, why) => { for (const k of ['d', 'life', 'es', 'ehp', 'mana']) assert.ok(Math.abs(a[k] - b[k]) <= 1e-6 * (Math.abs(b[k]) + 1), `${why}: ${k} ${a[k]} for ${b[k]}`); };
  const m = open('skeletal-storm-mage'); // its own sceptre again is no second sceptre
  same(m.put({ any: m.own }).now, m.first, 'the same sceptre'); m.put({ any: 'Rarity: Normal\nRattling Sceptre' }); same(m.put({ 'Weapon 1': m.own }).now, m.first, 'sceptre back');
  const s = open('sunder');
  const a = s.put({ any: piece('A', 'Iron Ring', '+50 to maximum Life') }), b = s.put({ any: piece('B', 'Iron Ring', '+20 to maximum Life') });
  assert.deepStrictEqual([Object.keys(a.items)[0], Object.keys(b.items)[0]], ['Ring 1', 'Ring 2']);
  s.put({ 'Ring 1': '' }); same(s.put({ 'Ring 2': '' }).now, s.first, 'rings off');
  s.put({ any: piece('Rune', 'Giant Maul', 'Sockets: S', 'Rune: Iron Rune', '{rune}40% increased Physical Damage') }); same(s.put({ 'Weapon 1': s.own }).now, s.first, 'a rune stays with its maul');
  const wall = piece('Wall', 'Splintered Tower Shield', '+70 to maximum Life');
  assert.strictEqual(s.put({ any: wall }).bad, 'hands'); s.put({ any: piece('Club', 'Wooden Club', '10% increased Physical Damage') }); assert.strictEqual(s.put({ any: wall }).items['Weapon 2'], 'Wall, Splintered Tower Shield');
  const big = s.put({ 'Weapon 1': s.own }); assert.deepStrictEqual(big.cleared, ['Weapon 2']); same(big.now, s.first, 'both hands');
  assert.strictEqual(s.put({ any: piece('J', 'Ruby', '10% increased Fire Damage') }).bad, 'slot'); // a jewel needs a socket named
});

test('calculator: a whole character from a Path of Building code comes to the figures it was saved with', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) });
  const xml = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), near = (a, b, why) => assert.ok(Math.abs(a - b) <= 1e-6 * b, `${why}: ${a} for ${b}`); // a made-up Titan, saved by Path of Building
  const o = e.job({ xml }, '00').own, none = { supports: o.gems, mods: [], set: o.ids };
  assert.deepStrictEqual([o.class, o.asc, o.level, o.ids.length, o.gems.length], ['Warrior', 'Titan', 72, 97, 5]);
  const first = e.ask({ cmd: 'eval', sets: [o.ids] })[0]; near(first.d, 30639.933675724, 'damage'); near(first.life, 1510, 'Life');
  assert.ok(e.ask({ cmd: 'eval', sets: [[]] })[0].d < first.d / 5, 'its own passives come off'); near(e.ask({ cmd: 'change', ...none }).now.d, first.d, 'its own gems again');
  assert.ok(e.ask({ cmd: 'change', ...none, supports: o.gems.slice(1) }).now.d < first.d); near(e.ask({ cmd: 'change', ...none }).now.d, first.d, 'the gem back');
  e.ask({ cmd: 'change', items: { 'Ring 1': 'Rarity: Rare\nFoe Turn\nRuby Ring\n--------\n+80 to maximum Life\n24% increased Spell Damage' }, set: o.ids });
  const mine = e.ask({ cmd: 'mine', set: o.ids }), line = t => mine.lines.find(l => l.slot === 'Ring 1' && l.line.includes(t)).without; near(line('Spell Damage').d, mine.base.d, 'a line that does nothing'); assert.ok(line('maximum Life').life < mine.base.life);
  near(e.ask({ cmd: 'change', items: { 'Ring 1': o.items['Ring 1'].raw }, set: o.ids }).now.life, first.life, 'its own ring back');
  assert.ok(e.ask({ cmd: 'main', g: o.main, k: o.part }).now.d === e.ask({ cmd: 'eval', sets: [o.ids] })[0].d);
  assert.throws(() => e.job({ xml: xml.replace('treeVersion="1_0"', 'treeVersion="0_4"') }, '00'), /OLDTREE/); near(e.ask({ cmd: 'eval', sets: [o.ids] })[0].d, first.d, 'an old tree is refused before anything is lost');
  const x = CALC.sunder; e.job(x.job, 65); assert.ok(Math.abs(e.ask({ cmd: 'eval', sets: [x.sets.hard] })[0].d - x.check[0]) < 0.1, 'a worked skill after it');
});

test('calculator: a build copied for Path of Building loads again as the same build, and nothing moves here', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) });
  for (const [i, k] of [['sunder', 'hard'], ['comet', 'tough'], ['skeletal-sniper', 'hard']]) {
    const x = CALC[i], q = { cmd: 'eval', sets: [x.sets[k]] }; e.job(x.job, 65); const was = e.ask(q)[0], xml = e.ask({ cmd: 'save', set: x.sets[k] }).xml;
    assert.deepStrictEqual(e.ask(q)[0], was, i);
    const o = e.job({ xml }, '00').own, now = e.ask({ cmd: 'eval', sets: [o.ids] })[0]; assert.strictEqual(o.ids.length, 88);
    for (const f of x.rate.kind === 'army' ? ['life', 'ehp'] : ['d', 'life', 'ehp']) assert.ok(Math.abs(now[f] / was[f] - 1) < 1e-6, `${i}: ${f} ${now[f]} for ${was[f]}`); // an army is counted together here, one by one in Path of Building
  }
});

test('calculator: skills the full tree throws or shoots stand where their own page puts them for its steps', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), js = fs.readFileSync(at('calc.js'), 'utf8');
  const [, far, near] = /FAR = (\d+), NEAR = (\d+)/.exec(js).map(Number), x = CALC['ice-shot']; e.job(x.job, 65);
  const d = (tenths, k) => { e.ask({ cmd: 'distance', tenths }); return e.ask({ cmd: 'eval', sets: [x.sets[k]] })[0].d; };
  assert.ok(Math.abs(d(near, 'steps') / x.early['65'] - 1) < 1e-3); assert.ok(Math.abs(d(far, 'hard') - x.check[0]) < 0.1); assert.ok(Math.abs(d(near, 'steps') / x.early['65'] - 1) < 1e-3);
});

test('calculator: every build page opens its skill with the ascendancy on, at the figure the page gives', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), builds = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'builds.json'), 'utf8')).builds; let n = 0;
  for (const b of builds) {
    const links = [...fs.readFileSync(path.join(OUT, `build-${b.slug}.html`), 'utf8').replace(/<p class="glance-go">.*?<\/p>/, '').matchAll(/index\.html#([a-z-]+)~65\.([\w-]+)/g)].filter(l => JSON.parse(require('zlib').inflateSync(Buffer.from(l[2], 'base64url'))).a); assert.strictEqual(links.length, b.onTree.filter(o => !o.own).length, b.slug); // a figure in the build's own gear has no page of the Calculator to open
    for (const [, slug, code] of links) {
      const s = JSON.parse(require('zlib').inflateSync(Buffer.from(code, 'base64url'))), x = CALC[slug], y = b.onTree.find(o => o.slug === slug), set = x.sets[s.t]; e.job(x.job, 65); if (x.far) e.ask({ cmd: 'distance', tenths: 61 });
      const bare = e.ask({ cmd: 'eval', sets: [set] })[0].d; e.ask({ cmd: 'ascend', name: s.a[0], take: s.a.slice(1), set }); const r = e.ask({ cmd: 'change', supports: s.g, mods: s.l, set }).now.d; n++;
      assert.ok(Math.abs(r / y.with - 1) < 1e-6 && Math.abs(bare / y.d - 1) < 1e-6, `${b.slug} ${slug}: ${r} for ${y.with}`);
      const none = e.ask({ cmd: 'ascend', name: 'None', take: [], set }); assert.ok(Math.abs(none.now.d / bare - 1) < 1e-9, `${slug}: something of the ascendancy stayed`);
    }
  }
  assert.ok(n >= 6, String(n));
  const x = CALC.sunder; e.job(x.job, 65); const set = x.sets.hard, all = e.ask({ cmd: 'ascend', name: 'Titan', take: [], set }), names = e.ask({ cmd: 'ascendancy' }).nodes.map(k => k.n); assert.ok(names.includes('Hulking Form') && all.spent === 0);
  assert.ok(e.ask({ cmd: 'ascend', name: 'Lich', take: [], set }).error); assert.ok(e.ask({ cmd: 'ascend', name: 'Titan', take: ['1'], set }).error); assert.strictEqual(e.ask({ cmd: 'ascend', name: 'Titan', take: [], set }).now.d, all.now.d);
});

test('calculator: a code that could not be read leaves the next one alone, and lines are called idle only when all can go together', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), xml = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8');
  assert.throws(() => e.job({ xml: xml.slice(0, xml.indexOf('</Items>')) }, '00')); const all = e.job({ xml }, '00').own.ids; const was = e.ask({ cmd: 'eval', sets: [all] })[0]; assert.ok(Math.abs(was.d - 30639.933675724) < 0.01);
  const ring = n => `Rarity: Rare\nFoe ${n}\nIron Ring\n--------\n+200% to Fire Resistance\n12% increased Cast Speed`; e.ask({ cmd: 'change', items: { 'Ring 1': ring('One'), 'Ring 2': ring('Two') }, set: all });
  const base = e.ask({ cmd: 'eval', sets: [all] })[0], lines = e.ask({ cmd: 'mine', set: all }).lines.filter(l => l.slot.startsWith('Ring')), alone = lines.filter(l => l.without.mh.every((v, i) => Math.abs(v / base.mh[i] - 1) < 0.001) && Math.abs(l.without.d / base.d - 1) < 0.001);
  assert.strictEqual(alone.length, 4); const idle = e.ask({ cmd: 'idle', set: all, lines: alone.map(l => ({ slot: l.slot, i: l.i })) }).idle; assert.strictEqual(idle.length, 3); // one of the two Resistance lines has to stay
  assert.deepStrictEqual(e.ask({ cmd: 'eval', sets: [all] })[0], base);
});

test('calculator: trying ascendancy passives leaves a loaded character as it was, and its own can come off', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs'))), near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${a} for ${b}`);
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), x = CALC['ice-shot'], set = x.sets.hard, b = BUILDS.builds.find(k => k.slug === 'ice-shot-deadeye').onTree.find(o => o.slug === 'ice-shot');
  e.job(x.job, 65); e.ask({ cmd: 'distance', tenths: 61 }); const bare = e.ask({ cmd: 'eval', sets: [set] })[0].d; assert.ok(!e.ask({ cmd: 'ascendancy' }).names.includes('Abyssal Lich'));
  const winds = e.ask({ cmd: 'ascend', name: 'Deadeye', take: [String(b.ids[1])], set, way: true }), other = e.ask({ cmd: 'ascend', name: 'Deadeye', take: [String(b.ids[0])], set, way: true });
  [winds, other].forEach(r => { assert.ok(r.way.d >= bare * 0.999 && r.way.d <= r.now.d * 1.001); }); assert.ok(Math.max(winds.now.d / winds.way.d, other.now.d / other.way.d) > 1.1, 'what counts on Tailwind is told apart from the way to it');
  const full = e.ask({ cmd: 'ascend', name: 'Deadeye', take: b.ids.map(String), set }), xml = e.ask({ cmd: 'save', set }).xml; assert.ok(full.on.length > b.ids.length, 'the choice met on the way is named'); // Far Shot
  const all = e.job({ xml }, '00').own.ids; const was = e.ask({ cmd: 'eval', sets: [all] })[0], own = e.ask({ cmd: 'mineasc' }); near(was.d, full.now.d); assert.ok(!own.fixed && own.on.length === full.on.length, JSON.stringify(own));
  e.ask({ cmd: 'ascendancy' }).nodes.filter(n => !n.on).forEach(n => (n.o ? n.o.map((_, i) => n.id + ':' + (i + 1)) : [String(n.id)]).forEach(t => e.ask({ cmd: 'ascend', take: own.on.concat(t), set: all, way: true })));
  near(e.ask({ cmd: 'ascend', take: own.on, set: all }).now.d, was.d); near(e.ask({ cmd: 'change', mods: ['+1 to Strength'], set: all }).now.d, was.d); near(e.ask({ cmd: 'ascend', take: [], set: all }).now.d, bare); near(e.ask({ cmd: 'ascend', take: own.on, set: all }).now.d, was.d);
});

test('calculator: a piece put on again and again leaves one copy in the build, and short Resistances are named', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), x = CALC.sunder, set = x.sets.hard;
  e.job(x.job, 65); const items = () => e.ask({ cmd: 'save', set }).xml.match(/<Item /g).length, belt = 'Rarity: RARE\nTest\nHeavy Belt\nItem Level: 60\nImplicits: 0\n+140 to maximum Life';
  e.ask({ cmd: 'change', items: { Belt: belt }, set }); const once = items(), d = e.ask({ cmd: 'eval', sets: [set] })[0]; for (let i = 0; i < 3; i++) e.ask({ cmd: 'change', items: { Belt: belt }, set });
  assert.strictEqual(items(), once); assert.deepStrictEqual(e.ask({ cmd: 'eval', sets: [set] })[0], d);
  const short = e.ask({ cmd: 'change', mods: [], set }).now.miss, full = e.ask({ cmd: 'change', mods: ['+135% to all Elemental Resistances'], set }).now.miss;
  for (const k of ['Fire', 'Cold', 'Lightning']) { assert.ok(short[k] > 0, k); assert.strictEqual(full[k], 0, k); }
});

test('calculator: another weapon never changes which skill of a loaded character is counted, and a piece taken off leaves the build', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs'))), near = (a, b, why) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${why}: ${a} for ${b}`);
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), xml = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), rare = (base, line) => `Rarity: RARE\nTest\n${base}\nItem Level: 60\nImplicits: 0\n${line}`;
  let all = []; const load = x => { const o = e.job({ xml: x }, '00').own; all = o.ids; return o; }, main = s => e.ask({ cmd: 'main', g: s.g, k: s.k, p: s.p }).now.d, same = (a, b) => a.name === b.name && a.label === b.label, count = () => e.ask({ cmd: 'save', set: all }).xml.match(/<Item /g).length;
  const skills = load(xml).skills, club = rare('Wooden Club', '90% increased Physical Damage'); let tried = 0;
  for (const s of skills) {
    const o = load(xml), was = main(s), before = count(), off = { 'Weapon 1': o.items['Weapon 1'].raw, 'Weapon 2': o.items['Weapon 2'] ? o.items['Weapon 2'].raw : '' }, r = e.ask({ cmd: 'change', items: { any: club }, set: all });
    if (!r.now.err) { const code = e.ask({ cmd: 'save', set: all }).xml, got = r.now.d, again = load(code).skills.find(x => same(x, s)); near(got, main(again), s.name + ' with the club'); load(xml); main(s); e.ask({ cmd: 'change', items: { any: club }, set: all }); tried++; }
    near(e.ask({ cmd: 'change', items: off, set: all }).now.d, was, s.name + ' with its own weapon back'); near(main(s), was, s.name + ' chosen again'); assert.strictEqual(count(), before);
  }
  assert.ok(tried > 0);
  const x = CALC.sunder, set = x.sets.hard; e.job(x.job, 65); const first = count(); if (!e.ask({ cmd: 'eval', sets: [set] })[0].err) { e.ask({ cmd: 'change', items: { Belt: rare('Heavy Belt', '+140 to maximum Life') }, set }); assert.strictEqual(count(), first + 1); e.ask({ cmd: 'change', items: { Belt: '' }, set }); assert.strictEqual(count(), first); }
});

test('calculator: a loaded character keeps both weapon sets, what is set up on a skill a piece grants, and its own lines beside yours', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs'))), near = (a, b, why) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${why}: ${a} for ${b}`);
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), base = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), gems = o => (Array.isArray(o.gems) ? o.gems : []);
  let all = []; const load = xml => { const o = e.job({ xml }, '00').own; all = o.ids; return o; }, main = s => e.ask({ cmd: 'main', g: s.g, k: s.k, p: s.p }), put = (items, more) => e.ask(Object.assign({ cmd: 'change', items, set: all }, more)), save = () => e.ask({ cmd: 'save', set: all }).xml;
  const rare = (name, b, ...l) => `Rarity: RARE\n${name}\n${b}\nItem Level: 60\nImplicits: 0\n${l.join('\n')}`, worn = o => Object.fromEntries(['Weapon 1', 'Weapon 2', 'Helmet', 'Body Armour', 'Gloves', 'Boots', 'Amulet', 'Ring 1', 'Ring 2', 'Belt'].map(k => [k, o.items[k] ? o.items[k].raw : '']));
  const slots = x => { const id = /<Items[^>]*activeItemSet="(\d+)"/.exec(x)[1], set = x.split(`<ItemSet`).slice(1).find(p => p.includes(` id="${id}"`)); return (set.match(/<Slot\b[^>]*>/g) || []).filter(s => /Weapon/.test(s) && !/itemId="0"/.test(s)).map(s => /name="([^"]*)"/.exec(s)[1] + /itemId="(\d+)"/.exec(s)[1]).sort().join(); };
  // a second mace in the other set: a weapon the skill can't use is refused, and what was there comes back
  const other = '<Item id="77">\nRarity: RARE\nOther Mace\nWooden Club\nItem Level: 60\nImplicits: 0\n90% increased Physical Damage\n</Item>\n', two = base.replace('<ItemSet', other + '<ItemSet').replace(/(<Slot\b[^>]*name="Weapon 1 Swap"[^>]*itemId=")0"|(<Slot\b[^>]*itemId=")0("[^>]*name="Weapon 1 Swap")/, (m, a, b, c) => (a ? a + '77"' : b + '77' + c)); assert.ok(/77"[^>]*name="Weapon 1 Swap"|name="Weapon 1 Swap"[^>]*77"/.test(two), 'the made-up character has a second mace');
  let o = load(two); const s = o.skills.find(x => x.name === 'Sunder'), was = main(s), before = slots(save()); assert.ok(/Weapon 1 Swap77/.test(before));
  const wand = put({ any: rare('Try', 'Withered Wand', '50% increased Spell Damage') }); assert.strictEqual(wand.now.err, 'gone'); near(put(worn(was), { supports: gems(was), mods: [] }).now.d, was.now.d, 'the first mace back'); assert.strictEqual(slots(save()), before);
  // lines of its own, and yours beside them
  o = load(base); main(s); const life = put({}, { mods: ['+500 to maximum Life'] }).now.life; assert.ok(life > o.level && life > was.now.life + 499); const again = load(save()); near(main(again.skills.find(x => x.name === 'Sunder')).now.life, life, 'the copy counts the line');
  assert.ok(put({}, { mods: ['+700 to maximum Life'] }).now.life > life + 699, 'a second line on top of it'); near(put({}, { mods: [] }).now.life, life, 'and off again');
  // a wand that grants a skill, with a support set up on it
  o = load(base); const g = put({ any: rare('Giver', 'Withered Wand', 'Grants Skill: Level 10 Fireball') }); const f = load(save()); const fb = f.skills.find(x => x.name === 'Fireball'); assert.ok(g && fb, 'the wand grants it'); main(fb); put({}, { supports: ['Elemental Penetration'] });
  o = load(save()); const fs2 = o.skills.find(x => x.name === 'Fireball'), first = main(fs2); assert.deepStrictEqual(gems(first), ['Elemental Penetration']);
  put({ any: rare('A', 'Wooden Club', '10% increased Attack Speed') }); put({ any: rare('B', 'Crude Bow', '10% increased Attack Speed') }); near(put(worn(first)).now.d, first.now.d, 'the same wand back'); assert.deepStrictEqual(gems(main(fs2)), ['Elemental Penetration']);
  assert.ok(!put({ any: rare('Other Giver', 'Withered Wand', 'Grants Skill: Level 10 Fireball') }).now.err, 'another piece that grants it');
});

test('calculator: the picture of the tree has every line of it, and one passive alone is worth the same tried alone or among others', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }), x = CALC['ice-shot'], set = x.sets.hard, has = new Set(set.map(i => +String(i).split(':')[0]));
  e.job(x.job, 65); const nodes = new Map(e.ask({ cmd: 'tree' }).nodes.map(n => [n.id, n])), lines = new Set(); let bent = 0;
  nodes.forEach(n => { assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y), n.n); (Array.isArray(n.e) ? n.e : []).forEach(([to, bend]) => { lines.add(`${n.id},${to}`); const o = nodes.get(to); if (bend && o) { bent++; } }); });
  assert.ok(bent > 1000); nodes.forEach(n => { if (n.t !== 'ClassStart' && !n.asc) n.l.forEach(k => { const o = nodes.get(k); if (o && o.t !== 'ClassStart') assert.ok(lines.has(`${n.id},${k}`) || lines.has(`${k},${n.id}`), `${n.n} to ${o.n}`); }); });
  const some = [...nodes.values()].filter(n => n.t === 'Notable' && !has.has(n.id) && !n.lock).slice(0, 12).map(n => n.id), r = e.ask({ cmd: 'near', set, add: some, drop: set.slice(0, 5) }), one = e.ask({ cmd: 'eval', sets: some.map(i => set.concat(i)).concat(set.slice(0, 5).map(i => set.filter(k => k !== i))) });
  r.add.concat(r.drop).forEach((f, i) => assert.ok(Math.abs(f.d - one[i].d) < 1e-6 * one[i].d, String(i)));
});

test('calculator: the search for a better tree keeps to its points and to paths, keeps what is locked, and finds the best small tree', () => {
  const { search } = require('../static/calc/search'), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(7);
  const whole = (next, first, set) => { const seen = new Set(first.flatMap((f, i) => (f && set[i] ? [i] : []))), ring = [...seen]; while (ring.length) next[ring.pop()].forEach(j => { if (set[j] && !seen.has(j)) { seen.add(j); ring.push(j); } }); return seen.size === set.reduce((a, b) => a + b, 0); };
  const ROUNDS = 200; for (let t = 0; t < 40; t++) { // small trees, where every set can be tried
    const n = 11, next = Array.from({ length: n }, () => []), first = Array.from({ length: n }, (_, i) => (i < 2 ? 1 : 0)), w = Float64Array.from({ length: n }, () => rnd() * 0.1 - 0.02), link = (a, b) => { if (a !== b && !next[a].includes(b)) { next[a].push(b); next[b].push(a); } };
    for (let i = 2; i < n; i++) link(i, Math.floor(rnd() * i)); link(3, 9); link(5, 10); const points = 5; let best = -1;
    for (let m = 0; m < 1 << n; m++) { const set = Array.from({ length: n }, (_, i) => m >> i & 1), size = set.reduce((a, b) => a + b, 0); if (size > points || !whole(next, first, set)) continue; best = Math.max(best, set.reduce((a, b, i) => a + b * w[i], 0)); }
    const r = search({ n, next, first, w, start: new Uint8Array(n), points, rounds: ROUNDS, seed: t + 1 }), set = Array.from(r.set); assert.ok(set.reduce((a, b) => a + b, 0) <= points && whole(next, first, set)); assert.ok(Math.abs(r.value - best) < 1e-9, `${t}: ${r.value} for ${best}`);
    const keep = set.findIndex((v, i) => v && first[i]); if (keep >= 0) { const w2 = Float64Array.from(w); w2[keep] = 9; assert.ok(search({ n, next, first, w: w2, start: r.set, points, rounds: 20, seed: 1 }).set[keep]); }
  }
});

const calcEngine = async () => { const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs'))); return start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) }); };

// the practice packs: data/foes.csv, and what tools/foes.mjs makes of it
test('packs: every skill is tried on 3 to 6 monsters at three stages, and the harder the stage the longer it takes', () => {
  const rows = fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'foes.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(',')); rows.forEach(r => assert.strictEqual(r.length, 8, r.join()));
  const stages = rows.filter(r => r[0] === 'stage'); assert.deepStrictEqual(RATE.STAGES.map(g => [String(g.level), g.sizes.join('-')]), stages.map(r => [r[2], r[5]]), 'run node tools/foes.mjs');
  assert.ok(RATE.STAGES.every(g => g.sizes[0] >= 3 && g.sizes[1] <= 6 && g.magic + g.rare < 1));
  const lines = rows.filter(r => /^(monster|map|size)$/.test(r[0])); assert.ok(lines.length > 20 && lines.every(r => r[7]), 'each names the line of the game it rests on');
  for (const [slug, e] of Object.entries(RATINGS.skills)) {
    assert.strictEqual(e.foes.length, stages.length, slug); assert.deepStrictEqual(CALC[slug].rate.foes, e.foes, slug); assert.strictEqual(!!CALC[slug].rate.share, !!e.share, slug);
    e.foes.forEach(([plain, magic, rare], i) => { assert.ok(plain < magic && magic < rare, slug); if (i) assert.ok(plain > e.foes[i - 1][0], slug); });
    if (!e.skip) for (const p of e.plans) { const r = RATE.one(e, p); assert.ok(r.packs[2] > r.packs[0] && r.perPack > Math.min(...r.packs) && r.perPack < Math.max(...r.packs), slug); }
  }
});
test('packs: the engine tells what a skill does to an enemy that resists it, and puts the enemy back', async () => {
  const at = f => path.join(OUT, 'assets', 'calc', f), { start, unpack } = await import(require('url').pathToFileURL(at('engine.mjs')));
  const e = await start({ pack: await unpack(fs.readFileSync(at('engine.bin'))), wasmBinary: fs.readFileSync(at('lua.wasm')) });
  for (const slug of ['arc', 'essence-drain', 'sunder']) {
    const x = CALC[slug], set = x.sets.hard; e.job(x.job, 65); const d = () => e.ask({ cmd: 'eval', sets: [set] })[0].d, was = d(), by = e.ask({ cmd: 'foe', set, resist: [0, 25, 50, 75] }).by;
    assert.ok(by.every((v, i) => v > 0 && (!i || v <= by[i - 1])) && by[3] < by[0], slug + ' ' + by); assert.strictEqual(d(), was, slug);
  }
});

// skills that work together: data/combos.csv, and what the engine makes of it
const some2 = v => (Array.isArray(v) ? v : []);
test('the chart of combos reads, and the engine holds the same one', () => {
  const lines = fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'combos.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(',')), lua = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'sums', 'combos-data.lua'), 'utf8');
  assert.ok(lines.length > 60); lines.forEach(l => { assert.strictEqual(l.length, 10, l.join()); assert.ok(lua.includes(`state="${l[0]}",does="${l[1]}",name="${l[2]}"`), l[2] + ': run python3 tools/combos.py'); }); assert.strictEqual(lua.trim().split('\n').length, lines.length + 2);
});
test('a skill in a slot turns on what the main one can use: Entangle and Thunderstorm, and back', async () => {
  const e = await calcEngine(), open = id => { const x = CALC[id]; e.job({ ...x.job, combos: true }, 65); return x.sets.hard; }, now = set => e.ask({ cmd: 'eval', sets: [set] })[0], put = (add, set) => e.ask({ cmd: 'change', extra: { add, off: [] }, set });
  let set = open('entangle'); const dry = now(set); put(['Thunderstorm'], set); const wet = now(set); assert.ok(Math.abs((wet.d - dry.d) - dry.more[0].d) < 0.01, 'twice the vines, and nothing else'); assert.strictEqual(wet.more[0].n, 6);
  const link = e.ask({ cmd: 'runs', list: true, set }).links[0]; assert.strictEqual(link.on, true); assert.strictEqual(link.by[0].n, 'Thunderstorm'); assert.ok(Math.abs(e.ask({ cmd: 'runs', drop: ['Thunderstorm'], set }).f[0].d - dry.d) < 0.01); put([], set); assert.strictEqual(now(set).d, dry.d, 'as it was');
  put(['Leap Slam'], set); assert.strictEqual(now(set).d, dry.d, 'one that gives nothing changes nothing'); put(['Thunderstorm'], set); e.ask({ cmd: 'config', input: { comboOvergrown: false } }); assert.strictEqual(now(set).d, dry.d, 'switched off by hand');
  for (const [id, gem, x] of [['arc', 'Orb of Storms', 2], ['comet', 'Living Bomb', 1.554], ['ice-nova', 'Frost Bomb', 3.364]]) { set = open(id); const a = now(set).d; put([gem], set); const b = now(set).d; assert.ok(Math.abs(b / a - x) < 0.01, `${id}: ${b / a}`); const w = e.ask({ cmd: 'why', set }); assert.ok(Math.abs(w.you.hits.product - b) < b * 0.002, id + ': the sum shown comes out at the figure'); }
});
test('Viper Strike and Viper’s Bite in turn, and Lethal Venom beside two daggers', async () => {
  const e = await calcEngine(), x = CALC['viper-strike'], set = x.sets.hard, job = JSON.parse(JSON.stringify(x.job)); for (const L of Object.values(job.levels)) L.items['Weapon 2'] = L.items['Weapon 1'];
  const now = () => e.ask({ cmd: 'eval', sets: [set] })[0], bite = add => e.ask({ cmd: 'change', extra: { add, off: [] }, set }); e.job({ ...job, combos: true }, 65); const stab = now(); assert.ok(!stab.more);
  bite(["Viper's Bite"]); const both = now(), t = both.more[0]; assert.strictEqual(t.w, 'cycle'); assert.ok(t.share > 0.4 && t.share < 0.5, 'a stab is quicker than a Bite, so it gets a little less than half the time'); assert.ok(t.n > 3, 'more Poisons than the three the limit allows'); assert.ok(t.own > 0);
  const own = both.d - t.d; assert.ok(Math.abs(own * t.share - (t.miss || 0) + t.own + (t.snake || 0) - both.d) < 1, 'the rows shown come out at the figure');
  bite([]); assert.ok(Math.abs(now().d - stab.d) < 0.01, 'as it was');
  // the game: "Cannot inflict non-Necrotic Poison on targets already inflicted with non-Necrotic Poison"
  bite(["Viper's Bite"]); const venom = e.ask({ cmd: 'ascend', name: 'Assassin', take: ['22050'], set }).now; assert.ok(venom.d < both.d, 'one of the two Poisons a stab leaves is lost'); assert.ok(venom.more[0].one > 0); e.ask({ cmd: 'ascend', name: 'Assassin', take: [], set });
});
test('combos are the calculator’s alone, and a unique can stand in for a state', async () => {
  const e = await calcEngine(); let x = CALC.entangle; e.job(x.job, 65); const f = e.ask({ cmd: 'eval', sets: [x.sets.hard] })[0]; assert.strictEqual(f.more, undefined, 'the page’s own sum has no vines in it'); assert.ok(!e.ask({ cmd: 'runs', list: true, set: x.sets.hard }).links);
  x = CALC['fangs-of-frost']; const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'unique-items.json'), 'utf8')).find(u => u.n === 'Greentusk').raw; e.job({ ...x.job, combos: true }, 65); e.ask({ cmd: 'change', items: { 'Weapon 1': raw }, set: x.sets.hard }); const g = e.ask({ cmd: 'eval', sets: [x.sets.hard] })[0]; assert.strictEqual(some2(g.more).length, 1, 'Greentusk: every hit counts as though the enemy were Parried'); assert.strictEqual(g.more[0].s, 'Parried');
});
test('a passive that only helps by way of a gem beside the main one is told apart', async () => {
  const e = await calcEngine(), x = CALC.arc, set = x.sets.hard; e.job({ ...x.job, combos: true }, 65); const ns = e.ask({ cmd: 'tree' }).nodes.filter(n => /^(Zone of Control|Lingering Whispers|Melding|Blood of the Wolf)$/.test(n.n) && !set.map(String).includes(String(n.id))), ask = () => e.ask({ cmd: 'eval', through: set, sets: ns.map(n => set.concat(n.id)) }).map((f, i) => f.through && ns[i].n).filter(Boolean).sort();
  assert.deepStrictEqual(ask(), []); const before = e.ask({ cmd: 'eval', sets: [set] })[0]; e.ask({ cmd: 'change', extra: { add: ['Enfeeble'], off: [] }, set }); const on = e.ask({ cmd: 'eval', sets: [set] })[0]; assert.deepStrictEqual(ask(), ['Lingering Whispers', 'Zone of Control']); assert.strictEqual(e.ask({ cmd: 'eval', sets: [set] })[0].ehp, on.ehp, 'the gem is back in'); assert.ok(on.ehp > before.ehp);
});
const FIGS = ['d', 'life', 'es', 'ehp', 'mana', 'str', 'dex', 'int'], calcSame = (a, b, why) => { assert.ok(!a.err && !b.err, `${why}: ${a.err || b.err}`); for (const k of FIGS) assert.ok(Math.abs((a[k] || 0) - (b[k] || 0)) <= 1e-6 * Math.max(1, Math.abs(b[k] || 0)), `${why}: ${k} ${a[k]} for ${b[k]}`); };

test('calculator: a loaded character\u2019s own passives come off, and what is left is what a fresh copy without them gives', async () => {
  const e = await calcEngine(), xml = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), o = e.job({ xml }, '00').own, web = new Map(e.ask({ cmd: 'tree' }).nodes.map(n => [n.id, n])), all = e.ask({ cmd: 'eval', sets: [o.ids] })[0];
  let left = o.ids.slice(); const inside = i => (web.get(i).l || []).filter(j => left.includes(j)).length, end = () => left.find(i => web.get(i) && inside(i) <= 1 && (web.get(i).l || []).every(j => web.get(j) && !web.get(j).start)); // from the ends in, so that all that stays is still joined up
  for (let n = 0; n < 8; n++) { const i = end(); assert.ok(i); left = left.filter(j => j !== i); }
  const here = e.ask({ cmd: 'eval', sets: [left] })[0]; assert.ok(here.d < all.d * 0.97, `${here.d} of ${all.d}`);
  const alone = e.ask({ cmd: 'near', set: o.ids, drop: o.ids }).drop; assert.ok(alone.filter(f => Math.abs(f.d / all.d - 1) > 1e-4).length > 20, 'many of its passives do something'); calcSame(e.ask({ cmd: 'about', set: left }).err ? {} : e.ask({ cmd: 'eval', sets: [left] })[0], here, 'after');
  assert.ok(Math.abs(e.ask({ cmd: 'why', set: left }).d / here.d - 1) < 1e-6, 'the sum is of the same tree');
  const code = e.ask({ cmd: 'save', set: left }).xml; calcSame(e.ask({ cmd: 'eval', sets: [o.ids] })[0], all, 'all of them back'); const p = e.job({ xml: code }, '00').own; assert.deepStrictEqual(p.ids, left); calcSame(e.ask({ cmd: 'eval', sets: [p.ids] })[0], here, 'the copy');
});

test('calculator: what is tried in the background gives what doing it gives, and leaves nothing behind', async () => {
  const e = await calcEngine(), x = CALC['ice-shot'], set = x.sets.hard, L = x.job.levels['65']; e.job(x.job, 65); e.ask({ cmd: 'distance', tenths: 61 }); const q = more => e.ask(Object.assign({ cmd: 'change', set }, more)).now, was = q({}), still = why => calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], was, why);
  const ring = n => `Item Class: Rings\nRarity: RARE\nFoe ${n}\nSapphire Ring\n--------\nItem Level: 60\n--------\n+${n} to maximum Life\nAdds ${n} to ${n + 9} Cold damage to Attacks\nWibbles on Tuesdays`;
  const w = e.ask({ cmd: 'weigh', set, raws: [ring(20), ring(60), 'nonsense'] }); still('after weighing'); assert.ok(w.items[2].bad); assert.deepStrictEqual(w.items[0].unread, ['Wibbles on Tuesdays']); // named, not passed over
  const t = w.items[1].tries.find(y => y.slot === 'Ring 1'); calcSame(q({ items: { 'Ring 1': ring(60) } }), t.f, 'the ring put on'); q({ items: { 'Ring 1': '' } }); still('and taken off');
  const mods = L.mods || [], tries = [mods.concat('20% increased Attack Speed'), mods.concat('+100 to maximum Life')]; e.ask({ cmd: 'change', set, mods }); const own = e.ask({ cmd: 'eval', sets: [set] })[0], r = e.ask({ cmd: 'trylines', set, tries }); tries.forEach((m, i) => calcSame(q({ mods: m }), r[i], m[m.length - 1])); q({ mods }); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], own, 'lines');
  const as = e.ask({ cmd: 'assume', set }); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], own, 'after the assumptions'); e.ask({ cmd: 'config', input: { enemyIsBoss: 'Uber' } }); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], as.boss.Uber, 'the hardest boss'); e.ask({ cmd: 'config', input: { enemyIsBoss: '' } }); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], own, 'a setting let go of');
});

test('calculator: every skill of a loaded character is counted as it is when chosen, and the one being counted is put back', async () => {
  const e = await calcEngine(), xml = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), o = e.job({ xml }, '00').own, l = o.skills, set = o.ids, was = e.ask({ cmd: 'eval', sets: [set] })[0]; assert.ok(l.length > 1);
  const r = e.ask({ cmd: 'every', set, l }); assert.ok(!r.lost); assert.strictEqual(r.f.length, l.length); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], was, 'put back');
  assert.ok(e.ask({ cmd: 'every', set, l: [{ g: 99, k: 1 }] }).f[0].err, 'one that is not there'); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], was, 'put back after that too');
  l.forEach((s, i) => calcSame(e.ask({ cmd: 'main', g: s.g, k: s.k, p: s.p }).now, r.f[i], s.name));
});

test('calculator: a level nobody worked out gets the gear, gem and lines the same rules give, and grows with the level', async () => {
  const e = await calcEngine(), x = CALC['ice-shot'], base = r => r.split('\n')[2];
  for (const [from, to] of [['41', '52'], ['65', '52'], ['52', '41']]) { const m = e.job(Object.assign({}, x.job, { levels: { [from]: x.job.levels[from] } }), +to).made, L = x.job.levels[to]; assert.deepStrictEqual(m.items, L.items, `${from} to ${to}`); assert.deepStrictEqual(m.mods, L.mods); assert.ok(Math.abs(m.gemLevel - L.gemLevel) <= 1); }
  let was = 0; for (const lv of [1, 9, 24, 41, 47, 58, 65, 78, 100]) { const h = e.job(x.job, lv), d = e.ask({ cmd: 'eval', sets: [[]] })[0].d; assert.strictEqual(h.level, lv); assert.strictEqual(!!h.made, !x.job.levels[lv], 'only a level without its own'); assert.ok(d > was, `level ${lv}: ${d} after ${was}`); was = d; if (h.made) assert.ok(base(h.made.items['Weapon 1'])); }
  // the page starts a low level with two supports: the engine has to be started with the same two
  const two = x.job.steps.filter(q => q.kind === 'support').slice(0, 2).map(q => q.name), job = Object.assign({}, x.job, { steps: x.job.steps.filter(q => q.kind !== 'support' || two.includes(q.name)) }); e.job(job, 24); const a = e.ask({ cmd: 'eval', sets: [[]] })[0]; calcSame(e.ask({ cmd: 'change', supports: two, set: [] }).now, a, 'the two supports'); e.job(x.job, 24); assert.ok(e.ask({ cmd: 'eval', sets: [[]] })[0].d > a.d);
});

test('calculator: a caster or a Minion build holds a weapon of its own level, too, not one of level 41', async () => {
  const e = await calcEngine(), plain = Object.entries(CALC).filter(([, x]) => Object.values(x.job.levels || {}).some(L => /\nPlain /.test(Object.values(L.items || {}).join('\n')))); assert.ok(plain.length >= 15, String(plain.length));
  for (const [id, x] of plain.filter((_, i) => i % 3 === 0).concat(plain.filter(([k]) => k === 'entangle'))) { let was = 0; for (const lv of [1, 8, 20, 30, 40, 41, 42, 47, 52, 55, 64]) { const h = e.job(x.job, lv), { d, sp } = e.ask({ cmd: 'eval', sets: [[]] })[0], L = h.made && Object.values(h.made.items).join('\n'); assert.ok(d >= was || lv === 1 && sp < 0, `${id} ${lv}: ${d} after ${was}, ${sp} Spirit left`); was = d; // a level 1 sceptre may not hold the Spirit for the Minion at all
      if (lv > 41 && h.made) { const at = x.job.levels[lv < 52 ? '41' : '52'].items; for (const s of Object.keys(at)) if (/\nPlain /.test(at[s])) assert.strictEqual(h.made.items[s], at[s], `${id} ${lv}`); } if (lv === 1) assert.ok(!/\+[2-9] to Level/.test(L), `${id}: ${L}`); } }
});

test('calculator: a build saved for the game is a file its Build Planner describes, and opening one brings the same build back', async () => {
  const e = await calcEngine(), QUEST = [[16, 4], [33, 8], [46, 12], [54, 16], [61, 20], [65, 24]], has = l => l - 1 + QUEST.reduce((n, [at, q]) => (l >= at ? q : n), 0);
  for (const id of ['ice-shot', 'fireball', 'skeletal-sniper']) {
    const x = CALC[id], set = x.sets.hard, order = set.map(i => parseInt(i, 10)); e.job(x.job, 65); const now = e.ask({ cmd: 'eval', sets: [set] })[0], text = e.ask({ cmd: 'planfile', set, turn: 2, name: id, description: 'd', order, spread: true, slots: ['Weapon 1', 'Weapon 2'] }).text, p = JSON.parse(text);
    calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], now, id + ' after saving'); assert.deepStrictEqual(Object.keys(p).filter(k => !['name', 'author', 'description', 'ascendancy', 'passives', 'skills', 'inventory_slots', 'link'].includes(k)), []); assert.ok(!text.includes('Stand-in'), id);
    const own = p.passives.filter(q => q.level_interval); p.passives.forEach(q => assert.ok(/^[\w ]+$/.test(q.id), q.id)); own.forEach((q, i) => assert.ok(q.level_interval[1] === 100 && has(q.level_interval[0]) >= i + 1 && has(q.level_interval[0]) <= i + 6, `${id} ${i}: ${q.level_interval}`));
    p.skills.forEach(k => { assert.match(k.id, /^Metadata\/Items\/Gems?\/SkillGem/); (k.support_skills || []).forEach(u => assert.match(typeof u === 'string' ? u : u.id, /^Metadata\/Items\/Gems?\/Support/)); }); p.inventory_slots.forEach(k => assert.ok(/^(Weapon|Offhand)1$/.test(k.inventory_id)));
    const l = e.ask({ cmd: 'planlook', plan: p }); assert.strictEqual(l.points, order.length); assert.strictEqual(l.level, 65); assert.ok(l.classes.includes(x.cls)); const r = e.ask({ cmd: 'planread', plan: p, level: 65, like: x.job, main: 1, class: x.cls });
    const h = e.job({ xml: r.xml }, '00').own; assert.deepStrictEqual(h.ids.map(i => parseInt(i, 10)).sort(), order.slice().sort(), id); const back = e.ask({ cmd: 'change', set: h.ids, mods: r.mods.filter(m => !/Elemental Resistances/.test(m)).concat('+135% to all Elemental Resistances') }).now; assert.ok(Math.abs(back.life - now.life) <= 1, `${id}: ${back.life} Life, was ${now.life}`); if (id === 'ice-shot') assert.ok(Math.abs(back.d / now.d - 1) < 1e-3, `${back.d}, was ${now.d}`);
  }
  // what isn't known is counted and left out, and nothing in a stranger's file breaks the engine
  e.job(CALC['ice-shot'].job, 65); const odd = e.ask({ cmd: 'planlook', plan: { ascendancy: 'Nobody9', passives: ['no-such', { id: 7 }, { id: 'projectiles32' }, { id: 'projectiles32' }], skills: [{ id: 'Metadata/Items/Gems/Nothing' }, 5, { id: 'Metadata/Items/Gem/SkillGemIceShot', support_skills: ['x', 3] }] } }); assert.strictEqual(odd.points, 1); assert.ok(odd.unknown >= 3); assert.deepStrictEqual(odd.skills.map(k => k.name), ['Ice Shot']);
});

test('calculator: on every skill the plain pieces hold the Life, Mana and Resistances we assume, once, and no line does', () => {
  require(path.join(__dirname, '..', 'static', 'calc', 'ordinary.js')); const O = globalThis.WIW_ORDINARY, all = Object.values(JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/skills.json'), 'utf8'))), sum = (l, re) => l.reduce((n, r) => n + [...String(r).matchAll(re)].reduce((m, x) => m + +x[1], 0), 0);
  assert.ok(all.length > 150); for (const x of all) for (const [lv, L] of Object.entries(x.job.levels)) {
    const was = Object.assign({}, L.start, L.items), mods = [].concat(L.mods || []), on = O.dress(was, mods, +lv), more = re => sum(Object.values(on.own), re) - sum(Object.values(was), re);
    assert.strictEqual(more(/\+(\d+)% to all Elemental Resistances/g), O.resists(+lv), x.name); assert.strictEqual(more(/\+(\d+) to maximum Life/g) + sum(on.lines, /\+(\d+) to maximum Life/g), sum(mods, /\+(\d+) to maximum Life/g), x.name); assert.ok(!on.lines.some(O.stands), `${x.name} at ${lv}: ${on.lines}`);
  }
});

test('calculator: a loaded character below level 65 that never chose a fight meets a boss of its own level, and the page is told so', async () => {
  const e = await calcEngine(), xml = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), low = xml.replace(/(<Build[^>]*\blevel=")\d+/, '$140').replace(/<Input[^>]*name="enemyIsBoss"[^>]*\/>/g, ''); assert.notStrictEqual(low, xml);
  const o = e.job({ xml: low }, '00').own; assert.strictEqual(o.level, 40); const a = e.ask({ cmd: 'about', set: o.ids }); assert.ok(a.guessed, 'it says that the fight is a guess'); const f = e.ask({ cmd: 'eval', sets: [o.ids] })[0], as = e.ask({ cmd: 'assume', set: o.ids }); calcSame(as.boss.Boss, f, 'a boss of its level'); assert.ok(as.boss.Pinnacle.ehp < f.ehp);
  const short = e.ask({ cmd: 'eval', sets: [o.ids] })[0].miss.Fire; e.ask({ cmd: 'config', input: { resistancePenalty: -10 } }); assert.ok(e.ask({ cmd: 'eval', sets: [o.ids] })[0].miss.Fire <= Math.max(0, short - 49)); e.ask({ cmd: 'config', input: { resistancePenalty: '' } }); calcSame(e.ask({ cmd: 'eval', sets: [o.ids] })[0], f, 'the penalty as it was');
  e.job({ xml }, '00'); assert.ok(!e.ask({ cmd: 'about', set: o.ids }).guessed, 'at 65 and over nothing is guessed');
});

test('calculator: a look at someone else\u2019s things on your build gives what wearing them gives, and leaves your build as it was', async () => {
  const e = await calcEngine(), x = CALC.sunder, set = x.sets.hard, sup = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), raw = 'Rarity: RARE\nHeld Thing\nRawhide Belt\nImplicits: 0\n+120 to maximum Life\n+40 to Strength'; e.job(x.job, 65);
  const was = e.ask({ cmd: 'eval', sets: [set] })[0], base = { supports: sup, mods: [], set, extra: { add: [], off: [] } }, bare = e.ask({ cmd: 'change', set, supports: sup, mods: [], extra: { add: [], off: [] } }).now;
  const r = e.ask({ cmd: 'hold', with: Object.assign({}, base, { items: { Belt: raw } }), back: Object.assign({}, base, { items: { Belt: '' } }) }); assert.ok(!r.bad && !r.error && !r.lost, JSON.stringify(r).slice(0, 200));
  calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], bare, 'after the look'); const worn = e.ask({ cmd: 'change', set, items: { Belt: raw } }).now; calcSame(r.f, worn, 'worn'); assert.ok(worn.life > bare.life); assert.ok(was.d > 0);
  const less = e.ask({ cmd: 'hold', with: Object.assign({}, base, { items: { Belt: raw }, supports: sup.slice(1) }), back: Object.assign({}, base, { items: { Belt: raw } }) }); assert.ok(less.f.d < worn.d, 'one support fewer'); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], worn, 'after the second look');
});

// what a unique waits for: data/waits.csv, and what the engine makes of it
test('calculator: the chart of uniques that wait for something matches the items, the engine and the words', () => {
  const root = path.join(__dirname, '..', '..'), lua = fs.readFileSync(path.join(root, 'tools', 'sums', 'waits-data.lua'), 'utf8'), rules = fs.readFileSync(path.join(root, 'tools', 'sums', 'waits.lua'), 'utf8'), items = new Map(JSON.parse(fs.readFileSync(path.join(root, 'data', 'unique-items.json'), 'utf8')).map(u => [u.n, u.raw])), words = require('../templates/words').CALC.warn.states;
  const rows = [...lua.matchAll(/name="(.+?)",state="(.+?)",line="(.+?)"\}/g)].map(m => m.slice(1)); assert.ok(rows.length > 80); assert.strictEqual(rows.length, fs.readFileSync(path.join(root, 'data', 'waits.csv'), 'utf8').trim().split('\n').length - 1, 'run python3 tools/waits.py');
  rows.forEach(([n, state, line]) => { assert.ok(items.has(n) && items.get(n).split('\n').some(l => l.includes(line)), n + ': ' + line); assert.ok(words[state], state + ' has words'); assert.ok(rules.includes(`G["${state}"]=`), state + ' has a rule'); });
});

test('calculator: a unique says what it waits for only while nothing in the build gives it', async () => {
  const e = await calcEngine(), S = JSON.parse(fs.readFileSync(path.join(OUT, 'assets', 'calc', 'skills.json'), 'utf8')), U = JSON.parse(fs.readFileSync(path.join(OUT, 'assets', 'calc', 'uniques.json'), 'utf8')), raw = n => U.find(u => u.n === n).raw, list = x => Object.values(x || {});
  const s = S.sunder, set = s.sets.hard; e.job(s.job, 65); const wear = (items, more) => { e.ask(Object.assign({ cmd: 'change', set, items }, more)); return list(e.ask({ cmd: 'waits', set }).l).map(o => [o.name, o.state, list(o.could)]); };
  assert.deepStrictEqual(wear({}), [], 'no unique, nothing to say');
  assert.deepStrictEqual(wear({ Helmet: raw('Corona of the Red Sun') }), [['Corona of the Red Sun', 'Ignited', ['Fire Attunement']]]);
  for (const [slot, n, gem] of [['Helmet', 'Corona of the Red Sun', 'Fire Attunement'], ['Ring 1', 'Polcirkeln', 'Cold Attunement']]) { // the gem it names does give it
    assert.deepStrictEqual(wear({ Helmet: '', 'Ring 1': '', [slot]: raw(n) }, { supports: [] }).map(x => x[2]), [[gem]], n); assert.deepStrictEqual(wear({}, { supports: [gem] }), [], n + ' with ' + gem); }
  for (const [slot, n] of [['Helmet', 'Abyssus'], ['Ring 1', 'Blackflame'], ['Body Armour', 'The Coming Calamity'], ['Gloves', 'Blessed Bonds']]) for (const [, state, gems] of wear({ Helmet: '', 'Ring 1': '', 'Body Armour': '', Gloves: '', [slot]: raw(n) }, { supports: [], extra: { add: [], off: [] } })) { assert.ok(gems.length, n + ' has a gem to name'); for (const g of gems) assert.ok([{ supports: [g], extra: { add: [], off: [] } }, { supports: [], extra: { add: [g], off: [] } }].some(o => !wear({}, o).some(x => x[1] === state)), `${g} gives ${n} what it waits for`); }
  e.ask({ cmd: 'change', set, items: { 'Ring 1': '' } });
  const P = S.spark; e.job(P.job, 65); e.ask({ cmd: 'change', set: P.sets.hard, items: { 'Weapon 1': raw('Screamcatcher') }, supports: [] }); assert.deepStrictEqual(list(e.ask({ cmd: 'waits', set: P.sets.hard }).l).map(o => [o.state, list(o.could)]), [['Pinned', []]]); e.ask({ cmd: 'change', set: P.sets.hard, supports: ['Pin'] }); assert.deepStrictEqual(list(e.ask({ cmd: 'waits', set: P.sets.hard }).l), [], 'a gem whose name is a word of the line still counts'); e.job(s.job, 65);
  assert.deepStrictEqual(wear({ Helmet: raw('Abyssus') }).map(x => x[1]), ['Rage']); assert.deepStrictEqual(wear({}, { supports: ['Rage I'] }), [], 'Rage from a support');
  assert.deepStrictEqual(wear({ Helmet: '', Belt: raw('Solerai\'s Radiance') }), [], 'the belt\'s own skill Blinds');
  const T = S['skeletal-arsonist']; if (T) { e.job(T.job, 65); e.ask({ cmd: 'change', set: T.sets.hard, items: { 'Body Armour': raw('Necromantle') } }); assert.deepStrictEqual(list(e.ask({ cmd: 'waits', set: T.sets.hard }).l), [], 'Minions are there'); }
});

// uniques as sets (site/static/calc/sets.js): the owner, 2 January 2027: "dont think of it as pairs, think of unique combos as sets. Sometimes a 3rd or 4th is required"
const setsOf = () => { const r = {}; require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'static', 'calc', 'sets.js'), 'utf8').replace(/typeof window[^)]*window/, 'r'), { r, Math, Map, Set, Array, Object, Infinity }); return r.WIW_SETS; };
// a made-up character: one piece a slot, and what they come to worked out by hand
const madeUp = (worth, { links = {}, all }) => {
  const f = w => worth(new Set(Object.values(w))), cands = all.map(n => ({ x: { n, raw: n }, slot: n, v: [f({ [n]: n }).d / f({}).d, f({ [n]: n }).a / f({}).a] })), score = v => Math.log(v[0]) + 0.7 * Math.log(v[1]);
  return { cands, close: cands.filter(c => c.v[0] > 1.03 && c.v[1] >= 0.85), rare: () => '', links: n => links[n] || [], over: (x, y) => [x.d / y.d, x.a / y.a], works: x => !!x && x.d > 0, score, LEAST: 1.03, KEEP: 0.85, on: () => true, tell() {},
    weigh: async l => l.map(o => ({ base: f(o.on), items: o.raws.map(r => [{ slot: r, f: f({ ...o.on, [r]: r }) }]) })), together: async l => l.map(w => f(Object.fromEntries(Object.entries(w).filter(([, r]) => r)))) };
};
test('uniques: a set grows to as many pieces as it takes, and holds none that only comes along', async () => {
  const S = setsOf(), has = (s, ...l) => l.every(n => s.has(n)), all = ['a', 'b', 'c', 'd', 'plain', 'dud'], links = { a: ['b'], b: ['a', 'c'], c: ['b', 'd'], d: ['c'] };
  const four = s => ({ d: 100 * (has(s, 'a', 'b') ? 1.1 : 1) * (has(s, 'a', 'b', 'c') ? 1.3 : 1) * (has(s, 'a', 'b', 'c', 'd') ? 1.5 : 1) * (s.has('plain') ? 1.05 : 1), a: 100 });
  const r = await S.find(madeUp(four, { all, links })); assert.strictEqual(r.p.map(c => c.x.n).sort().join(), 'a,b,c,d'); assert.ok(Math.abs(r.v[0] - 1.1 * 1.3 * 1.5) < 1e-9); assert.ok(Math.abs(r.apart - 1) < 1e-9, 'apart they do nothing'); r.p.forEach(c => assert.ok(c.leans.length));
  assert.strictEqual(await S.find(madeUp(s => ({ d: 100 * (s.has('a') ? 1.2 : 1) * (s.has('b') ? 1.2 : 1), a: 100 }), { all, links })), null, 'two good pieces that have nothing to do with each other are no set');
  assert.strictEqual(await S.find(madeUp(s => ({ d: has(s, 'a', 'b') ? 200 : 100, a: has(s, 'a', 'b') ? 60 : 100 }), { all, links })), null, 'nor one that costs too much of staying alive');
  let n = 0; assert.strictEqual(await S.find(Object.assign(madeUp(four, { all, links }), { on: () => n++ < 2 })), null, 'it stops when told to');
});

test('uniques: the pairs a set grows from are real pieces, and a pair goes both ways', () => {
  const root = path.join(__dirname, '..', '..'), { links, skills } = JSON.parse(fs.readFileSync(path.join(root, 'data', 'unique-links.json'), 'utf8')), names = new Set(JSON.parse(fs.readFileSync(path.join(root, 'data', 'unique-items.json'), 'utf8')).map(u => u.n)); assert.ok(skills.length >= 20, String(skills.length));
  for (const [a, l] of Object.entries(links)) { assert.ok(names.has(a), a); l.forEach(b => assert.ok(links[b].includes(a), a + ' and ' + b)); } assert.ok(links['Crown of Eyes'].includes('Doedre\'s Tenure')); assert.ok(!(links['Hinekora\'s Sight'] || []).includes('Maligaro\'s Virtuosity'), 'one line rules the other out');
});

test('Life that drains away counts against staying alive, five seconds of it', () => {
  const R = require('../static/rate'), x = CALC['viper-strike'], f = { d: 1, ehp: 100, mh: [100, 100, 100, 100, 100], life: 1000, es: 0, mana: 1, regen: 0, cost: 0, speed: 1, lr: 0 }, live = o => R.plan(x, Object.assign({}, f, o)).live;
  assert.strictEqual(live({}), 100); assert.strictEqual(live({ lr: 50 }), 100, 'gaining Life is not counted here'); assert.ok(Math.abs(live({ lr: -100 }) - 50) < 1e-9); assert.ok(Math.abs(live({ lr: -100, es: 1000 }) - 75) < 1e-9, 'Energy Shield does not drain'); assert.ok(live({ lr: -900 }) > 0);
});

test('combos: every set is of real pieces, one to a slot, worth more together than apart, and kept-apart pairs stay apart', () => {
  const root = path.join(__dirname, '..', '..', 'data'), D = JSON.parse(fs.readFileSync(path.join(root, 'sets.json'), 'utf8')), U = new Map(JSON.parse(fs.readFileSync(path.join(root, 'unique-items.json'), 'utf8')).map(u => [u.n, u])), { not } = JSON.parse(fs.readFileSync(path.join(root, 'unique-links.json'), 'utf8')), S = JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/skills.json'), 'utf8')), W = require('../templates/words').CALC;
  assert.ok(Object.keys(D.sets).length > 100, String(Object.keys(D.sets).length)); D.names.forEach(([n, s]) => { assert.ok(U.has(n), n); assert.strictEqual(U.get(n).s, s); }); Object.values(D.alone).flat().forEach(([k]) => assert.ok(S[k], k));
  for (const [k, l] of Object.entries(D.sets)) { assert.ok(S[k], k); for (const s of l) {
    const n = s.p.map(p => D.names[p[0]][0]), say = k + ': ' + n.join(' + '); assert.ok(n.length >= 2 && n.length <= 4 && new Set(n).size === n.length && new Set(s.p.map(p => p[1])).size === n.length, say); s.p.forEach(([i, slot, , why]) => { assert.ok(W.slots[slot], slot); assert.ok(!why || U.get(D.names[i][0]).raw.split('\n').includes(why), say + ': ' + why); });
    assert.ok(s.g > s.a && s.g >= 1.05, say); assert.strictEqual(s.r, Math.max(...n.map(x => U.get(x).r)), say); assert.ok(s.r <= D.level, say); not.forEach(([a, b]) => assert.ok(!(n.includes(a) && n.includes(b)), say)); if (n.includes('Bursting Decay')) assert.ok(s.x > 0, say + ': the drain is told'); if (n.includes('Kaom\'s Heart')) assert.ok(s.no.some(x => /no Spirit/.test(x[1])), say); } }
});

test('calculator: Critical Hit Chance that cannot be Rerolled is not, whatever else is worn', async () => {
  const e = await calcEngine(), x = CALC.sunder, set = x.sets.hard, U = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'unique-items.json'), 'utf8')), raw = n => U.find(u => u.n === n).raw; e.job(x.job, 65); const wear = items => { e.ask({ cmd: 'change', set, items: { Amulet: '', Gloves: '', ...items } }); return e.ask({ cmd: 'eval', sets: [set] })[0]; };
  const none = wear({}), sight = wear({ Amulet: raw('Hinekora\'s Sight') }), mal = wear({ Gloves: raw('Maligaro\'s Virtuosity') }), both = wear({ Amulet: raw('Hinekora\'s Sight'), Gloves: raw('Maligaro\'s Virtuosity') }); wear({});
  assert.strictEqual(sight.crit, 100); assert.ok(mal.crit < 20 && both.crit < 20, 'Inevitable is a kind of Rerolling'); assert.ok(both.d / none.d < 1.05 * (sight.d / none.d) * (mal.d / none.d), `${both.d / none.d}`);
});

// tools/sums/misread.lua: where Path of Building counts more than the words allow
test('calculator: a Spell that Leeches nothing is not Leeching, and an Ignite of no time burns nobody', async () => {
  const e = await calcEngine(), U = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'unique-items.json'), 'utf8')), raw = n => U.find(u => u.n === n).raw, S = JSON.parse(fs.readFileSync(path.join(OUT, 'assets', 'calc', 'skills.json'), 'utf8')), at = (slug, sets) => { const x = S[slug]; e.job(x.job, 65); return e.ask({ cmd: 'together', set: x.sets.hard, supports: x.job.steps.filter(s => s.kind === 'support').map(s => s.name), sets }).f.map(f => f.d); };
  const leech = [{ Amulet: '', Gloves: '' }, { Amulet: raw('Carnage Heart'), Gloves: raw('Atziri\'s Acuity') }]; let [none, both] = at('arc', leech); assert.ok(Math.abs(both / none - 1) < 0.005, 'a Spell'); [none, both] = at('sunder', leech); assert.ok(both / none > 1.05, 'an Attack does Leech');
  const bare = { 'Ring 1': '', 'Ring 2': '', Belt: '', Amulet: '', 'Weapon 1': '', 'Weapon 2': '' }, [one, two] = at('radiant-grief-ritualist', [{ ...bare, 'Ring 1': raw('Blackflame') }, { ...bare, 'Ring 1': raw('Blackflame'), 'Ring 2': raw('Kalandra\'s Touch') }]); assert.ok(one > 1000); assert.ok(two < one * 0.1, String(two));
});

test('calculator: a two-handed weapon is held up beside others though something is in the other hand', async () => {
  const e = await calcEngine(), x = CALC['skeletal-arsonist'], set = x.sets.hard, U = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'unique-items.json'), 'utf8')), raw = n => U.find(u => u.n === n).raw, sup = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), staff = U.find(u => u.t === 'Staff' && +u.r <= 65).raw; e.job(x.job, 65); e.ask({ cmd: 'change', set, items: { 'Weapon 1': '', 'Weapon 2': raw('Prism Guardian') } });
  const was = e.ask({ cmd: 'eval', sets: [set] })[0].d, w = e.ask({ cmd: 'weigh', set, supports: sup, worlds: [{ on: { 'Weapon 1': staff }, raws: [raw('Fireflower')] }, { on: { Amulet: raw('Fireflower') }, raws: [raw('Vis Mortis')] }] }).worlds, t = e.ask({ cmd: 'together', set, supports: sup, sets: [{ 'Weapon 1': staff, Amulet: raw('Fireflower') }, { Amulet: raw('Fireflower'), 'Body Armour': raw('Vis Mortis') }] }).f;
  w.forEach((r, i) => { assert.ok(!r.base.err, String(r.base.err)); assert.ok(Math.abs(r.items[0].tries[0].f.d / t[i].d - 1) < 1e-6, `${i}: ${r.items[0].tries[0].f.d} and ${t[i].d}`); }); assert.ok(Math.abs(e.ask({ cmd: 'eval', sets: [set] })[0].d / was - 1) < 1e-6, 'nothing stays on');
});

test('calculator: pieces held up beside others come to the same as all of them put on, and nothing stays on', async () => {
  const e = await calcEngine(), x = CALC.sunder, set = x.sets.hard, U = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'unique-items.json'), 'utf8')), raw = n => U.find(u => u.n === n).raw, sup = x.job.steps.filter(s => s.kind === 'support').map(s => s.name); e.job(x.job, 65); const was = e.ask({ cmd: 'eval', sets: [set] })[0].d;
  const [H, B, G] = ['Crown of Eyes', 'Irongrasp', 'Doedre\'s Tenure'].map(raw), r = e.ask({ cmd: 'weigh', set, supports: sup, worlds: [{ on: { Helmet: H, 'Body Armour': B }, raws: [G] }, { on: { Gloves: G }, raws: [H, B] }] }).worlds, t = e.ask({ cmd: 'together', set, supports: sup, sets: [{ Helmet: H, 'Body Armour': B, Gloves: G }, { Gloves: G, Helmet: H }, { Gloves: G, 'Body Armour': B }] }).f, near = (a, b) => assert.ok(Math.abs(a / b - 1) < 1e-6, `${a} and ${b}`);
  near(r[0].items[0].tries[0].f.d, t[0].d); near(r[1].items[0].tries[0].f.d, t[1].d); near(r[1].items[1].tries[0].f.d, t[2].d); near(e.ask({ cmd: 'eval', sets: [set] })[0].d, was);
});

test('calculator: every word and every place its scripts ask for is on the page', () => {
  const C = require('../templates/words').CALC, ids = new Set([...html['index.html'].matchAll(/ id="([\w-]+)"/g)].map(m => m[1])), names = ['calc', 'sum', 'setup', 'also', 'path', 'every', 'versus', 'todo', 'gear', 'sets', 'uniques', 'anoint', 'nothing', 'jewels', 'best', 'runes', 'ahead', 'passives', 'map', 'own', 'look', 'kept'];
  for (const n of names) {
    const t = fs.readFileSync(path.join(__dirname, '..', 'static', 'calc', n + '.js'), 'utf8');
    for (const m of t.matchAll(/\bC\.(\w+)(?:\.(\w+))?/g)) { assert.ok(m[1] in C, `${n}.js: C.${m[1]}`); if (m[2] && typeof C[m[1]] === 'object' && !Array.isArray(C[m[1]])) assert.ok(m[2] in C[m[1]], `${n}.js: C.${m[1]}.${m[2]}`); }
    const own = { uniques: C.uq, anoint: C.anoint, runes: C.runes, also: C.also, path: C.path, every: C.every, versus: C.vs, todo: C.todo, nothing: C.nothing2, jewels: C.jewels, best: C.best2, own: C.own, look: C.warn }[n]; if (own) for (const m of t.matchAll(/\bT\.(\w+)/g)) assert.ok(m[1] in own, `${n}.js: T.${m[1]}`);
    for (const m of t.matchAll(/\$\('(c-[\w-]+)'\)/g)) assert.ok(ids.has(m[1]) || t.includes(`.id = '${m[1]}'`), `${n}.js: ${m[1]}`);
    assert.ok(html['index.html'].includes(`assets/calc/${n}.js`), n + '.js is on the page');
  }
});

test('calculator: every unique item can be held up, a quick look agrees with a proper one, and wearing it gives what was promised', async () => {
  const U = JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/uniques.json'), 'utf8')), names = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names.filter(n => n.kind === 'Unique item');
  assert.deepStrictEqual(names.map(n => n.slug).filter(s => !U.some(u => u.s === s)), []); for (const u of U) { assert.match(u.raw, /^Rarity: UNIQUE\n.+\n.+\n(Radius: [\w ]+\n)?Implicits: \d+/, u.n); assert.ok(!/\(-?[\d.]+-[\d.]+\)|\{|\}|: nil/.test(u.raw), u.n + ' has a range or a mark left in it'); }
  const e = await calcEngine(), x = CALC.sunder, set = x.sets.hard; e.job(x.job, 65); const was = e.ask({ cmd: 'eval', sets: [set] })[0], some = U.filter((u, i) => i % 24 === 0 && !/Flask|Charm|Jewel/.test(u.t)), raws = some.map(u => u.raw), quick = e.ask({ cmd: 'weigh', raws, set, quick: true }).items, slow = e.ask({ cmd: 'weigh', raws, set }).items; calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], was, 'after trying them');
  let n = 0; slow.forEach((r, i) => { assert.strictEqual(r.name, some[i].n); if (!/Staff|Bow|Mace|Sword|Sceptre|Wand|Spear|Shield|Quiver|Buckler|Focus|Talisman|Targe|Dagger/.test(some[i].t) && !/Grants Skill/.test(some[i].raw)) (r.tries.length ? r.tries : []).forEach((t, k) => { if (t.f && !t.f.err) { n++; calcSame(quick[i].tries[k].f, t.f, some[i].n); } }); }); assert.ok(n > 5);
  const h = U.find(u => u.n === 'The Hammer of Faith'), t = e.ask({ cmd: 'weigh', raws: [h.raw], set }).items[0].tries[0]; assert.ok(t.f.d > was.d); calcSame(e.ask({ cmd: 'change', set, items: { [t.slot]: h.raw } }).now, t.f, 'worn');
});

test('calculator: several pieces tried on together do what wearing them does, in any order, and leave the character as it was', async () => { // 1 January 2027: the helmet that grants the skill took the support gems off with it, and every sum after that was half
  const U = JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/uniques.json'), 'utf8')), of = n => U.find(u => u.n === n).raw, e = await calcEngine(), x = JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/skills.json'), 'utf8'))['radiant-grief-ritualist'], set = x.sets.hard, supports = x.job.steps.filter(s => s.kind === 'support').map(s => s.name); e.job(x.job, 65); e.ask({ cmd: 'change', set, supports });
  const was = e.ask({ cmd: 'eval', sets: [set] })[0], A = { 'Body Armour': of('Perfidy') }, B = { Helmet: of('Radiant Grief'), 'Body Armour': of('Perfidy') }, r = e.ask({ cmd: 'together', set, supports, sets: [A, B, { Amulet: '' }, A] }); calcSame(r.base, was, 'left as it was'); calcSame(r.f[1], r.f[0], 'the same helmet put on again changes nothing'); calcSame(r.f[3], r.f[0], 'the order changes nothing'); assert.ok(r.f[0].d > was.d * 1.05); assert.ok(r.f[2].d < was.d);
  calcSame(e.ask({ cmd: 'change', set, supports, items: A }).now, r.f[0], 'worn'); e.ask({ cmd: 'change', set, supports, items: { 'Body Armour': '' } }); const bare = e.ask({ cmd: 'eval', sets: [set] })[0]; e.ask({ cmd: 'weigh', set, raws: [of('Radiant Grief'), of('Abyssus')] }); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], bare, 'looking at another helmet changes nothing');
});

test('calculator: a passive anointed is worth what it is worth taken, on a line or on the amulet worn, and its emotions have names', async () => {
  const T = require('../templates/words').CALC.anoint, e = await calcEngine(), x = CALC.sunder, set = x.sets.hard, L = x.job.levels['65'], mods = L.mods || []; e.job(x.job, 65); const all = e.ask({ cmd: 'tree' }).nodes.filter(n => n.r && n.r.length), l = all.filter((n, i) => i % 90 === 0 && !set.includes(n.id)); assert.ok(all.length > 900);
  for (const n of all) for (const r of n.r) assert.ok(T.of[r], r); assert.ok(!all.some(n => n.asc));
  const base = e.ask({ cmd: 'trylines', set, tries: [mods] })[0], amulet = 'Rarity: RARE\nTest Charm\nAmber Amulet\nImplicits: 1\n{enchant}Allocates Heavy Contact\n+20 to maximum Life', taken = e.ask({ cmd: 'eval', sets: l.map(n => set.concat(n.id)) }), line = e.ask({ cmd: 'trylines', set, tries: l.map(n => mods.concat('Allocates ' + n.n)) });
  l.forEach((n, i) => { const a = taken[i].d / taken[0].d, b = line[i].d / line[0].d; assert.ok(Math.abs(a / b - 1) < 1e-3, `${n.n}: ${a} taken, ${b} anointed`); }); assert.ok(base.d > 0);
  const chakra = all.find(n => n.n === 'Chakra of Thought'), put = t => amulet.replace('Heavy Contact', t), w = e.ask({ cmd: 'wear', set, slot: 'Amulet', raws: [put('Heavy Contact'), put(chakra.n)] }); assert.ok(w[1].d > w[0].d * 1.02); calcSame(e.ask({ cmd: 'change', set, items: { Amulet: put(chakra.n) } }).now, w[1], 'on the amulet');
});

test('calculator: a skill with no page of its own starts from sums that hold, and says what they leave out', async () => {
  const O = JSON.parse(fs.readFileSync(path.join(DATA, 'others.json'), 'utf8')), W2 = require('../templates/words').CALC, shown = JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/skills.json'), 'utf8')), NAMES = JSON.parse(fs.readFileSync(path.join(DATA, 'names.json'), 'utf8')).names, slugs = Object.keys(O); assert.ok(slugs.length > 60);
  for (const s of slugs) {
    const x = O[s], n = NAMES.find(y => y.slug === s); assert.ok(n && !n.worked && !CALC[s] && shown[s], s); assert.strictEqual(x.name, n.name); assert.ok(x.est.hits.length && x.est.hits.length < 10, s); assert.ok(html['index.html'].includes(`href="index.html#${s}"`), s);
    for (const h of x.est.hits) { assert.ok(W2.est.rows[h.how] && W2.est.how[h.how], s); assert.ok(h.d > 0, `${s}: ${h.label}`); } assert.ok(x.job.steps.length <= 5 && ['41', '52', '65'].every(l => x.job.levels[l]), s); for (const k of ['hard', 'tough']) assert.ok(Object.values(CALC).some(c => c.name === x.est[k] && c.cls === x.cls), `${s}: ${x.est[k]}`);
  }
  const over = slugs.filter(s => O[s].est.hits.some(h => h.how === 'dot')); assert.ok(over.length > 4);
  const e = await calcEngine(); for (const s of slugs.filter((_, i) => i % 13 === 0).concat(over)) {
    const x = O[s], h = x.est.hits.find(z => z.how === 'dot') || x.est.hits[x.est.hits.length - 1]; e.job(Object.assign({}, x.job, { k: h.k, part: h.p, once: h.how === 'once', measure: h.how === 'dot' ? 'dot' : undefined }), 65); if (x.far) e.ask({ cmd: 'distance', tenths: 61 }); const f = e.ask({ cmd: 'eval', sets: [x.sets.hard] })[0];
    assert.ok(Math.abs(f.d / h.d - 1) < 0.01, `${s}, ${h.label}: ${f.d}, written as ${h.d}`); const y = e.ask({ cmd: 'why', set: x.sets.hard }); const m = y.minion && y.minion.hits, left = l => (Array.isArray(l) ? l : []).reduce((n2, z) => n2 + z.total, 0), sums = [m && m.product, m && m.product + left(y.minion.ailments), y.you.dot && y.you.dot.product, y.you.hits && y.you.hits.product, y.you.sum].filter(Number.isFinite); assert.ok(sums.some(v => Math.abs(v * (y.boost || 1) / f.d - 1) < 2e-3), `${s}: ${f.d}, explained as ${sums}`); if (h.how === 'dot') assert.ok(Math.abs(y.you.dot.product / f.d - 1) < 1e-6, s + ': what it deals over time is counted once');
  }
});

test('calculator: a rune put in gives what was promised, in a free socket, in place of another, or on a weapon with none', async () => {
  const e = await calcEngine(), x = CALC['ice-shot'], set = x.sets.hard, now = () => e.ask({ cmd: 'eval', sets: [set] })[0]; e.job(x.job, 65); const was = now(), all = p => e.ask({ cmd: 'runes', slot: 'Weapon 1', set, ...p }), best = r => r.tries.filter(t => !t.f.err).sort((a, b) => b.f.d - a.f.d);
  const bare = all({}); assert.ok(bare.bare && bare.sockets === 1 && bare.tries.length === bare.all && bare.all > 30); calcSame(bare.base, was, 'nothing in it yet'); calcSame(now(), was, 'after trying them');
  for (const t of best(bare)) assert.ok(!(t.lv > 65), t.n); const top = best(bare)[0]; assert.ok(top.f.d > was.d * 1.05); const put = all({ put: top.n }).raw; assert.match(put, new RegExp(`Rune: ${top.n}`));
  const on = e.ask({ cmd: 'change', set, items: { 'Weapon 1': put } }).now; calcSame(on, top.f, 'put in');
  const second = all({}); assert.strictEqual(second.instead, top.n); assert.ok(!second.bare && second.tries.every(t => t.n !== top.n)); calcSame(second.on[0].without, was, 'taken out again'); const next = best(second)[0]; calcSame(e.ask({ cmd: 'change', set, items: { 'Weapon 1': all({ put: next.n }).raw } }).now, next.f, 'in its place');
  assert.ok(e.ask({ cmd: 'runes', slot: 'Ring 1', set }).none, 'a ring holds none');
  const U = JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/uniques.json'), 'utf8')), h = U.find(u => u.n === 'The Hammer of Faith'); e.job(CALC.sunder.job, 65); e.ask({ cmd: 'change', set: CALC.sunder.sets.hard, items: { 'Weapon 1': h.raw } }); const u = e.ask({ cmd: 'runes', slot: 'Weapon 1', set: CALC.sunder.sets.hard }); assert.ok(u.none || !u.bare, 'a unique item without a socket is left alone');
});

test('calculator: a line on a sceptre is worth what taking it off costs, though the sceptre gives a skill of its own', async () => {
  const e = await calcEngine(), x = CALC['skeletal-sniper'], set = x.sets.hard, RAW = 'Rarity: RARE\nGrave Call\nRattling Sceptre\nSpirit: 145\nImplicits: 0\n45% increased Spirit\nAllies in your Presence deal 65% increased Damage\n+2 to Level of all Minion Skills'; e.job(x.job, 65);
  const r = e.ask({ cmd: 'change', set, items: { 'Weapon 1': RAW } }); assert.ok(!r.bad && !r.now.err, r.bad); const base = e.ask({ cmd: 'eval', sets: [set] })[0]; calcSame(e.ask({ cmd: 'wear', set, slot: 'Weapon 1', raws: [RAW] })[0], base, 'the same one held up');
  const l = e.ask({ cmd: 'mine', set, slot: 'Weapon 1' }).lines; assert.ok(l.length >= 3); calcSame(e.ask({ cmd: 'eval', sets: [set] })[0], base, 'after asking');
  for (const line of ['+2 to Level of all Minion Skills', '45% increased Spirit']) { const f = e.ask({ cmd: 'change', set, items: { 'Weapon 1': RAW.replace('\n' + line, '') } }).now, w = l.find(k => k.line === line).without; assert.ok(Math.abs(f.d / w.d - 1) < 1e-6, `${line}: ${w.d}, really ${f.d}`); }
});

test('calculator: a jewel that changes the passives around it is weighed at what wearing it gives', async () => {
  const e = await calcEngine(), x = CALC.sunder, set = x.sets.hard, now = () => e.ask({ cmd: 'eval', sets: [set] })[0], RAW = 'Rarity: RARE\nDoom Glass\nTime-Lost Ruby\nRadius: Large\nImplicits: 0\nNotable Passive Skills in Radius also grant 6% increased Attack Speed\nSmall Passive Skills in Radius also grant 3% increased Physical Damage'; e.job(x.job, 65); const was = now();
  const l = e.ask({ cmd: 'weigh', raws: [RAW], set }).items[0].tries.filter(t => t.f && !t.f.err); assert.ok(l.length, 'a socket to put it in'); calcSame(now(), was, 'after weighing');
  for (const t of l.slice(0, 2)) { assert.ok(t.f.d > was.d * 1.03, `${t.slot}: ${t.f.d}`); calcSame(e.ask({ cmd: 'change', set, items: { [t.slot]: RAW } }).now, t.f, t.slot); e.ask({ cmd: 'change', set, items: { [t.slot]: '' } }); calcSame(now(), was, 'taken out'); }
});

test('calculator: nine skill slots, more from two rings and an anoint, and only what runs all the time counts', async () => {
  const e = await calcEngine(), x = CALC['ice-shot'], set = x.sets.hard, put = q => e.ask(Object.assign({ cmd: 'change', set, extra: {} }, q)); e.job(x.job, 65); const was = put({}).now, all = e.ask({ cmd: 'runs', list: true, set }).all; assert.strictEqual(was.sk, 9);
  assert.ok(all.length > 300 && all.every(g => /^[A-Za-z' -]{2,40}$/.test(g.n) && [1, 2, 3].includes(g.c)), 'every gem has a colour and a name a link can hold'); assert.strictEqual(new Set(all.map(g => g.n)).size, all.length); for (const n of ['Barrage', 'Frost Bomb', 'Herald of Ice', 'Despair']) assert.ok(all.some(g => g.n === n), n); assert.ok(!all.some(g => g.n === 'Abyssal Apparition'), 'what only a passive grants is no gem');
  calcSame(put({ extra: { add: ['Barrage', 'Voltaic Mark', 'Frost Bomb'] } }).now, was, 'a skill pressed now and then is not counted as always on'); assert.notStrictEqual(put({ extra: { add: ['Archmage'] } }).now.sp, was.sp, 'a Spirit gem takes its Spirit');
  const ring = 'Rarity: RARE\nX\nUnset Ring\nImplicits: 1\nGrants 1 additional Skill Slot'; assert.strictEqual(put({ items: { 'Ring 1': ring } }).now.sk, 10); assert.strictEqual(put({ items: { 'Ring 1': ring, 'Ring 2': ring, Amulet: 'Rarity: RARE\nX\nSolar Amulet\nImplicits: 1\n{enchant}Allocates Augmented Flesh' } }).now.sk, 13);
});

test('calculator: without Giant\u2019s Blood the off hand comes off beside a two-handed weapon, in every quick look too', async () => {
  const xml = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), e = await calcEngine(), o = e.job({ xml }, '00').own, G = e.ask({ cmd: 'tree' }).nodes.find(n => n.n === 'Giant\u2019s Blood' || n.n === "Giant's Blood"); assert.ok(G);
  const has = o.ids.map(i => +String(i).split(':')[0]).includes(G.id), set = has ? o.ids : o.ids.concat(G.id), bare = set.filter(i => +String(i).split(':')[0] !== G.id), now = s => e.ask({ cmd: 'eval', sets: [s] })[0], SHIELD = 'Rarity: RARE\nDoom Wall\nBlacksteel Tower Shield\nImplicits: 0\n+100 to maximum Life';
  if (!has) return; // only a character that came with it can hold both
  const on = e.ask({ cmd: 'change', set, items: { 'Weapon 2': SHIELD } }); assert.ok(!on.bad, on.bad); const both = now(set), quick = now(bare); assert.ok(quick.ehp < both.ehp); const real = e.ask({ cmd: 'change', set: bare }); assert.deepStrictEqual([].concat(real.cleared), ['Weapon 2']); calcSame(real.now, quick, 'really taken off');
});

test('calculator: a skill kept running, a curse or another gem level gives what was promised, and letting it go brings the build back', async () => {
  const e = await calcEngine(), x = CALC['ice-shot'], set = x.sets.hard, now = () => e.ask({ cmd: 'eval', sets: [set] })[0], put = extra => e.ask({ cmd: 'change', set, extra }); e.job(x.job, 65); const was = now(), pool = e.ask({ cmd: 'runs', list: true, set }).pool; assert.ok(pool.length > 40);
  for (const n of ['Elemental Conflux', 'Despair']) assert.ok(pool.some(g => g.n === n), n); const f = e.ask({ cmd: 'runs', set, names: pool.map(g => g.n) }).f; assert.strictEqual(f.length, pool.length); calcSame(now(), was, 'after trying them');
  const good = pool.map((g, i) => ({ n: g.n, f: f[i] })).filter(g => !g.f.err && (Math.abs(g.f.d / was.d - 1) > 1e-3 || Math.abs(g.f.ehp / was.ehp - 1) > 1e-3)); assert.ok(good.length >= 3);
  for (const g of good) { calcSame(put({ add: [g.n] }).now, g.f, g.n); calcSame(e.ask({ cmd: 'runs', set, drop: [g.n] }).f[0], was, g.n + ' let go'); } calcSame(put({}).now, was, 'none of them');
  const up = put({ gem: { level: 20, quality: 0 } }); assert.ok(up.now.d > was.d * 1.2 && up.needs > 80, `level 20: ${up.now.d}, asks for ${up.needs}`); const sup = x.job.steps.filter(s => s.kind === 'support').map(s => s.name).slice(0, 5); e.ask({ cmd: 'change', set, supports: sup.slice(0, 4), extra: { gem: { level: 20, quality: 0 } } }); const again = e.ask({ cmd: 'change', set, supports: sup, extra: {} }).now; calcSame(again, was, 'back at its own level');
});

test('calculator: a timeless jewel says which notables it changes, and each counts as what the player says it became', async () => {
  const e = await calcEngine(), raw = fs.readFileSync(path.join(__dirname, 'own-character.xml'), 'utf8'), socket = 26725, plain = e.job({ xml: raw }, '00').own, before = new Map(e.ask({ cmd: 'tree' }).nodes.map(n => [n.id, n])), was = e.ask({ cmd: 'eval', sets: [plain.ids] })[0]; assert.ok(![...before.values()].some(n => n.cq), 'none without the jewel');
  for (const [name, kind, lines, many] of [['Undying Hate', 'abyss', ['Glorifying the defilement of 5000 souls in tribute to Kurgal', 'Passives in radius are Conquered by the Abyssals'], 30], ['Heroic Tragedy', 'kalguur', ['Remembrancing 5000 songworthy deeds by the line of Vorana', 'Passives in radius are Conquered by the Kalguur'], 37]]) {
    const item = ['<Item id="99">', 'Rarity: UNIQUE', name, 'Timeless Jewel', 'Limited to: 1 Historic', 'Radius: Very Large', 'Implicits: 0', ...lines, 'Historic', '</Item>'].join('\n'), xml = raw.replace(/(<Items[^>]*>)/, `$1${item}`).replace(/<Sockets\s*\/>/, `<Sockets><Socket nodeId="${socket}" itemId="99"/></Sockets>`), o = e.job({ xml }, '00').own, t = e.ask({ cmd: 'tree' }), mine = t.nodes.filter(n => n.cq);
    assert.ok(mine.length > 1 && mine.every(n => n.t === 'Notable' && n.cq === kind), name); assert.strictEqual(t.turns[kind].length, many); t.turns[kind].forEach(x => assert.ok(x.id && x.n && x.sd.length));
    const now = turned => e.ask({ cmd: 'change', set: o.ids.concat(o.ids.includes(mine[0].id) ? [] : mine[0].id), turned }).now, first = now({}), life = t.turns[kind].map(x => [x, now({ [mine[0].id]: x.id })]); assert.ok(life.every(x => !x[1].err)); assert.ok(life.some(x => Math.abs(x[1].d / first.d - 1) > 0.01), name + ': no choice moves the damage');
    const told = e.ask({ cmd: 'tree' }).nodes.find(n => n.id === mine[0].id), last = life[life.length - 1][0]; assert.deepStrictEqual([told.n, told.sd], [last.n, last.sd]); calcSame(now({}), first, name + ' as it was');
  }
  e.job({ xml: raw }, '00'); calcSame(e.ask({ cmd: 'eval', sets: [plain.ids] })[0], was, 'and nothing stays for the next character');
});

test('calculator: a character of your own keeps its gem level and other skills, and each can be changed and put back', async () => {
  const e = await calcEngine(), x = CALC['ice-shot']; e.job(x.job, 65); const code = e.ask({ cmd: 'save', set: x.sets.hard, turn: 1 }).xml, o = e.job({ xml: code }, '00').own, set = o.ids, now = () => e.ask({ cmd: 'eval', sets: [set] })[0], was = now(); assert.ok(o.gem && o.gem.level > 0); const l = n => e.ask({ cmd: 'change', set, supports: o.gems, extra: n }).now;
  calcSame(l({}), was, 'nothing changed'); assert.ok(l({ gem: { level: o.gem.level + 3, quality: 0 } }).d > was.d * 1.05); calcSame(l({}), was, 'its own level again'); const c = l({ add: ['Elemental Conflux'] }); assert.ok(c.d > was.d * 1.05); const m = e.ask({ cmd: 'main', g: o.main, k: o.part || 1 }); assert.ok(!m.error); calcSame(l({}), was, 'without it');
});

test('calculator: what is killing you ranks by the engine\'s own biggest hit of that kind', async () => {
  const e = await calcEngine(), x = CALC['ice-shot'], set = x.sets.hard; e.job(x.job, 65); const ev = mods => e.ask({ cmd: 'change', set, mods }).now, base = x.job.levels['65'].mods || [], was = ev(base), a = e.ask({ cmd: 'about', set });
  ['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'].forEach((k, i) => { assert.ok(Math.abs(was.mh[i] / a.taken[k].most - 1) < 1e-6, `${k}: ${was.mh[i]}, shown as ${a.taken[k].most}`); });
  const f = ev(base.concat('+40% to Fire Resistance')); assert.ok(f.mh[1] > was.mh[1] * 1.2, 'Fire Resistance helps against Fire'); assert.ok(Math.abs(f.mh[4] / was.mh[4] - 1) < 1e-9, 'and does nothing against Chaos');
});

test('calculator: a jewel that skips the way opens the passives in its ring, and does what was promised', async () => {
  const e = await calcEngine(), x = CALC['ice-shot'], set = x.sets.hard; e.job(x.job, 65); const web = e.ask({ cmd: 'tree' }), by = new Map(web.nodes.map(n => [n.id, n])), U = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/unique-items.json'), 'utf8')), all = n => U.find(u => u.n === n).all;
  assert.strictEqual(all('Controlled Metamorphosis').length, 8); assert.ok(all('From Nothing').length > 30); assert.ok(!all('From Nothing').some(v => /Everything/.test(v.v)), 'a version only testers have');
  const plain = i => +String(i).split(':')[0], has = new Set(set.map(plain)), socket = web.nodes.filter(n => n.t === 'Socket' && !n.asc && has.has(n.id))[0]; assert.ok(socket, 'a socket to put it in');
  for (const j of [all('From Nothing')[0], all('Controlled Metamorphosis')[3]]) {
    const ids = e.ask({ cmd: 'loose', l: [{ raw: j.raw, socket: socket.id }] })[0].filter(i => by.has(i)), key = web.keystones[j.v], ring = key ? key.rings : socket.rings; assert.ok(ids.length > 3, j.v + ' opens nothing');
    assert.ok(Object.values(ring).some(r => ids.every(i => r.includes(i))), j.v + ': the passives are not one ring of the tree'); ids.forEach(i => assert.ok(!by.get(i).asc && by.get(i).t !== 'Socket'));
    const more = set.concat(ids.filter(i => !has.has(i)).slice(0, 4)), slot = 'Jewel ' + socket.id, was = e.ask({ cmd: 'eval', sets: [set] })[0], f = e.ask({ cmd: 'wear', set: more, slot, raws: [j.raw] })[0], r = e.ask({ cmd: 'change', items: { [slot]: j.raw }, set: more }); assert.ok(!r.bad, r.bad);
    assert.ok(Math.abs(r.now.d / f.d - 1) < 1e-6 && Math.abs(r.now.ehp / f.ehp - 1) < 1e-6, `${j.v}: promised ${f.d}, gave ${r.now.d}`); const back = e.ask({ cmd: 'change', items: { [slot]: '' }, set }).now; assert.ok(Math.abs(back.d / was.d - 1) < 1e-6, 'not as it was');
  }
  assert.strictEqual(e.ask({ cmd: 'loose', l: [{ raw: 'Rarity: MAGIC\nRuby', socket: socket.id }] })[0].length, 0, 'an ordinary jewel opens nothing');
});

test('builds: a thrown or shot build opens with the boss as far off as where its tree was searched', () => {
  const Z = require('zlib'), { linkOf } = require('../../tools/settled.js'), all = Object.assign({}, JSON.parse(fs.readFileSync(path.join(DATA, 'others.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(DATA, 'calc.json'), 'utf8'))); let seen = 0;
  for (const b of BUILDS.builds) {
    const f = path.join(DATA, 'sums', 'builds', 'tree', b.slug + '.json'), link = linkOf(b.slug); if (!fs.existsSync(f) || !link) continue; const far = !!all[P.slug(b.play.main)].far;
    assert.strictEqual(JSON.parse(fs.readFileSync(f, 'utf8')).far, far, `${b.slug}: its tree was searched from the wrong distance`);
    const s = JSON.parse(Z.inflateSync(Buffer.from(link.split('.').pop(), 'base64url'))); assert.strictEqual((s.f || {}).enemyDistance, far ? 61 : undefined, b.slug); if (far) seen++;
  }
  assert.ok(seen >= 7, seen + ' thrown or shot');
});

test('builds: on every template the best-changes button finds nothing worth having, or the page knows why', () => {
  const { linkOf, stamp } = require('../../tools/settled.js'), LEAST = 5, S = JSON.parse(fs.readFileSync(path.join(DATA, 'settled.json'), 'utf8')), WHY = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'builds', 'unsettled.json'), 'utf8'));
  const on = SRC.builds.map(b => b.slug).filter(linkOf); assert.ok(on.length >= 40, on.length + ' builds open in the calculator');
  assert.deepStrictEqual(on.filter(s => !WHY[s] && !S[s]), [], 'never pressed: run tools/settled.js');
  assert.deepStrictEqual(on.filter(s => S[s] && S[s].link !== stamp(linkOf(s))), [], 'changed since the button was pressed on them: run tools/settled.js');
  assert.deepStrictEqual(on.filter(s => S[s] && S[s].found >= LEAST && !WHY[s]).map(s => `${s} +${S[s].found}%`), [], 'the button still finds something: take it into the template, or say why not in content/builds/unsettled.json');
  for (const [s, x] of Object.entries(WHY)) { assert.ok(on.includes(s) && x.why, s); if (S[s]) { assert.ok(S[s].found >= LEAST, `${s} is settled: its reason can go`); assert.ok(S[s].found <= x.most, `${s}: the button finds ${S[s].found}%, more than its reason was written for`); } }
});

test('calculator: making the best changes keeps what adds, gives back what does not, and can all be taken back', async () => {
  const ctx = { window: {} }; require('vm').runInNewContext(fs.readFileSync(path.join(OUT, 'assets/calc/best.js'), 'utf8'), ctx); const C = require('../templates/words').CALC;
  // three sockets and a handful of gems. "Trap" promises a lot and gives nothing, "Frail" adds damage and takes half of staying alive, "Thirsty" leaves no Mana, "Narrow" adds most and halves how fast packs die
  const D = { A: 1.1, B: 1.3, C: 1.2, Trap: 5, Frail: 3, Thirsty: 4, Narrow: 6, Odd: 1, '': 1 }, fig = (g, real) => ({ d: g.reduce((x, n) => x * (real && n === 'Trap' ? 1 : D[n]), 100), a: g.includes('Frail') ? 40 : 100, dry: g.includes('Thirsty') ? 3 : null, pk: g.includes('Narrow') ? 20 : 10, cov: { r: g.includes('C') ? 7 : 10 }, str: 0, rs: 0, dex: 0, rd: 0, int: 0, ri: 0 });
  const node = () => ({ dataset: {}, children: [], appendChild(x) { this.children.push(x); this.lastChild = x; return x; }, setAttribute() {} }), b = { load: 1, key: '0', gems: ['A', '', ''], past: [], mine: true }; b.now = fig(b.gems, true); let keys = 0, holding = [];
  const change = async make => { b.past.push({ gems: b.gems.slice(), now: b.now }); make(b); b.now = fig(b.gems, true); b.key = String(++keys); b.did = ''; };
  const Q = { C, SLOTS: 3, $: node, el: node, button: node, paint: () => {}, say: t => t, percent: () => '', list: x => (Array.isArray(x) ? x : []), setOf: () => [], share: f => [f.d / b.now.d, f.a / b.now.a], alive: f => f.a, plan: f => ({ dry: f.dry }), aim: () => 'd', way: () => '', packs: f => f.pk, both: f => Math.sqrt((f.d / b.now.d) ** 2 * b.now.pk / f.pk), look: { unread: n => n === 'Odd' }, at: () => b, busy: () => false, web: () => null, hold: v => holding.push(v), change,
    undo: async () => { const k = b.past.pop(); b.gems = k.gems; b.now = k.now; b.key = String(++keys); }, ask: async q => ({ f: q.names.map(n => { const g = b.gems.filter(Boolean); if (q.at) g[q.at - 1] = n; else g.push(n); return fig(g); }) }),
    setup: { free: () => ['A', 'B', 'C', 'Trap', 'Frail', 'Thirsty', 'Narrow'].filter(n => !b.gems.includes(n)).map(n => [n, '']), easy: () => true, place: (_, i) => (b.gems[i] ? b.gems.slice(0, i).filter(Boolean).length + 1 : undefined), wear: (i, n) => change(z => { z.gems = z.gems.slice(); z.gems[i] = n; }) }, also: { find: async () => {}, top: () => [] } };
  const X = ctx.window.WIW_BEST(Q); await X.go(); assert.deepStrictEqual(b.gems.slice().sort(), ['A', 'B', 'C'], 'the three that add'); assert.strictEqual(b.past.length, 2, 'only the changes that were kept'); assert.deepStrictEqual(holding, [true, false]); assert.ok(!X.going());
  await X.back(); assert.deepStrictEqual(b.gems, ['A', '', ''], 'as it was'); assert.strictEqual(b.past.length, 0);
  b.gems = ['A', 'Odd', '']; b.now = fig(b.gems, true); b.key = 'odd'; await X.go(); assert.ok(b.gems.includes('Odd'), 'a gem the sums cannot judge stays: ' + b.gems);
  // on a page of ours: what wants the enemy close is not for a skill that is shot, what is used up is not counted as always there, and with no measure of packs a smaller area is no free gain
  const start = far => { b.mine = false; b.x = { far }; b.gems = ['A', '', '']; b.now = fig(b.gems, true); b.key = 'x' + far; b.past.length = 0; }, words = { B: 'more damage by how close the enemy is', C: 'more damage to what is farther away' }, all = Q.setup.free; Q.setup.free = () => all().map(([n]) => [n, words[n] || '']);
  start(true); await X.go(); assert.deepStrictEqual(b.gems.slice().sort(), ['', 'A', 'C'], 'shot: nothing for standing close'); start(false); await X.go(); assert.deepStrictEqual(b.gems.slice().sort(), ['', 'A', 'B'], 'melee: nothing for standing far off'); start(true); b.mine = true; b.key = 'own'; await X.go(); assert.deepStrictEqual(b.gems.slice().sort(), ['A', 'B', 'C'], 'an own character: both are offered');
  Q.setup.free = () => []; let went = 0; const row = spent => [{ name: 'Burst', spent, f: { ...fig(b.gems), d: 900 }, go: () => change(() => { went++; }) }]; Q.also.top = () => row(true); start(true); await X.go(); assert.strictEqual(went, 0, 'used up: not taken'); Q.also.top = () => row(false); start(true); await X.go(); assert.ok(went > 0, 'the same one, always there: tried'); Q.also.top = () => [];
  Q.packs = () => 0; Q.both = f => f.d / b.now.d; Q.setup.free = all; start(true); b.mine = true; b.key = 'wide'; await X.go(); assert.ok(!b.gems.includes('C') && b.gems.includes('B'), 'a smaller area is not taken unseen: ' + b.gems);
  Q.setup.free = () => all().map(([n]) => [n, n === 'B' ? 'causing that area to be smaller' : '']); const share0 = Q.packs; Q.packs = f => f.pk; start(true); b.mine = true; b.now.cov = undefined; b.key = 'blind'; await X.go(); assert.ok(!b.gems.includes('B') && b.gems.includes('C'), 'no area known: a smaller one is not taken: ' + b.gems); Q.packs = share0;
});

test('calculator: what one use catches is only ever marked down for what a change loses, and a gem with a hidden price is never picked for you', () => {
  const { caught } = require('../static/rate.js'); assert.strictEqual(caught(4, { r: 2 }, { r: 2 }), 4); assert.ok(Math.abs(caught(4, { r: 2 }, { r: 1.6 }) - 2.56) < 1e-9); assert.strictEqual(caught(3, { c: 2 }, {}), 1); assert.strictEqual(caught(3, {}, { p: 3, many: 3 }), 3, 'a grenade gains nothing by piercing'); assert.strictEqual(caught(4, { many: 3 }, { many: 1 }), 2); assert.strictEqual(caught(4, undefined, undefined), 4); assert.strictEqual(caught(4, { a: 1 }, { a: 0.5 }), 2, 'half the area with no width known'); assert.strictEqual(caught(4, { a: 1 }, { a: 1.5 }), 4, 'a bigger one is not counted');
  const src = fs.readFileSync(path.join(__dirname, '../static/calc/setup.js'), 'utf8'), takes = new RegExp(/TAKES = \/(.*)\/i;/.exec(src)[1], 'i');
  for (const t of ['be unable to inflict Elemental Ailments', 'cannot themselves inflict Elemental Ailments', 'will cause you to Sacrifice a portion of your Life', 'gain an Energy Shield cost equal to', 'Minions both deal and take more damage', 'causing you to move slower while using them', 'making you lose Life based on your Rage']) assert.ok(takes.test(t), t);
  for (const t of ['Ice Fragments skill when they lose life', 'causing it to deal more damage over time but have a shorter duration', 'boosting their Physical damage at the cost of Attack Speed', 'Cannot Support Skills used by Minions']) assert.ok(!takes.test(t), t);
});

test('calculator: a shield beside a two-handed weapon stays on through another skill, a look at someone\u2019s things, and back', async () => {
  const e = await calcEngine(), xml = fs.readFileSync(path.join(__dirname, 'shield-character.xml'), 'utf8'), o = e.job({ xml }, '00').own, set = o.ids, now = () => e.ask({ cmd: 'eval', sets: [set] })[0], was = now(), pieces = {}; Object.keys(o.items).forEach(k => { pieces[k] = o.items[k].raw; }); assert.ok(pieces['Weapon 1'] && pieces['Weapon 2']);
  const base = { supports: o.gems, extra: { gem: null, add: [], off: [] }, mods: [] }, other = o.skills.find(s => s.g !== o.main); assert.ok(other);
  // as the page does it when another skill is chosen: the character's own passives are named, so nothing comes off
  const r = e.ask(Object.assign({ cmd: 'change', items: {}, set }, base)); assert.deepStrictEqual([].concat(r.cleared || []), []); calcSame(r.now, was, 'named'); e.ask({ cmd: 'main', g: other.g, k: other.k, p: other.p }); const back = e.ask({ cmd: 'main', g: o.main, k: o.part || 1, p: o.hit }); calcSame(back.now, was, 'back on the first skill');
  // a look with no passives at all takes the shield off for the look, says so, and puts it back
  const look = e.ask({ cmd: 'hold', with: Object.assign({ set: [], items: { 'Weapon 1': pieces['Weapon 1'], 'Weapon 2': pieces['Weapon 2'] } }, base), back: Object.assign({ set, items: { 'Weapon 1': pieces['Weapon 1'], 'Weapon 2': pieces['Weapon 2'] } }, base) });
  assert.ok(!look.lost && !look.error, JSON.stringify(look).slice(0, 200)); assert.deepStrictEqual([].concat(look.cleared), ['Weapon 2']); assert.ok(look.f.ehp < was.ehp); calcSame(now(), was, 'after the look');
  const src = fs.readFileSync(path.join(OUT, 'assets/calc/calc.js'), 'utf8'); assert.ok(/items: pieces\(clean, Object\.keys\(b\.items\)\), set: b\.o\.ids/.test(src), 'the page names them');
});

test('calculator: a guide\u2019s file opens on the part of a skill our own page counts', async () => {
  const e = await calcEngine();
  for (const [id, want] of [['gas-arrow', s => s.p === 3], ['essence-drain', s => /over time/i.test(s.label || '')]]) {
    const x = CALC[id], set = x.sets.hard; e.job(x.job, 65); const mine = e.ask({ cmd: 'eval', sets: [set] })[0], p = JSON.parse(e.ask({ cmd: 'planfile', set, turn: 2, name: id, description: 'd', order: set.map(i => parseInt(i, 10)), spread: true }).text);
    const r = e.ask({ cmd: 'planread', plan: p, level: 65, like: x.job, main: 1, class: x.cls }), o = e.job({ xml: r.xml }, '00').own, mates = o.skills.filter(s => s.g === o.main && s.k === (x.job.k || 1)), hit = mates.find(want); assert.ok(hit, `${id}: ${JSON.stringify(mates)}`);
    const m = e.ask({ cmd: 'main', g: hit.g, k: hit.k, p: hit.p }); assert.ok(!m.error); if (id === 'essence-drain') { const f = e.ask({ cmd: 'change', set: m.ids, mods: r.mods.filter(q => !/Elemental Resistances/.test(q)).concat('+135% to all Elemental Resistances') }).now; assert.ok(Math.abs(f.d / mine.d - 1) < 1e-3, `${f.d}, was ${mine.d}`); }
  }
  const src = fs.readFileSync(path.join(OUT, 'assets/calc/calc.js'), 'utf8'); assert.ok(src.includes('the one our own page counts'));
});

test('calculator: the list for the game takes passives in an order the tree allows, and leaves none out', () => {
  const ctx = { window: {} }; require('vm').runInNewContext(fs.readFileSync(path.join(OUT, 'assets/calc/todo.js'), 'utf8'), ctx); const C = require('../templates/words').CALC, list = x => (Array.isArray(x) ? x : []);
  const D = ctx.window.WIW_TODO({ C, list, say: (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k]), plain: i => +String(i).split(':')[0] });
  const n = (id, t, ...e) => [id, { id, t, n: 'P' + id, e: e.map(x => [x, 0]), start: t === 'ClassStart' }], web = new Map([n(1, 'ClassStart', 2), n(2, 'Normal', 3, 5), n(3, 'Normal', 4), n(4, 'Notable'), n(5, 'Normal', 6), n(6, 'Normal'), n(7, 'Notable', 8), n(8, 'Normal')]);
  const l = D.order(web, [2], [6, 4, 3, 5]), flat = l.flat(); assert.strictEqual(flat.slice().sort().join(), '3,4,5,6'); assert.strictEqual(l[0].join(), '3,4', 'the way to a big one first');
  const have = new Set([1, 2]), link = (a, b) => list(web.get(a).e).some(x => x[0] === b) || list(web.get(b).e).some(x => x[0] === a); flat.forEach(i => { assert.ok([...have].some(k => link(k, i)), `${i} hangs on nothing yet`); have.add(i); });
  const far = D.order(web, [2], [8, 7, 3]); assert.strictEqual(far.flat().sort().join(), '3,7,8', 'what a jewel lets you take without a way there is still named'); assert.strictEqual(far.loose.slice().sort().join(), '7,8', 'and kept apart, to come after the jewel'); assert.strictEqual(far[far.length - 1], far.loose); assert.ok(!D.order(web, [2], [3]).loose);
});

test('calculator: the steps of a build come best first, each with the damage after it, on a tree that holds together', async () => {
  const e = await calcEngine(), C = require('../templates/words').CALC, x = CALC.comet, list = v => (Array.isArray(v) ? v : []), plain = i => +String(i).split(':')[0], ctx = { window: {} }; e.job(x.job, 65);
  require('vm').runInNewContext(fs.readFileSync(path.join(OUT, 'assets/calc/todo.js'), 'utf8'), ctx); const web = new Map(e.ask({ cmd: 'tree' }).nodes.map(n => [n.id, n]));
  const D = ctx.window.WIW_TODO({ C, list, plain, say: t => t, setOf: b => (b.tree === 'none' ? [] : x.sets.hard), web: () => web, ask: async q => e.ask(q), truly: f => f.ehp, care: s => s[0] - 1 });
  const r = await D.find({ zero: {}, tree: 'hard' }, () => true), ids = r.ways.flatMap(w => w.ids); assert.strictEqual(ids.slice().sort().join(), x.sets.hard.map(plain).sort().join(), 'all of them, once each');
  const last = r.ways[r.ways.length - 1].f.d, whole = e.ask({ cmd: 'eval', sets: [x.sets.hard] })[0].d; assert.ok(Math.abs(last / whole - 1) < 1e-6, 'and the last one stands at the whole build');
  const near = D.order(web, [], x.sets.hard.map(plain)).flat(), at = (l, n) => e.ask({ cmd: 'eval', sets: [l.slice(0, n).map(i => x.sets.hard.find(k => plain(k) === i))] })[0].d; assert.ok(at(ids, 30) > at(near, 30), 'thirty points in, it is ahead of the nearest-first order');
  const have = new Set(Array.from(web.values()).filter(n => n.start).map(n => n.id)), link = (a, b) => list(web.get(a).e).some(k => k[0] === b) || list(web.get(b).e).some(k => k[0] === a); ids.forEach(i => { assert.ok([...have].some(k => link(k, i)), `${i} hangs on nothing yet`); have.add(i); });
});

require('../checks/kit.test.js');
require('../checks/kitview.test.js');

const KIT = require('../checks/kit'), KCTX = KIT.context(ROOT);
const SRC = { builds: JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'builds', 'builds.json'), 'utf8')).builds, play: JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'builds', 'play.json'), 'utf8')).builds };
const kitOf = s => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'builds', 'kits', s + '.json'), 'utf8'));
const buildHtml = s => fs.readFileSync(path.join(OUT, `build-${s}.html`), 'utf8');

test('every build\u2019s kit keeps the game\u2019s rules: hands, slots, weapons for each skill, gems that fit, levels, and a source for what a skill spends', () => {
  assert.deepStrictEqual(fs.readdirSync(path.join(ROOT, 'content', 'builds', 'kits')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort(), SRC.builds.map(b => b.slug).sort(), 'one kit for each build');
  for (const b of SRC.builds) assert.deepStrictEqual(KIT.check(kitOf(b.slug), { build: b, play: SRC.play[b.slug] }, KCTX).map(p => `${p.rule}: ${p.msg}`), [], b.slug);
});

test('the sums wear what the page says: the same weapon, the same named items and the same support gems', () => {
  const jobOf = n => { const f = path.join(ROOT, 'tools', 'sums', 'jobs', P.slug(n) + '.json'); return fs.existsSync(f) && fs.existsSync(path.join(ROOT, 'content', P.slug(n) + '.json')) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  let own = 0, page = 0;
  for (const b of BUILDS.builds) {
    const src = SRC.builds.find(x => x.slug === b.slug), kit = kitOf(b.slug), main = b.play.main, f = path.join(ROOT, 'tools', 'sums', 'builds', b.slug + '.json');
    const job = b.figures === 'own' ? JSON.parse(fs.readFileSync(f, 'utf8')) : b.figures === 'page' ? jobOf(main) : null;
    assert.strictEqual(fs.existsSync(f), b.figures === 'own', `${b.slug}: sums of its own are used, or there are none`);
    if (job) assert.deepStrictEqual(KIT.sameAsSums(kit, job, { build: src, main }, KCTX), [], b.slug);
    if (b.figures === 'own') own++; if (b.figures === 'page') page++;
    // figures of the build's other skills are quoted only where that skill's own page holds this build's weapon
    for (const n of b.kit.same) assert.ok(KIT.pageHolds(n, kit, jobOf(n), { build: src }, KCTX), `${b.slug}: ${n}`);
    const html = buildHtml(b.slug), sums = html.slice(html.indexOf('id="build-sums"'), html.indexOf('id="build-sure"'));
    for (const x of b.parts) if (x.name !== main && !b.kit.same.includes(x.name)) assert.ok(!sums.includes(`<h3><a href="${P.slug(x.name)}.html">`), `${b.slug} quotes ${x.name}, counted with another weapon`);
    assert.strictEqual(b.sums, !!(b.figures || b.kit.same.length || setupOfTest(b) || STARTS[b.slug]), b.slug);
  }
  assert.ok(own >= 8 && own + page >= 20 /* most have sums of their own since 2 January 2027 */, `${own} with sums of their own, ${page} on their skill's page`);
});
const setupOfTest = b => { const x = RATINGS.builds[b.slug]; return x && typeof x === 'object' && x.setup; };

test('a build page shows one set of support gems for its main skill, the kit\u2019s, and every named item where it is worn', () => {
  for (const b of BUILDS.builds) {
    const html = buildHtml(b.slug), kit = kitOf(b.slug), cards = n => html.includes(`data-card="card-${P.slug(n)}"`);
    assert.deepStrictEqual(b.play.gems, kit.gems[b.play.main] || [], b.slug);
    b.play.gems.forEach(g => assert.ok(cards(g), `${b.slug}: ${g} opens its wording`));
    assert.ok(!html.includes('Support gems we counted') || b.figures === 'page' || b.kit.same.length, b.slug);
    for (const w of kit.wear || []) assert.ok(cards(w.item), `${b.slug}: ${w.item}`);
    for (const o of kit.optional || []) assert.ok(html.includes('Also good') && cards(o.item), `${b.slug}: ${o.item} is offered as a choice`);
    if (b.own) for (const [slot, h] of Object.entries(b.own.holds)) { const wear = html.slice(html.indexOf('id="build-wear"')); assert.ok(wear.includes(`>${P.esc(h.name)}</span>`), `${b.slug}: ${h.name} in the gear list`); assert.ok(html.includes(h.trade.url.replace(/&/g, '&amp;')), h.name + ' has its search'); }
  }
});

test('nothing is held that hands can\u2019t hold: sets are named one by one, in the kit\u2019s own words', () => {
  for (const b of BUILDS.builds) {
    const html = buildHtml(b.slug), text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.strictEqual(text.includes('Weapon Set 2'), b.kit.sets.length > 1, b.slug);
    assert.ok(!/in the off hand|main hand|other Weapon Set|off-hand/i.test(text.slice(0, text.indexOf('Where this comes from'))), b.slug + ' says which Weapon Set');
    assert.ok(!('weapon' in b) && !('sets' in b), b.slug);
    // a two-handed weapon stands alone unless the build takes Giant's Blood
    for (const q of b.kit.sets) if (/^(Two Hand|Bow|Crossbow|Staff|Quarterstaff|Talisman)/.test(b.slots[q.main] || q.main) && q.off && !/Quiver/.test(q.off)) assert.ok((b.play.keystones || []).includes("Giant's Blood"), b.slug);
  }
  const two = buildHtml('greatsword-master-at-arms'); assert.ok(two.includes('Giant&#39;s Blood') && two.includes('Two two-handed swords') && two.includes('Second slot'), 'two big swords come with what lets you hold them');
  assert.match(buildHtml('squire-knight'), /Your squire wears[\s\S]*Irongrasp[\s\S]*You wear/, 'two helmets, on two people');
  assert.ok(buildHtml('agnar-assassin').includes('Agnar') && !/Agnar[^<]{0,40}and[^<]{0,40}Greentusk in the second slot/.test(buildHtml('agnar-assassin')), 'the two-handed sword is never beside the one-handed one');
});

test('a build can use what it holds, wears and presses: its tree and a few pieces of gear reach every attribute asked', () => {
  // gear can bring about 60 of an attribute (tools/make-pages.py, GEAR_CAN); anything a tree leaves to gear is said on the page
  const CAN = 60, treeOf = f => fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')) : null; let seen = 0;
  for (const b of BUILDS.builds) {
    const src = SRC.builds.find(x => x.slug === b.slug), kit = kitOf(b.slug);
    const t = b.figures === 'own' ? treeOf(`data/sums/builds/tree/${b.slug}.json`) : b.figures === 'page' ? treeOf(`data/sums/tree/${P.slug(b.play.main)}.json`) : null;
    if (!t) continue; seen++;
    const f = t.plans[0].figures, have = { str: f.str, dex: f.dex, int: f.int }, R = KCTX.R;
    // each skill at the first gem level it comes at (a second skill may be kept low), each named item as it is, tripled for a weapon under Giant's Blood
    for (const n of KIT.skillsOf(kit, src)) { const g = R.gems[n]; if (!g || g.sup) continue; ['str', 'dex', 'int'].forEach((k, i) => { const ask = KIT.gemAsk(KIT.unlock(n, R), g.attr[i]); assert.ok(ask - have[k] <= CAN, `${b.slug}: ${n} asks ${ask} ${k}, the tree gives ${have[k]}`); }); }
    for (const r of KIT.asks(kit, { build: src }, KCTX).rows.filter(r => r.level !== undefined)) for (const k of ['str', 'dex', 'int']) assert.ok(r[k] - have[k] <= CAN, `${b.slug}: ${r.name} asks ${r[k]} ${k}, the tree gives ${have[k]}`);
    for (const p of t.plans) for (const [k, v] of Object.entries(p.lack)) assert.ok(v <= CAN, `${b.slug}: the tree for ${p.for} leaves ${v} ${k} to gear`);
  }
  assert.ok(seen >= 12, `${seen} builds have a tree to hold this to`);
  // the same for every skill's own tree
  for (const page of pages.filter(p => p.full)) {
    const t = treeOf(`data/sums/tree/${page.slug}.json`); if (!t) continue;
    for (const p of page.full.plans) for (const [k, v] of p.lack || []) assert.ok(v <= CAN, `${page.slug}: ${v} ${k}`);
    const left = Object.entries(t.plans[0].lack).filter(([, v]) => v > 0);
    assert.deepStrictEqual((page.full.plans[0].lack || []).slice().sort(), left.sort(), `${page.slug}: what gear has to give`);
  }
});

test('an ascendancy passive costs the points the game\'s own tree says, with the passives on the way to it', () => {
  // Path of Building charges nothing for the start, a free passive or one option of a choice (Classes/PassiveSpec.lua); data/game-rules.json holds each small tree
  const dir = path.join(DATA, 'sums', 'ascendancy'); let n = 0;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const r of d.rows) { const a = KIT.ascendancy(d.ascendancy, [r.name], KCTX.R); n++; assert.deepStrictEqual(a.unknown, [], `${f}: ${r.name}`); assert.strictEqual(r.points, a.points, `${f}: ${r.name}`); }
  }
  assert.ok(n > 150, `${n} rows read`);
});

test('a stand-in weapon is the plainest base of its level: none of the same kind and level asks less of your attributes', () => {
  // tools/sums/weapon.lua picks the newest base a level can hold; where two share that level, the one a class has to stretch least for
  const B = KCTX.R.bases, total = b => b.q[1] + b.q[2] + b.q[3]; let n = 0;
  for (const d of ['jobs', 'builds']) for (const f of fs.readdirSync(path.join(ROOT, 'tools', 'sums', d)).filter(f => f.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'sums', d, f), 'utf8'));
    for (const [lv, L] of Object.entries(j.levels || {})) for (const [slot, raw] of Object.entries(Object.assign({}, L.start, L.items))) {
      const r = raw.split('\n'), b = B[r[2]]; if (r[1] !== 'Stand-in Weapon' || !b) continue; n++;
      const less = Object.entries(B).find(([name, x]) => x.t === b.t && x.q[0] === b.q[0] && total(x) < total(b) && !/^Rune/.test(name));
      assert.ok(!less, `${d}/${f} at level ${lv}: ${r[2]} asks ${b.q.slice(1)}, and ${less && less[0]} of the same level asks ${less && less[1].q.slice(1)}`);
    }
  }
  assert.ok(n > 250, `${n} stand-in weapons read`);
});

test('a build\'s own-gear table names the unique it wears in a slot, and offers no rare for that slot', () => {
  const page = fs.readFileSync(path.join(ROOT, 'docs', 'build-squire-knight.html'), 'utf8'), wear = page.slice(page.indexOf('id="wear"'));
  const row = name => (wear.match(new RegExp(`<tr[^>]*><th scope="row">${name}</th>[\\s\\S]*?</tr>`)) || [''])[0];
  assert.ok(row('Helmet').includes('The Hallowed Monarch') && !/Search helmets/.test(row('Helmet')), 'the helmet row is The Hallowed Monarch');
  assert.ok(row('Body armour').includes('The Fallen Formation') && !/maximum Life/.test(row('Body armour')), 'the body armour row is The Fallen Formation');
  assert.ok(/maximum Life/.test(row('Gloves')), 'a slot with no unique keeps its rare lines');
  const own = fs.readFileSync(path.join(ROOT, 'docs', 'squire.html'), 'utf8'); assert.ok(!own.slice(own.indexOf('id="wear"')).includes('The Hallowed Monarch'), 'the squire\'s own page names no build\'s unique');
});

test('every skill a build\'s loops press is in its list of skills, and no page says "not worked out" of what it shows', () => {
  for (const b of BUILDS.builds) {
    const listed = new Set(b.parts.concat(b.nodes).map(p => p.name)), L = b.play.loop; // a skill an ascendancy passive grants is listed under that passive
    for (const n of [...(L.on || []), ...L.pack, ...L.boss]) assert.ok(listed.has(n), `${b.slug}: ${n} is pressed and not listed`);
    if (b.own) assert.ok(!b.missing.includes('Its damage') && !b.missing.includes('A full tree and gear of our own'), `${b.slug}: worked out, and called not worked out`);
    assert.ok(!/adds \. /.test(html[`build-${b.slug}.html`]), `${b.slug}: a sentence lost its figure`);
  }
});

test('the sums took every passive and item they were asked to: no result carries a warning', () => {
  const dirs = ['data/sums', 'data/sums/builds']; let n = 0;
  for (const d of dirs) for (const f of fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.json'))) {
    const r = JSON.parse(fs.readFileSync(path.join(ROOT, d, f), 'utf8')); if (!r || !r.levels) continue; n++;
    for (const [lv, L] of Object.entries(r.levels)) assert.deepStrictEqual(L.warn || [], [], `${d}/${f} at level ${lv}`);
  }
  assert.ok(n > 100, `${n} results read`);
});

test('patch notes: the old and new value, a percentage only between like figures, and the builds a change touches', () => {
  const R = require('../static/patch.js'), g = {}; new Function('window', fs.readFileSync(path.join(OUT, 'assets', 'patch-names.js'), 'utf8'))(g);
  const T = g.WIW_PATCH.terms, one = s => R.read(s, T).hit[0];
  const spark = one('Spark now deals 10 to 190 Lightning damage at Gem Level 20 (previously 12 to 230).');
  assert.deepStrictEqual([spark.change.was, spark.moved], ['12 to 230', -17]); assert.ok(spark.found[0].b.includes('spark-stormweaver'));
  const comet = one('Increased the Critical Hit Chance of Comet from 11% to 13%.'); assert.deepStrictEqual([comet.change.was, comet.change.now, comet.moved], ['11%', '13%', 18]);
  assert.strictEqual(one('Rampage now has 3 seconds duration and 20% more damage (previously 2.5 seconds and 10%).').moved, null, 'four different figures are not averaged');
  assert.strictEqual(one('Rampage now slams every 0.5 metres (previously 20%).').moved, null, 'two kinds of figure are not compared');
  assert.strictEqual(R.read('Sparks fly in town.\nWe sparked an engagement.', T).hit.length, 0);
  assert.ok(one('Skeletal Snipers now have 10% more Life.').found[0].n === 'Skeletal Sniper');
  assert.ok(one('Brutality now grants 25% more Physical damage (previously 30%).').found[0].b.length > 4, 'a support gem brings every build that uses it');
  assert.ok(html['patch.html'].includes('pn-text'));
});

/* ---------- the opening screen, and a build of your own ---------- */

const TREE = JSON.parse(fs.readFileSync(path.join(DATA, 'tree-map.json'), 'utf8')), unzip = t => JSON.parse(require('zlib').inflateSync(Buffer.from(t, 'base64url')));
test('every build\u2019s link gives up passives by number, as the calculator reads them: as text, it refuses the whole link', () => { // 1 January 2027: nine cards opened on the bare skill
  let n = 0; for (const b of BUILDS.builds) for (const m of fs.readFileSync(path.join(OUT, `build-${b.slug}.html`), 'utf8').matchAll(/index\.html#[a-z-]+~65\.([\w-]+)/g)) { const s = unzip(m[1]); if (s.c === undefined) continue; n++; assert.ok(Array.isArray(s.c) && s.c.every(i => Number.isInteger(i) && i > 0), b.slug); }
  assert.ok(n, 'a build whose jewel asks for passives back');
});

test('the site opens on the tree with the logo and the pages, and no search box', () => {
  const page = html['index.html']; assert.ok(!/id="q"/.test(page)); assert.ok(page.includes('id="c-logo"') && page.includes('id="c-who"') && page.includes('class="calc is-bare"'));
  for (const [f, text] of Object.entries(html)) { const to = part => [...part.matchAll(/href="([^"]+)"/g)].map(m => m[1].split('/').pop().replace('why-it-works', 'source'));
    assert.deepStrictEqual(to(text.match(/<nav class="bar-nav".*?<\/nav>/)[0]), ['index.html', 'builds.html', 'skills.html'], f); assert.deepStrictEqual(to(text.match(/<p class="foot-links">.*?<\/p>/)[0]), ['patch.html', 'how.html', 'credits.html'], f); }
  for (const [f, text] of Object.entries(html)) assert.ok((text.match(/<nav class="bar-nav".*?<\/nav>/)[0].match(/aria-current/g) || []).length <= 1, f);
});

test('the picture of the tree: every ascendancy has its passives, every class its start, and what changes with the class has other words', () => {
  const at = new Map(TREE.nodes.map(n => [n.id, n])), near = new Map(TREE.nodes.map(n => [n.id, []])); TREE.nodes.forEach(n => (n.e || []).forEach(([t]) => { near.get(n.id).push(t); near.get(t).push(n.id); }));
  assert.deepStrictEqual([...new Set(TREE.asc.map(a => a.c))].sort(), [...new Set(BUILDS.builds.map(b => b.cls))].sort(), 'every class');
  for (const a of TREE.asc) { const i = TREE.asc.findIndex(b => b.x === a.x && b.y === a.y && TREE.nodes.some(n => n.a === TREE.asc.indexOf(b))); assert.ok(TREE.nodes.filter(n => n.a === i && n.t === 'Notable').length >= 5, a.n); assert.ok(at.get(a.s).c.includes(a.c), a.n + ' starts with its class'); }
  for (const n of TREE.nodes) for (const [c, v] of Object.entries(n.v || {})) { assert.ok(TREE.asc.some(a => a.c === c || a.n === c), c); assert.ok(v[0] !== n.n || v[1].join() !== (n.sd || []).join(), `${n.n} for the ${c}`); }
});

test('every build\u2019s button opens the calculator on its class and ascendancy, with a tree that hangs together', () => {
  const at = new Map(TREE.nodes.map(n => [n.id, n])), near = new Map(TREE.nodes.map(n => [n.id, []])); TREE.nodes.forEach(n => (n.e || []).forEach(([t]) => { near.get(n.id).push(t); near.get(t).push(n.id); }));
  const cards = new Map(BUILDS.builds.map(b => [b.name, goOf(b)]).filter(x => x[1]).map(([n, m]) => [n, [m[1], unzip(m[2])]]));
  for (const b of BUILDS.builds) {
    const [slug, s] = cards.get(b.name) || []; if (!slug) { assert.ok(html[`build-${b.slug}.html`].includes('No tree yet'), b.name); continue; } assert.strictEqual(s.k || CALC[slug].job.class, b.cls, b.name); assert.strictEqual(s.a[0], b.asc); assert.strictEqual(s.n, b.name);
    const ids = (slug === 'own' ? s.p : treeOf(slug, s)).map(i => +String(i).split(':')[0]), has = new Set(ids); assert.strictEqual(has.size, ids.length, b.name); if (!ids.length) continue; assert.ok(ids.length <= 88, b.name);
    const seen = new Set(), ring = TREE.nodes.filter(n => n.c && n.c.includes(b.cls)).map(n => n.id); while (ring.length) near.get(ring.pop()).forEach(k => { if (has.has(k) && !seen.has(k)) { seen.add(k); ring.push(k); } }); assert.strictEqual(seen.size, has.size, b.name + ': every point has a way to it');
  }
});

test('calculator: a build card opens at the figure the build\u2019s own page gives', async () => {
  const JEWELS = JSON.parse(fs.readFileSync(path.join(DATA, 'tree-jewels.json'), 'utf8')).builds, e = await calcEngine(), cards = new Map(BUILDS.builds.map(b => [b.name, goOf(b)]).filter(x => x[1] && x[1][1] !== 'own').map(([n, m]) => [n, [m[1], unzip(m[2])]])), OTHERS = JSON.parse(fs.readFileSync(path.join(DATA, 'others.json'), 'utf8')); let n = 0;
  for (const b of BUILDS.builds.filter(x => cards.has(x.name))) {
    const [slug, s] = cards.get(b.name), st = STARTS[b.slug], x = CALC[slug] || st.start || OTHERS[slug], y = b.onTree.find(o => o.own && o.slug === slug), jewel = JEWELS[b.slug], want = st ? st.d : y ? y.with : b.own ? b.own.full.plans[0].d : (b.onTree.find(o => o.slug === slug) || {}).with; if (n++ % 3 && !st && !(b.own || {}).pair && s.t === 'none') continue; // every third, and any with two big swords: each takes a second or two
    const set = treeOf(slug, s); e.job(s.k ? Object.assign({}, x.job, { class: s.k }) : x.job, 65); if (x.far && s.t !== 'none' || s.f) e.ask({ cmd: 'distance', tenths: s.f ? s.f.enemyDistance : 61 }); if (s.a) e.ask({ cmd: 'ascend', name: s.a[0], take: s.a.slice(1), set });
    const r = e.ask({ cmd: 'change', supports: s.g, mods: s.l, items: s.i, set }); assert.ok(!r.bad, b.name); if (s.x) { const more = e.ask({ cmd: 'change', supports: s.g, mods: s.l, items: s.i, set, extra: s.x }); assert.ok(more.now.d > r.now.d, `${b.name}: ${s.x.add} is counted beside it`); e.ask({ cmd: 'change', supports: s.g, mods: s.l, items: s.i, set, extra: { gem: null, add: [], off: [] } }); } if (jewel) { assert.ok(Math.abs(jewel.was / want - 1) < 1e-3, `${b.name}: ${jewel.was} for ${want}`); assert.ok(Math.abs(r.now.d / jewel.d - 1) < 1e-3, `${b.name}: ${r.now.d} for ${jewel.d}`); } else assert.ok(Math.abs(r.now.d / want - 1) < 1e-5, `${b.name}: ${r.now.d} for ${want}`);
  }
  assert.ok(n >= 10, String(n));
});

test('calculator: a second two-handed sword counts for as long as Giant\u2019s Blood is in the tree', async () => {
  const e = await calcEngine(), s = unzip(goOf({ slug: 'greatsword-master-at-arms' })[2]), GIANT = '32349', set = s.p.flatMap(p => p[1]), no = set.filter(i => i !== GIANT), sword = s.i['Weapon 2']; assert.ok(sword && set.includes(GIANT));
  e.job(CALC.eviscerate.job, 65); e.ask({ cmd: 'ascend', name: s.a[0], take: s.a.slice(1), set }); const go = (l, items) => e.ask({ cmd: 'change', supports: s.g, mods: s.l, set: l, items }), d = l => e.ask({ cmd: 'eval', sets: [l] })[0].d;
  const one = go(set).now.d, both = go(set, { 'Weapon 2': sword }).now.d; assert.ok(both > 1.5 * one, `${one} to ${both}`); assert.strictEqual(d(set), both); assert.ok(Math.abs(d(no) / one - 1) < 1e-9, 'a quick look without the passive counts one');
  e.ask({ cmd: 'trylines', set, tries: [[], ['50% increased Damage']] }); assert.strictEqual(d(set), both, 'after lines are tried');
  const off = go(no); assert.deepStrictEqual([].concat(off.cleared), ['Weapon 2']); assert.strictEqual(off.now.d, go(no).now.d); assert.strictEqual(go(no, { 'Weapon 2': sword }).bad, 'hands'); assert.strictEqual(go(set, { 'Weapon 2': sword }).now.d, both);
});

test('calculator: a skill on another class starts where that class starts, and its own points count', async () => {
  const e = await calcEngine(), x = CALC['gas-arrow'], plan = JSON.parse(fs.readFileSync(path.join(DATA, 'planner-ids.json'), 'utf8'))['gas-arrow-infiltrator']; e.job(Object.assign({}, x.job, { class: 'Shadow' }), 65);
  const [bare, full] = e.ask({ cmd: 'eval', sets: [[], plan] }); assert.ok(bare.d > 0 && full.d > 2 * bare.d, `${bare.d} to ${full.d}`);
});

// own.js and look.js on a page made of stand-ins: enough to hold what they decide, not how it looks
function ownBench() {
  const node = () => ({ hidden: false, value: '', textContent: '', dataset: {}, options: [], appendChild() {}, addEventListener() {}, setAttribute() {}, focus() {}, querySelector: () => null, querySelectorAll: () => [], classList: { add() {}, remove() {}, toggle() {} } }), ids = {}, $ = id => ids[id] || (ids[id] = node());
  const C = require('../templates/words').CALC, window = {}, state = { cur: null, busy: false }, plain = i => +String(i).split(':')[0];
  vm.runInNewContext(fs.readFileSync(path.join(OUT, 'assets/calc/own.js'), 'utf8'), { window, document: { createElement: node }, Option: function () { return node(); } });
  const Q = { $, el: node, button: node, say: (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => o[k]), C, num: String, list: l => Array.from(l || []), plain, setOf: b => b.taken.flatMap(t => t.ids), ASC: 8, POINTS: 88, NOEXTRA: {}, level: () => 65, pointsAt: () => 88, picture: {}, cur: () => state.cur, at: () => null, busy: () => state.busy, web: () => null, paint() {}, change: f => { state.changed = (state.changed || 0) + 1; f(state.cur); }, draft: d => { state.cur = d; } };
  const own = window.WIW_OWN(Q); own.ready(JSON.parse(fs.readFileSync(path.join(OUT, 'assets/calc/tree.json'), 'utf8'))); return { own, state };
}
test('a build of your own: its address brings it back, and a broken or impossible one is turned away', () => {
  const { own } = ownBench(), cards = BUILDS.builds.map(goOf).filter(m => m && m[1] === 'own').map(m => unzip(m[2])); assert.ok(cards.length >= 2);
  for (const s of cards) { const b = own.unpack(s); assert.ok(b, s.n); assert.deepStrictEqual(JSON.parse(JSON.stringify(own.packed(b))), JSON.parse(JSON.stringify(Object.assign({}, s, { a: s.a.map(String), p: s.p }))), s.n); assert.ok(own.spentOf(b) <= 8, s.n); }
  const good = cards.find(s => s.p.length); for (const bad of [null, {}, { k: 'Nobody', p: [] }, { k: good.k, p: 'x' }, { k: good.k, p: [good.p[good.p.length - 1]].concat([999999]) }, { k: good.k, a: ['Titan'], p: [] }, { k: good.k, p: good.p.concat(good.p[0]) }, { k: good.k, p: [good.p[Math.floor(good.p.length / 2)]] }]) assert.strictEqual(own.unpack(bad), null, JSON.stringify(bad));
  assert.strictEqual(own.unpack({ k: good.k, p: good.p.concat(999999) }).taken[0].ids.length, good.p.length, 'one passive the tree no longer has: the rest stands');
  const i = TREE.asc.findIndex(a => a.n === 'Deadeye'), all = TREE.nodes.filter(n => n.a === i && n.t === 'Notable').map(n => String(n.id)); assert.strictEqual(own.unpack({ k: 'Ranger', a: ['Deadeye', ...all.slice(0, 8)], p: [] }), null, 'more than 8 ascendancy points');
});
test('a build of your own: no more than 8 ascendancy points, another class can be undone, and nothing is picked while something loads', () => {
  const { own, state } = ownBench(), i = TREE.asc.findIndex(a => a.n === 'Deadeye'); own.pick('Ranger', 'Deadeye'); for (const n of TREE.nodes.filter(n => n.a === i && n.t === 'Notable')) own.ascPress(n.id);
  assert.strictEqual(own.spentOf(state.cur), 8); const was = state.cur; was.for = 'Ranger|Deadeye'; own.pick('Witch', 'Lich'); assert.strictEqual(state.cur.cls, 'Witch'); const back = state.cur.past[state.cur.past.length - 1]; assert.strictEqual(back.cls, 'Ranger'); assert.strictEqual(back.ascs.length, was.ascs.length); assert.ok(!('for' in back), 'the tree on show is drawn again for the class it goes back to');
  state.busy = true; own.pick('Warrior', 'Titan'); assert.strictEqual(state.cur.cls, 'Witch');
});
test('a pick is only called wasted for wording the sums can judge', () => {
  const src = fs.readFileSync(path.join(OUT, 'assets/calc/look.js'), 'utf8'), from = src.indexOf('MAYBE = '), to = src.indexOf(', rank = '); assert.ok(from > 0 && to > from);
  const Q = { RECOVERS: /regenerat|leech/i, picture: { fixed: () => false }, at: () => ({ mine: false }) }, can = new Function('Q', 'ASKS', 'const ' + src.slice(from, to) + '; return can;')(Q, /if you |chance to/i);
  for (const l of ['20% increased Spell Damage', '30% increased Spell Damage while wielding a Martial Weapon', '12% increased Fire Damage', '10% increased Cast Speed']) assert.ok(can([l]), l);
  for (const l of ['20% increased maximum Mana', '30% increased Damage against Rare and Unique Enemies', '20% increased Thorns damage', '30% increased Armour', '16% increased maximum Energy Shield', 'Allies in your Presence deal 20% increased Damage', '40% increased Critical Damage Bonus if you haven\u2019t dealt a Critical Hit Recently']) assert.ok(!can([l]), l);
  assert.ok(!can([]));
});
