/*
  parts.js: the small pieces every page is made from.

  Escaping, the number forms from glossary.md, our four marks, a marked name, the wording card
  (the game's own words), the sum as a tape, a link that leaves the site, and the page frame
  (top bar and page foot). Each function returns a string of HTML. Every value from the data
  goes through esc() on its way in: nothing from the data is pasted in as HTML.
*/
'use strict';

const W = require('./words');
const { logo } = require('../static/logo');

/* ---------- escaping and number forms ---------- */

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 1,040: a whole number with a comma for thousands.
function num(n) {
  return Math.round(Number(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// A damage figure: under 100 it is shown to one decimal place, always (28.6, 42.0), so that a small
// sum can be keyed through and land on the figure shown; from 100 up it is a whole number.
function dmg(n) {
  const v = Number(n);
  return v < 100 ? v.toFixed(1) : num(v);
}

// 2.02, 2.4, 2: up to two decimals, no trailing zero.
function dec(n) {
  return String(Math.round(Number(n) * 100) / 100);
}

// A length of time in a column ("11 s", "1.5 min") or a sentence ("11 seconds", "1.5 minutes").
// From 90 seconds up it is minutes with one decimal. -1 means it never runs out.
function lasts(seconds, long) {
  if (seconds === null || seconds === undefined) return null;
  if (seconds === -1) return W.neverRunsOut;
  if (seconds >= 90) return (Math.round(seconds / 6) / 10) + (long ? ' minutes' : ' min');
  return dec(seconds) + (long ? ' seconds' : ' s');
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// 27 December 2026, from 2026-12-27.
function date(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
  if (!m) throw new Error('A date in the data is not year-month-day: ' + iso);
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

// "8 passive points, about 2 Exalted", or "nothing". Short form for the phone bar: "8 pts, 2 Ex".
function spent(points, ex, short) {
  const bits = [];
  if (points) bits.push(short ? `${num(points)} pts` : `${num(points)} passive ${points === 1 ? 'point' : 'points'}`);
  if (ex) bits.push(short ? `${num(ex)} Ex` : `about ${num(ex)} Exalted`);
  return bits.length ? bits.join(', ') : W.nothing;
}

function slug(name) {
  return String(name).toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function statusLabel(key) {
  const label = W.status[key];
  if (!label) throw new Error('A status in the data is not theory, paper or seen: ' + key);
  return label;
}

// "Adds up on paper. Worked out on 27 December 2026 for game version 1.0.1."
// With except, the steps weaker than the page's label follow: "Step 1 is Theory."
function statusLine(key, status, except) {
  const rest = W.statusLine('', date(status.workedOn), status.gameVersion).replace(/^\. /, '');
  // the steps that are weaker than the page's label come before the date (writing.md 3.2)
  const byLabel = new Map();
  for (const e of except || []) { if (!byLabel.has(e.label)) byLabel.set(e.label, []); byLabel.get(e.label).push(e.n); }
  const weaker = [...byLabel].map(([label, ns]) => (ns.length === 1 ? W.stepIs(ns[0], statusLabel(label)) : W.stepsAre(ns, statusLabel(label))) + ' ').join('');
  return `<p class="status"><b><a href="how.html#how-sure">${esc(statusLabel(key))}</a>.</b> ${esc(weaker + rest)}</p>`;
}

// The data's own note on how sure a page is, straight after its status line. On a lightly reviewed
// page its first words link to what that means.
function statusNote(status) {
  if (!status || !status.note) return '';
  const lead = /^Lightly reviewed/.exec(status.note);
  const text = lead ? `<a href="how.html#lightly-reviewed">${esc(lead[0])}</a>${esc(status.note.slice(lead[0].length))}` : esc(status.note);
  return `<p class="status status-note">${text}</p>`;
}

/* ---------- "I played this" ---------- */

const ISSUES_URL = 'https://github.com/AnarKits/why-it-works/issues/new';

// What stands in a step (or on an item page) before script runs: one plain link to GitHub's form,
// not filled in. Script puts the "I played this" button and its panel in its place.
// o: {played, n, step, level, version}. An item page gives no n, step or level.
function playedLink(o) {
  const data = ['played', 'n', 'step', 'level', 'version'].filter(k => o[k] !== undefined && o[k] !== null)
    .map(k => ` data-${k}="${esc(o[k])}"`).join('');
  return `<span class="played"${data}>${outLink(ISSUES_URL + '?template=played.yml', W.PLAYED.onGitHub, 'btn')}</span>`;
}

// The panel "I played this" opens, printed once in a page. Script copies it into the step that asks.
function playedTemplate() {
  const D = W.PLAYED;
  const words = { open: D.open, opened: D.opened, copied: D.copied, report: D.report,
    line: D.line('{played}', '{n}', '{step}', '{level}', '{version}'), lineItem: W.playedItemLine('{played}', '{version}') };
  return `<script type="application/json" id="played-words">${JSON.stringify(words).replace(/</g, '\\u003c')}</script>
<template id="played-tpl" data-issues="${esc(ISSUES_URL)}">
<div class="played-panel">
<h4 class="played-h">${esc(D.head)}</h4>
<p class="played-line" data-p="line"></p>
<p class="played-small" data-p="wrong">${esc(D.wrongLevel)}</p>
<fieldset class="played-q"><legend>${esc(D.legend)}</legend>
<label class="played-a"><input type="radio" value="worked"><span>${esc(D.worked)}</span></label>
<label class="played-a"><input type="radio" value="didnt"><span>${esc(D.didnt)}</span></label>
</fieldset>
<div class="played-btns">
<div>${outLink(ISSUES_URL + '?template=played.yml', D.onGitHub, 'btn').replace('<a ', '<a data-p="github" ')}<p class="played-state" role="status" data-p="opened"></p></div>
<div><button type="button" class="btn" data-p="copy">${esc(D.copy)}</button><p class="played-state" role="status" data-p="copied"></p></div>
</div>
<div class="played-box" data-p="box" hidden><p>${esc(D.refused)}</p><textarea readonly rows="8" aria-label="${esc(D.head)}"></textarea></div>
<p class="played-small">${esc(D.person)}</p>
<p class="played-small">${esc(D.account)}</p>
<p class="played-small">${esc(D.noAccount)}</p>
</div>
</template>`;
}

/* ---------- marks: the only pictures on the site ---------- */

const MARK_SHAPES = {
  gem: '<path d="M5 .8 9.2 5 5 9.2.8 5z" fill="currentColor"/>',
  support: '<path d="M5 1.4 8.6 5 5 8.6 1.4 5z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  passive: '<circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  item: '<rect x="1.5" y="1.5" width="7" height="7" fill="none" stroke="currentColor" stroke-width="1.5"/>',
};
const TYPES = ['fire', 'cold', 'lightning', 'chaos', 'physical'];

// shape: gem, support, passive or item. type colours a gem; unique colours a box.
function mark(shape, opts) {
  const o = opts || {};
  if (!MARK_SHAPES[shape]) return '';
  const size = o.size || 10;
  const cls = ['mk'];
  if (TYPES.includes(o.type)) cls.push('t-' + o.type);
  if (shape === 'item' && o.unique) cls.push('mk-unique');
  return `<svg class="${cls.join(' ')}" width="${size}" height="${size}" viewBox="0 0 10 10" aria-hidden="true" focusable="false">${MARK_SHAPES[shape]}</svg>`;
}

// Which mark a wording card's kind takes. A game term has none.
function shapeForCard(card) {
  if (!card) return null;
  if (card.kind === 'Skill') return 'gem';
  if (card.kind === 'Support gem') return 'support';
  if (card.kind === 'Unique item') return 'item';
  if (/passive|keystone|jewel socket/i.test(card.kind)) return 'passive';
  return null;
}

function markForStep(step) {
  if (step.kind === 'partner') return mark('gem', { type: step.type });
  if (step.kind === 'support') return mark('support');
  if (step.kind === 'passive') return mark('passive');
  return mark('item');
}

/* ---------- marked names ---------- */

// A game name that opens its wording card. ctx.words is the page's cards, ctx.types says which
// damage colour a skill's diamond takes, ctx.used collects the cards the page must print.
// With no card for the name it is plain text. opts.mark replaces the mark the card's kind gives.
function markedName(name, shown, ctx, opts) {
  const o = opts || {};
  const card = ctx.words[name];
  const text = shown || name;
  if (!card) return (o.mark || '') + esc(text);
  ctx.used.add(name);
  const shape = shapeForCard(card);
  const m = o.mark !== undefined ? o.mark : (shape ? mark(shape, { type: shape === 'gem' ? ctx.types[name] : null, unique: true }) : '');
  const cls = 'wn' + (card.kind === 'Unique item' ? ' wn-unique' : '');
  const isLabel = text.replace(/\u2019/g, "'") === W.readInWords;
  const hidden = isLabel ? '' : `<span class="vh">. ${esc(W.readInWords)}</span>`;
  return `<button type="button" class="${cls}" data-card="card-${esc(slug(name))}" aria-expanded="false" aria-haspopup="dialog">${m}<span class="wn-t">${esc(text)}</span>${hidden}</button>`;
}

// Our own sentences: escapes the text, turns each {w:Name} or {w:Name|words shown} into a marked
// name, and puts an orb price in the orb colour.
function rich(text, ctx) {
  if (text === null || text === undefined) return '';
  const out = [];
  let last = 0;
  const re = /\{w:([^}|]+)(?:\|([^}]*))?\}/g;
  let m;
  const s = String(text);
  while ((m = re.exec(s))) {
    out.push(plain(s.slice(last, m.index)));
    out.push(markedName(m[1], m[2], ctx));
    last = m.index + m[0].length;
  }
  out.push(plain(s.slice(last)));
  return out.join('');
}

// Escaped text with "about 2 Exalted" in the orb colour.
function plain(text) {
  return esc(text).replace(/about [\d,]+ Exalted/g, x => `<span class="orb">${x}</span>`);
}

/* ---------- the wording card: the game's own words, never ours ---------- */

function bandFor(kind) {
  if (kind === 'Unique item') return 'unique';
  if (kind === 'Skill' || kind === 'Support gem') return 'gem';
  if (/passive|keystone|jewel socket/i.test(kind || '')) return 'passive';
  return 'plain';
}

// Which lines take the property colour: requirements, properties (a colon), and description text.
function isPropLine(card, line, index) {
  if (card.prose || card.kind === 'Skill') return true;
  if (card.kind === 'Support gem' && index === 0 && /^Supports /.test(line)) return true;
  return /:/.test(line) || /^Requires\b/.test(line);
}

// opts.id puts an id on the card; opts.head and opts.foot replace the head band's name and the foot.
// The lines are printed letter for letter as the data holds them.
function wordingCard(card, opts) {
  const o = opts || {};
  const band = o.band || bandFor(card.kind);
  const lines = (card.lines || []).filter(l => l !== null && l !== undefined && String(l) !== '');
  let body;
  if (!lines.length && !card.req) {
    body = `<p class="gcard-none">${esc(W.noWording)}</p>`;
  } else {
    const req = card.req ? `<p class="gl gl-prop">${esc(card.req)}</p>${lines.length ? '<div class="gcard-rule"></div>' : ''}` : '';
    body = req + lines.map((l, i) => `<p class="gl${isPropLine(card, l, i) ? ' gl-prop' : ''}">${esc(l)}</p>`).join('');
  }
  // a skill's own tabs, as in the game: closed until one is pressed
  if (card.tabs && card.tabs.length) {
    body += `<div class="gcard-rule"></div><p class="gcard-level">${esc(W.tabs.level)}</p>` +
      card.tabs.map(t => `<details class="gcard-tab"><summary>${esc(t[0])}</summary>${t[1].map(l => `<p class="gl">${esc(l)}</p>`).join('')}</details>`).join('');
  }
  const under = card.sub || card.kind;
  return `<div class="gcard gcard-${band}"${o.id ? ` id="${esc(o.id)}"` : ''} data-name="${esc(o.head || card.name)}">` +
    `<div class="gcard-band"><div class="gcard-name">${esc(o.head || card.name)}</div>${under ? `<div class="gcard-kind">${esc(under)}</div>` : ''}</div>` +
    `<div class="gcard-lines">${body}</div>` +
    `<div class="gcard-foot">${esc(o.foot || W.gamesWords)}</div></div>`;
}

/* ---------- the sum, as a tape ---------- */

// The sum note (writing.md 3.8 to 3.10), made from the figures this sum really has: what is
// multiplied first, what is added on top, what comes after, then the line on rounding.
function sumNote(sum, use) {
  const N = W.noteParts;
  const first = [], tops = [], then = [];
  let gap = false;
  for (const l of sum.links) {
    if (l.key === 'hit') first.push(N.hit);
    else if (l.key === 'dot') first.push(N.dot);
    else if (l.key === 'inc') first.push(N.inc);
    else if (l.key === 'more') first.push(N.more);
    else if (l.key === 'resist') first.push(N.resist);
    else if (l.key.indexOf('extra:') === 0) tops.push(l.key.slice(6));
    else if (l.key === 'crit') then.push(N.crit);
    else if (l.key === 'hitChance') then.push(N.hitChance);
    else if (l.key === 'time') then.push(l.label === 'Between hits' ? N.between : l.label === 'Until the next' ? N.ready : N.time(use));
    else if (l.key === 'strikes') then.push(N.strikes);
    else if (l.key === 'army') then.push(N.army);
    else if (l.key === 'other' && !['Not explained', 'Armour on crits'].includes(l.label)) then.push(N.named(l.label)); // a factor of ours with a line of its own
    else if (l.key === 'other') gap = true;
    else return W.sumNoteEnd; // a figure we have no words for: say only the line on rounding
  }
  const out = [];
  if (first.length) out.push(first.join(', ') + '.');
  if (tops.length) out.push(N.onTop(tops));
  if (then.length) out.push(N.then + ' ' + then.join(', ') + '.');
  out.push(W.sumNoteEnd);
  if (gap) out.push(N.gap);
  return out.join(' ');
}

// sum: {links, result, oneLine}. opts: resultName, hideName (the name is said but not shown),
// was (the number before, or null), small, check (print the line on how to check it),
// note (a sentence under the sum). The page prints the links as they are; it does no sum itself.
function tape(sum, opts) {
  const o = opts || {};
  // what a changed figure is called: by a step on a skill page, by the item on an item page
  const C = o.item ? { changed: W.itemChanged, was: W.itemWas, isNew: W.itemNew, before: W.itemBefore }
    : { changed: W.changedByStep, was: W.thisStepWas, isNew: W.thisStepNew, before: W.wasBefore };
  const links = sum.links || [];
  const fig = o.damage ? dmg : num; // a sum of damage shows its small figures to one decimal place
  const items = links.map((l, i) => {
    const last = i === links.length - 1;
    const sign = l.sign === 'start' ? '' : l.sign;
    const cls = ['lk'];
    if (l.changed) cls.push('is-lit');
    if (l.key === 'other') cls.push('is-hatch');
    if (l.key === 'poison') cls.push('is-wide');
    let was = '';
    if (l.changed && l.was !== null && l.was !== undefined) {
      const turn = l.better === false ? 'worse' : 'better';
      was = `<span class="lk-was"><span class="vh">${esc(C.changed)}. </span>${esc(C.was)} <b class="${turn}">${esc(sign + l.was)}</b>, ${esc(W[turn])}</span>`;
    } else if (l.changed) {
      was = `<span class="lk-was"><span class="vh">${esc(C.changed)}. </span>${esc(C.isNew)}</span>`;
    }
    const signWord = sign && W.signWord[sign] ? `<span class="vh">${esc(W.signWord[sign])} </span>` : '';
    const shown = String(l.shown);
    return `<li class="${cls.join(' ')}">` +
      `<span class="lk-name">${esc(l.label)}</span>` +
      `<span class="lk-val${shown.length > 6 ? ' is-long' : ''}"><span class="lk-sign" aria-hidden="true">${esc(sign)}</span>${signWord}<span class="lk-num">${esc(shown)}</span></span>` +
      `<span class="lk-detail">${was}${l.detail ? `<span>${plain(l.detail)}</span>` : ''}</span>` +
      (last ? '' : `<span class="lk-run"><span class="vh">${esc(W.runningTotal)} </span>${fig(l.total)}</span>`) +
      '</li>';
  });
  const was = (o.was !== null && o.was !== undefined) ? `<span class="res-was">${esc(C.before(fig(o.was)))}</span>` : '';
  items.push(`<li class="tape-result"><span class="res-name${o.hideName ? ' vh' : ''}">${esc(o.resultName || W.result)}</span>` +
    `<span class="res-val"><span aria-hidden="true">= </span><span class="vh">${esc(W.equals)} </span>${fig(sum.result)}</span>${was}</li>`);
  const under = [];
  if (sum.oneLine) under.push(`<p class="sum-line">${esc(sum.oneLine)}</p>`);
  if (o.note) under.push(`<p>${plain(o.note)}</p>`);
  const check = o.check ? `<p class="sum-check"><span class="when-chain">${esc(W.checkUnder)}</span><span class="when-tape">${esc(W.checkRight)}</span></p>` : '';
  return `<div class="sum${o.small ? ' sum-small' : ''}">${check}<ol class="tape">${items.join('')}</ol><div class="sum-under">${under.join('')}</div></div>`;
}

/* ---------- "not worked out yet", as a panel ---------- */

function notWorkedPanel(missing) {
  return `<div class="hatch"><div class="hatch-in"><p class="hatch-say">${esc(W.notWorked)}.</p>` +
    (missing ? `<p class="hatch-what">${esc(missing)}</p>` : '') + '</div></div>';
}

/* ---------- links ---------- */

// A link that leaves the site: a new tab, and the hidden words that say so. Only https is let through.
function outLink(url, label, cls) {
  if (!/^https:\/\//.test(String(url))) throw new Error('A link that leaves the site must start with https://, and this one does not: ' + url);
  return `<a class="${cls || 'out'}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="vh"> (${esc(W.newTab)})</span></a>`;
}

/* ---------- the page frame ---------- */

const SOURCE_URL = 'https://github.com/AnarKits/why-it-works';
// poe.ninja's page of builds for the CURRENT league (Conquerors of Wraeclast). It must change when the
// league does. Given by the producer on 27 December 2026 from a search listing; the page itself was not opened.
const NINJA_URL = 'https://poe.ninja/poe2/builds/conquerorsofwraeclast';

// The fixed words script needs, handed over in the page so that words.js stays their one home.
const SCRIPT_WORDS = {
  site: W.site, worked: W.worked, notWorked: W.notWorked, allOnHome: W.allOnHome('{n}'), empty: W.emptySearch('{q}'),
  close: W.close, gamesWords: W.gamesWords, partsHead: [W.tabs.head(1), W.tabs.head(2)], partsNote: [W.tabs.note(1, 14), W.tabs.note(2, 14)], noWording: W.noWording, meant: W.CALC.meant, matchOne: W.namesMatch(1), matchMany: W.namesMatch(2).replace('2', '{n}'),
  isNotWorked: W.isNotWorked('{name}'), notChecked: W.notChecked('{name}'), noAddress: W.noAddress, usedRest: W.usedRest, allSkills: W.allSkills, allItems: W.allItems,
  title: W.title('{name}'), kindItem: W.kindItem, clear: W.clear,
  askTitle: W.ASK.title('{name}'), askOpened: W.ASK.opened, titleNoName: W.titleNoName,
  kindSupport: W.kindSupport, kindPassive: W.kindPassive, stepOnPage: W.stepOnPage,
  usedOnePre: W.usedOnePre, usedOneLink: W.usedOneLink, usedManyPre: W.usedManyPre, usedEach: W.usedEach, usedAnd: W.usedAnd,
  tried: { toJewels: W.TRIED.toJewels, rest: W.TRIED.rest, best: W.TRIED.best('{n}'), small: W.TRIED.small, up: W.TRIED.up, upAll: W.TRIED.upAll, calc: W.TRIED.calc, upOne: W.TRIED.upOne, no: W.TRIED.no, noUnread: W.TRIED.noUnread, basis: W.TRIED.basis, basisSkill: W.TRIED.basisSkill, basisWeapon: W.TRIED.basisWeapon, early: W.TRIED.early, low: W.TRIED.low, lowOne: W.TRIED.lowOne, noLow: W.TRIED.noLow, grants: W.TRIED.grants, grantsMore: W.TRIED.grantsMore, unread: W.TRIED.unread, why: W.TRIED.why },
  usedWearPre: W.usedWearPre, usedWearLink: W.usedWearLink,
};

// the pages one step in: which part of the site they belong to, lit in the bar
const IN = { 'page-skill': 'skills', 'page-item': 'items', 'page-build': 'builds', 'page-builds page-minions': 'builds', 'page-builds page-tiers': 'builds' };
// o: {title, bodyClass, main, comment, scripts: [paths], home: true on the home page, how: true on
// "How we work it out", base: what every in-site address starts with ('' everywhere but 404.html)}
function frame(o) {
  const base = o.base || '';
  const scripts = ['assets/names.js'].concat(o.scripts || [], ['assets/app.js'], o.extraScripts || [])
    .map(s => `<script src="${esc(base + s)}" defer></script>`).join('\n');
  const words = Object.assign({ base }, SCRIPT_WORDS);
  return `<!DOCTYPE html>
<!-- ${o.comment} Made by site/build.js from the files in data/. Do not edit it by hand: change the data or the page maker, then run "node site/build.js". -->
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.about || W.about)}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.about || W.about)}">
<meta name="theme-color" content="#0e0f14">
<script>document.documentElement.className = 'js' + (window.matchMedia && window.matchMedia('(max-width: 719px)').matches ? ' narrow' : '');</script>
<link rel="stylesheet" href="${esc(base)}assets/app.css">
<link rel="icon" type="image/svg+xml" href="${esc(base)}assets/icon.svg">
<script type="application/json" id="site-words">${JSON.stringify(words).replace(/</g, '\\u003c')}</script>
${scripts}
</head>
<body class="${esc(o.bodyClass)}">
<header class="bar">
<div class="wrap bar-in">
<a class="site-name" href="${esc(base)}index.html"${o.calc ? ' aria-current="page"' : ''}>${logo('site-mark', 34)}<span class="site-word"><small><i>A</i>nar<b>K</b>it’s</small> Respe<b>K</b>it</span></a>
<nav class="bar-nav" aria-label="${esc(W.navName)}">${[['index', W.CALC.title, o.calc], ['builds', W.BUILDS.title, o.builds], ['skills', W.navSkills, o.skills], ['items', W.navItems, o.items], ['patch', W.PATCH.title, o.patch], ['how', W.HOW.title, o.how]].map(([f, t, on]) => `<a href="${esc(base)}${f}.html"${on ? ' aria-current="page"' : IN[o.bodyClass] === f ? ' aria-current="true"' : ''}>${esc(t)}</a>`).join('')}</nav>
${o.calc ? '' : `<form class="search" role="search" action="${esc(base)}skills.html" method="get"${o.home ? ' data-home="1"' : ''}>
<label class="vh" for="q">${esc(W.searchName)}</label>
<div class="search-box">
<input id="q" name="q" type="text" maxlength="60" placeholder="${esc(W.searchGrey)}" autocomplete="off" autocapitalize="off" spellcheck="false"${o.home ? '' : ' role="combobox" aria-expanded="false" aria-controls="q-list" aria-autocomplete="list"'}>
<button type="button" class="search-clear" aria-label="${esc(W.clearSearch)}" hidden>${esc(W.clear)}</button>
</div>
${o.home ? '' : '<ul class="search-list" id="q-list" role="listbox" aria-label="' + esc(W.searchName) + '" hidden></ul>'}
</form>
${o.home ? `<p class="search-off">${esc(W.homeNoScript)}</p>` : `<a class="search-off" href="${esc(base)}skills.html">${esc(W.findOnHome)}</a>`}`}
</div>
</header>
<main class="wrap">
${o.main}
</main>
<footer class="wrap foot">
<p class="foot-notice">${esc(W.footer)}</p>
<p>${esc(W.credit)}</p>
<p class="foot-links"><a href="${esc(base)}tiers.html">${esc(W.RATE.title)}</a> <a href="${esc(base)}builds.html">${esc(W.BUILDS.link)}</a> <a href="${esc(base)}index.html">${esc(W.CALC.title)}</a> <a href="${esc(base)}patch.html">${esc(W.PATCH.title)}</a> <a href="${esc(base)}how.html">${esc(W.HOW.title)}</a> ${outLink(SOURCE_URL, W.source)}</p>
</footer>
</body>
</html>
`;
}

// The rows of the "Worked out" list, as on the home page: each whole row is a link to the page.
const weaponOf = w => (w.weapon || '').replace(/^./, c => c.toUpperCase());

function workedRows(worked, base) {
  return worked.map(w => {
    const item = w.kind === W.kindItem;
    return `<li data-slug="${esc(w.slug)}"${w.weapon ? ` data-weapon="${esc(weaponOf(w))}"` : ''}><a class="wrow" href="${esc((base || '') + w.slug)}.html">` +
      `<span class="wrow-mark">${item ? mark('item', { unique: true }) : mark('gem', { type: w.type })}</span>` +
      `<span class="wrow-name${item ? ' is-unique' : ''}">${esc(w.name)}</span>` +
      `<span class="wrow-kind">${esc(w.lead)}</span>` +
      // what you hold; or the status, on the few rows where it differs (the line above the list says the rest)
      `<span class="wrow-status">${esc(w.status === 'paper' ? weaponOf(w) : statusLabel(w.status))}</span></a></li>`;
  }).join('');
}

// Skills by what they hit with, then the items. A group with no rows left after a search hides itself (app.css).
function workedGroups(worked, base) {
  const skills = worked.filter(w => w.kind === W.kindSkill);
  const groups = W.damageOrder.map(t => [W.damageHead(t), skills.filter(w => w.type === t.toLowerCase())]);
  groups.push([W.itemsHead, worked.filter(w => w.kind === W.kindItem)]);
  const missed = worked.length - groups.reduce((n, g) => n + g[1].length, 0);
  if (missed) throw new Error(`${missed} worked-out names have no damage type to be listed under`);
  const minions = `<div class="wgroup" id="worked-minions"><h3 class="wgroup-head">${esc(W.MINIONS.title)}</h3><p class="panel-line">${esc(W.MINIONS.homeLine)}</p><ul class="wrows">${PLACES.map(p => `<li data-slug="${esc(p.slug)}"><a class="wrow" href="${esc((base || '') + p.href)}"><span class="wrow-mark">${mark('gem', { type: null })}</span><span class="wrow-name">${esc(p.name)}</span><span class="wrow-kind">${esc(W.MINIONS[p.slug].lead)}</span></a></li>`).join('')}</ul></div>`;
  return groups.filter(g => g[1].length).map(([head, list]) => `<div class="wgroup"><h3 class="wgroup-head">${esc(head)}</h3><ul class="wrows">${workedRows(list, base)}</ul></div>`).join('\n') + (base === '' ? '\n' + minions : '');
}

// The weapons the worked skills are held with, as tags: one at a time. Shown by script, as the other tags are.
function weaponTags(worked) {
  const count = new Map();
  worked.forEach(w => { if (w.weapon) count.set(weaponOf(w), (count.get(weaponOf(w)) || 0) + 1); });
  const chips = [...count.keys()].sort().map(k => `<button type="button" class="tag" data-weapon="${esc(k)}" aria-pressed="false">${esc(k)} <span class="tag-n">${count.get(k)}</span></button>`).join('');
  return `<div class="tags" id="worked-tags" hidden><div class="tag-row"><span class="tag-label">${esc(W.weaponTags)}</span><div class="tag-set" role="group" aria-label="${esc(W.weaponTags)}">${chips}</div></div></div>`;
}

function workedPanel(worked, base, tags) {
  return `<section class="panel" id="worked" aria-labelledby="worked-h">
<header class="panel-head"><h2 id="worked-h">${esc(W.worked)}</h2><span class="panel-note" id="worked-n">${worked.length}</span></header>
<p class="panel-line">${esc(W.workedLine)} <a href="${esc(base || '')}how.html#how-sure">${esc(W.whatStatusMeans)}</a></p>
${tags ? weaponTags(worked) + '\n' : ''}<div class="wlist">${workedGroups(worked, base)}</div>
</section>`;
}

// names a player may search for that have a place on a page of their own kind, not a page each
const PLACES = [['Summon Squire', 'squire'], ['Demon Magus', 'magus'], ['Spectres', 'spectres']].map(([name, id]) => ({ name, kind: W.MINIONS.title, slug: id, href: W.MINIONS[id].file }));

// every card a marked name on the page opens, printed once and kept out of sight
const cards = ctx => ctx.used.size ? `<div class="cards" hidden>\n${[...ctx.used].sort().map(name => wordingCard(ctx.words[name], { id: 'card-' + slug(name) })).join('\n')}\n</div>` : '';

module.exports = {
  cards, PLACES, esc, num, dmg, dec, lasts, date, spent, slug, statusLabel, statusLine, mark, markForStep, shapeForCard, markedName, rich, plain,
  wordingCard, bandFor, tape, sumNote, notWorkedPanel, outLink, frame, workedRows, workedPanel, SOURCE_URL, NINJA_URL,
  ISSUES_URL, statusNote, playedLink, playedTemplate,
};
