/*
  builds.js: makes the list of builds (builds.html) and one page for each build (build-<slug>.html)
  from data/builds.json.

  A build page opens on what a player needs at a glance: the star, the loop, what it is good and bad at. Then what to put in
  the sockets, the tree and the gear. The sums and where they come from are folded away at the end.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const { fullPanel, jewelOf } = require('./fulltree');
const { score, reach, AXES, TIERS } = require('./buildscore');
const { wearPanel } = require('./skill');
const MIN = require('./minions');
const V = require('./kitview');
const { openAt, openBuild } = require('./calc');

const esc = P.esc;
const B = W.BUILDS;

const panel = (id, head, body, note) => `<section class="panel" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2>${note ? `<span class="panel-note">${esc(note)}</span>` : ''}</header>
${body}
</section>`;
const hrefOf = b => `build-${b.slug}.html`;

const fifth = p => (p.steps.find(s => s.optional && s.kind === 'support') || {}).name;

// the same passives can raise one of a build's skills and lower another: then each is named with its own direction
function mixedTree(list) {
  const row = x => [x.name, P.dmg(x.d), P.dmg(x.with)];
  const up = list.filter(x => x.with >= x.d), down = list.filter(x => x.with < x.d);
  return up.length && down.length ? { up: up.map(row), down: down.map(row) } : null;
}

const star = require('../static/star-draw')(Object.assign({}, W.RATE, { axes: B.axes, alt: B.starAlt }), esc, AXES);
const MIN_OF = { 'Summon Squire': 'squire', 'Demon Magus': 'magus' };
const setupOf = (b, site) => { const x = site.ratings && site.ratings.builds[b.slug]; return x && x.setup; };
// the skill whose tree and gear are drawn for this build, when we have worked one out for its class
const ratedOn = (b, site) => { const x = site.ratings && site.ratings.builds[b.slug]; return typeof x === 'string' ? site.ratings.skills[x] : null; };
const counted = (b, site) => { const x = site.ratings.builds[b.slug]; return !(x && x.no) && !(typeof x === 'string' && site.ratings.skills[x].floor); }; // our sum holds all of the main skill's damage
const rated = (b, site) => score(b.play, b.pct, b.sums !== false, reach(b), counted(b, site));
// A letter has to be earned: a tree you can follow, and most of the damage counted or proof that players do well with it.
// What a build still lacks, in the card's words, or nothing when it has earned its letter.
const lacks = (b, site) => {
  const to = openBuild(b, site), x = site.ratings.builds[b.slug];
  if (/#own~/.test(to)) return treeless(to) ? B.noTree : !setupOf(b, site) ? B.noFigures : rated(b, site).proven ? '' : B.onlyGuess; // a Minion the engine doesn't have: an estimate of ours, on the build's own tree
  return x && x.no && !rated(b, site).proven ? B.halfCounted : '';
};
// strength first, then round the tree, as the class pick has them
const CLASSES = ['Warrior', 'Duelist', 'Mercenary', 'Ranger', 'Huntress', 'Monk', 'Shadow', 'Sorceress', 'Witch', 'Druid'];
const fold = P.fold;
const typeOf = (name, site) => { const n = site.byName.get(name); return n && n.type; };
const price = r => B.price[r.scores.cost >= 8 ? 0 : r.scores.cost >= 6 ? 1 : r.scores.cost >= 4 ? 2 : 3];
const byRank = (x, y) => TIERS.findIndex(t => t[0] === x.r.tier) - TIERS.findIndex(t => t[0] === y.r.tier) || y.r.avg - x.r.avg || (reach(y.b) || 0) - (reach(x.b) || 0) || (y.b.chars || 0) - (x.b.chars || 0);
// a build can have no passives picked yet, or a tree the engine finds no figures for
const treeless = to => !JSON.parse(require('zlib').inflateSync(Buffer.from(to.split('~')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64')).toString()).p.length;
const loopText = l => l.join(', ');

function card(b, site) {
  const r = rated(b, site), short = lacks(b, site);
  return `<li class="tcard" data-cls="${esc(b.cls)}"${AXES.map(k => ` data-${k}="${r.scores[k]}"`).join('')}><a class="tcard-main" href="${esc(hrefOf(b))}">${star(b.name, short ? Object.assign({}, r, { tier: '' }) : r, { size: 168, tags: true })}` +
    `<span class="tcard-t"><span class="tcard-name">${esc(b.name)}</span><span class="tcard-sub">${esc(loopText((b.play.loop.on || []).slice(0, 1).concat(b.play.loop.pack)))}</span><span class="tcard-sub tcard-good">${esc(b.play.best[0])}</span><span class="tcard-sub">${esc(`${b.cls}, ${b.asc}`)}</span><span class="tcard-sub tcard-from">${esc(B.fromLevel(b.play.level))}</span>${short ? `<span class="tcard-sub tcard-short">${esc(short)}</span>` : ''}</span><span class="tcard-s">${esc(short ? '' : r.tier)}</span></a></li>`;
}

function buildsPage(data, site) {
  const all = data.builds.map(b => ({ b, r: rated(b, site) })).sort(byRank), earned = all.filter(x => !lacks(x.b, site)), rest = all.filter(x => lacks(x.b, site)).sort((x, y) => x.b.play.level - y.b.play.level);
  const tiers = TIERS.map(([t]) => {
    const list = earned.filter(x => x.r.tier === t), id = 'tier-' + (t === 'S+' ? 's-plus' : t.toLowerCase());
    return list.length ? `<section class="tl-tier" id="${id}" aria-labelledby="${id}-h"><h2 class="tl-letter" id="${id}-h">${esc(t)}</h2>
<ul class="tcards">${list.map(x => card(x.b, site)).join('')}</ul></section>` : '';
  }).filter(Boolean).join('\n');
  const main = `<div class="builds tiers">
<div class="page-head"><h1><span>${esc(B.title)}</span></h1>
<p class="lead">${esc(B.lead)}</p>
<div class="tl-by" role="group" aria-label="${esc(W.RATE.by)}" hidden><span>${esc(W.RATE.by)}</span>${['all'].concat(AXES).map(k => `<button type="button" data-by="${k}" aria-pressed="${k === 'all'}">${esc(k === 'all' ? W.RATE.all : B.axes[k])}</button>`).join('')}</div>
<div class="tl-by tl-cls" role="group" aria-label="${esc(B.cls)}" hidden>${[''].concat(CLASSES.filter(c => data.builds.some(b => b.cls === c))).map(c => `<button type="button" data-cls="${esc(c)}" aria-pressed="${!c}">${esc(c || B.everyClass)}</button>`).join('')}</div></div>
<section class="tl-tier" id="tl-flat" hidden><ul class="tcards"></ul></section>
<div id="tl-tiers">
${tiers}
</div>
${rest.length ? `<section class="tl-tier tl-still" id="tl-still" aria-labelledby="tl-still-h"><h2 id="tl-still-h">${esc(B.still2)}</h2>
<ul class="tcards">${rest.map(x => card(x.b, site)).join('')}</ul></section>` : ''}
<p class="build-src"><a href="how.html#how-tiers">${esc(W.RATE.how)}</a> ${['squire', 'magus', 'spectres'].map(k => `<a href="${esc(W.MINIONS[k].file)}">${esc(W.MINIONS[k].short)}</a>`).join(' ')}</p>
<p class="build-src">${esc(B.source(data.source.date, P.num(data.source.chars)))}</p>
</div>`;
  return P.frame({ title: W.title(B.title), bodyClass: 'page-builds page-tiers', comment: 'The builds people play, by tier.', main, builds: true });
}

function buildPage(b, data, site, pages) {
  const types = {}, Y = b.play, r = rated(b, site), short = lacks(b, site), open = short === B.noTree ? '' : openBuild(b, site);
  Object.keys(b.words).forEach(k => { const t = typeOf(k, site); if (t) types[k] = t; });
  const ctx = { words: Object.assign({}, data.jewels, b.words), types, used: new Set() };
  const nameOf = (n, mark) => P.markedName(n, null, ctx, mark === undefined ? {} : { mark });
  const chips = (list, cls) => `<ul class="chips${cls ? ' ' + cls : ''}">${list.map(n => `<li>${n}</li>`).join('')}</ul>`;
  const loop = (label, list) => !list || !list.length ? '' : `<div class="loop${label === B.on ? ' is-on' : ''}"><h2>${esc(label)}</h2><ol>${list.map(n => `<li>${nameOf(n)}</li>`).join('')}</ol></div>`;

  // the skill the build is rated on comes first: its tree and gear are the ones drawn
  const main1 = ratedOn(b, site), first = b.play.main || (main1 && main1.skill), who = setupOf(b, site), sums = b.sums !== false, K = b.kit;
  const worked = b.parts.map(x => pages.find(p => p.kind === 'skill' && p.name === x.name)).filter(Boolean).sort((p, q) => (q.name === first) - (p.name === first));
  const near = (b.near ? b.near.slugs : []).map(s => pages.find(p => p.slug === s)).filter(Boolean);
  if (worked[0]) Object.keys(worked[0].words).forEach(k => { ctx.words[k] = ctx.words[k] || worked[0].words[k]; });
  const lead1 = first;
  if (b.own) Object.keys(b.own.words).forEach(k => { ctx.words[k] = ctx.words[k] || b.own.words[k]; });
  const gems = Y.gems;
  const start = site.starts[b.slug], kindOf = n => (b.slots || {})[n], held = q => V.hold(q, n => nameOf(n, ''), kindOf);
  const skill = x => {
    const page = worked.find(p => p.name === x.name);
    const link = page ? ` <a href="${esc(page.slug)}.html">${esc(B.toPage)}</a>` : MIN_OF[x.name] && MIN_OF[x.name] === who ? ` <a href="#give">${esc(W.MINIONS[who].giveHead)}</a>` : '';
    const in1 = x.name === lead1 ? gems : K.beside[x.name] || [], gives = x.name === 'Demon Magus' ? Y.gives : null;
    return `<li class="suit"><span class="suit-mark">${P.mark('gem', { type: types[x.name] })}</span><span class="suit-name">${nameOf(x.name, '')}</span><span class="suit-gain">${x.share ? esc(`${x.share}%`) : ''}</span>` +
      `<span class="suit-text">${esc(x.text)}${x.from ? ` ${esc(B.from(x.from.item))} ${nameOf(x.from.name, '')}.` : ''}${link}${in1.length ? chips(in1.map(n => nameOf(n))) : ''}${gives ? chips(gives.map(n => nameOf(n))) : ''}</span></li>`;
  };
  const picks = [...new Set(b.nodes.map(x => x.name).concat(b.parts.filter(x => x.from && !x.from.item).map(x => x.from.name)))];
  const items = Y.items, extra = K.optional || [], keys = Y.keystones || [];
  const facts = [...(r.bare ? [[B.damage, esc(B.noFigure)]] : []), [B.cls, esc(`${b.cls}, ${b.asc}`)], ...K.sets.map((q, i) => [K.sets.length > 1 ? B.set(i + 1) : B.weapon, `${held(q)}${K.sets.length > 1 && q.skills && q.skills.length ? `<span class="set-for">${esc(B.setFor(W.list(q.skills)))}</span>` : ''}`]), [B.scales, esc(Y.scales.join(', '))], [B.lives, esc(Y.lives.join(', '))],
    [B.cost, esc(price(r))], Y.level && [B.ready, esc([B.readyAt(Y.level), ...Object.entries(K.arrive || {}).map(([n, lv]) => B.arrives(n, lv))].join('. '))], b.pct && [B.popular, esc(B.share(b.pct, b.asc, reach(b)))], Y.ladder && Y.ladder.top && [B.top, esc(B.tops[Y.ladder.top])]].filter(Boolean);
  const line = (head, body) => `<div><dt>${esc(head)}</dt><dd>${body}</dd></div>`;

  // the sums behind it, folded away
  const top = p => Math.max(...Object.keys(p.byLevel).map(Number));
  const steps = (who ? [] : worked.filter(p => (p.name === first ? b.figures === 'page' : K.same.includes(p.name)))).map(p => { // not the skill's own steps, where this build wears other things
    const L = p.byLevel[top(p)], core = p.steps.map((s, i) => ({ s, r: L.rows[i] })).filter(x => !x.s.optional);
    const uniq = p.uniques['65'].rows.slice(0, 3).map(u => { ctx.words[u.name] = p.words[u.name]; return `<span class="build-item">${nameOf(u.name, '')} ${esc(u.gain)}</span>`; }).join('');
    const own = p.class === b.cls, F = own ? p.full : null, best = F && F.plans.find(x => x.by);
    const tree = F ? `${esc(B.tree(P.dmg(F.plans[0].d), F.points, p.burst, p.given))}${fifth(p) ? ` ${esc(B.fifth(fifth(p)))}` : ''} <a href="index.html#${esc(p.slug)}">${esc(B.openTree)}</a>` : '';
    const jewel = best ? `${nameOf(best.by.name, '')} ${esc(B.treeJewel(P.dmg(best.d), P.dmg(F.plans[0].d), P.num(best.hit), P.num(F.plans[0].hit)))}` : '';
    const names = kind => core.filter(x => x.s.kind === kind).map(x => x.s.name).join(', ');
    return `<div class="build-steps"><h3><a href="${esc(p.slug)}.html">${esc(p.name)}</a></h3>
${own ? '' : `<p>${esc(B.otherClass(p.class, b.cls))}</p>`}
<dl class="lv">${line(B.oursGems, esc(names('support')))}${uniq ? line(B.uniques, uniq) : ''}${tree ? line(W.FULL.link, tree) : ''}${jewel ? line(B.jewel, jewel) : ''}</dl></div>`;
  }).join('\n');
  const own = b.own && worked[0] && worked[0].name === b.own.skill ? Object.assign({}, worked[0], { slug: b.slug, class: b.cls, full: b.own.full, byLevel: Object.assign({}, worked[0].byLevel, { 65: Object.assign({}, worked[0].byLevel['65'], { gearTrade: Object.assign({}, worked[0].byLevel['65'].gearTrade, b.own.gearTrade) }) }) }) : null;
  // the gear table wears the kit: its named items, the second hand and the other weapon set
  const dressed = own || (worked[0] && worked[0].name === first && worked[0].class === b.cls && b.figures === 'page' ? Object.assign({}, worked[0], { byLevel: Object.assign({}, worked[0].byLevel) }) : null);
  if (dressed) {
    const at = dressed.byLevel['65'] = Object.assign({}, dressed.byLevel['65']), other = K.other && { n: K.other.n, trade: K.other.trade, text: V.hold(K.sets[K.other.n], n => n, kindOf) };
    at.gearTrade = Object.assign({}, at.gearTrade);
    dressed.gear = V.rows(dressed.gear, { holds: own ? b.own.holds : {}, sets: K.sets, pair: own && b.own.pair, other });
    dressed.gear.forEach(g => { if (g.trade && (g.card || g.slot === 'otherset')) at.gearTrade[g.slot] = g.trade; });
  }
  if (own) Object.keys(b.own.words).forEach(k => { ctx.words[k] = ctx.words[k] || b.own.words[k]; });
  const SLOT = { Helmet: 'helmet', 'Body Armour': 'body', Gloves: 'gloves', Boots: 'boots', Belt: 'belt', Amulet: 'amulet', 'Ring 1': 'ring1' };
  const worn = Object.fromEntries((K.wear || []).filter(w => SLOT[w.slot]).map(w => [SLOT[w.slot], w.item]));
  const full = who ? MIN.planPanels(site, who, ctx, worn) : dressed ? fullPanel(dressed, ctx, { jewel: jewelOf('builds', b.slug, site) }) : '';
  // the gear is ranked on the same tree, so it shows only where that tree does
  const wear = full && !who ? wearPanel(dressed, '65', ctx, own ? { level: site.wear.level, skills: site.wear.builds } : site.wear, { id: 'build-wear', head: B.wearHead(worked[0].name) }) : '';
  const says = x => [x.text, x.adds ? (b.nodes.includes(x) ? B.adds : B.partAdds)(x.adds) : '', x.say || ''].filter(Boolean).join(' ');
  const notes = b.nodes.concat(b.parts.filter(x => x.adds || x.say)).filter(x => says(x)).map(x => `<li><b>${esc(x.name)}</b> ${esc(b.nodes.includes(x) ? says(x) : [B.partAdds(x.adds || []), x.say || ''].filter(Boolean).join(' '))}</li>`).join('');
  const onTree = (b.onTree || []).length ? `<p>${esc(b.onTree[0].hit ? B.onTreeSame(b.onTree[0].name, P.dmg(b.onTree[0].d), b.onTree[0].points, ...b.onTree[0].hit.map(P.dmg)) : B.onTree(b.onTree.map(x => [x.name, P.dmg(x.d), P.dmg(x.with)]), b.onTree[0].points, b.onTree[0].over, b.nodes.length, b.onTree[0].choice, b.onTree[0].uncounted, b.onTree.every(x => x.with < x.d), mixedTree(b.onTree)))}</p>${b.onTree.filter(x => !x.own).map(x => `<p><a href="${esc(openAt(site.calc, x.slug, 'hard', b.asc, x.ids))}">${esc(B.open(x.name))}</a></p>`).join('')}` : '';

  const main = `<div class="build">
<div class="page-head">
<p class="back"><a href="builds.html">${esc(B.title)}</a></p>
<h1>${P.mark('gem', { type: types[Y.main || Y.loop.pack[0] || Y.loop.on[0]] })}<span>${esc(b.name)}</span></h1>
<p class="lead">${esc(b.lead)}</p>
</div>
<section class="panel glance" id="glance" aria-label="${esc(B.glance)}">
<div class="glance-star"><p class="rated-tier">${short ? `<a class="glance-short" href="how.html#how-tiers">${esc(short)}</a>` : `<a class="tier" href="how.html#how-tiers" aria-label="${esc(W.RATE.tier(r.tier))}"><b>${esc(r.tier)}</b></a>`}</p>${star(b.name, short ? Object.assign({}, r, { tier: '' }) : r, { size: 280, names: true })}${open ? `<p class="glance-go"><a class="btn" href="${esc(open)}">${esc(B.openTree)}</a></p>` : ''}</div>
<div class="glance-say">${loop(B.on, Y.loop.on)}${loop(B.packs, Y.loop.pack)}${loop(B.bosses, Y.loop.boss)}
<div class="good-bad"><div><h2>${esc(B.best)}</h2>${chips(Y.best.map(esc), 'is-good')}</div><div><h2>${esc(B.worst)}</h2>${chips(Y.worst.map(esc), 'is-bad')}</div></div></div>
<dl class="glance-facts">${facts.map(f => line(f[0], f[1])).join('')}</dl>
</section>
${panel('build-skills', B.skillsHead, `<ul class="suits">${b.parts.map(skill).join('\n')}</ul>`, b.parts.some(x => x.share) ? B.shareNote(b.plural) : '')}
${keys.length || picks.length || items.length || extra.length || Y.wornBy ? panel('build-nodes', B.takeHead, `<dl class="lv take">${keys.length ? line(B.keystone, chips(keys.map(n => nameOf(n, P.mark('passive'))))) : ''}${picks.length ? line(b.asc, chips(picks.map(n => nameOf(n, P.mark('passive'))))) : ''}${Y.wornBy ? Y.wornBy.map(([who, list]) => line(who, chips(list.map(n => nameOf(n))))).join('') : items.length ? line(B.items, chips(items.map(n => nameOf(n)))) : ''}${extra.length ? line(B.good, chips(extra.map(o => `${nameOf(o.item)} <span class="why">${esc(o.why)}</span>`))) : ''}</dl>${(K.later || []).length ? `<p class="panel-line">${esc(B.later(W.list(K.later)))}</p>` : ''}`) : ''}
${P.folded(full)}
${P.folded(wear)}
${who ? fold('give-fold', W.MINIONS[who].giveHead, (who === 'squire' ? MIN.kitPanels(site, { short: true }) : '') + MIN.givePanel(site.setups, who, site, 'give', 5) + `\n<p class="np-out"><a href="${esc(W.MINIONS[who].file)}${who === 'squire' ? '#strength' : ''}">${esc(W.MINIONS.toBuild)}</a></p>`) : ''}
${fold('build-sums', B.sumsHead, `<div class="sure">${sums ? `<p>${esc(W.RATE.basis)}</p>${own ? `<p>${esc(`${b.own.skill}: ${B.tree(P.dmg(own.full.plans[0].d), own.full.points, own.burst, own.given)}`)}</p>${b.own.still.length ? `<p>${esc(B.still(b.own.still))}</p>` : ''}` : ''}${start ? `<p>${esc(B.started(start.skill, P.dmg(start.d), start.path.length, P.dmg(start.bare), !!start.asc, start.near))}</p>` : ''}` : `<p>${esc(B.shapeOnly)}</p>`}${b.mind ? `<p>${esc(b.mind)}</p>` : ''}${onTree}${notes ? `<ul class="build-notes">${notes}</ul>` : ''}${b.second ? `<h3>${esc(b.second.head)}</h3>${b.second.lines.map(t => `<p>${P.rich(t, ctx)}</p>`).join('')}` : ''}${b.stepsNote ? `<p>${esc(b.stepsNote)}</p>` : ''}</div>${steps}${near.length ? `<div class="sure"><h3>${esc(b.near.head)}</h3><p>${esc(b.near.text)}</p>${near.map(p => `<p><a href="${esc(p.slug)}.html">${esc(p.name)}</a></p>`).join('')}</div>` : ''}`)}
${fold('build-sure', B.sureHead, `<div class="sure"><p>${esc(Y.guide.length ? B.fromGuide : B.fromUs)}</p>${b.pct ? `<p>${esc(b.chars ? B.played(b.pct, P.num(b.chars), b.plural, data.source.date) : B.playedPct(b.pct, b.plural, data.source.date))}</p>` : `<p>${esc(B.noShare)}</p>`}${b.parts.some(x => x.early) ? `<p>${esc(B.early(data.early.date))}</p>` : ''}${Y.ladder ? `<p>${esc(B.ladder)}</p>` : ''}${b.caution ? `<p>${esc(b.caution)}</p>` : ''}<p>${esc(B.missing)}</p><ul class="build-miss">${b.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul><p><a href="credits.html#builds">${esc(B.who)}</a></p></div>`)}
</div>
${P.cards(ctx)}`;
  return P.frame({ title: W.title(b.name), bodyClass: 'page-build', comment: `${b.name}: how it plays, what goes in it, and the sums behind it.`, main });
}

module.exports = { buildsPage, buildPage, hrefOf, rated, lacks };
