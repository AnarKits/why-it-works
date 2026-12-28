/*
  minions.js: the Minions you set up yourself: the squire, the Demon Magus and Spectres (minions.html), and their panel on a build's page.
  They are as good as what you give them, so each choice gets a tier of its own. An estimate gets a range: the tier it has with 40% less
  damage than we worked out, and the one it has with half as much again. The entries come from tools/setups.py.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const RATE = require('../static/rate');
const { star } = require('./star');

const esc = P.esc, M = W.MINIONS, T = W.RATE;
const LESS = 0.6, MORE = 1.5;
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
const at = t => RATE.TIERS.findIndex(x => x[0] === t);
const scaled = (e, k) => Object.assign({}, e, { plans: e.plans.map(p => Object.assign({}, p, { d: p.d * k })) });

// {mid, low, high}: the rating as worked out, and its tier with less and with more damage
function span(e) {
  const mid = RATE.rate(e), low = RATE.rate(scaled(e, LESS)).tier, high = RATE.rate(scaled(e, MORE)).tier;
  return { mid, low, high, text: low === high ? low : M.range(low, high) };
}
const badge = s => `<span class="tier tier-span"><b>${esc(s.text)}</b><span>${esc(M.estimate)}</span></span>`;

// the choices with a tier, best first: by tier, then by the average of the five scores
function ranked(list) {
  return list.filter(x => !x.unsure).map(x => ({ x, s: span(x.rated) })).sort((a, b) => at(a.s.mid.tier) - at(b.s.mid.tier) || b.s.mid.avg - a.s.mid.avg || b.x.base - a.x.base);
}
const bestOf = (setups, who) => ranked(setups[who])[0];

const bar = share => `<span class="give-bar"><span style="width:${Math.max(2, Math.round(share * 100))}%"></span></span>`;
const list = (rows, max) => rows.length <= max ? `<ol class="gives">${rows.join('')}</ol>`
  : `<ol class="gives">${rows.slice(0, max).join('')}</ol>\n<details class="q"><summary><span>${esc(M.rest(rows.length - max))}</span></summary><ol class="gives" start="${max + 1}">${rows.slice(max).join('')}</ol></details>`;

function rows(setups, who, site) {
  const tiers = !M[who].noTier;
  const all = tiers ? ranked(setups[who]) : setups[who].filter(x => !x.unsure).map(x => ({ x, s: null })), top = Math.max(...all.map(a => a.x.rated.plans[0].d));
  return all.map(({ x, s }) => `<li class="give${tiers ? '' : ' give-plain'}">${tiers ? `<span class="give-tier">${esc(s.text)}</span>` : ''}<span class="give-t"><span>${P.mark('gem', { type: (site.byName.get(x.name) || {}).type })} <a href="${esc(x.slug)}.html">${esc(x.name)}</a></span>` +
    `<span class="give-sub">${esc([who === 'squire' ? cap(x.weapon) : '', M.hits(x.rated.reach), x.floor ? M.atLeast : ''].filter(Boolean).join('. '))}.</span></span>` +
    `<span class="give-n">${bar(x.rated.plans[0].d / top)}<span>${esc(M.share(Math.round(100 * x.rated.plans[0].d / top)))}</span></span></li>`);
}

// one kind of Minion: its star at its best and with no supports, what decides it, and the choices ranked
function setupPanel(setups, who, site, o) {
  const x = o || {};
  if (M[who].noTier) return `<section class="panel" id="${x.id || 'rated'}" aria-labelledby="${x.id || 'rated'}-h">\n<header class="panel-head"><h2 id="${x.id || 'rated'}-h">${esc(x.head || T.head)}</h2><span class="panel-note">${x.note || esc(T.none)}</span></header>\n<div class="sure">${x.note ? `<p><b>${esc(T.none)}.</b></p>` : ''}<p>${esc(M[who].noTier)}</p><p>${esc(M[who].basis)}</p></div>\n</section>`;
  const best = bestOf(setups, who), s = best.s, r = s.mid, plain = RATE.rate(best.x.plain), name = M[who].name, e = best.x.rated;
  const why = RATE.AXES.map(k => `<div><dt>${esc(T.axes[k])}</dt><dd>${esc(k === 'ease' ? M[who].ease : k === 'move' ? M[who].move : T.text[k](r, e))}</dd></div>`).join('');
  return `<section class="panel rated setup" id="${x.id || 'rated'}" aria-labelledby="${x.id || 'rated'}-h">
<header class="panel-head"><h2 id="${x.id || 'rated'}-h">${esc(x.head || T.head)}</h2><span class="panel-note">${x.note || `<a href="how.html#how-tiers">${esc(T.how)}</a>`}</span></header>
<div class="rated-top"><p class="rated-tier">${badge(s)}</p>${star(M.starName(name, best.x.name), r, { size: 280, names: true, white: plain })}</div>
<dl class="rated-why">${why}</dl>
<div class="panel-foot"><p>${esc(M.ratedWith(name, best.x.name, best.x.supports))}</p><p>${esc(M.dashed(plain.tier))}</p><p>${esc(M[who].basis)}</p></div>
</section>`;
}

function givePanel(setups, who, site, id, max) {
  const unsure = setups[who].filter(x => x.unsure);
  return `<section class="panel" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(M[who].giveHead)}</h2><span class="panel-note">${esc(M[who].noTier ? M.shareOnly : M.shareNote)}</span></header>
<p class="panel-line">${esc(M[who].giveLine)}</p>
${list(rows(setups, who, site), max)}
<div class="panel-foot">${unsure.length ? `<p>${esc(M.unsure(unsure.map(x => x.name), M[who].name))}</p>` : ''}<p>${esc(M[who].missing)}</p></div>
</section>`;
}

function spectrePanel(S) {
  const known = S.known.slice(0, 2).map(k => Object.assign({ skeleton: true }, k)), all = S.top.slice(0, 12).concat(known).sort((a, b) => b.d - a.d), top = all[0].d;
  const late = x => /Grenade/.test(x.attack || ''); // they lie there before they go off, so its tier is a range
  const tier = x => { const r = RATE.rate(x.rated).tier; return late(x) ? M.range(RATE.rate(scaled(x.rated, LESS)).tier, r) : r; };
  const li = x => `<li class="give${x.skeleton ? ' give-known' : ''}"><span class="give-tier">${esc(tier(x))}</span><span class="give-t"><span>${x.skeleton ? `<a href="${esc(x.slug)}.html">${esc(x.name)}</a>` : esc(x.name)}</span>` +
    `<span class="give-sub">${esc(x.skeleton ? M.spectres.compare(x.count) : `${M.spectres.line(x.count, x.spirit, x.far)} ${M.spectres.where(x.where)}.${late(x) ? ' ' + M.spectres.fuse : ''}`)}</span></span>` +
    `<span class="give-n">${bar(x.d / top)}<span>${esc(P.num(Math.round(x.d)))}</span></span></li>`;
  const beat = S.top.filter(x => x.d > known[0].d * 1.2).map(x => x.name);  // under a fifth more isn't worth the hunt
  return `<section class="panel" id="spectres" aria-labelledby="spectres-h">
<header class="panel-head"><h2 id="spectres-h">${esc(M.spectres.head)}</h2><span class="panel-note">${esc(M.spectres.note)}</span></header>
<p class="panel-line">${esc(M.spectres.lead(beat, known[0].name))}</p>
${list(all.map(li), 8)}
<div class="panel-foot"><p>${esc(M.spectres.how)}</p><p>${esc(M.spectres.kept(S.measured, S.kept, S.unsure.slice(0, 3).map(x => x.name)))}</p><p>${esc(M.spectres.basis(S.spirit))}</p></div>
</section>`;
}

function minionsPage(setups, builds, site) {
  const played = slug => { const b = builds.builds.find(x => x.slug === slug); return `<a href="build-${esc(b.slug)}.html">${esc(M.played(b.pct, b.plural))}</a>`; };
  const main = `<div class="builds minions">
<div class="page-head"><h1><span>${esc(M.title)}</span></h1>
<p class="lead">${esc(M.lead)}</p>
<p class="build-src"><a href="#squire">${esc(M.squire.short)}</a> <a href="#magus">${esc(M.magus.short)}</a> <a href="#spectres">${esc(M.spectres.short)}</a> <a href="#sure">${esc(M.sureHead)}</a></p></div>
${setupPanel(setups, 'squire', site, { id: 'squire', head: M.squire.head, note: played('squire-knight') })}
${givePanel(setups, 'squire', site, 'squire-give', 8)}
${setupPanel(setups, 'magus', site, { id: 'magus', head: M.magus.head, note: played('demon-magus-infernalist') })}
${givePanel(setups, 'magus', site, 'magus-give', 8)}
${spectrePanel(setups.spectres)}
<section class="panel" id="sure" aria-labelledby="sure-h"><header class="panel-head"><h2 id="sure-h">${esc(M.sureHead)}</h2></header>
<div class="sure">${M.sure(setups).map(t => `<p>${esc(t)}</p>`).join('')}</div></section>
</div>`;
  return P.frame({ title: W.title(M.title), bodyClass: 'page-builds page-minions', comment: 'The Minions you set up yourself, and what to give them.', main, tiers: true });
}

module.exports = { minionsPage, setupPanel, givePanel, bestOf, badge, span, ranked, LESS, MORE };
