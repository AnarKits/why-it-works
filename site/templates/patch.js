/*
  patch.js: patch.html, where a visitor pastes patch notes and sees which builds they touch. site/static/patch.js does the reading.
*/
'use strict';
const W = require('./words');
const P = require('./parts');
const N = W.PATCH, esc = P.esc;

// every name worth finding in a patch note: skills, unique items, and the gems and passives our pages and builds rest on
function patchTerms(site) {
  const { names, also, builds } = site, by = new Map();
  const add = (n, h) => { if (!by.has(n)) by.set(n, { n, b: [] }); const t = by.get(n); if (h && !t.h) t.h = h; return t; };
  // not the keystones: Conduit, Oasis, Resonance and Bulwark are plain words, and Conduit is also a skill that has no page
  names.filter(n => n.kind !== 'Keystone').concat(also).forEach(n => {
    const h = n.worked ? `${n.slug}.html` : `name.html#${n.slug}`; add(n.name, h);
    const bare = n.name.replace(/ (I|II|III|IV|V)$/, ''); // patch notes often leave the tier off a support gem
    if (bare !== n.name) add(bare, h);
  });
  builds.builds.forEach(b => {
    const Y = b.play || {}, own = b.own && b.own.gems ? b.own.gems.map(g => g.name || g) : [];
    const used = [...b.parts.map(x => x.name), ...b.nodes.map(x => x.name), ...(Y.items || []), ...(Y.gems || []), ...(Y.keystones || []), ...(own.length ? [] : names.filter(n => n.kind === 'Support gem').concat(also).filter(a => (a.usedOn || []).some(u => u.name === Y.main && !u.optional)).map(a => a.name)), ...(b.uniques || []).map(u => u.name || u), ...own];
    used.filter(x => typeof x === 'string').forEach(n => [n, n.replace(/ (I|II|III|IV|V)$/, '')].forEach(x => { const t = add(x); if (!t.b.includes(b.slug)) t.b.push(b.slug); }));
  });
  return [...by.values()].map(t => (t.b.length ? t : { n: t.n, h: t.h }));
}

function patchPage() {
  const main = `<div class="page-head"><h1><span>${esc(N.title)}</span></h1><p class="lead">${esc(N.lead)}</p></div>
<section class="panel pn-in"><label class="panel-head" for="pn-text">${esc(N.label)}</label>
<textarea id="pn-text" rows="8" spellcheck="false" placeholder="${esc(N.grey)}"></textarea>
<p class="pn-act"><button type="button" class="btn is-main" id="pn-go">${esc(N.go)}</button> <span id="pn-say" role="status"></span></p>
<noscript><p class="panel-line">${esc(W.CALC.noScript)}</p></noscript></section>
<div id="pn-out"></div>`;
  return P.frame({ title: W.title(N.title), main, patch: true, bodyClass: 'page-patch', comment: 'Paste patch notes, see what they touch.', scripts: ['assets/patch-names.js', 'assets/patch.js'] });
}
module.exports = { patchPage, patchTerms };
