/*
  minions.js: the Minions you set up yourself: the squire, the Demon Magus and Spectres. Each has a page of its own that speaks of nothing else, and a panel on its build's page.
  They are as good as what you give them, so the choices stand beside each other by damage. The entries come from tools/setups.py.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const RATE = require('../static/rate');
const { star } = require('./star');
const { setupTree } = require('./fulltree');
const { setupWear } = require('./skill');

const zlib = require('zlib');
const PLAYED = require('../../data/squire-played.json'), KITS = require('../../data/sums/squire-kits.json'), OTHERS = require('../../data/others.json');

const esc = P.esc, M = W.MINIONS, T = W.RATE;
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
// the choices we can score, best fighter first
const ranked = list => list.filter(x => !x.unsure).map(x => ({ x, r: RATE.rate(x.rated) })).sort((a, b) => b.r.fight - a.r.fight || b.x.base - a.x.base);
const bestOf = (setups, who) => ranked(setups[who])[0];

const bar = share => `<span class="give-bar"><span style="width:${Math.max(2, Math.round(share * 100))}%"></span></span>`;
const list = (rows, max) => rows.length <= max ? `<ol class="gives">${rows.join('')}</ol>`
  : `<ol class="gives">${rows.slice(0, max).join('')}</ol>\n<details class="q"><summary><span>${esc(M.rest(rows.length - max))}</span></summary><ol class="gives" start="${max + 1}">${rows.slice(max).join('')}</ol></details>`;

function rows(setups, who, site) {
  const all = setups[who].filter(x => !x.unsure).sort((a, b) => b.rated.plans[0].d - a.rated.plans[0].d), top = all[0].rated.plans[0].d;
  return all.map(x => `<li class="give give-plain"><span class="give-t"><span>${P.mark('gem', { type: (site.byName.get(x.name) || {}).type })} <a href="${esc(x.slug)}.html">${esc(x.name)}</a></span>` +
    `<span class="give-sub">${esc([who === 'squire' ? cap(x.weapon) : '', M.hits(x.rated.reach), x.floor ? M.atLeast : ''].filter(Boolean).join('. '))}.</span><span class="give-sub">${esc(M.withGems(x.supports))}</span></span>` +
    `<span class="give-n">${bar(x.rated.plans[0].d / top)}<span>${esc(M.share(Math.round(100 * x.rated.plans[0].d / top)))}</span></span></li>`);
}

// one kind of Minion: its star at its best and with no supports, what decides it, and the choices ranked
function setupPanel(setups, who, site, o) {
  const x = o || {};
  if (M[who].noTier) return `<section class="panel" id="${x.id || 'rated'}" aria-labelledby="${x.id || 'rated'}-h">\n<header class="panel-head"><h2 id="${x.id || 'rated'}-h">${esc(x.head || T.head)}</h2><span class="panel-note">${x.note || esc(T.none)}</span></header>\n<div class="sure">${x.note ? `<p><b>${esc(T.none)}.</b></p>` : ''}<p>${esc(M[who].noTier)}</p><p>${esc(M[who].basis)}</p></div>\n</section>`;
  const best = bestOf(setups, who), r = best.r, plain = RATE.rate(best.x.plain), name = M[who].name, e = best.x.rated;
  const why = RATE.AXES.map(k => `<div><dt>${esc(T.axes[k])}</dt><dd>${esc(k === 'ease' ? M[who].ease : k === 'move' ? M[who].move : T.text[k](r, e))}</dd></div>`).join('');
  return `<section class="panel rated setup" id="${x.id || 'rated'}" aria-labelledby="${x.id || 'rated'}-h">
<header class="panel-head"><h2 id="${x.id || 'rated'}-h">${esc(x.head || T.head)}</h2><span class="panel-note">${x.note || esc(T.basis)}</span></header>
<div class="rated-top">${star(M.starName(name, best.x.name), r, { size: 280, names: true, white: plain })}</div>
<dl class="rated-why">${why}</dl>
<div class="panel-foot"><p>${esc(M.ratedWith(name, best.x.name, best.x.supports))}</p><p>${esc(M.dashed)}</p><p>${esc(M[who].basis)}</p></div>
</section>`;
}

function givePanel(setups, who, site, id, max) {
  const unsure = setups[who].filter(x => x.unsure);
  return `<section class="panel" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(M[who].giveHead)}</h2><span class="panel-note">${esc(M.shareOnly)}</span></header>
<p class="panel-line">${esc(M[who].giveLine)}</p>
${list(rows(setups, who, site), max)}
<div class="panel-foot">${unsure.length ? `<p>${esc(M.unsure(unsure.map(x => x.name), M[who].name))}</p>` : ''}<p>${esc(M[who].missing)}</p></div>
</section>`;
}

function spectrePanel(S) {
  const known = S.known, all = S.top, top = all[0].d;
  const late = x => /Grenade/.test(x.attack || ''); // they lie there before they go off
  const li = x => `<li class="give give-plain"><span class="give-t"><span>${esc(x.name)}</span>` +
    `<span class="give-sub">${esc(`${M.spectres.line(x.count, x.spirit, x.far)} ${M.spectres.where(x.where)}.${late(x) ? ' ' + M.spectres.fuse : ''}`)}</span></span>` +
    `<span class="give-n">${bar(x.d / top)}<span>${esc(P.num(Math.round(x.d)))}</span></span></li>`;
  const beat = S.top.filter(x => x.d > known[0].d * 1.2).map(x => x.name);  // under a fifth more isn't worth the hunt
  return `<section class="panel" id="spectres" aria-labelledby="spectres-h">
<header class="panel-head"><h2 id="spectres-h">${esc(M.spectres.head)}</h2><span class="panel-note">${esc(M.spectres.note)}</span></header>
${list(all.map(li), 8)}
<div class="panel-foot"><p>${esc(M.spectres.beats(beat, known[0].name))}</p><p>${esc(M.spectres.how)}</p><p>${esc(M.spectres.kept(S.measured, S.kept, S.unsure.slice(0, 3).map(x => x.name)))}</p><p>${esc(M.spectres.basis(S.spirit))}</p></div>
</section>`;
}

// ---------- the squire as people play them: what the guides agree on, and our own sums for the mace they all use ----------
const packed = s => zlib.deflateSync(Buffer.from(JSON.stringify(s))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function named(site, text, names) {  // the names in a sentence become links to their own pages
  let out = esc(text); names.forEach(n => { const k = site.byName.get(n); if (k) out = out.replace(esc(n), `<a href="${k.worked ? esc(k.slug) + '.html' : 'name.html#' + esc(k.slug)}">${esc(n)}</a>`); }); return out;
}
function kitPanels(site, o) {
  const K = M.kit, x = o || {}, lv = '65', L = KITS.levels[lv], S = PLAYED.shares;
  const part = p => `<div><dt>${esc(K.parts[p.k])}</dt><dd>${named(site, p.text, p.names)}</dd></div>`;
  const why = PLAYED.why.map(w => `<div><dt>${esc(w.from)}</dt><dd>${w.lines.map(l => `<q>${esc(l)}</q>`).join('<br>')}</dd></div>`).join('');
  const played = `<section class="panel kit" id="played" aria-labelledby="played-h">
<header class="panel-head"><h2 id="played-h">${esc(K.head)}</h2><span class="panel-note">${esc(K.note(S.read))}</span></header>
<p class="panel-line">${esc(K.line)}</p>
<dl class="rated-why kit-parts">${PLAYED.parts.map(part).join('')}</dl>
<h3 class="kit-h">${esc(K.whyHead)}</h3>
<dl class="rated-why kit-why">${why}</dl>
<p class="panel-line">${esc(K.plain)}</p>
<div class="panel-foot"><p>${esc(K.ours(P.num(S.count), S.site, S.read))}</p></div>
</section>`;
  if (x.short) return played;
  const nameOf = i => (site.calc[i] || OTHERS[i]).name, jobOf = i => (site.calc[i] || OTHERS[i]).job, at = 600;
  const pct = (d, rare) => (d == null ? '' : K.pct(P.num(Math.round(100 * d / rare))));
  const cols = [['whirling-assault', 'wear', K.cols.wear, K.held.staff], ['sunder', 'wear', K.cols.wear, K.held.mace], ['sunder', 'both', K.cols.both], ['sunder', 'two', K.cols.alone]];
  const table = `<div class="kit-wrap" tabindex="0" role="region" aria-label="${esc(K.tblHead)}"><table class="kit-table"><thead><tr><th scope="col">${esc(K.cols.s)}</th>${cols.map(([i, , head, held]) => `<th scope="col">${esc(head(nameOf(i), held))}</th>`).join('')}</tr></thead>
<tbody>${KITS.strength.map(s => `<tr><th scope="row">${P.num(s)}</th>${cols.map(([i, c]) => `<td${L[i][c].by[s] >= L[i].rare.d ? ' class="kit-up"' : ''}>${esc(pct(L[i][c].by[s], L[i].rare.d))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const S2 = L.sunder, cross = KITS.strength.find(s => S2.both.by[s] != null && S2.both.by[s] > S2.wear.by[s]), lone = KITS.strength.find(s => S2.two.by[s] != null && S2.two.by[s] >= S2.rare.d);
  const once = S2.onewear ? KITS.strength.find(s => S2.onewear.by[s] != null && S2.onewear.by[s] > S2.wear.by[s]) || 0 : undefined, n = v => (v ? P.num(v) : v);
  const gaps = KITS.strength.some(s => cols.some(([i, c]) => L[i][c].by[s] == null));
  const link = ([i, c]) => { const k = L[i][c], raw = KITS.mace.raw, items = Object.assign(c === 'both' ? { 'Weapon 1': raw, 'Weapon 2': raw } : {}, KITS.wear);
    return `<p class="np-out"><a href="index.html#${esc(i)}~65.${packed({ t: 'none', p: [], g: k.supports, i: items, l: (jobOf(i).levels[lv].mods || []).concat(`+${at - k.own} to Strength`), q: 1 })}">${esc(K.calc(nameOf(i), at))}</a></p>`; };
  const shown = [cols[0], cols[2]];
  const rest = Object.keys(L).filter(i => !shown.some(s => s[0] === i) && L[i].wear).map(i => ({ i, w: L[i].wear.by[at] / L[i].rare.d })).sort((a, b) => nameOf(a.i).localeCompare(nameOf(b.i)))
    .map(r => `<li>${named(site, K.rest(nameOf(r.i), Math.round(100 * r.w)), [nameOf(r.i)])}</li>`);
  const sums = `<section class="panel kit" id="strength" aria-labelledby="strength-h">
<header class="panel-head"><h2 id="strength-h">${esc(K.tblHead)}</h2><span class="panel-note">${esc(K.tblNote(lv))}</span></header>
<p class="panel-line">${esc(K.tblLine)}</p>
${table}
<p class="panel-line">${esc(K.self)}${gaps ? ' ' + esc(K.blank) : ''}</p>
<p class="panel-line">${esc(K.armour)} ${esc(K.pass(n(cross), n(lone), n(once)))}</p>
<p class="panel-line">${esc(K.own(14, 6 * 14, 5 * 50))}</p>
${shown.map(link).join('\n')}
<p class="panel-line">${esc(K.calcNote)}</p>
<details class="q"><summary><span>${esc(K.restHead)}</span></summary><ul class="kit-rest">${rest.join('')}</ul></details>
<details class="q"><summary><span>${esc(K.howHead)}</span></summary><div class="kit-how"><p>${esc(K.how)}</p><p>${esc(K.twice)}</p></div></details>
<div class="panel-foot"><p>${esc(K.left)}</p><p>${esc(K.one)}</p><p>${esc(K.pillar)}</p></div>
</section>`;
  const low = KITS.levels['52']['whirling-assault'], cross52 = K.crossAt(52, Math.round(low.wear.by[300] / low.rare.d));
  const level = `<section class="panel kit" id="level" aria-labelledby="level-h">
<header class="panel-head"><h2 id="level-h">${esc(K.levelHead)}</h2><span class="panel-note">${esc(K.levelNote)}</span></header>
<ol class="kit-steps">${PLAYED.steps.map(s => `<li>${named(site, s.text.replace('{cross}', cross52), s.names)}</li>`).join('')}</ol>
<h3 class="kit-h">${esc(K.otherHead)}</h3>
<dl class="rated-why kit-parts">${PLAYED.others.map(q => `<div><dt>${esc(q.name)}</dt><dd>${named(site, q.text, q.names)}</dd></div>`).join('')}</dl>
<p class="panel-line"><a href="credits.html#squire">${esc(K.srcHead)}</a></p>
</section>`;
  return played + '\n' + sums + '\n' + level;
}

// the monsters guides name: who names each, and what Path of Building holds for it (content/spectres-named.json)
function namedPanel(S) {
  const N = M.spectres.named, L = S.named.list, num = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  const who = x => (x.for10.length ? `${esc(N.who10(x.for10.length))} ${x.for10.map(g => P.outLink(g.url, g.site)).join(' and ')}.${x.older ? ' ' + esc(N.older(x.older, true)) : ''}` : esc(N.older(x.older, false))) + (x.pob ? ' ' + esc(N.pob) : '');
  // its number is its place in the list above, as that list is printed
  const placeOf = x => { const at = S.top.findIndex(t => t.name === x.name && t.spirit === x.spirit) + 1; if (!at) throw new Error(`${x.name} is said to be in the sixteen and is not.`); return at; };
  const state = x => x.state === 'top' ? N.state.top(placeOf(x)) : N.state[x.state];
  const li = x => `<li class="give give-plain give-wide" id="sp-${esc(x.slug)}"><span class="give-t"><span>${esc(x.name)}</span>` +
    `<span class="give-sub">${esc(`${N.line(x.count, x.spirit, S.spirit)} ${x.where.length ? M.spectres.where(x.where) + '.' : N.noPlace}`)}</span>` +
    `<span class="give-sub">${who(x)}</span><span class="give-sub">${esc(state(x))}${x.note ? ' ' + esc(x.note) : ''}</span></span></li>`;
  const n10 = L.filter(x => x.for10.length).length;
  if (L.slice(0, n10).some(x => !x.for10.length)) throw new Error('The Spectres named for 1.0 must come first: the lead says so.');
  return `<section class="panel" id="named" aria-labelledby="named-h">
<header class="panel-head"><h2 id="named-h">${esc(N.head)}</h2><span class="panel-note">${esc(N.note)}</span></header>
<p class="panel-line">${esc(N.lead(num[n10] || String(n10), L.length - n10))}</p>
<ol class="gives">${L.map(li).join('')}</ol>
<div class="panel-foot"><p>${esc(N.foot(S.named.read, S.named.notHeld.map(x => x.name)))}</p></div>
</section>`;
}

// the tree and the gear for this one alone
const planPanels = (site, who, ctx, worn) => setupTree(site.setupPages[who], who, M[who].name, ctx) + '\n' + setupWear(site.setupPages[who], who, ctx, worn);

// a page for each of them, with what goes with that one and nothing about the others
const BUILD = { squire: 'squire-knight', magus: 'demon-magus-infernalist' };
function minionPage(who, setups, builds, site) {
  const ctx = { words: {}, types: {}, used: new Set() }; let plan = who === 'spectres' ? '' : planPanels(site, who, ctx);
  if (who === 'squire') {  // the tree and the gear were searched before the Strength reading: each says so under its heading
    const note = (id, text) => { const at = plan.indexOf('</header>', plan.indexOf(`id="${id}"`)); if (at < 0 || plan.indexOf(`id="${id}"`) < 0) throw new Error(`The squire page has no section "${id}" to put its note in.`); plan = plan.slice(0, at + 9) + `\n<p class="panel-line">${esc(M.kit[text])}</p>` + plan.slice(at + 9); };
    note('full', 'older'); note('wear', 'olderWear'); plan = plan.split(esc(M.kit.pickWas)).join(esc(M.kit.pickStr));
  }
  const x = M[who], b = builds.builds.find(y => y.slug === BUILD[who]), played = b && `<a href="build-${esc(b.slug)}.html">${esc(M.played(b.pct, b.asc))}</a>`;
  const main = `<div class="builds minions">
<div class="page-head"><p class="back"><a href="builds.html">${esc(W.BUILDS.title)}</a></p><h1><span>${esc(x.title)}</span></h1>
<p class="lead">${esc(x.lead)}</p>${played ? `\n<p class="build-src">${played}</p>` : ''}</div>
${who === 'spectres' ? spectrePanel(setups.spectres) + '\n' + namedPanel(setups.spectres) : `${setupPanel(setups, who, site, { id: 'best', head: x.head })}
${givePanel(setups, who, site, 'give', 8)}
${P.folded(`${who === 'squire' ? kitPanels(site) + '\n' : ''}${plan}
<section class="panel" id="sure" aria-labelledby="sure-h"><header class="panel-head"><h2 id="sure-h">${esc(M.sureHead)}</h2></header>
<div class="sure">${M.sure(setups, who).map(t => `<p>${esc(t)}</p>`).join('')}</div></section>`)}`}
</div>
${P.cards(ctx)}`;
  return P.frame({ title: W.title(x.title), bodyClass: 'page-builds page-minions', comment: `${x.title}, and what goes with it.`, main, tiers: true });
}
const PAGES = ['squire', 'magus', 'spectres'].map(who => ({ who, file: M[who].file }));

module.exports = { kitPanels, planPanels, minionPage, PAGES, setupPanel, givePanel, bestOf, ranked };
