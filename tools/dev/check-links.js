#!/usr/bin/env node
/*
  check-links.js: holds the links on support gems' descriptions against the words the game itself underlines there.

  Path of Building strips the game's link marks from a gem's description; RePoE's export of the game files keeps them
  ("[Physical] damage", "[DamageTypes|Damage Types]"). RePoE is read to check and never copied in, so this takes the path
  of a copy fetched for the purpose and prints counts. It changes nothing.

      WIW_WORK=<work folder> node tools/dev/check-links.js <RePoE's poe2 skill_gems.json> [--all]
*/
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const { reader } = require(path.join(ROOT, 'site/static/terms'));
const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/terms.json'), 'utf8'));
const read = reader(T.words, T.skills);
// a pop-up's id and its name, from Path of Building
const kp = fs.readFileSync(path.join(process.env.WIW_WORK, 'pob/src/src/Data/KeywordPopups.lua'), 'utf8');
const nameOf = {};
for (const m of kp.matchAll(/^\t\["([^"]+)"\] = \{\n([\s\S]*?)^\t\},/gm)) { const n = /\["name"\] = "([^"]*)"/.exec(m[2]); if (n) nameOf[m[1]] = n[1]; }
const gems = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = { same: 0, other: {}, game: {}, ours: {} }, eg = {};
let n = 0;
const bump = (o, k, e) => { o[k] = (o[k] || 0) + 1; eg[k] = eg[k] || e; };
for (const g of Object.values(gems)) {
  if (g.gem_type !== 'support' || !g.support_text) continue;
  n++;
  let plain = '', last = 0; const game = new Map();
  for (const m of g.support_text.matchAll(/\[(?:([^\]|]+)\|)?([^\]]+)\]/g)) { plain += g.support_text.slice(last, m.index); game.set(plain.length, [m[2], m[1] || m[2]]); plain += m[2]; last = m.index + m[0].length; }
  plain += g.support_text.slice(last);
  const ours = new Map(); let pos = 0;
  for (const p of read(plain)) { if (p[1]) ours.set(pos, [p[0], p[1]]); pos += p[0].length; }
  const at = p => g.base_item.display_name + ': …' + plain.slice(Math.max(0, p - 30), p + 40).replace(/\s+/g, ' ') + '…';
  for (const [p, [w, id]] of game) {
    const o = ours.get(p), name = nameOf[id] || '?' + id;
    if (!o) bump(out.game, `${w} -> ${name} [${id}]`, at(p));
    else if (o[1] === name || (T.terms[o[1]] && T.terms[name] && T.terms[o[1]].join() === T.terms[name].join())) out.same++;
    else bump(out.other, `${w}: ours ${o[1]}, the game's ${name} [${id}]`, at(p));
  }
  for (const [p, [w, t]] of ours) if (!game.has(p)) bump(out.ours, `${w} -> ${t}`, at(p));
}
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), top = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
console.log(`${n} support gem descriptions: ${out.same} words open what the game opens, ${sum(out.other)} open something else, ${sum(out.game)} the game links and we do not, ${sum(out.ours)} we link and the game does not`);
const all = process.argv.includes('--all');
for (const [label, o] of [['OPEN SOMETHING ELSE', out.other], ['THE GAME LINKS, WE DO NOT', out.game], ['WE LINK, THE GAME DOES NOT', out.ours]]) {
  console.log('\n' + label);
  for (const [k, c] of top(o).slice(0, all ? 1e9 : 25)) console.log(`  ${c}  ${k}    e.g. ${eg[k]}`);
}
