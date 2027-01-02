#!/usr/bin/env node
/*
  build.js: the page maker for AnarKit's RespeKit.

  How to run it, from the project folder:   node site/build.js
  How to test it:                           node --test site/test/

  It reads data/names.json, data/names-words.json and every file in data/pages/, and writes
  the finished site into docs/: one page for each skill file and each unique item's file, the
  home page, the one page for names that are not worked out yet, "How we work it out", the
  page shown when an address has no page, and the shared files in docs/assets/. It needs nothing
  but Node: no packages. docs/ is emptied and written afresh each time, so never edit a file
  there by hand.

  The site never works out a game number, a price or a trade address. It prints fields of the
  data. If the data is wrong or missing, this script stops and says which file and what.
*/
'use strict';

const fs = require('fs');
const { tagsOf } = require('./templates/tags');
const { termsOf } = require('./templates/terms');
const path = require('path');
const { skillPage } = require('./templates/skill');
const { listPage, namePage } = require('./templates/home');
const { itemPage } = require('./templates/item');
const { howPage, creditsPage, notFoundPage } = require('./templates/pages');
const { rate } = require('./static/rate');
const { minionPage, PAGES: MINION_PAGES } = require('./templates/minions');
const { patchPage, patchTerms } = require('./templates/patch');
const { calcPage, openBuild } = require('./templates/calc');
const { buildsPage, buildPage, hrefOf } = require('./templates/builds');
const P = require('./templates/parts');
const W = require('./templates/words');

const ROOT = path.join(__dirname, '..');
const FILE_LIMIT = 900; // a guard against a runaway build; the private preview takes 256 files at a time, so a big change goes up in parts
const RESERVED = new Set(['index', 'name', '404', 'assets', 'how', 'builds', 'squire', 'demon-magus', 'spectres', 'calculator', 'skills', 'items', 'patch', 'credits', 'own']);
// Where the site lives on GitHub Pages. Only 404.html uses it: every other page's links are relative.
const SITE_BASE = '/why-it-works/';
const MAKERS = { skill: skillPage, item: itemPage };

