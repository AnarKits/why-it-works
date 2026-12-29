/*
  star.js: the star that shows how a skill should play, and the list of skills beside each other (tiers.html).
  The scores are worked out by site/static/rate.js from data/ratings.json.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const RATE = require('../static/rate');

const T = W.RATE, esc = P.esc, AXES = RATE.AXES;
const star = require('../static/star-draw')(T, esc);

const { openAt } = require('./calc');

// the panel on a skill's page
function starPanel(name, e, o) {
  const x = o || {}, r = RATE.rate(e);
  const head = right => `<section class="panel rated" id="rated" aria-labelledby="rated-h">\n<header class="panel-head"><h2 id="rated-h">${esc(T.head)}</h2>${right}</header>`;
  if (r.skip) return `${head(`<span class="panel-note">${esc(T.none)}</span>`)}\n<div class="sure"><p>${esc(r.skip)}</p></div>\n</section>`;
  return `${head(`<span class="panel-note"><a href="how.html#how-skills">${esc(T.basis)}</a></span>`)}
<div class="rated-top">${r.good.length ? `<p class="rated-tier">${r.good.map(g => `<span class="rated-good">${esc(T.good[g])}</span>`).join('')}</p>` : ''}${star(name, r, { size: 280, names: true, white: r.white })}</div>
<dl class="rated-why">${AXES.map(k => `<div><dt>${esc(T.axes[k])}</dt><dd>${esc(T.text[k](r, e))}</dd></div>`).join('')}</dl>
<div class="panel-foot">${r.kept ? `<p><b>${esc(T.gear(r.kept))}.</b> ${esc(T.gearLine(r.kept))}</p>` : ''}${r.floor ? `<p>${esc(T.floor)}</p>` : ''}${x.calc ? `<p><a href="${esc(r.key === 'tough' ? openAt(x.jobs, x.calc, 'tough') : `calculator.html#${x.calc}`)}">${esc(W.CALC.try)}</a></p>` : ''}</div>
</section>`;
}

// every worked skill on one list, in the order its three fighting scores put it
function tiersPage(data, pages, builds) {
  const inBuilds = name => builds.builds.filter(b => b.parts.some(x => x.name === name)).length;
  const all = pages.filter(p => data.skills[p.slug]).map(p => ({ p, e: data.skills[p.slug], r: RATE.rate(data.skills[p.slug]) }));
  const rated = all.filter(x => !x.r.skip).sort((a, b) => (inBuilds(b.p.name) > 0) - (inBuilds(a.p.name) > 0) || b.r.fight - a.r.fight || a.p.name.localeCompare(b.p.name));
  const card = ({ p, r }) => { const n = inBuilds(p.name); return `<li class="tcard"${AXES.map(k => ` data-${k}="${r.scores[k]}"`).join('')}><a href="${esc(p.slug)}.html#rated">${star(p.name, r, { size: 84 })}` +
    `<span class="tcard-t"><span class="tcard-name">${P.mark('gem', { type: p.mark && p.mark.type })} ${esc(p.name)}</span><span class="tcard-sub">${esc(`${p.class}, ${p.weaponWord || ''}`.replace(/, $/, ''))}</span>` +
    `${r.good.map(g => `<span class="tcard-sub tcard-good">${esc(T.good[g])}</span>`).join('')}${n ? `<span class="tcard-sub tcard-played">${esc(T.inBuilds(n))}</span>` : ''}</span><span class="tcard-s"></span></a></li>`; };
  const skipped = all.filter(x => x.r.skip).sort((a, b) => a.p.name.localeCompare(b.p.name));
  const main = `<div class="tiers">
<div class="page-head"><p class="back"><a href="builds.html">${esc(W.BUILDS.title)}</a></p><h1><span>${esc(T.title)}</span></h1>
<p class="lead">${esc(T.lead)}</p>
<div class="tl-by" role="group" aria-label="${esc(T.by)}" hidden><span>${esc(T.by)}</span>${['all'].concat(AXES).map(k => `<button type="button" data-by="${k}" aria-pressed="${k === 'all'}">${esc(k === 'all' ? T.all : T.axes[k])}</button>`).join('')}</div></div>
<section class="panel" id="tl-flat" hidden><ul class="tcards"></ul></section>
<div id="tl-tiers"><section class="panel"><ul class="tcards">${rated.map(card).join('')}</ul></section></div>
<p class="build-src"><a href="how.html#how-skills">${esc(T.howSkills)}</a> ${['squire', 'magus', 'spectres'].map(k => `<a href="${esc(W.MINIONS[k].file)}">${esc(W.MINIONS[k].short)}</a>`).join(' ')}</p>
<details class="panel fold" id="tl-none"><summary><h2>${esc(T.notHead)}</h2><span class="panel-note">${skipped.length}</span></summary>
<ul class="tl-skipped">${skipped.map(x => `<li><a href="${esc(x.p.slug)}.html">${esc(x.p.name)}</a><span>${esc(x.r.skip)}</span></li>`).join('')}</ul></details>
</div>`;
  return P.frame({ title: W.title(T.title), bodyClass: 'page-builds page-tiers', comment: 'The worked skills beside each other, on our sums.', main, tiers: true });
}

module.exports = { star, starPanel, tiersPage };
