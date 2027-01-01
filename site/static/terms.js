/*
  terms.js: finds the game's terms in a line of the game's own words. The page maker reads the same file (site/build.js), so what a
  page lists under a term and what a tooltip underlines can never disagree. What it knows is WIW_TERMS (content/terms.json).
*/
(function (root) {
  'use strict';
  // words: {a word as the game writes it: the term it opens}; skills: names that hold such a word and are not to be cut up
  function reader(words, skills) {
    var all = Object.keys(words).concat(skills || []).sort(function (a, b) { return b.length - a.length || (a < b ? -1 : 1); });
    var rx = new RegExp('(^|[^\\w\'-])(' + all.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![\\w-])', 'g');
    // the line in pieces: [text] or [text, term]
    return function (line) {
      if (/^(Allocates|Grants Skill:) /.test(line)) return [[line]]; // what follows is a name
      var out = [], last = 0, m; rx.lastIndex = 0;
      while ((m = rx.exec(line))) {
        var at = m.index + m[1].length;
        rx.lastIndex = at + m[2].length;
        if (!Object.prototype.hasOwnProperty.call(words, m[2])) continue;
        if (/^Consum/.test(m[2]) && /^\s+(?:\S+\s+){0,3}?(?:Charges?|Corpses?)\b/.test(line.slice(rx.lastIndex))) continue; // of a Charge or a Corpse the game mostly leaves the word plain
        if (m[2] === 'Fire' && (at === 0 || /[.!] $/.test(line.slice(0, at))) && /^ (an? |\d)/.test(line.slice(rx.lastIndex))) continue; // "Fire an arrow": the verb, on skills of every element
        if (at > last) out.push([line.slice(last, at)]);
        out.push([m[2], words[m[2]]]); last = rx.lastIndex;
      }
      if (last < line.length) out.push([line.slice(last)]);
      return out;
    };
  }
  function slug(name) { return name.toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  root.WIW_TERM_READ = { reader: reader, slug: slug };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.WIW_TERM_READ;
})(typeof window !== 'undefined' ? window : {});
