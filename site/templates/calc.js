/*
  calc.js: the page the site opens on, which is the calculator (index.html). The page is a frame: site/static/calc/calc.js fills it once the engine is running.
  Path of Building's own engine does every sum, in the visitor's browser. Nothing is sent anywhere.
*/
'use strict';

const zlib = require('zlib');
const W = require('./words');
const P = require('./parts');
const RATE = require('../static/rate');
const { logo } = require('../static/logo');

const esc = P.esc, C = W.CALC, M = C.map;

const mark = P.mark;

function calcPage(calc, others, ratings, rules) {
  const from = {}; if (rules) Object.entries(rules.gems).forEach(([n, g]) => { const l = g.kind !== 'Support' && g.tier > 1 ? rules.gemLevel[g.tier - 1] : 0; if (l > 1) from[n] = l; }); // the level a skill gem can first be cut at
  const tiers = {}; Object.entries(ratings.skills).forEach(([k, e]) => { const r = RATE.rate(e); if (!r.skip) tiers[k] = [r.tier, Math.round(r.fight * 100) / 100]; });
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : C.noWeapon);
  const doorsOf = all => { const groups = {}; Object.entries(all).forEach(([slug, x]) => { (groups[x.weapon || ''] = groups[x.weapon || ''] || []).push([slug, x.name, x.type]); });
  return Object.keys(groups).sort().map(g => `<div class="cx-door"><h3>${esc(cap(g))}</h3><ul>${groups[g].sort((a, b) => a[1].localeCompare(b[1])).map(([s, n, t]) => `<li><a href="index.html#${esc(s)}">${mark('gem', { type: t })} ${esc(n)}</a></li>`).join('')}</ul></div>`).join('\n'); };
  const doors = doorsOf(calc);
  const panel = (id, head, body, note, cls) => `<section class="panel${cls ? ' ' + cls : ''}" id="${id}" aria-labelledby="${id}-h"><header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2>${note || ''}</header>\n${body}\n</section>`;
  const main = `<div class="calc is-bare" id="calc">
<div class="cx-head"><h1><span id="c-mark"></span><span id="c-name" tabindex="-1">${esc(C.title)}</span></h1>
<div class="cx-lv" id="c-lv" hidden><label class="cx-lab" for="c-level">${esc(C.level)}</label><input type="text" class="cx-val" id="c-level" inputmode="numeric" maxlength="3" size="3" autocomplete="off"></div>
<div class="cx-lv" id="c-own" hidden><label class="cx-lab" for="c-own-skill">${esc(C.mineSkill)}</label><select id="c-own-skill"></select></div>
<div class="cx-lv" id="c-hit" hidden><label class="cx-lab" for="c-hit-pick">${esc(C.est.count)}</label><select id="c-hit-pick"></select></div>
<button type="button" class="btn-text" id="c-other" aria-expanded="false" aria-controls="c-start" hidden>${esc(C.other)}</button><button type="button" class="btn-text" id="c-vs" aria-expanded="false" aria-controls="c-versus" hidden>${esc(C.vs.go)}</button></div>
<noscript><p class="lead calc-noscript">${esc(C.noScript)}</p></noscript>
<p class="calc-state" id="c-state" role="status"></p>
<section class="panel cx-versus" id="c-versus" aria-labelledby="c-versus-h" hidden><header class="panel-head"><h2 id="c-versus-h">${esc(C.vs.head)}</h2><span class="panel-note">${esc(C.vs.note)}</span></header>
<div class="cx-paste"><label class="vh" for="c-vs-code">${esc(C.vs.code)}</label><textarea id="c-vs-code" rows="2" placeholder="${esc(C.vs.grey)}" spellcheck="false" autocomplete="off"></textarea><div class="cx-vs-do"><button type="button" class="btn" id="c-vs-go">${esc(C.vs.do)}</button><button type="button" class="btn-text" id="c-vs-file">${esc(C.planGo)}</button><input type="file" id="c-vs-file-in" accept=".build" hidden></div><p class="calc-say" id="c-vs-say" role="status"></p></div><div class="calc-found" id="c-vs-found" data-back="#c-vs"></div></section>
<div class="cx-in" id="c-in">
<div class="cx-side"><section class="panel rated" id="c-out" aria-labelledby="c-out-h"><header class="panel-head"><h2 id="c-out-h">${esc(C.out)}</h2><span class="panel-note">${esc(C.tap)}</span></header>
<ul class="cx-figs" id="c-figs"></ul>
<div class="cx-last" id="c-last" hidden><p id="c-last-say" role="status"></p><button type="button" class="btn-text" id="c-undo">${esc(C.undo)}</button></div>
<p class="panel-line is-cost" id="c-lack" hidden></p>
<p class="panel-line" id="c-basis"></p><div class="cx-est" id="c-est" hidden></div></section>
<section class="panel" id="c-most" aria-labelledby="c-most-h"><header class="panel-head"><h2 id="c-most-h">${esc(C.most)}</h2><div class="cx-lens" role="group" aria-label="${esc(C.lens)}"><button type="button" class="calc-free" aria-pressed="true" data-lens="d">${esc(C.forDamage)}</button><button type="button" class="calc-free" aria-pressed="false" data-lens="a">${esc(C.forAlive)}</button></div></header>
<p class="cx-foe" id="c-foe-row" hidden><label for="c-foe">${esc(C.foe)}</label><select id="c-foe" class="calc-free"></select><span id="c-foe-by"></span></p>
<div class="cx-do cx-best2" id="c-best"></div>
<ul class="cx-helps" id="c-helps"></ul><p class="panel-line cx-still" id="c-still" role="status"></p><details class="cx-more" id="c-look" hidden><summary>${esc(C.warn.head)} <span class="look-n" id="c-look-n" hidden></span></summary><div id="c-look-in"><ul class="look-list" id="c-look-list"></ul><p class="panel-line" id="c-look-say" role="status"></p></div><label class="look-all"><input type="checkbox" class="calc-free" id="c-look-all"> ${esc(C.warn.all)}</label></details></section>
<section class="panel" id="c-hand" aria-label="${esc(C.handOver)}"><div class="panel-foot"><button type="button" class="btn-text" id="c-reset">${esc(C.reset)}</button><button type="button" class="btn-text" id="c-link">${esc(C.link)}</button><button type="button" class="btn-text" id="c-pob">${esc(C.pob)}</button><button type="button" class="btn-text" id="c-game">${esc(C.game)}</button><p id="c-link-say" role="status"></p><textarea id="c-pob-code" rows="2" readonly aria-label="${esc(C.pobCode)}" hidden></textarea></div><div class="cx-do" id="c-todo" hidden></div></section>
<section class="panel" id="c-every" aria-labelledby="c-every-h" hidden><header class="panel-head"><h2 id="c-every-h">${esc(C.every.head)}</h2><span class="panel-note">${esc(C.every.note)}</span></header><ul class="cx-figs" id="c-every-list"></ul><p class="panel-line" id="c-every-say"></p></section></div>
<div class="cx-main">
<section class="panel" id="c-tree" aria-labelledby="c-tree-h"><header class="panel-head"><h2 id="c-tree-h">${esc(C.tree)}</h2><span class="panel-note" id="c-points"></span></header>
<div class="calc-map" id="c-map" aria-label="${esc(M.name)}"><div class="cx-bar"><label class="vh" for="c-hunt">${esc(M.hunt)}</label><input id="c-hunt" class="calc-free" type="text" maxlength="60" placeholder="${esc(M.huntGrey)}" autocomplete="off" spellcheck="false"><button type="button" class="btn" id="c-better">${esc(M.better)}</button><button type="button" class="btn-text" id="c-from-tree" aria-expanded="false" aria-controls="c-trees">${esc(C.fromTree)}</button><button type="button" class="btn calc-free" id="c-map-full">${esc(M.big)}</button></div>
<div class="calc-opts" id="c-trees" role="group" aria-label="${esc(C.tree)}" hidden></div>
<p class="calc-map-sum" id="c-map-sum"></p>
<div class="own-stage"><span class="calc-map-say" id="c-hunt-say" role="status"></span><section class="own-pick" id="c-pick" aria-labelledby="c-pick-h"><h2 id="c-pick-h">${esc(C.own.head)}</h2><label class="vh" for="c-who">${esc(C.own.head)}</label><select id="c-who" class="calc-free"><option value="">${esc(C.own.pick)}</option></select><p class="calc-say" id="c-who-say">${esc(C.own.or)}</p><div id="c-who-info" aria-live="polite" hidden></div><button type="button" class="btn calc-free is-main" id="c-mode">${esc(C.own.mode)}</button></section>
<div class="calc-node" id="c-node"><div class="calc-node-h" id="c-node-h"></div><div class="calc-node-b" id="c-node-b"></div><div class="calc-node-f"><span id="c-node-say"></span><span id="c-node-do"></span><button type="button" class="btn-text is-none" id="c-node-undo" data-k="map-undo">${esc(C.undo)}</button></div></div><p class="vh" id="c-node-live" aria-live="polite"></p>
<div class="calc-map-pic"><div class="own-logo" id="c-logo" aria-hidden="true">${logo('own-mark', 150)}<span class="site-word"><small><i>A</i>nar<b>K</b>it’s</small> Respe<b>K</b>it</span></div><canvas tabindex="0" role="img" aria-label="${esc(M.alt)}"></canvas><div class="calc-map-btn"><button type="button" class="btn calc-free" id="c-map-in" aria-label="${esc(M.zoomIn)}">+</button><button type="button" class="btn calc-free" id="c-map-out" aria-label="${esc(M.zoomOut)}">−</button><button type="button" class="btn calc-free" id="c-map-mine">${esc(M.mine)}</button></div><button type="button" class="btn calc-free cx-open" id="c-map-open">${esc(M.open)}</button></div></div>
<div class="cx-key"><span><i class="k-heat"></i>${esc(M.keyMine)}</span><span><i class="k-unread"></i>${esc(M.keyUnread)}</span><span class="k-gold"><i class="k-star"></i>${esc(M.keyStar)}</span><span class="k-gold k-all"><i class="k-dot"></i>${esc(M.keyHelps)}</span><span class="k-gold"><i class="k-tag"></i>${esc(M.keyTag)}</span></div><div class="cx-path" id="c-path" role="status" hidden></div><div class="cx-gold" id="c-whole" role="group" aria-label="${esc(M.gold)}"></div>
<div class="calc-found" id="c-better-found" data-back="#c-better" hidden></div></div>
<div class="cx-turned" id="c-turned" hidden></div>
<div class="cx-idle"><p id="c-idle-say"></p><ul class="calc-worn" id="c-idle" hidden></ul></div></section>
<div class="cx-start" id="c-start">
<section class="panel" id="c-doors" aria-labelledby="c-doors-h"><header class="panel-head"><h2 id="c-doors-h">${esc(C.combos.head)}</h2><span class="panel-note">${esc(C.combos.note)}</span></header>
<div class="cx-bar"><label class="vh" for="c-skill">${esc(C.skill)}</label><input type="text" id="c-skill" class="calc-free" maxlength="40" placeholder="${esc(C.combos.grey)}" autocomplete="off" spellcheck="false"></div>
<ul class="cb-hits" id="c-combo-hits" hidden></ul><div class="cb-out" id="c-combo" hidden></div>
<div class="own-doors"><div class="cx-doors" id="c-skills">${doors}</div><div class="cx-more" id="c-more"><h2>${esc(C.est.head)}</h2><p>${esc(C.est.headLine)}</p></div><div class="cx-doors" id="c-skills-more">${doorsOf(others)}</div></div><p class="panel-line" id="c-skill-none" hidden>${esc(C.noSuch)}</p></section>
<div class="cx-col"><section class="panel" id="c-mine" aria-labelledby="c-mine-h"><header class="panel-head"><h2 id="c-mine-h">${esc(C.mine)}</h2></header>
<div class="calc-form"><p class="calc-say">${esc(C.mineLine)}</p><label class="vh" for="c-code">${esc(C.mineCode)}</label><textarea id="c-code" rows="4" placeholder="${esc(C.mineGrey)}" spellcheck="false" autocomplete="off"></textarea><button type="button" class="btn" id="c-load">${esc(C.mineGo)}</button><button type="button" class="btn-text" id="c-saved">${esc(C.mineFile)}</button><input type="file" id="c-saved-in" accept=".xml" hidden><p class="calc-say">${esc(C.planLine)}</p><button type="button" class="btn-text" id="c-file">${esc(C.planGo)}</button><input type="file" id="c-file-in" accept=".build" hidden><p class="calc-say">${esc(C.mineNo)}</p></div></section>
<section class="panel" id="c-kept" aria-labelledby="c-kept-h" hidden><header class="panel-head"><h2 id="c-kept-h">${esc(C.kept)}</h2></header><ul class="calc-worn" id="c-kept-list"></ul></section></div>
</div>
<div class="cx-two"><div class="cx-col">
${panel('c-gems', C.gems, '<div class="sock cx-sock" id="c-slots"></div><div class="cx-also" id="c-also"></div>', `<span class="panel-note" id="c-gems-note">${esc(C.without)}</span>`, 'cx-fold')}
${panel('c-count', C.assume, `<ul class="cx-as" id="c-as"></ul><details class="cx-more" id="c-claims"><summary>${esc(C.claims)}</summary><p class="calc-say">${esc(C.claimsLine)}</p><ul class="cx-as" id="c-claim-list"></ul></details><div class="cx-add"><label class="vh" for="c-line">${esc(C.line)}</label><input id="c-line" type="text" maxlength="160" placeholder="${esc(C.lineGrey)}" autocomplete="off" spellcheck="false"><button type="button" class="btn" id="c-add">${esc(C.add)}</button><p class="calc-say is-cost" id="c-line-say" role="status" hidden></p></div>`, `<span class="panel-note">${esc(C.otherwise)}</span>`, 'cx-fold')}
</div>
${panel('c-gear', C.gear, `<div class="cx-paste"><label class="vh" for="c-item">${esc(C.item)}</label><textarea id="c-item" rows="2" placeholder="${esc(C.itemGrey)}" spellcheck="false"></textarea><p class="calc-say" id="c-item-say" role="status" hidden></p></div><ul class="cx-weigh" id="c-weigh" hidden></ul><div class="cx-uq"><label class="vh" for="c-uq">${esc(C.uq.type)}</label><input id="c-uq" type="text" autocomplete="off" placeholder="${esc(C.uq.type)}"><button type="button" class="btn calc-free" id="c-uq-all">${esc(C.uq.all)}</button><p class="calc-say" id="c-uq-say" role="status" hidden></p></div><ul class="cx-uqs" id="c-uqs" hidden></ul><ul class="cx-gears" id="c-gears"></ul>`, `<span class="panel-note">${esc(C.look)}</span>`, 'cx-fold')}
</div>
<section class="panel" id="c-pass" aria-labelledby="c-pass-h"><header class="panel-head"><h2 id="c-pass-h">${esc(C.own.pass)}</h2><span class="panel-note" id="c-pass-n"></span></header>
<p class="panel-line" id="c-pass-first">${esc(C.own.first)}</p>
<div id="c-pass-in" hidden><div class="cx-bar"><label class="vh" for="c-pass-find">${esc(C.own.find)}</label><input type="text" id="c-pass-find" class="calc-free" maxlength="60" placeholder="${esc(C.own.find)}" autocomplete="off" spellcheck="false"><span class="calc-say" id="c-pass-say" role="status"></span></div>
<ul class="own-list" id="c-pass-hits"></ul>
<div id="c-pass-list"><ul class="own-list" id="c-pass-on"></ul><h3 class="own-h" id="c-pass-asc-h" hidden></h3><ul class="own-list" id="c-pass-asc"></ul></div></div></section>
${panel('c-late', C.late, `<div class="cx-asc" id="c-asc"></div><div class="calc-found" id="c-asc-found" hidden></div><div class="cx-asc" id="c-anoint"></div><div class="calc-found" id="c-anoint-found" data-back="anoint" hidden></div><div class="cx-asc" id="c-nothing"></div><div class="calc-found" id="c-nothing-found" data-back="nothing" hidden></div>`, '', 'cx-fold cx-late')}
</div></div>
<div class="calc-sure"><button type="button" class="btn-text calc-free" id="c-again">${esc(C.own.again)}</button><p>${esc(C.sure)}</p><details id="c-kept-foot" hidden><summary>${esc(C.kept)}</summary><ul class="calc-worn" id="c-kept-foot-list"></ul></details></div>
<div class="calc-bar" id="c-bar" hidden aria-hidden="true"></div>
<script type="application/json" id="calc-words">${JSON.stringify({ C, tiers, from, RATE: { axes: W.RATE.axes }, at: '.' }).replace(/</g, '\\u003c')}</script>
</div>`;
  return P.frame({ title: W.site, bodyClass: 'page-builds page-calc', comment: 'The calculator.', main, calc: true, extraScripts: ['ordinary', 'rate', 'star-draw', 'map', 'search', 'passives', 'sum', 'setup', 'also', 'route', 'path', 'every', 'versus', 'todo', 'gear', 'sets', 'uniques', 'combos', 'anoint', 'nothing', 'jewels', 'best', 'runes', 'ahead', 'own', 'look', 'kept', 'calc'].map(n => `assets/calc/${n}.js`) });
}

