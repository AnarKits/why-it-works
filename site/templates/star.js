/*
  star.js: the star that shows how a skill should play, its tier, and the tier list (tiers.html).
  The scores are worked out by site/static/rate.js from data/ratings.json.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const RATE = require('../static/rate');

const T = W.RATE, esc = P.esc, AXES = RATE.AXES;
const star = require('../static/star-draw')(T, esc);

const { openAt } = require('./calc');

const badge = r => `<span class="tier"><b>${esc(r.tier)}</b>${r.floor ? `<span>${esc(T.atLeast)}</span>` : ''}</span>`;

// the panel on a skill's page and on a build's. o.line: what was rated
function starPanel(name, e, o) {
  const x = o || {}, r = RATE.rate(e), H = 'h2';
  const head = right => `<section class="panel rated" id="rated" aria-labelledby="rated-h">\n<header class="panel-head"><${H} id="rated-h">${esc(T.head)}</${H}>${right}</header>`;
  if (r.skip) return `${head(`<span class="panel-note">${esc(T.none)}</span>`)}\n<div class="sure"><p>${esc(r.skip)}</p></div>\n</section>`;
  const n = r.next, low = n ? n.low.map(k => T.axes[k]) : [];
  return `${head(`<span class="panel-note"><a href="how.html#how-tiers">${esc(T.how)}</a></span>`)}
<div class="rated-top"><p class="rated-tier">${badge(r)}${r.good.map(g => `<span class="rated-good">${esc(T.good[g])}</span>`).join('')}</p>${star(name, r, { size: 280, names: true, white: r.white })}</div>
<dl class="rated-why">${AXES.map(k => `<div><dt>${esc(T.axes[k])}</dt><dd>${esc(T.text[k](r, e))}</dd></div>`).join('')}</dl>
<div class="panel-foot">${x.line ? `<p>${esc(x.line)}</p>` : ''}${x.calc ? `<p><a href="${esc(r.key === 'tough' ? openAt(x.jobs, x.calc, 'tough') : `calculator.html#${x.calc}`)}">${esc(W.CALC.try)}</a></p>` : ''}${r.floor ? `<p>${esc(T.floor)}</p>` : ''}${n ? `<p>${esc(T.next(n, r.avg) + T.low(n, low))}</p>` : ''}
${r.kept ? `<p><b>${esc(T.gear(r.kept))}.</b> ${esc(T.gearLine(r.kept, r.white.tier, r.tier))}</p>` : ''}
<p>${esc(r.other ? `${T.trees(r.key, r.tier, r.other.tier)} ` : '')}${esc(T.basis)}</p></div>
</section>`;
}

function tiersPage(data, pages, builds, setups) {
  const MIN = require('./minions');
  // the builds whose main attack this is: how many people play them is shown beside the tier, never in it
  const played = slug => builds.builds.filter(b => data.builds[b.slug] === slug).map(b => T.playedAs(b.pct, b.asc)).join('. ');
  const all = pages.filter(p => data.skills[p.slug]).map(p => ({ p, e: data.skills[p.slug], r: RATE.rate(data.skills[p.slug]) }));
  const rated = all.filter(x => !x.r.skip).sort((a, b) => b.r.avg - a.r.avg || a.p.name.localeCompare(b.p.name));
  const card = ({ p, r }) => `<li class="tcard"${AXES.map(k => ` data-${k}="${r.scores[k]}"`).join('')}><a href="${esc(p.slug)}.html#rated">${star(p.name, r, { size: 84 })}` +
    `<span class="tcard-t"><span class="tcard-name">${P.mark('gem', { type: p.mark && p.mark.type })} ${esc(p.name)}</span><span class="tcard-sub">${esc(`${p.class}, ${p.weaponWord || ''}`.replace(/, $/, ''))}</span>` +
    `<span class="tcard-sub">${esc(r.kept ? T.gear(r.kept) : '')}</span>${played(p.slug) ? `<span class="tcard-sub tcard-played">${esc(played(p.slug))}</span>` : ''}${r.good.map(g => `<span class="tcard-sub tcard-good">${esc(T.good[g])}</span>`).join('')}</span><span class="tcard-s">${r.floor ? `<span>${esc(T.orBetter(r.tier))}</span>` : ''}</span></a></li>`;
  // the squire and the Demon Magus stand on the list too, with the best choice we found for each. Their tier is an estimate, and the card says so
  const own = [['squire', 'squire-knight'], ['magus', 'demon-magus-infernalist']].filter(x => !W.MINIONS[x[0]].noTier).map(([who, slug]) => {
    const best = MIN.bestOf(setups, who), b = builds.builds.find(x => x.slug === slug), r = best.s.mid, M = W.MINIONS[who];
    return { r, html: `<li class="tcard"${AXES.map(k => ` data-${k}="${r.scores[k]}"`).join('')}><a href="${esc(M.file)}">${star(M.short, r, { size: 84 })}` +
      `<span class="tcard-t"><span class="tcard-name">${esc(M.card)}</span><span class="tcard-sub">${esc(W.MINIONS.using(best.x.name))}</span><span class="tcard-sub">${esc(W.MINIONS.cardLine(best.s.text))}</span>` +
      `<span class="tcard-sub tcard-played">${esc(T.playedAs(b.pct, b.asc))}</span></span><span class="tcard-s"></span></a></li>` };
  });
  const tiers = RATE.TIERS.map(([t]) => {
    const mine = own.filter(x => x.r.tier === t).map(x => x.html);
    const list = rated.filter(x => x.r.tier === t), id = 'tier-' + (t === 'S+' ? 's-plus' : t.toLowerCase());
    return `<section class="panel tl-tier" id="${id}" aria-labelledby="${id}-h"><header class="panel-head"><h2 class="tl-letter" id="${id}-h">${esc(t)}</h2><span class="panel-note">${esc(t === 'E' || !list.length && !mine.length ? '' : T.asks(t))}</span></header>
${list.length || mine.length ? `<ul class="tcards">${list.map(card).concat(mine).join('')}</ul>` : `<p class="panel-line">${esc(T.empty(t))}</p>`}</section>`;
  }).join('\n');
  const skipped = all.filter(x => x.r.skip).sort((a, b) => a.p.name.localeCompare(b.p.name));
  const main = `<div class="tiers">
<div class="page-head"><h1><span>${esc(T.title)}</span></h1>
<p class="lead">${esc(T.lead)}</p>
<p class="build-src"><a href="how.html#how-tiers">${esc(T.how)}</a> ${['squire', 'magus', 'spectres'].map(k => `<a href="${esc(W.MINIONS[k].file)}">${esc(W.MINIONS[k].short)}</a>`).join(' ')}</p>
<div class="tl-by" role="group" aria-label="${esc(T.by)}" hidden><span>${esc(T.by)}</span>${['all'].concat(AXES).map(k => `<button type="button" data-by="${k}" aria-pressed="${k === 'all'}">${esc(k === 'all' ? T.all : T.axes[k])}</button>`).join('')}</div></div>
<section class="panel" id="tl-flat" hidden><ul class="tcards"></ul></section>
<div id="tl-tiers">
${tiers}
</div>
<section class="panel" id="tl-none" aria-labelledby="tl-none-h"><header class="panel-head"><h2 id="tl-none-h">${esc(T.notHead)}</h2><span class="panel-note">${skipped.length}</span></header>
<p class="panel-line">${esc(T.notLine)}</p>
<ul class="tl-skipped">${skipped.map(x => `<li><a href="${esc(x.p.slug)}.html">${esc(x.p.name)}</a><span>${esc(x.r.skip)}</span></li>`).join('')}</ul></section>
</div>`;
  return P.frame({ title: W.title(T.title), bodyClass: 'page-builds page-tiers', comment: 'The worked skills, rated on how each should play.', main, tiers: true });
}

module.exports = { star, starPanel, tiersPage, badge };
