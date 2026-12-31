/*
  terms.js: which names carry each of the game's terms. A gem carries its tags and the terms in its lines; anything else, the terms in
  its lines. The lines are read by site/static/terms.js, the file the tooltips are underlined with.
*/
'use strict';
const { reader, slug } = require('../static/terms');

// words people look for that the game does not explain. They get a list, and are never underlined
const UNEXPLAINED = ['Life', 'Mana', 'Movement Speed'];
const lineOf = c => (c.lines || []).concat(...(c.tabs || []).map(t => t[1]));

// all: content/terms.json; cards: {slug: the game's words for it}; names: data/names.json's, for the slot of an item
function termsOf(all, cards, names) {
  const read = reader(all.words, all.skills), on = new Map();
  const add = (term, s) => { if (!on.has(term)) on.set(term, new Set()); on.get(term).add(s); };
  const tags = {}, whole = UNEXPLAINED.map(w => [w, new RegExp(`(^|[^\\w'-])${w}(?![\\w-])`)]);
  for (const [s, c] of Object.entries(cards)) {
    if (c.kind === 'Skill' || c.kind === 'Support gem') for (const t of (c.sub || '').split(', ').filter(Boolean)) { tags[t] = all.tags[t] || all.words[t] || t; add(tags[t], s); }
    for (const l of lineOf(c)) {
      for (const p of read(l)) if (p[1]) add(p[1], s);
      for (const [w, rx] of whole) if (rx.test(l)) add(w, s);
    }
  }
  // the explanations of those, of the terms inside them, and so on
  const terms = {}, todo = [...on.keys()];
  while (todo.length) {
    const t = todo.pop();
    if (terms[t] || !all.terms[t]) continue;
    terms[t] = all.terms[t];
    for (const l of terms[t]) for (const p of read(l)) if (p[1]) todo.push(p[1]);
  }
  const sorted = o => Object.fromEntries(Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : 1))), said = Object.values(cards).flatMap(lineOf).concat(...Object.values(terms)).join('\n');
  const slugs = new Map();
  for (const t of new Set([...on.keys(), ...Object.keys(terms)])) { const s = slug(t); if (slugs.has(s)) throw new Error(`Two of the game's terms share an address: ${t} and ${slugs.get(s)}.`); slugs.set(s, t); }
  return {
    terms: sorted(terms), tags: sorted(tags),
    words: sorted(Object.fromEntries(Object.entries(all.words).filter(([w, t]) => terms[t] && said.includes(w)))),
    skills: all.skills.filter(n => said.includes(n)),
    on: sorted(Object.fromEntries([...on].map(([t, s]) => [t, [...s].sort()]))),
    slots: Object.fromEntries(names.filter(n => n.slot).map(n => [n.slug, n.slot])),
  };
}

module.exports = { termsOf };
