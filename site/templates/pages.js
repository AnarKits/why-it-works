/*
  pages.js: makes the two pages that belong to the site itself and not to a name:
  "How we work it out" (how.html) and "Page not found" (404.html).

  Every sentence on "How we work it out" is the writer's (writing.md, section 4), copied into
  words.js letter for letter. The page maker fills three slots from the data: how many names,
  the date of Path of Building's data, and the date and league of the orb prices.

  404.html is the one page whose addresses are written in full, starting from /why-it-works/,
  because GitHub Pages shows it at any address a visitor mistypes, however deep.
*/
'use strict';

const W = require('./words');
const P = require('./parts');

const esc = P.esc;

// **words** in the writer's text are set in weight 600; nothing else in it is marked.
function strong(text) {
  return esc(text).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}
function slots(text, meta) {
  return String(text)
    .split('[n]').join(meta.names)
    .split('[date]').join(meta.date)
    .split('[league]').join(meta.league);
}

// meta: {names: "796", pobDate, pricesDate, league}
function howPage(site, meta) {
  const H = W.HOW;
  const para = (t, m, id) => `<p${id ? ` id="${id}"` : ''}>${strong(slots(t, m || {}))}</p>`;
  const rows = list => `<dl class="how-rows">${list.map(r => `<div><dt>${esc(r[0])}</dt><dd>${strong(r[1])}</dd></div>`).join('')}</dl>`;
  const part = (id, head, body) => `<section class="how-part" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${esc(head)}</h2>${body}</section>`;
  const from = H.from.map((t, i) => para(t, { names: meta.names, date: /price|poe\.ninja/i.test(t) ? meta.pricesDate : meta.pobDate, league: meta.league }, null)).join('\n');
  const main = `<div class="how">
<div class="page-head"><p class="back"><a href="index.html">${esc(W.site)}</a></p><h1><span>${esc(H.title)}</span></h1></div>
${para(H.opening)}
${para(H.who)}
${part('how-sure', H.sureHead, rows(H.labels) + para(H.moves) + para(H.light, null, 'lightly-reviewed') + para(H.dated))}
${part('how-from', H.fromHead, from)}
${part('how-rests', H.restsHead, rows(H.rests))}
${part('how-tiers', W.RATE.howHead, W.RATE.howText(require('./buildscore')).map(t => para(t)).join('\n'))}
${part('how-skills', W.RATE.howSkillsHead, W.RATE.howSkillsText(require('../static/rate')).map(t => para(t)).join('\n'))}
${part('how-leaves-out', H.leftOutHead, H.leftOut.map(t => para(t)).join('\n'))}
${part('how-tell', H.tellHead, para(H.tell))}
${part('how-free', H.freeHead, para(H.free) + para(H.open) +
    `<p class="how-links">${P.outLink(P.SOURCE_URL, W.source)}</p><p class="how-links">${P.outLink(P.NINJA_URL, W.poeNinja)}</p>`)}
</div>`;
  return P.frame({
    title: W.titleHow,
    bodyClass: 'page-how',
    comment: 'How we work it out: where the numbers on AnarKit’s RespeKit come from, what every sum rests on, and what the three labels mean.',
    main,
    how: true,
  });
}

// base: what every address on this page starts with, written in full.
function notFoundPage(site, base) {
  const main = `<div class="notfound">
<div class="panel"><div class="hatch"><div class="hatch-in"><h1 class="hatch-say">${esc(W.NOT_FOUND.line)}</h1><p class="hatch-what">${esc(W.NOT_FOUND.next)}</p></div></div></div>
${P.workedPanel(site.worked, base)}
<p class="nf-links"><a href="${esc(base)}skills.html#all-skills">${esc(W.allSkills)}</a> <a href="${esc(base)}items.html#all-items">${esc(W.allItems)}</a></p>
</div>`;
  return P.frame({
    title: W.titleNotFound,
    bodyClass: 'page-404',
    comment: `Page not found. GitHub Pages shows this page at any address that has no page, however deep, so every address in it is written in full from ${base} and none is relative. If the site moves to another address, change SITE_BASE in site/build.js.`,
    main,
    base,
  });
}

module.exports = { howPage, notFoundPage };
