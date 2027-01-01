#!/usr/bin/env node
/*
  lookup.js: what the library holds on a skill, an item or a term, in the game's own words.

    node tools/lookup.js Abyssus          a name: its kind, tags and every line of its tooltip
    node tools/lookup.js Shock            a term: the game's explanation, and how many names carry it
    node tools/lookup.js --find leech     every name and term with these letters in it

  For the team as much as for anyone: a game fact in a reply or a page is quoted from here, not recalled.
  What is not here is said to be not here. Nothing is guessed, and no near match is shown as the answer.
*/
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const J = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), 'utf8'));
const names = J('data', 'names.json'), words = J('data', 'names-words.json'), T = J('content', 'terms.json');
const { reader, slug } = require('../site/static/terms');
const args = process.argv.slice(2), find = args[0] === '--find', q = args.slice(find ? 1 : 0).join(' ').trim(), low = s => s.toLowerCase();
if (!q) { console.log('usage: node tools/lookup.js <name or term>   |   node tools/lookup.js --find <letters>'); process.exit(2); }
const from = `Game version ${names.gameVersion}. Path of Building's data; the library was made on ${names.made}.`;
// three support gems are not Path of Building's: their card carries where they were read
const fromOf = c => (c && c.foot ? `Game version ${names.gameVersion}. NOT Path of Building's data. ${c.foot}` : from);
const all = names.names.concat(names.also || []);

if (find) {
  const n = all.filter(x => low(x.name).includes(low(q))).map(x => `${x.name} (${x.kind})`), t = Object.keys(T.terms).filter(x => low(x).includes(low(q))).map(x => `${x} (term)`);
  console.log(n.concat(t).join('\n') || `Nothing in the library has "${q}" in its name.`);
  process.exit(0);
}
let hit = false;
for (const n of all.filter(x => low(x.name) === low(q))) {
  const c = words[n.slug]; hit = true;
  console.log(`${n.name}\n${n.kind}${c && c.sub ? '. ' + c.sub : ''}`);
  if (!c) { console.log('The library has its name and no tooltip.'); continue; }
  [].concat(c.req || []).forEach(l => console.log('  ' + l));
  (c.lines || []).forEach(l => console.log('  ' + l));
  (c.tabs || []).forEach(([name, lines]) => { console.log(`  [${name}]`); lines.forEach(l => console.log('    ' + l)); });
  const read = reader(T.words, T.skills), terms = new Set();
  (c.lines || []).concat(...(c.tabs || []).map(t => t[1])).forEach(l => read(l).forEach(p => { if (p[1]) terms.add(p[1]); }));
  if (terms.size) console.log('Terms it names: ' + [...terms].sort().join(', '));
  console.log(fromOf(c) + '\n');
}
for (const t of Object.keys(T.terms).filter(x => low(x) === low(q) || low(T.words[q] || '') === low(x))) {
  hit = true;
  console.log(`${t}\nA term of the game`);
  T.terms[t].forEach(l => console.log('  ' + l));
  console.log(`Its page on the site: name.html#term-${slug(t)}`);
  console.log(from + '\n');
}
if (!hit) { console.log(`"${q}" is not in the library: no skill, item or term has exactly that name. Try --find. Do not answer from memory.`); process.exit(1); }
