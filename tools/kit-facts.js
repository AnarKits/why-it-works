#!/usr/bin/env node
/*
  What the kits mean for the figures, as one JSON object on standard output; tools/make-pages.py reads it.
    main    the skill the build is counted on
    from    where its figures come from: "own" (tools/sums/builds/<build>.json, made by tools/sums/dress.py), "page" (the skill's own page,
            whose job wears just what the kit says), or null when no job does
    diff    where that job and the kit part ways; empty, or the pages are not made
    same    the build's other worked skills whose own pages count them with the weapon this build holds: only their figures may be quoted
*/
'use strict';
const fs = require('fs'), path = require('path'), K = require('../site/checks/kit');
const ROOT = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), has = f => fs.existsSync(path.join(ROOT, f));
const ctx = K.context(ROOT), slugOf = n => n.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-');
const play = read('content/builds/play.json').builds, starts = has('data/build-starts.json') ? read('data/build-starts.json') : {}, out = {};
for (const b of read('content/builds/builds.json').builds) {
  const f = `content/builds/kits/${b.slug}.json`; if (!has(f)) continue;
  const kit = read(f), main = (play[b.slug] || {}).main || b.parts[0].name, jobOf = n => has(`content/${slugOf(n)}.json`) && has(`tools/sums/jobs/${slugOf(n)}.json`) ? read(`tools/sums/jobs/${slugOf(n)}.json`) : null;
  const own = has(`tools/sums/builds/${b.slug}.json`) ? read(`tools/sums/builds/${b.slug}.json`) : null, start = own ? null : starts[b.slug], page = start ? null : jobOf(main); // start: the build was counted by tools/calc/build-starts.py, on gear and gems of its own
  const job = own || page, diff = job ? K.sameAsSums(kit, job, { build: b, main }, ctx) : start && String(start.gems) !== String((kit.gems || {})[start.skill] || []) ? ['the supports have changed: run tools/calc/build-starts.py again'] : [];
  out[b.slug] = { main, from: own ? 'own' : page && page.class === b.cls ? 'page' : null, diff, worked: !!page,
    same: b.parts.map(p => p.name).filter(n => n !== main && !(kit.apart || []).includes(n) && K.pageHolds(n, kit, jobOf(n), { build: b }, ctx)) };
}
if (process.argv[2] === '--list') for (const [s, x] of Object.entries(out)) { console.log(s, '|', x.main, '|', x.from, '| also holds:', x.same.join(', ')); x.diff.forEach(d => console.log('     ', d)); }
else process.stdout.write(JSON.stringify(out));