function readJson(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { throw new Error(`Cannot read ${file}: ${e.message}`); }
  try { return JSON.parse(text); } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`); }
}

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function countFiles(dir) {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) n += e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1;
  return n;
}

// A {token} left in our own text, other than a {w:Name} mark, is one the data maker forgot to fill.
// The text is left out and the build says where, so a visitor never reads a raw token.
function dropUnfilled(value, where, warnings) {
  if (Array.isArray(value)) { value.forEach((v, i) => { value[i] = dropUnfilled(v, `${where}[${i}]`, warnings); }); return value; }
  if (value && typeof value === 'object') {
    for (const k of Object.keys(value)) {
      if (k === 'tree' || k === 'url' || k === 'words') continue;
      value[k] = dropUnfilled(value[k], `${where}.${k}`, warnings);
    }
    return value;
  }
  if (typeof value === 'string' && /[{}]/.test(value.replace(/\{w:[^{}]*\}/g, ''))) {
    warnings.push(`${where} holds an unfilled token and was left off the page: "${value}"`);
    return null;
  }
  return value;
}

// Every sum a page prints must come out when a reader keys it in from the figures as shown: within
// 1 in 100 of its result as the page shows it (a damage figure under 100 is shown to one decimal
// place; the sums of "Staying alive" are whole). This is a check on the data, not a new number:
// nothing worked out here is printed. A sum that misses stops the build, so it never reaches a page.
function sumsThatMiss(value, where, out) {
  if (Array.isArray(value)) value.forEach((v, i) => sumsThatMiss(v, `${where}[${i}]`, out));
  else if (value && typeof value === 'object') {
    if (Array.isArray(value.links) && typeof value.result === 'number') {
      let total = NaN;
      for (const l of value.links) {
        const v = Number(String(l.shown).replace(/,/g, ''));
        if (l.sign === 'start') total = v;
        else if (l.sign === '\u00d7') total *= v;
        else if (l.sign === '+') total += v;
        else if (l.sign === '\u00f7') total /= v;
        else if (l.sign === '\u2212') total -= v;
        else total = NaN;
      }
      const shown = Number((/\.alive\b/.test(where) ? P.num(value.result) : P.dmg(value.result)).replace(/,/g, ''));
      if (!(Math.abs(total - shown) <= Math.abs(shown) * 0.01)) out.push(`${where}: its figures as shown come to ${Number(total).toFixed(2)}, and the page shows ${shown}`);
    }
    for (const k of Object.keys(value)) if (k !== 'tree') sumsThatMiss(value[k], `${where}.${k}`, out);
  }
  return out;
}

function build(opts) {
  const o = opts || {};
  const dataDir = o.dataDir || path.join(ROOT, 'data');
  const outDir = o.outDir || path.join(ROOT, 'docs');
  const staticDir = path.join(__dirname, 'static');
  const warnings = [], skipped = [], built = [];

  const namesFile = readJson(path.join(dataDir, 'names.json'));
  if (!Array.isArray(namesFile.names)) throw new Error('data/names.json has no "names" list.');
  const words = readJson(path.join(dataDir, namesFile.words || 'names-words.json'));

  // every page file, in name order
  const pagesDir = path.join(dataDir, 'pages');
  const pages = fs.readdirSync(pagesDir).filter(f => f.endsWith('.json')).sort().map(f => {
    const page = readJson(path.join(pagesDir, f));
    if (!page.slug || !/^[a-z0-9-]+$/.test(page.slug) || RESERVED.has(page.slug)) throw new Error(`data/pages/${f}: its "slug" must be lower-case letters, digits and hyphens, and not a name the site uses itself.`);
    if (page.slug + '.json' !== f) throw new Error(`data/pages/${f}: its "slug" is "${page.slug}", which does not match the file's name.`);
    const off = sumsThatMiss(page, `data/pages/${f}`, []);
    if (off.length) throw new Error(`${off.length} sum${off.length === 1 ? '' : 's'} cannot be keyed through from the figures shown (within 1 in 100 of the result as shown). The first: ${off[0]}`);
    return dropUnfilled(page, `data/pages/${f}`, warnings);
  });

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'assets', 'fonts'), { recursive: true });
  write(path.join(outDir, '.nojekyll'), '');

  // the shared files: one stylesheet, one script, the tab icon, the fonts and their licences
  for (const f of ['app.css', 'app.js', 'icon.svg', 'stars.svg']) fs.copyFileSync(path.join(staticDir, f), path.join(outDir, 'assets', f));
  for (const f of fs.readdirSync(path.join(staticDir, 'fonts'))) fs.copyFileSync(path.join(staticDir, 'fonts', f), path.join(outDir, 'assets', 'fonts', f));

  // which files become pages: a kind the site has no template for is left out, and said
  const statusOf = new Map();
  for (const page of pages) {
    if (MAKERS[page.kind]) statusOf.set(page.slug, page.status.label);
    else skipped.push(`${page.slug} (kind "${page.kind}": no template for it yet)`);
  }

  // Where a name is used on a worked page: its step there, or that page's "What you wear". Each entry
  // gets the address its link goes to; a page that was not made is left out.
  const topLevel = new Map(pages.filter(p => p.kind === 'skill').map(p => [p.slug, Math.max(...Object.keys(p.byLevel).map(Number))]));
  const usedOn = list => (list || []).filter(u => statusOf.has(u.slug) && topLevel.has(u.slug)).map(u => {
    const isStep = u.step !== null && u.step !== undefined;
    const page = pages.find(p => p.slug === u.slug);
    if (isStep && !page.steps.some(s => s.n === u.step)) throw new Error(`data/names.json: ${u.name} has no step ${u.step}.`);
    return isStep ? { slug: u.slug, name: u.name, step: u.step, href: `index.html#${u.slug}` }
      : { slug: u.slug, name: u.name, step: null, gear: u.gear || null, href: `index.html#${u.slug}` };
  });

  // what each unique item did for the worked skills
  const tried = readJson(path.join(dataDir, 'uniques-tried.json'));
  for (const [slug, t] of Object.entries(tried.items)) for (const u of t.on || []) if (!statusOf.has(u.slug)) throw new Error(`data/uniques-tried.json: ${slug} names ${u.slug}, which has no page.`);
  const bestOf = slug => { const t = tried.items[slug]; if (!t || !t.on) return null; const all = t.on.slice(0, 1).concat(Object.values(t.low || {}).map(w => w.top)).map(u => u.gain); return all.length ? Math.max(...all) : null; };

  const others = readJson(path.join(dataDir, 'others.json')); // skills with no page, that the calculator can still start from
  // the names: a name counts as worked out here only if its page was really made
  // the class our tree for a skill starts from, and what our build of it holds: only the list of skills shows these
  const calcOf = readJson(path.join(dataDir, 'calc.json')), startOf = slug => { const x = calcOf[slug] || others[slug]; return x ? { cls: x.job.class, holds: x.weapon ? x.weapon[0].toUpperCase() + x.weapon.slice(1) : '' } : {}; };
  const names = namesFile.names.map(n => {
    const made = statusOf.has(n.slug);
    if (n.worked && !made && !pages.some(p => p.slug === n.slug)) warnings.push(`data/names.json calls "${n.name}" worked, but data/pages/ holds no ${n.slug}.json.`);
    const out = { name: n.name, kind: n.kind, slug: n.slug, worked: made, type: n.type || null, sub: n.sub || null };
    out.tags = tagsOf(n.kind === 'Skill' ? Object.assign({}, n, startOf(n.slug)) : n, bestOf(n.slug));
    if (n.see) out.see = n.see;
    if (n.to) out.to = n.to;
    if (bestOf(n.slug)) out.best = bestOf(n.slug);
    else if (!made && tried.items[n.slug] && tried.items[n.slug].on) out.tried = true;
    if (made) out.status = statusOf.get(n.slug);
    else if (others[n.slug]) out.calc = true;
    else if (n.usedOn && usedOn(n.usedOn).length) out.usedOn = usedOn(n.usedOn);
    return out;
  });
  // support gems and named passives that are a step on a worked page: not names of their own, but findable
  const also = (namesFile.also || []).map(a => ({ name: a.name, kind: a.kind, slug: a.slug, usedOn: usedOn(a.usedOn) })).filter(a => a.usedOn.length);
  for (const a of also) if (names.some(n => n.slug === a.slug)) throw new Error(`data/names.json: "${a.slug}" is in both "names" and "also".`);
  for (const slug of built) if (!names.some(n => n.slug === slug)) warnings.push(`${slug}.html was made, but data/names.json does not list "${slug}": search will not find it.`);
  const worked = names.filter(n => n.worked).sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'Skill' ? -1 : 1))
    .map(n => { const p = pages.find(x => x.slug === n.slug); return Object.assign({}, n, { lead: p.lead, weapon: p.weaponWord || null }); }); // only the home list shows these
  const ratings = readJson(path.join(dataDir, 'ratings.json'));
  const setups = readJson(path.join(dataDir, 'setups.json'));
  const site = { treeMap: readJson(path.join(dataDir, 'tree-map.json')), treeJewels: fs.existsSync(path.join(dataDir, 'tree-jewels.json')) ? readJson(path.join(dataDir, 'tree-jewels.json')) : null, setups, setupPages: readJson(path.join(dataDir, 'setup-pages.json')), calc: readJson(path.join(dataDir, 'calc.json')), wear: readJson(path.join(dataDir, 'wear.json')), ratings, classOf: Object.fromEntries(pages.map(p => [p.slug, p.class])), names, worked, tried: tried.items, byName: new Map(names.map(n => [n.name, n])) };

  // the foot of every page says how old the data is
  const fresh = pages.find(p => p.pob && p.pob.date && p.status.gameVersion); Object.assign(P.DATED, fresh ? { v: fresh.status.gameVersion, date: P.date(fresh.pob.date) } : {});

  // the pages
  for (const page of pages) {
    if (!MAKERS[page.kind]) continue;
    let html;
    try { html = MAKERS[page.kind](page, site); } catch (e) { throw new Error(`data/pages/${page.slug}.json: ${e.message}`); }
    write(path.join(outDir, page.slug + '.html'), html);
    built.push(page.slug);
  }

  write(path.join(outDir, 'assets', 'names.js'),
    '/* The list of every name the site knows: the skills a player picks as a gem, the support gems, the unique items and the keystones. Made by site/build.js from data/names.json. It sets one global for the search. */\n' +
    'window.WIW_NAMES = ' + JSON.stringify({ made: namesFile.made, gameVersion: namesFile.gameVersion, league: namesFile.league, names: names.map(({ tags, ...n }) => n), also, places: P.PLACES }) + ';\n');
  const cards = {};
  for (const n of names.concat(also)) {
    const c = words[n.slug];
    if (c) cards[n.slug] = { name: c.name, kind: c.kind, sub: c.sub || null, req: c.req || null, lines: c.lines || [], prose: !!c.prose, tabs: c.tabs, foot: c.foot };
  }
  // the game's own terms: what each means, and every name that carries it. A page asks for this file the first time it shows the game's words
  const terms = termsOf(readJson(path.join(__dirname, '..', 'content', 'terms.json')), cards, namesFile.names);
  for (const n of names) if (/^term-/.test(n.slug)) throw new Error(`${n.slug}: an address that starts with "term-" belongs to the game's terms.`);
  write(path.join(outDir, 'assets', 'terms.js'), fs.readFileSync(path.join(staticDir, 'terms.js'), 'utf8') +
    '/* The game\'s own terms, from content/terms.json, and which names carry each. Made by site/build.js. */\nwindow.WIW_TERMS = ' + JSON.stringify(terms) + ';\n');
  // a support gem's words come only when one is opened: 658 of them would double what every other name waits for
  write(path.join(outDir, 'assets', 'names-words-support.js'), '/* The game\'s own words for every support gem. Made by site/build.js from data/names-words.json; name.html asks for it when a support gem is opened. */\n' +
    'Object.assign(window.WIW_WORDS, ' + JSON.stringify(Object.fromEntries(Object.entries(cards).filter(([, c]) => c.kind === 'Support gem'))) + ');\n');
  write(path.join(outDir, 'assets', 'names-words.js'),
    '/* The game\'s own words for every name, letter for letter. Made by site/build.js from data/names-words.json. It sets one global, read only by name.html. */\n' +
    'window.WIW_WORDS = ' + JSON.stringify(Object.fromEntries(Object.entries(cards).filter(([, c]) => c.kind !== 'Support gem'))) + ';\n' +
    '// what each unique item did for the worked skills, or why it was not tried\n' +
    'window.WIW_TRIED = ' + JSON.stringify(tried.items) + ';\n');

  // the builds people play, and a page for each
  const builds = readJson(path.join(dataDir, 'builds.json'));
  Object.assign(site, { builds, others, plans: readJson(path.join(dataDir, 'planner-ids.json')), starts: readJson(path.join(dataDir, 'build-starts.json')) });
  // what each build wears where its own page counts it, so that its card opens the Calculator in the same gear
  const jobs = path.join(__dirname, '..', 'tools', 'sums', 'builds'); site.wears = Object.fromEntries(fs.readdirSync(jobs).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), readJson(path.join(jobs, f)).levels['65'].items]));
  write(path.join(outDir, 'builds.html'), buildsPage(builds, site));
  for (const b of builds.builds) write(path.join(outDir, hrefOf(b)), buildPage(b, builds, site, pages));
  for (const m of MINION_PAGES) write(path.join(outDir, m.file), minionPage(m.who, setups, builds, site));
  // the calculator: its page, the engine, and what each skill starts from
  const calcDir = path.join(outDir, 'assets', 'calc'); fs.mkdirSync(calcDir);
  for (const f of fs.readdirSync(path.join(staticDir, 'calc'))) fs.copyFileSync(path.join(staticDir, 'calc', f), path.join(calcDir, f));
  for (const f of ['rate.js', 'star-draw.js']) fs.copyFileSync(path.join(staticDir, f), path.join(calcDir, f));
  // what the site says about each skill's scores is the same here as on its own page
  const calc = site.calc;
  for (const k of Object.keys(ratings.skills)) if (!calc[k]) throw new Error(`data/calc.json has no ${k}: run tools/calc/skills.py`);
  // the gem's own tags go with each, so that the page can tell which passives speak of it
  const all = Object.assign({}, others, Object.fromEntries(Object.entries(site.starts).filter(([, x]) => x.start).map(([k, x]) => [k, x.start])), calc), gemTags = new Map(names.filter(n => n.sub).map(n => [n.slug, n.sub.split(', ')]));
  for (const k of Object.keys(all)) if (gemTags.has(k)) all[k] = Object.assign({}, all[k], { tags: gemTags.get(k) });
  // the line each takes through the campaign (tools/gold-line.mjs)
  const goldLines = path.join(dataDir, 'gold-lines.json'), lines = fs.existsSync(goldLines) ? readJson(goldLines) : {}; for (const k of Object.keys(all)) if (lines[k]) all[k] = Object.assign({}, all[k], { line: lines[k] });
  write(path.join(calcDir, 'skills.json'), JSON.stringify(all));
  // the trade searches: for each skill, at each level the sums were done at, the search for each slot. A person presses them; nothing here ever does
  const seen = new Map(), slotOf = { body: 'Body Armour', belt: 'Belt', boots: 'Boots', amulet: 'Amulet', ring1: 'Ring 1', ring2: 'Ring 2', helmet: 'Helmet', gloves: 'Gloves' }, ref = u => { if (!seen.has(u)) seen.set(u, seen.size); return seen.get(u); };
  const trade = Object.fromEntries(pages.filter(p => p.kind === 'skill').map(p => [p.slug, Object.fromEntries(p.levels.map(l => { const at = p.byLevel[l], w = at.weapon && at.weapon.trade, main = (calc[p.slug].job.levels[l].items || {})['Weapon 1'] ? 'Weapon 1' : 'Weapon 2'; return [l, Object.assign(w ? { [main]: ref(w.url) } : {}, Object.fromEntries(Object.entries(at.gearTrade || {}).map(([s, t]) => [slotOf[s], ref(t.url)])))]; }))]));
  write(path.join(calcDir, 'trade.json'), JSON.stringify({ urls: Array.from(seen.keys()), skills: trade }));
  const links = readJson(path.join(dataDir, 'unique-links.json')), apart = n => links.not.filter(p => p.slice(0, 2).includes(n)).map(p => p.find(m => m !== n)); // the uniques known to do more together (tools/links.py)
  write(path.join(calcDir, 'uniques.json'), JSON.stringify(readJson(path.join(dataDir, 'unique-items.json')).map(x => Object.assign({}, x, links.links[x.n] && { w: links.links[x.n] }, apart(x.n).length && { a: apart(x.n) }))));
  fs.copyFileSync(path.join(dataDir, 'sets.json'), path.join(calcDir, 'combos.json')); // sets of uniques, worked out beforehand (tools/sets.mjs)
  fs.copyFileSync(path.join(dataDir, 'tree-map.json'), path.join(calcDir, 'tree.json'));
  write(path.join(outDir, 'index.html'), calcPage(calc, others, ratings, readJson(path.join(dataDir, 'game-rules.json'))));
  // patch notes: the page, what it looks for, and the reader
  write(path.join(outDir, 'patch.html'), patchPage());
  fs.copyFileSync(path.join(staticDir, 'patch.js'), path.join(outDir, 'assets', 'patch.js'));
  write(path.join(outDir, 'assets', 'patch-names.js'), '/* The names patch.html looks for, and the builds each is in. Made by site/build.js. */\nwindow.WIW_PATCH = ' +
    JSON.stringify({ say: W.PATCH.say, builds: Object.fromEntries(builds.builds.map(b => [b.slug, b.name])), terms: patchTerms({ names, also, builds }) }) + ';\n');

  const goodAt = slug => (ratings.skills[slug] && !ratings.skills[slug].skip ? rate(ratings.skills[slug]).good : []);
  write(path.join(outDir, 'skills.html'), listPage(Object.assign({}, site, { names: names.map(n => { const w = worked.find(x => x.slug === n.slug); return Object.assign({ good: goodAt(n.slug) }, n, startOf(n.slug), w ? { lead: w.lead } : {}); }) }), 'skills'));
  write(path.join(outDir, 'items.html'), listPage(Object.assign({}, site, { terms }), 'items'));
  write(path.join(outDir, 'supports.html'), listPage(site, 'supports'));
  write(path.join(outDir, 'name.html'), namePage(site));
  // "How we work it out" names how many names there are and how old the data is: all read from the data
  const dated = pages.find(p => p.pob && p.pob.date) || {};
  const priced = pages.find(p => p.prices && p.prices.date) || {};
  write(path.join(outDir, 'how.html'), howPage(site, {
    names: P.num(names.filter(n => n.kind !== 'Spectre').length),    // a monster guides name has no wording: it is found by name, and not counted here
    pobDate: dated.pob ? P.date(dated.pob.date) : '',
    pricesDate: priced.prices ? P.date(priced.prices.date) : '',
    league: (priced.prices && priced.prices.league) || namesFile.league || '',
  }));
  const text = f => fs.readFileSync(f, 'utf8'), font = n => text(path.join(staticDir, 'fonts', `LICENSE-${n}.txt`)), hanken = font('hanken-grotesk'), bricolage = font('bricolage-grotesque'), homeOf = t => (/^Copyright.*?\((https:[^)]+)\)/m.exec(t) || [])[1];
  write(path.join(outDir, 'credits.html'), creditsPage({ builds, played: readJson(path.join(dataDir, 'squire-played.json')), fontUrl: { hanken: homeOf(hanken), bricolage: homeOf(bricolage) },
    texts: { engine: text(path.join(calcDir, 'LICENCES.txt')), saira: font('saira'), hanken, bricolage, own: text(path.join(__dirname, '..', 'LICENSE')) } }));
  write(path.join(outDir, '404.html'), notFoundPage(site, SITE_BASE));

  // the trees a page offers as a file for the game's own Build Planner, and no other
  const planner = path.join(dataDir, 'planner'), linked = new Set(fs.readdirSync(outDir).filter(f => f.endsWith('.html')).flatMap(f => [...fs.readFileSync(path.join(outDir, f), 'utf8').matchAll(/href="planner\/([\w.-]+)"/g)].map(m => m[1])));
  if (linked.size) { fs.mkdirSync(path.join(outDir, 'planner')); for (const f of linked) fs.copyFileSync(path.join(planner, f), path.join(outDir, 'planner', f)); }

  const files = countFiles(outDir);
  if (files >= FILE_LIMIT) throw new Error(`docs/ holds ${files} files. The limit is fewer than ${FILE_LIMIT}.`);
  return { built, skipped, warnings, files, outDir, bare: () => builds.builds.map(b => [b.slug, openBuild(b, Object.assign({}, site, { treeJewels: null }))]) };
}

if (require.main === module) {
  try {
    const r = build();
    console.log(`Made ${r.built.length} pages (${r.built.join(', ')}), the builds, the home page, name.html, how.html and 404.html in ${path.relative(process.cwd(), r.outDir) || '.'}: ${r.files} files.`);
    r.skipped.forEach(s => console.log('Left out: ' + s));
    r.warnings.forEach(w => console.log('Check the data: ' + w));
  } catch (e) {
    console.error('The site was not made. ' + e.message);
    process.exit(1);
  }
}

module.exports = { build };
