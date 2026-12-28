/* Jewels that let you take passives without a path to them: what From Nothing is worth to each worked
   skill, and what each version of it opens. site/build.js writes it as jewels.html. */
'use strict';
const W = require('./words');
const P = require('./parts');
const T = W.JEWELS;
const { esc } = P;

const panel = (id, head, body, note) => `<section class="panel" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2>${note ? `<span class="panel-note">${esc(note)}</span>` : ''}</header>
${body}
</section>`;

function jewelsPage(data) {
  const ctx = { words: data.words, types: {}, used: new Set() };
  const won = data.rows.filter(r => r.owned.gain > 0).length;
  const rows = data.rows.map(r => {
    const g = r.owned.gain;
    return `<li class="suit"><span class="suit-mark">${P.mark('gem', { type: r.type })}</span><span class="suit-name"><a href="${esc(r.slug)}.html">${esc(r.name)}</a></span>` +
      `<span class="suit-gain${g > 0 ? ' gain' : ''}">${g === 0 ? esc(T.same) : (g > 0 ? '+' : '\u2212') + Math.abs(g) + '%'}</span>` +
      `<span class="suit-text">${esc(T.version(r.keystone))}: ${esc(T.takes(r.notables, r.small))}. ${esc(T.against(P.dmg(r.owned.jewel), P.dmg(r.owned.plain)))}.</span></li>`;
  }).join('\n');
  const rings = data.rings.map(r => `<div><dt>${esc(r.keystone)}</dt><dd>${esc(r.notables.join(', '))}</dd></div>`).join('');
  const points = Math.max(...data.rows.map(r => r.points));
  const main = `<div class="build">
<div class="page-head">
<p class="back"><a href="builds.html">${esc(W.BUILDS.title)}</a></p>
<h1><span>${esc(T.title)}</span></h1>
<p class="lead">${esc(T.lead)}</p>
<p class="status">${esc(T.status(data.level))}</p>
</div>
${panel('short', T.shortHead, `<div class="sure"><p>${P.rich(T.short(won, data.rows.length), ctx)}</p><p>${esc(T.fresh)}</p><p>${esc(T.other)}</p></div>`)}
${panel('skills', T.rowsHead, `<p class="panel-line">${esc(T.points(points))}</p>\n<ul class="suits">${rows}</ul>\n<p class="panel-foot">${esc(T.costs)}</p>`, T.rowsNote)}
${panel('opens', T.opensHead, `<p class="panel-line">${esc(T.opensLine)}</p>\n<details class="q"><summary><span>${esc(T.opensAll(data.rings.length))}</span></summary><div class="q-a"><dl class="lv">${rings}</dl></div></details>`)}
${panel('get', T.getHead, `<div class="sure"><p>${esc(T.get)}</p><p>${P.outLink(data.trade.url, data.trade.label)}</p></div>`)}
${panel('meta', T.metaHead, `<div class="sure"><p>${P.rich(T.meta, ctx)}</p></div>`)}
${panel('sure', W.sure, `<div class="sure">${T.sure.map(x => `<p>${esc(x)}</p>`).join('')}</div>`)}
</div>
<div class="cards" hidden>
${[...ctx.used].sort().map(name => P.wordingCard(ctx.words[name], { id: 'card-' + P.slug(name) })).join('\n')}
</div>`;
  return P.frame({ title: W.title(T.title), bodyClass: 'page-build', comment: 'What jewels that skip the path are worth to the worked skills.', main });
}

module.exports = { jewelsPage };
