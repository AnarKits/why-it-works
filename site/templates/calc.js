/*
  calc.js: the calculator page (calculator.html). The page is a frame: site/static/calc/calc.js fills it once the engine is running.
  Path of Building's own engine does every sum, in the visitor's browser. Nothing is sent anywhere.
*/
'use strict';

const W = require('./words');
const P = require('./parts');

const esc = P.esc, C = W.CALC, LEVELS = [41, 52, 65];

function calcPage(calc) {
  const groups = {};
  Object.entries(calc).forEach(([slug, x]) => { (groups[x.weapon || ''] = groups[x.weapon || ''] || []).push([slug, x.name]); });
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : C.noWeapon);
  const options = Object.keys(groups).sort().map(g => `<optgroup label="${esc(cap(g))}">${groups[g].sort((a, b) => a[1].localeCompare(b[1])).map(([s, n]) => `<option value="${esc(s)}">${esc(n)}</option>`).join('')}</optgroup>`).join('');
  const panel = (id, head, body, note) => `<section class="panel" id="${id}" aria-labelledby="${id}-h"><header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2>${note ? `<span class="panel-note">${esc(note)}</span>` : ''}</header>\n${body}\n</section>`;
  const main = `<div class="calc" id="calc">
<div class="page-head"><h1><span>${esc(C.title)}</span></h1>
<p class="lead">${esc(C.lead)}</p></div>
<noscript><p class="panel-line">${esc(C.noScript)}</p></noscript>
<div class="calc-pick"><label for="c-skill">${esc(C.skill)}</label><select id="c-skill"><option value="">${esc(C.choose)}</option>${options}</select><label for="c-level">${esc(C.level)}</label><select id="c-level">${LEVELS.map(l => `<option value="${l}"${l === 65 ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
<p class="calc-state" id="c-state" role="status">${esc(C.first)}</p>
<div class="calc-in" id="c-in" hidden>
<div class="calc-out">
<section class="panel rated" id="c-out" aria-labelledby="c-out-h"><header class="panel-head"><h2 id="c-out-h">${esc(C.out)}</h2><button type="button" class="btn-text" id="c-reset" hidden>${esc(C.reset)}</button></header>
<div class="rated-top"><p class="rated-tier" id="c-tier"></p><div id="c-star"></div></div>
<table class="calc-t"><thead><tr><th scope="col"><span class="vh">${esc(C.what)}</span></th><th scope="col">${esc(C.start)}</th><th scope="col">${esc(C.now)}</th><th scope="col"><span class="vh">${esc(C.change)}</span></th></tr></thead><tbody id="c-table"></tbody></table>
<p class="calc-last" id="c-last" role="status" hidden></p>
<p class="calc-last is-cost" id="c-lack" hidden></p>
<div class="panel-foot"><p id="c-dashed" hidden>${esc(C.dashed)}</p><p id="c-basis"></p><p><button type="button" class="btn-text" id="c-link">${esc(C.link)}</button> <span id="c-link-say" role="status"></span></p></div></section>
</div>
<div class="calc-ctl">
${panel('c-tree', C.tree, `<div class="calc-opts" id="c-trees" role="group" aria-label="${esc(C.tree)}"></div><p class="panel-line" id="c-points"></p><ul class="calc-worn" id="c-taken"></ul><div class="calc-form"><button type="button" class="btn" id="c-which" data-back>${esc(C.nextNode)}</button></div><div class="calc-found" id="c-tree-found" hidden></div>`)}
${panel('c-gems', C.gems, `<p class="panel-line">${esc(C.gemsLine)}</p><div class="calc-gems" id="c-slots"></div><div class="calc-found" id="c-gem-found" hidden></div>`)}
${panel('c-gear', C.gear, `<p class="panel-line">${esc(C.gearLine)}</p><div class="calc-form"><label class="vh" for="c-item">${esc(C.item)}</label><textarea id="c-item" rows="5" placeholder="${esc(C.itemGrey)}" spellcheck="false"></textarea><button type="button" class="btn" id="c-put">${esc(C.put)}</button><p class="calc-say" id="c-item-say" role="status" hidden></p></div><ul class="calc-worn" id="c-worn"></ul>`)}
${panel('c-next', C.next, `<p class="panel-line">${esc(C.nextLine)}</p><div class="calc-form"><button type="button" class="btn" id="c-find">${esc(C.find)}</button></div><div class="calc-found" id="c-found" hidden></div>`)}
${panel('c-lines', C.lines, `<p class="panel-line">${esc(C.linesLine)}</p><div class="calc-form calc-one"><label class="vh" for="c-line">${esc(C.line)}</label><input id="c-line" type="text" maxlength="160" placeholder="${esc(C.lineGrey)}" autocomplete="off" spellcheck="false"><button type="button" class="btn" id="c-add">${esc(C.add)}</button><p class="calc-say" id="c-line-say" role="status" hidden></p></div><ul class="calc-worn" id="c-added"></ul>`)}
</div>
</div>
<div class="calc-sure"><p>${esc(C.sure)}</p><p>${esc(C.privacy)} <a href="assets/calc/LICENCES.txt">${esc(C.licences)}</a></p></div>
<div class="calc-bar" id="c-bar" hidden aria-hidden="true"></div>
<script type="application/json" id="calc-words">${JSON.stringify({ C, RATE: { axes: W.RATE.axes }, at: '.' }).replace(/</g, '\\u003c')}</script>
</div>`;
  return P.frame({ title: W.title(C.title), bodyClass: 'page-builds page-calc', comment: 'The calculator.', main, calc: true, extraScripts: ['assets/calc/rate.js', 'assets/calc/star-draw.js', 'assets/calc/calc.js'] });
}

module.exports = { calcPage };
