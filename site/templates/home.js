/*
  home.js: makes the home page (index.html) and the one page that serves every name that is
  not worked out yet (name.html).

  The home page lists the worked-out pages first, then every skill and every unique item, browsed by tag (tags.js).
  Every count on it is read from the names list when the site is made; none is typed.
  name.html is a shell: script reads the name after the # in the address and fills the page
  from assets/names.js and assets/names-words.js.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const { topBuilds } = require('./builds');
const T = require('./tags');

const esc = P.esc;

// One list of names, browsed by tag. Without script every name is simply listed; with it, the tags
// show, and the names wait until a tag is pressed.
function nameList(id, head, names) {
  const items = names.some(n => n.kind === W.kindItem);
  const sorted = names.slice().sort((a, b) => (b.worked ? 1 : 0) - (a.worked ? 1 : 0) || (b.best ? 1 : 0) - (a.best ? 1 : 0) || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  // Unique items that share a name (the three Grand Spectrums): the base follows the name, so the
  // rows can be told apart before one is opened. Every other row stays as it is.
  const times = new Map();
  names.forEach(n => { if (n.kind === W.kindItem) times.set(n.name, (times.get(n.name) || 0) + 1); });
  const baseOf = n => (n.kind === W.kindItem && times.get(n.name) > 1 && n.sub ? `<span class="nm-base">, ${esc(n.sub)}</span>` : '');
  const chip = (t, one) => `<button type="button" class="tag" data-tag="${esc(t.key)}"${one ? ' data-one' : ''} aria-pressed="false">${esc(t.label)} <span class="tag-n">${t.n}</span></button>`;
  const rows = T.rowsFor(names, items).map((r, k) => {
    const chips = `<div class="tag-set" role="group" aria-label="${esc(r.label)}">${r.tags.map(t => chip(t, r.one)).join('')}</div>`;
    return r.more ? `<details class="tag-more"><summary>${esc(r.label)} <span class="tag-n">${r.tags.length}</span></summary>${chips}</details>`
      : `<div class="tag-row"><span class="tag-label">${esc(r.label)}</span>${chips}</div>`;
  }).join('\n');
  const list = sorted.map(n => {
    const item = n.kind === W.kindItem;
    const href = n.worked ? `${n.slug}.html` : `name.html#${n.slug}`;
    return `<li data-slug="${esc(n.slug)}"${n.worked ? ' data-worked' : ''} data-tags="${esc(n.tags.join('|'))}"><a href="${esc(href)}">${item ? P.mark('item', { unique: true }) : P.mark('gem', { type: n.type })}<span>${esc(n.name)}${baseOf(n)}</span>${n.worked ? `<span class="tl-worked">${esc(W.worked)}</span>` : n.best ? `<span class="tl-worked">${esc(W.TRIED.best(n.best))}</span>` : ''}</a></li>`;
  }).join('');
  return `<section class="panel tl" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2><span class="panel-note tl-count">${names.length}</span></header>
<div class="tags" hidden>
<p class="tag-hint">${esc(items ? W.tagHintItems : W.tagHintSkills)}</p>
${rows}
</div>
<p class="tl-say" hidden><span class="tl-n" aria-live="polite"></span> <button type="button" class="btn-text tl-clear">${esc(W.tagClear)}</button></p>
<ul class="tl-rows">${list}</ul>
</section>`;
}

// site: {names: every name, worked: the names whose page was built}
function homePage(site) {
  const main = `<div class="home">
<p class="lead home-line">${esc(W.homeLine)}</p>
<p class="home-so-far">${esc(W.soFarOf(P.num(site.worked.length), P.num(site.names.length), P.num(Object.values(site.tried).filter(t => t.on && !t.skill).length)))}</p>
<p class="match" id="match" hidden><span id="match-say" aria-live="polite"></span> <button type="button" class="btn-text" id="match-clear" aria-label="${esc(W.clearSearch)}">${esc(W.clear)}</button></p>
<section class="panel home-top" aria-labelledby="top-h"><header class="panel-head"><h2 id="top-h">${esc(W.BUILDS.topHead)}</h2><span class="panel-note"><a href="builds.html">${esc(W.BUILDS.allOf(site.builds.builds.length))}</a></span></header>
<ul class="tcards">${topBuilds(site.builds, 6)}</ul></section>
<p class="home-builds"><a href="calculator.html">${esc(W.CALC.home)}</a></p>
${P.workedPanel(site.worked, '', true)}
${nameList('all-skills', W.allSkills, site.names.filter(n => n.kind === W.kindSkill))}
${nameList('all-items', W.allItems, site.names.filter(n => n.kind === W.kindItem))}
<section class="panel" id="also" aria-labelledby="also-h" hidden>
<header class="panel-head"><h2 id="also-h">${esc(W.alsoHead)}</h2><span class="panel-note" id="also-n"></span></header>
<div class="wlist"><ul class="wrows" id="also-rows"></ul></div>
</section>
</div>`;
  return P.frame({
    title: W.site,
    bodyClass: 'page-home',
    comment: 'The home page of Why it works: the search, the pages that are worked out, and every other name.',
    main,
    home: true,
  });
}

function countWords(site) {
  const word = n => P.num(n); // figures, not words (writing.md 2.1)
  const skills = site.worked.filter(w => w.kind === W.kindSkill).length;
  const items = site.worked.filter(w => w.kind === W.kindItem).length;
  return W.soFar(skills ? `${word(skills)} ${W.skillWord(skills)}` : '', items ? `${word(items)} ${W.itemWord(items)}` : '');
}

function namePage(site) {
  const main = `<div class="namepage" id="namepage" data-sofar="${esc(site.worked.length ? countWords(site) : '')}">
<noscript><p class="lead">${esc(W.nameNoScript)}</p></noscript>
<div class="page-head" id="np-head" hidden>
<p class="back"><a id="np-back" href="index.html#all-skills">${esc(W.allSkills)}</a></p>
<h1><span id="np-mark"></span><span id="np-name"></span></h1>
<p class="lead" id="np-kind"></p>
</div>
<div class="np-top" id="np-top" hidden>
<div class="np-main"><div class="panel" id="np-hatch"><div class="hatch"><div class="hatch-in"><p class="hatch-say" id="np-say"></p><p class="np-used" id="np-used" hidden></p><p class="hatch-what" id="np-what">${esc(W.nothingForIt)}</p><p class="np-calc" id="np-calc" hidden><a class="btn" id="np-calc-go" href="calculator.html">${esc(W.CALC.est.open)}</a> ${esc(W.CALC.est.openLine)}</p></div></div></div>
<div class="panel np-tried" id="np-tried" hidden></div></div>
<div class="np-words" id="np-words" hidden><p class="np-have" id="np-have">${esc(W.whatWeHave)}</p><div id="np-card"></div><p class="np-checked" id="np-checked"></p></div>
<div class="np-ask" id="np-ask" data-issues="${esc(P.ISSUES_URL)}" hidden><a class="btn" id="np-ask-go" href="${esc(P.ISSUES_URL)}?template=ask.yml" target="_blank" rel="noopener noreferrer">${esc(W.ASK.button)}<span class="vh"> (${esc(W.newTab)})</span></a><p class="played-state" id="np-ask-state" role="status"></p><p class="np-checked">${esc(W.ASK.line)}</p></div>
</div>
<div id="np-all">${P.workedPanel(site.worked)}</div>
<p class="np-out">${P.outLink(P.NINJA_URL, W.poeNinja)}</p>
</div>`;
  return P.frame({
    title: W.titleNoName,
    bodyClass: 'page-name',
    comment: 'The one page of Why it works that serves every name that is not worked out yet. Script reads the name after the # in the address.',
    main,
    scripts: ['assets/names-words.js'],
  });
}

module.exports = { homePage, namePage };
