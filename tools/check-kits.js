#!/usr/bin/env node
/* Holds every build's kit to the game's rules and prints what it breaks.   usage: node tools/check-kits.js [build ...] */
'use strict';
const fs = require('fs'), path = require('path'), K = require('../site/checks/kit');
const ROOT = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const ctx = K.context(ROOT), builds = read('content/builds/builds.json').builds, play = read('content/builds/play.json').builds;
// WIW_FIX names a folder of corrections not yet written into the two shared files: <build>.json = { build: {...}, play: {...} }, each field replacing the one of that name (null removes it)
const fix = slug => { const f = process.env.WIW_FIX && path.join(process.env.WIW_FIX, slug + '.json'); return f && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; };
const over = (a, b) => { const o = Object.assign({}, a, b || {}); for (const k of Object.keys(o)) if (o[k] === null) delete o[k]; return o; };
let n = 0;
for (const b of builds.filter(b => process.argv.length < 3 || process.argv.slice(2).includes(b.slug))) {
  const f = `content/builds/kits/${b.slug}.json`;
  const problems = fs.existsSync(path.join(ROOT, f)) ? K.check(read(f), { build: over(b, fix(b.slug).build), play: over(play[b.slug] || {}, fix(b.slug).play) }, ctx) : [{ rule: 'kit', msg: 'no kit' }];
  n += problems.length; console.log(`${problems.length ? 'NO ' : 'ok '} ${b.slug}`); for (const p of problems) console.log(`      ${p.rule}: ${p.msg}`);
}
console.log(n ? `${n} problems` : 'every kit is sound'); process.exit(n ? 1 : 0);
