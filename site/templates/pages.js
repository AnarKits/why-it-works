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
  const inside = body => `<div class="how-in">${body}</div>`, part = (id, head, body) => P.fold(id, head, inside(body));
  const from = H.from.map((t, i) => para(t, { names: meta.names, date: /price|poe\.ninja/i.test(t) ? meta.pricesDate : meta.pobDate, league: meta.league }, null)).join('\n');
  const main = `<div class="how">
<div class="page-head"><h1><span>${esc(H.title)}</span></h1></div>
${para(H.opening)}
${para(H.who)}
<section class="panel" id="how-sure" aria-labelledby="how-sure-h"><header class="panel-head"><h2 id="how-sure-h">${esc(H.sureHead)}</h2></header>${inside(rows(H.labels) + para(H.moves) + para(H.light, null, 'lightly-reviewed') + para(H.dated))}</section>
${part('how-from', H.fromHead, from)}
${part('how-rests', H.restsHead, rows(H.rests))}
${part('how-tiers', W.RATE.howHead, W.RATE.howText(require('./buildscore')).map(t => para(t)).join('\n'))}
${part('how-skills', W.RATE.howSkillsHead, W.RATE.howSkillsText(require('../static/rate')).map(t => para(t)).join('\n'))}
${part('how-leaves-out', H.leftOutHead, H.leftOut.map(t => para(t)).join('\n'))}
${part('how-tell', H.tellHead, para(H.tell))}
</div>`;
  return P.frame({
    title: W.titleHow,
    bodyClass: 'page-how',
    comment: 'How we work it out: where the numbers on AnarKit’s RespeKit come from, what every sum rests on, and what the three labels mean.',
    main,
    how: true,
  });
}

// whose work the site stands on, and every licence in full. o: {builds, played: the squire's sources, texts: {name: licence}}
function creditsPage(o) {
  const C = W.CREDITS, S = o.builds.source, A = o.played, link = (url, t) => (url ? P.outLink(url, t) : esc(t));
  const row = ([name, says, licence], url) => `<div><dt>${link(url, name)}</dt><dd>${esc(says)}${licence ? ` <span class="cr-lic">${esc(licence)}</span>` : ''}</dd></div>`, rows = l => `<dl class="how-rows">${l.join('')}</dl>`;
  const panel = (id, head, body) => `<section class="panel" id="${id}" aria-labelledby="${id}-h"><header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2></header><div class="how-in">${body}</div></section>`;
  const guides = o.builds.builds.filter(b => b.play.guide.length).map(b => `<li>${b.play.guide.map(u => P.outLink(u, b.name)).join(' ')}</li>`).join('');
  const main = `<div class="how credits">
<div class="page-head"><h1><span>${esc(C.title)}</span></h1><p class="lead">${esc(C.lead)}</p></div>
${panel('runs', C.runs, rows([row(C.pob, 'https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2'), row(C.lua, 'https://www.lua.org/'), row(C.utf8, 'https://github.com/starwing/luautf8'), row(C.poe2db, 'https://poe2db.tw/us/'), row(C.repoe, 'https://repoe-fork.github.io/poe2/')]))}
${panel('builds', C.builds, rows([row(C.road(P.num(S.chars), S.date), S.url), row(C.ninja, P.NINJA_URL)]) + `<p>${esc(C.guides)}</p><ul class="cr-list">${guides}</ul><h3 id="squire">${esc(C.squire)}</h3><ul class="cr-list"><li>${P.outLink(A.shares.url, W.MINIONS.kit.shares(A.shares.site, P.num(A.shares.count)))}</li>${A.sources.map(s => `<li>${P.outLink(s.url, `${s.site}: ${s.title}`)}</li>`).join('')}</ul>`)}
${panel('fonts', C.fonts, rows([['saira', 'https://github.com/Omnibus-Type/Saira'], ['hanken', o.fontUrl.hanken], ['bricolage', o.fontUrl.bricolage]].map(([k, u]) => `<div><dt>${link(u, C.texts[k])}</dt><dd><span class="cr-lic">${esc(C.font)}</span></dd></div>`)))}
${panel('game', C.game, `<p>${esc(C.gameSays)}</p>`)}
${panel('ours', C.ours, `<p>${esc(C.free)}</p><p>${P.outLink(P.SOURCE_URL, C.source)}</p>`)}
${P.fold('licences', C.full, Object.keys(o.texts).map(k => `<details class="q"><summary><span>${esc(C.texts[k])}</span></summary><pre class="cr-text">${esc(o.texts[k].trim())}</pre></details>`).join(''))}
</div>`;
  return P.frame({ title: W.title(C.title), bodyClass: 'page-how', comment: 'Whose work the site stands on, and every licence in full.', main, credits: true });
}

// base: what every address on this page starts with, written in full.
function notFoundPage(site, base) {
  const main = `<div class="notfound">
<div class="panel"><div class="hatch"><div class="hatch-in"><h1 class="hatch-say">${esc(W.NOT_FOUND.line)}</h1><p class="hatch-what">${esc(W.NOT_FOUND.next)}</p></div></div></div>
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

module.exports = { creditsPage, howPage, notFoundPage };
