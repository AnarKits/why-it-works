/* Jewels that let you take passives without a path to them: what From Nothing and Controlled
   Metamorphosis are worth to each worked skill, and what each From Nothing opens. site/build.js writes it as jewels.html. */
'use strict';
const W = require('./words');
const P = require('./parts');
const T = W.JEWELS;
const { esc } = P;

const panel = (id, head, body, note) => `<section class="panel" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2>${note ? `<span class="panel-note">${esc(note)}</span>` : ''}</header>
${body}
</section>`;

function jewelsPage(data, pages) {
  const full = pages.filter(p => p.full), ahead = full.filter(p => p.full.plans.some(x => x.by));
  const ctx = { words: data.words, types: {}, used: new Set() };
  const won = data.rows.filter(r => r.owned.gain > 0).length;
  const count = f => data.rows.filter(f).length;
  const walked = data.rows.filter(r => r.fresh.gain > 0).map(r => r.name);
  const walks = data.rows.map(r => r.toSocket);
  const line = (r, g, text) =>
    `<li class="suit"><span class="suit-mark">${P.mark('gem', { type: r.type })}</span><span class="suit-name"><a href="${esc(r.slug)}.html">${esc(r.name)}</a></span>` +
      `<span class="suit-gain${g > 0 ? ' gain' : ''}">${g === 0 ? esc(T.same) : (g > 0 ? '+' : '\u2212') + Math.abs(g) + '%'}</span>` +
      `<span class="suit-text">${esc(text)}</span></li>`;
  const rows = data.rows.map(r => line(r, r.owned.gain,
    `${T.version(r.keystone)}: ${T.takes(r.notables, r.small)}. ${T.against(P.dmg(r.owned.jewel), P.dmg(r.owned.plain))}.`)).join('\n');
  const ring = [...data.rows].sort((a, b) => b.ring.gain - a.ring.gain || (a.name < b.name ? -1 : 1)).map(r => line(r, r.ring.gain,
    `${T.ring(r.ring.size)}: ${T.takes(r.ring.notables, r.ring.small)}. ${T.against(P.dmg(r.ring.jewel), P.dmg(r.ring.plain))}.`)).join('\n');
  const rings = data.rings.map(r => `<div><dt>${esc(r.keystone)}</dt><dd>${esc(r.notables.join(', '))}</dd></div>`).join('');
  const points = Math.max(...data.rows.map(r => r.points));
  const main = `<div class="build">
<div class="page-head">
<p class="back"><a href="builds.html">${esc(W.BUILDS.title)}</a></p>
<h1><span>${esc(T.title)}</span></h1>
<p class="lead">${esc(T.lead)}</p>
<p class="status">${esc(T.status(data.level))}</p>
</div>
${panel('short', T.shortHead, `<div class="sure"><p>${P.rich(T.short(won, data.rows.length), ctx)}</p><p>${esc(T.fresh(walked, Math.min(...walks), Math.max(...walks)))}</p><p>${esc(T.few(count(r => r.more > 0), data.rows.length))}</p>${ahead.length ? `<p>${esc(T.full(ahead.map(p => p.name), full.length, full[0].full.points))}</p>` : ''}<p>${esc(T.other)}</p></div>`)}
${panel('skills', T.rowsHead, `<p class="panel-line">${esc(T.points(points))}</p>\n<ul class="suits">${rows}</ul>\n<p class="panel-foot">${esc(T.costs)}</p>`, T.rowsNote)}
${panel('opens', T.opensHead, `<p class="panel-line">${esc(T.opensLine)}</p>\n<details class="q"><summary><span>${esc(T.opensAll(data.rings.length))}</span></summary><div class="q-a"><dl class="lv">${rings}</dl></div></details>`)}
${panel('get', T.getHead, `<div class="sure"><p>${esc(T.get)}</p><p>${P.outLink(data.trade.url, data.trade.label)}</p></div>`)}
${panel('meta', T.metaHead, `<div class="sure"><p>${P.rich(T.meta(count(r => r.ring.gain > 0), data.rows.length, Math.max(...data.rows.map(r => r.ring.gain)), data.rows.filter(r => r.ring.fresh > 0).map(r => r.name)), ctx)}</p><p>${esc(T.metaCost)}</p></div>
<details class="q"><summary><span>${esc(T.metaAll(data.rows.length))}</span></summary><div class="q-a"><ul class="suits">${ring}</ul><p>${P.outLink(data.tradeRing.url, data.tradeRing.label)}</p></div></details>`)}
${panel('sure', W.sure, `<div class="sure">${T.sure.concat(T.sureTrees(data.pointsFrom, data.pointsTo)).map(x => `<p>${esc(x)}</p>`).join('')}</div>`)}
</div>
<div class="cards" hidden>
${[...ctx.used].sort().map(name => P.wordingCard(ctx.words[name], { id: 'card-' + P.slug(name) })).join('\n')}
</div>`;
  return P.frame({ title: W.title(T.title), bodyClass: 'page-build', comment: 'What jewels that skip the path are worth to the worked skills.', main });
}

module.exports = { jewelsPage };