// a link that opens one of a worked skill's full trees, with these ascendancy passives taken if any, in the form the page itself uses for a changed build
function openAt(calc, slug, tree, asc, ids, name, more) {
  const x = calc[slug], L = x.job.levels['65'];
  const s = { n: name, t: tree, p: [], a: asc ? [asc, ...ids.map(String)] : undefined, g: x.job.steps.filter(y => y.kind === 'support').map(y => y.name).slice(0, 5), i: {}, l: [...(L.mods || []), '+135% to all Elemental Resistances'] }; Object.assign(s, more || {});
  return `index.html#${slug}~65.${zlib.deflateSync(JSON.stringify(s)).toString('base64url')}`;
}

// a link that opens the calculator on a whole build: its class, its ascendancy, its tree and its gems. Without a full tree of ours for it, on its class and ascendancy
const packed = s => zlib.deflateSync(JSON.stringify(s)).toString('base64url');
const SIX = { enemyDistance: 61 }; // thrown or shot: the boss stands as far off as where the tree was searched
function openBuild(b, site) {
  const J = site.treeJewels && site.treeJewels.builds[b.slug]; // the finished tree holds the jewel the calculator would name for it
  const jewelIn = J ? { [J.slot]: ['Rarity: MAGIC', J.name, ...(/^Time-Lost/.test(J.name) ? ['Radius: Small'] : []), 'Implicits: 0', ...J.lines].join('\n') } : {}, withJewel = l => J ? l.filter(i => !J.give.includes(String(i))).concat(J.take) : l;
  const beside = b.kit && b.kit.counts ? { gem: null, add: b.kit.counts, off: [] } : undefined; // the build's other skills that the sums can count beside the main one
  const start = site.starts && site.starts[b.slug]; // a full tree of ours for a build whose main skill has no page (tools/calc/build-starts.py)
  if (start) return `index.html#${start.key}~65.${packed({ k: b.cls, n: b.name, t: 'none', p: [[b.name, withJewel(start.path)]], a: [b.asc, ...(start.asc || [])], g: start.gems, i: Object.assign({}, start.items, jewelIn), f: start.far ? SIX : undefined, x: beside, l: [...start.mods, '+135% to all Elemental Resistances'] })}`;
  const by = name => { for (const l of [site.calc, site.others]) for (const k of Object.keys(l)) if (l[k].name === name) return [k, l[k]]; return null; };
  const on = b.onTree || [], best = on.find(x => x.name === b.play.main) || on[0], plan = site.plans[b.slug] || site.plans[{ 'squire-knight': 'squire-tree', 'demon-magus-infernalist': 'magus-tree' }[b.slug]], asc = site.treeMap.asc.findIndex(a => a.n === b.asc), twin = site.treeMap.nodes.some(n => n.a === asc) ? asc : site.treeMap.asc.findIndex(a => a.x === site.treeMap.asc[asc].x);
  const ids = best && !(best.name !== b.play.main && plan) ? best.ids.map(String) : b.nodes.map(x => site.treeMap.nodes.find(n => n.a === twin && !n.o && (n.n === x.name || n.v && n.v[b.asc] && n.v[b.asc][0] === x.name))).filter(Boolean).map(n => String(n.id));
  const main = by(b.play.main), a = [b.asc, ...ids];
  if (main && plan) { const L = main[1].job.levels['65'], mine = site.wears[b.slug] || {}, i = Object.fromEntries(Object.entries(mine).filter(([k, raw]) => (L.items || {})[k] !== raw)), own = main[1].job.steps ? main[1].job.steps.filter(y => y.kind === 'support').map(y => y.name) : []; return `index.html#${main[0]}~65.${packed({ k: b.cls, n: b.name, t: 'none', p: [[b.name, withJewel(plan.map(String))]], a, g: (b.play.gems.length ? b.play.gems : own).slice(0, 5), i: Object.assign(i, jewelIn), f: main[1].far ? SIX : undefined, x: beside, l: [...(L.mods || []), '+135% to all Elemental Resistances'] })}`; }
  const slug = best && site.calc[best.slug] && site.calc[best.slug].job.class === b.cls ? best.slug : ''; if (slug) return openAt(site.calc, slug, 'hard', b.asc, best.ids, b.name, J && { c: J.give.map(Number), p: J.take.length ? [[J.name, J.take]] : [], i: jewelIn });
  return `index.html#own~${packed({ k: b.cls, a, p: (plan || []).map(String), n: b.name, m: [b.play.main, main ? 1 : 0] })}`;
}
module.exports = { calcPage, openAt, openBuild };
