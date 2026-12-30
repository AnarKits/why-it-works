/*
  star.js: the star that shows how a skill should play.
  The scores are worked out by site/static/rate.js from data/ratings.json.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const RATE = require('../static/rate');

const T = W.RATE, esc = P.esc, AXES = RATE.AXES;
const star = require('../static/star-draw')(T, esc);


// the panel on a skill's page
function starPanel(name, e) {
  const r = RATE.rate(e);
  const head = right => `<section class="panel rated" id="rated" aria-labelledby="rated-h">\n<header class="panel-head"><h2 id="rated-h">${esc(T.head)}</h2>${right}</header>`;
  if (r.skip) return `${head(`<span class="panel-note">${esc(T.none)}</span>`)}\n<div class="sure"><p>${esc(r.skip)}</p></div>\n</section>`;
  return `${head(`<span class="panel-note"><a href="how.html#how-skills">${esc(T.basis)}</a></span>`)}
<div class="rated-top">${r.good.length ? `<p class="rated-tier">${r.good.map(g => `<span class="rated-good">${esc(T.good[g])}</span>`).join('')}</p>` : ''}${star(name, r, { size: 280, names: true, white: r.white })}</div>
<dl class="rated-why">${AXES.map(k => `<div><dt>${esc(T.axes[k])}</dt><dd>${esc(T.text[k](r, e))}</dd></div>`).join('')}</dl>
<div class="panel-foot">${r.kept ? `<p><b>${esc(T.gear(r.kept))}.</b> ${esc(T.gearLine(r.kept))}</p>` : ''}${r.floor ? `<p>${esc(T.floor)}</p>` : ''}</div>
</section>`;
}

module.exports = { star, starPanel };
