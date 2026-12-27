#!/usr/bin/env node
/*
  build.js: the page maker for Why it works.

  How to run it, from the project folder:   node site/build.js
  How to test it:                           node --test site/test/

  It reads data/names.json, data/names-words.json and every file in data/pages/, and writes
  the finished site into docs/: one page for each skill file, the home page, the one page for
  names that are not worked out yet, and the shared files in docs/assets/. It needs nothing
  but Node: no packages. docs/ is emptied and written afresh each time, so never edit a file
  there by hand.

  The site never works out a game number, a price or a trade address. It prints fields of the
  data. If the data is wrong or missing, this script stops and says which file and what.
*/
'use strict';

const fs = require('fs');
const path = require('path');
const { skillPage } = require('./templates/skill');
const { homePage, namePage } = require('./templates/home');

const ROOT = path.join(__dirname, '..');
const FILE_LIMIT = 250; // the private preview serves a flat folder with fewer files than this
const RESERVED = new Set(['index', 'name', '404', 'assets', 'how']);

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
    return dropUnfilled(page, `data/pages/${f}`, warnings);
  });

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'assets', 'fonts'), { recursive: true });
  write(path.join(outDir, '.nojekyll'), '');

  // the shared files: one stylesheet, one script, the fonts and their licences
  for (const f of ['app.css', 'app.js']) fs.copyFileSync(path.join(staticDir, f), path.join(outDir, 'assets', f));
  for (const f of fs.readdirSync(path.join(staticDir, 'fonts'))) fs.copyFileSync(path.join(staticDir, 'fonts', f), path.join(outDir, 'assets', 'fonts', f));

  // the pages
  const statusOf = new Map();
  for (const page of pages) {
    if (page.kind === 'skill') {
      let html;
      try { html = skillPage(page); } catch (e) { throw new Error(`data/pages/${page.slug}.json: ${e.message}`); }
      write(path.join(outDir, page.slug + '.html'), html);
      statusOf.set(page.slug, page.status.label);
      built.push(page.slug);
    } else {
      skipped.push(`${page.slug} (kind "${page.kind}": no template for it yet)`);
    }
  }

  // the names: a name counts as worked out here only if its page was really made
  const names = namesFile.names.map(n => {
    const made = statusOf.has(n.slug);
    if (n.worked && !made && !pages.some(p => p.slug === n.slug)) warnings.push(`data/names.json calls "${n.name}" worked, but data/pages/ holds no ${n.slug}.json.`);
    const out = { name: n.name, kind: n.kind, slug: n.slug, worked: made, type: n.type || null, sub: n.sub || null };
    if (made) out.status = statusOf.get(n.slug);
    return out;
  });
  for (const slug of built) if (!names.some(n => n.slug === slug)) warnings.push(`${slug}.html was made, but data/names.json does not list "${slug}": search will not find it.`);
  const worked = names.filter(n => n.worked).sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'Skill' ? -1 : 1));
  const site = { names, worked };

  write(path.join(outDir, 'assets', 'names.js'),
    '/* The list of every name the site knows: the skills a player picks as a gem, and the unique items. Made by site/build.js from data/names.json. It sets one global for the search. */\n' +
    'window.WIW_NAMES = ' + JSON.stringify({ made: namesFile.made, gameVersion: namesFile.gameVersion, league: namesFile.league, names }) + ';\n');
  const cards = {};
  for (const n of names) {
    const c = words[n.slug];
    if (c) cards[n.slug] = { name: c.name, kind: c.kind, sub: c.sub || null, req: c.req || null, lines: c.lines || [], prose: !!c.prose };
  }
  write(path.join(outDir, 'assets', 'names-words.js'),
    '/* The game\'s own words for every name, letter for letter. Made by site/build.js from data/names-words.json. It sets one global, read only by name.html. */\n' +
    'window.WIW_WORDS = ' + JSON.stringify(cards) + ';\n');

  write(path.join(outDir, 'index.html'), homePage(site));
  write(path.join(outDir, 'name.html'), namePage(site));

  const files = countFiles(outDir);
  if (files >= FILE_LIMIT) throw new Error(`docs/ holds ${files} files. The limit is fewer than ${FILE_LIMIT}.`);
  return { built, skipped, warnings, files, outDir };
}

if (require.main === module) {
  try {
    const r = build();
    console.log(`Made ${r.built.length} skill pages (${r.built.join(', ')}), the home page and name.html in ${path.relative(process.cwd(), r.outDir) || '.'}: ${r.files} files.`);
    r.skipped.forEach(s => console.log('Left out: ' + s));
    r.warnings.forEach(w => console.log('Check the data: ' + w));
  } catch (e) {
    console.error('The site was not made. ' + e.message);
    process.exit(1);
  }
}

module.exports = { build };
