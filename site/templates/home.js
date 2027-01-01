/*
  home.js: makes the list of skills (skills.html), the list of unique items (items.html) and the one page that serves every name that is
  not worked out yet (name.html). The page the site opens on is the calculator (calc.js).

  "Look up" is the two lists, with a switch between them. A skill is found by class and by what you hold first (tags.js).
  name.html is a shell: script reads the name after the # in the address and fills the page
  from assets/names.js and assets/names-words.js.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const T = require('./tags');
const { slug } = require('../static/terms');

const esc = P.esc;

// One list of names, browsed by tag. Without script every name is simply listed; with it, the tags
// show, and the names wait until a tag is pressed.
function nameList(id, head, names, terms) {
  const supports = names.some(n => n.kind === W.kindSupport), items = supports || names.some(n => n.kind === W.kindItem);
  const sorted = names.slice().sort((a, b) => (b.worked ? 1 : 0) - (a.worked ? 1 : 0) || (b.best ? 1 : 0) - (a.best ? 1 : 0) || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  // Unique items that share a name (the three Grand Spectrums): the base follows the name, so the
  // rows can be told apart before one is opened. Every other row stays as it is.
  const times = new Map();
  names.forEach(n => { if (n.kind === W.kindItem) times.set(n.name, (times.get(n.name) || 0) + 1); });
  const baseOf = n => (n.kind === W.kindItem && times.get(n.name) > 1 && n.sub ? `<span class="nm-base">, ${esc(n.sub)}</span>` : '');
  const chip = (t, one) => `<button type="button" class="tag" data-tag="${esc(t.key)}"${one ? ` data-one="${esc(one)}"` : ''} aria-pressed="false">${esc(t.label)} <span class="tag-n">${t.n}</span></button>`;
  const line = r => `<div class="tag-row"><span class="tag-label">${esc(r.label)}</span><div class="tag-set" role="group" aria-label="${esc(r.label)}">${r.tags.map(t => chip(t, r.one)).join('')}</div></div>`;
  const all = T.rowsFor(names, items, supports), more = all.filter(r => r.more);
  // what an item's lines speak of: each leads to the page of that term
  const goes = !items || supports ? '' : `\n<div class="tag-row"><span class="tag-label">${esc(W.TERMS.mentions)}</span><div class="tag-set">${T.MENTIONS.map(w => `<a class="tag-go" href="name.html#term-${slug(terms.tags[w] || terms.words[w] || w)}">${esc(w)}</a>`).join('')}</div></div>`;
  const rows = all.filter(r => !r.more).map(line).join('\n') + goes + (more.length ? `\n<details class="tag-more"><summary>${esc(W.moreTags)}</summary>${more.map(line).join('')}</details>` : '');
  // a skill's row: what it does in a sentence, or the game's own tags where we have none; what you hold; and what it is good at
  const skillRow = n => `<li data-slug="${esc(n.slug)}"${n.worked ? ' data-worked' : ''} data-tags="${esc(n.tags.join('|'))}"><a class="wrow" href="${esc(n.worked ? `${n.slug}.html` : `name.html#${n.slug}`)}"><span class="wrow-mark">${P.mark('gem', { type: n.type })}</span><span class="wrow-name">${esc(n.name)}${n.good.map(g => ` <span class="wrow-good">${esc(W.RATE.good[g])}</span>`).join('')}</span><span class="wrow-kind">${esc(n.lead || n.sub || '')}</span><span class="wrow-status">${esc(n.worked && n.status !== 'paper' ? P.statusLabel(n.status) : n.holds || '')}</span></a></li>`;
  const list = sorted.map(n => {
    if (!items) return skillRow(n);
    const item = n.kind === W.kindItem;
    const href = n.worked ? `${n.slug}.html` : `name.html#${n.slug}`;
    return `<li data-slug="${esc(n.slug)}"${n.worked ? ' data-worked' : ''} data-tags="${esc(n.tags.join('|'))}"><a href="${esc(href)}">${item ? P.mark('item', { unique: true }) : P.mark('gem', { type: n.type })}<span>${esc(n.name)}${baseOf(n)}</span>${n.worked ? `<span class="tl-worked">${esc(W.worked)}</span>` : n.best ? `<span class="tl-worked">${esc(W.TRIED.best(n.best))}</span>` : ''}</a></li>`;
  }).join('');
  return `<section class="panel tl" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2><span class="panel-note tl-count">${names.length}</span></header>
<div class="tags" hidden>
${rows}
</div>
<p class="tl-say" hidden><span class="tl-n" aria-live="polite"></span> <button type="button" class="btn-text tl-clear">${esc(W.tagClear)}</button></p>
<ul class="tl-rows${items ? '' : ' wrows wgroup'}">${list}</ul>
</section>`;
}

// the skills (skills.html) or the unique items (items.html). site: {names: every name, worked: the names whose page was built}
function listPage(site, which) {
  const items = which === 'items', supports = which === 'supports', head = items ? W.navItems : supports ? W.navSupports : W.navSkills;
  const main = `<div class="home">
<div class="page-head"><h1><span>${esc(W.navLook)}</span></h1>
<p class="look">${[['skills', W.navSkills], ['supports', W.navSupports], ['items', W.navItems]].map(([f, t]) => `<a href="${f}.html"${f === which ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('')}</p></div>
<p class="match" id="match" hidden><span id="match-say" aria-live="polite"></span> <button type="button" class="btn-text" id="match-clear" aria-label="${esc(W.clearSearch)}">${esc(W.clear)}</button></p>
${items ? nameList('all-items', W.allItems, site.names.filter(n => n.kind === W.kindItem), site.terms) : supports ? nameList('all-supports', W.allSupports, site.names.filter(n => n.kind === W.kindSupport)) : nameList('all-skills', W.allSkills, site.names.filter(n => n.kind === W.kindSkill))}
<section class="panel" id="also" aria-labelledby="also-h" hidden>
<header class="panel-head"><h2 id="also-h">${esc(W.alsoHead)}</h2><span class="panel-note" id="also-n"></span></header>
<div class="wlist"><ul class="wrows" id="also-rows"></ul></div>
</section>
</div>`;
  return P.frame({ title: W.title(head), bodyClass: 'page-home', comment: items ? 'Every unique item, browsed by tag.' : supports ? 'Every support gem, browsed by the game\'s own tags.' : 'Every skill, by class, by what you hold and by tag.', main, home: true, [which]: true });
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
<p class="back"><a id="np-back" href="skills.html#all-skills">${esc(W.allSkills)}</a></p>
<h1><span id="np-mark"></span><span id="np-name"></span></h1>
<p class="lead" id="np-kind"></p>
</div>
<div class="np-top" id="np-top" hidden>
<div class="np-main"><div class="panel" id="np-hatch"><div class="hatch"><div class="hatch-in"><p class="hatch-say" id="np-say"></p><p class="np-used" id="np-used" hidden></p><p class="hatch-what" id="np-what">${esc(W.nothingForIt)}</p><p class="np-calc" id="np-see" hidden><a class="btn" id="np-see-go" href="index.html"></a></p><p class="np-calc" id="np-calc" hidden><a class="btn" id="np-calc-go" href="index.html">${esc(W.CALC.est.open)}</a> ${esc(W.CALC.est.openLine)}</p></div></div></div>
<div class="panel np-tried" id="np-tried" hidden></div><div id="np-on" hidden></div></div>
<div class="np-words" id="np-words" hidden><p class="np-have" id="np-have">${esc(W.whatWeHave)}</p><div id="np-card"></div><p class="np-checked" id="np-checked"></p></div>
<div class="np-ask" id="np-ask" data-issues="${esc(P.ISSUES_URL)}" hidden><a class="btn" id="np-ask-go" href="${esc(P.ISSUES_URL)}?template=ask.yml" target="_blank" rel="noopener noreferrer">${esc(W.ASK.button)}<span class="vh"> (${esc(W.newTab)})</span></a><p class="played-state" id="np-ask-state" role="status"></p><p class="np-checked">${esc(W.ASK.line)}</p></div>
</div>
<p id="np-all"><a class="btn" href="skills.html">${esc(W.navLook)}</a></p>
</div>`;
  return P.frame({
    title: W.titleNoName,
    bodyClass: 'page-name',
    comment: 'The one page of AnarKit’s RespeKit that serves every name that is not worked out yet. Script reads the name after the # in the address.',
    main,
    scripts: ['assets/names-words.js'],
  });
}

module.exports = { listPage, namePage };
