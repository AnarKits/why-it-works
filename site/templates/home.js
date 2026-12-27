/*
  home.js: makes the home page (index.html) and the one page that serves every name that is
  not worked out yet (name.html).

  The home page lists the worked-out pages first, then every other name under its letter.
  Every count on it is read from the names list when the site is made; none is typed.
  name.html is a shell: script reads the name after the # in the address and fills the page
  from assets/names.js and assets/names-words.js.
*/
'use strict';

const W = require('./words');
const P = require('./parts');

const esc = P.esc;

function letterOf(name) {
  const c = String(name).trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
}

// One list of names not worked out yet, A to Z, under letters.
function nameList(id, head, names) {
  const groups = new Map();
  names.slice().sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })).forEach(n => {
    const l = letterOf(n.name);
    if (!groups.has(l)) groups.set(l, []);
    groups.get(l).push(n);
  });
  // Unique items that share a name (the three Grand Spectrums): the base follows the name, so the
  // rows can be told apart before one is opened. Every other row stays as it is.
  const times = new Map();
  names.forEach(n => { if (n.kind === W.kindItem) times.set(n.name, (times.get(n.name) || 0) + 1); });
  const baseOf = n => (n.kind === W.kindItem && times.get(n.name) > 1 && n.sub ? `<span class="nm-base">, ${esc(n.sub)}</span>` : '');
  const letters = [...groups.keys()];
  const jump = letters.map(l => `<a href="#${id}-${l === '#' ? 'other' : l}">${esc(l)}</a>`).join('');
  const blocks = letters.map(l => {
    const rows = groups.get(l).map(n => {
      const item = n.kind === W.kindItem;
      return `<li data-slug="${esc(n.slug)}"><a href="name.html#${esc(n.slug)}">${item ? P.mark('item', { unique: true }) : P.mark('gem', { type: n.type })}<span>${esc(n.name)}${baseOf(n)}</span></a></li>`;
    }).join('');
    return `<details class="az-letter" id="${id}-${l === '#' ? 'other' : l}" open><summary><span class="az-l">${esc(l)}</span><span class="az-n">${groups.get(l).length}</span></summary><ul>${rows}</ul></details>`;
  }).join('\n');
  return `<section class="panel az" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2><span class="panel-note">${esc(W.notWorked)}. <span class="az-count">${names.length}</span></span></header>
<nav class="az-jump" aria-label="${esc(head)}">${jump}</nav>
${blocks}
</section>`;
}

// site: {names: every name, worked: the names whose page was built}
function homePage(site) {
  const rest = site.names.filter(n => !n.worked);
  const main = `<div class="home">
<p class="lead home-line">${esc(W.homeLine)}</p>
<p class="home-so-far">${esc(W.soFarOf(P.num(site.worked.length), P.num(site.names.length)))}</p>
<p class="match" id="match" hidden><span id="match-say" aria-live="polite"></span> <button type="button" class="btn-text" id="match-clear" aria-label="${esc(W.clearSearch)}">${esc(W.clear)}</button></p>
${P.workedPanel(site.worked)}
${nameList('all-skills', W.allSkills, rest.filter(n => n.kind === W.kindSkill))}
${nameList('all-items', W.allItems, rest.filter(n => n.kind === W.kindItem))}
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
<div class="panel"><div class="hatch"><div class="hatch-in"><p class="hatch-say" id="np-say"></p><p class="np-used" id="np-used" hidden></p><p class="hatch-what" id="np-what">${esc(W.nothingForIt)}</p></div></div></div>
<div class="np-words" id="np-words" hidden><p class="np-have">${esc(W.whatWeHave)}</p><div id="np-card"></div><p class="np-checked" id="np-checked"></p></div>
<div class="np-ask" id="np-ask" data-issues="${esc(P.ISSUES_URL)}" hidden><a class="btn" id="np-ask-go" href="${esc(P.ISSUES_URL)}?template=ask.yml" target="_blank" rel="noopener noreferrer">${esc(W.ASK.button)}<span class="vh"> (${esc(W.newTab)})</span></a><p class="played-state" id="np-ask-state" role="status"></p><p class="np-checked">${esc(W.ASK.line)}</p></div>
</div>
${P.workedPanel(site.worked)}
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
