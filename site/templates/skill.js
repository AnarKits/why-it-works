/*
  skill.js: makes one skill page from its data file (data/pages/<slug>.json, kind "skill"), and the table of what to wear that the build pages use.

  The calculator holds the plan: gems, gear and passives, at any level. This page holds what the calculator can't show:
  how the skill plays, and what to try when it isn't working. No figure of the plan is printed here.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const { starPanel } = require('./star');
const { openAt } = require('./calc');
const RATE = require('../static/rate');

const esc = P.esc;

/* ---------- small helpers ---------- */

function panel(id, head, body, opts) {
  const o = opts || {}, H = o.h || 'h3';
  // what a first visit doesn't need stands closed, one line high
  if (o.fold) return `<details class="panel fold${o.cls ? ' ' + o.cls : ''}" id="${esc(id)}"><summary><${H} id="${esc(id)}-h">${esc(head)}</${H}>${o.note ? `<span class="panel-note">${esc(o.note)}</span>` : ''}</summary>
${body}
</details>`;
  return `<section class="panel${o.cls ? ' ' + o.cls : ''}" id="${esc(id)}" aria-labelledby="${esc(id)}-h">
<header class="panel-head"><${H} id="${esc(id)}-h">${esc(head)}</${H}>${o.note ? `<span class="panel-note">${esc(o.note)}</span>` : ''}</header>
${body}
</section>`;
}

// what goes wrong with it, and what to do. The figures in it are of the highest level the sums were done at
function fixesPanel(page, ctx) {
  const fixes = page.byLevel[Math.max(...page.levels)].fixes || [];
  return fixes.length ? panel('fixes', W.fixes, fixes.map(f => `<details class="q"><summary><span>${esc(f.symptom)}</span></summary><div class="q-a"><p>${P.rich(f.fix, ctx)}</p></div></details>`).join('\n'), { cls: 'fixes', h: 'h2' }) : '';
}

// the lines that help most on one piece, best first: [the game's line or lines, damage %, harder to kill %, walks faster]
const lineGain = l => (l[3] ? W.WEAR.walk : l[1] > 0 ? W.WEAR.damage(l[1]) : W.WEAR.tough(l[2]));
const lineRows = list => `<span class="wl">${list.map(l => `<span class="wl-t">${l[0].map(esc).join('<br>')}</span><span class="wl-g">${esc(lineGain(l))}</span>`).join('')}</span>`;

function wearPanel(page, L, ctx, best, own) {
  const B = page.byLevel[L];
  if (!page.gear || !page.gear.length) return '';
  let noted = false;
  const ranked = best && Number(L) === best.level ? best.skills[page.slug] : null;
  const rows = page.gear.map(g => {
    let trade = g.trade, lines = '';
    if (g.byLevel === 'weapon' && B.weapon) {
      trade = B.weapon.trade || trade;
      lines = (B.weapon.lines || []).map(l => `<span class="wear-line">${esc(l)}</span>`).join('');
    } else if (B.gearTrade && B.gearTrade[g.slot]) {
      trade = B.gearTrade[g.slot];
    }
    const card = g.card && ctx.words[g.card];
    const text = card ? P.markedName(g.card, g.text, ctx) : esc(g.text || '');
    const lines65 = ranked && !g.gain && !card ? (ranked[g.slot] || {}).top : null;
    if (lines65 && lines65.length) {
      return `<tr><th scope="row">${esc(g.label)}</th><td class="wear-look" colspan="2">${g.slot === 'weapon' ? `<span class="wear-text">${esc(g.text)}</span>` : ''}${lineRows(lines65)}${g.sub && g.slot !== 'weapon' ? `<span class="wear-sub">${P.rich(g.sub, ctx)}</span>` : ''}</td><td class="wear-link">${trade ? P.outLink(trade.url, trade.label, 'out trade') : ''}</td></tr>`;
    }
    const again = ranked && g.slot === 'ring2' && !g.gain && !card && !g.apart;
    const taken = !trade && !card && !g.gain && g.byLevel !== 'weapon';
    return `<tr${taken ? ' class="is-taken"' : ''}><th scope="row">${esc(g.label)}</th>` +
      `<td class="wear-look"><span class="wear-text">${again ? esc(W.WEAR.second) : text}</span>${lines}${g.sub ? `<span class="wear-sub">${P.rich(g.sub, ctx)}</span>` : ''}</td>` +
      `<td class="wear-adds">${g.gain ? `<span class="gain">${esc(g.gain)}</span>` : ''}</td>` +
      `<td class="wear-link">${trade ? P.outLink(trade.url, trade.label, 'out trade') : ''}</td></tr>`;
  }).join('\n');
  noted = /class="out trade"/.test(rows);
  // at the ranked level the searches ask for the lines shown, and the page says that in place of its usual line
  const note = ranked ? [W.WEAR.searches, /the one for body armour, which asks for the Spirit/.test(page.gearNote || '') ? W.WEAR.searchBody : '', (page.gearNote || '').replace(/The (other )?searches ask only for Life and at least one Resistance[^.]*\. ?/, '')].filter(Boolean).join(' ') : page.gearNote;
  const strong = t => esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const intro = ranked ? `<div class="panel-line"><p>${strong(W.WEAR.first)}</p><p>${esc(W.WEAR.line)} ${esc(W.WEAR.room)}</p></div>` : best && best.skills[page.slug] ? `<p class="panel-line">${esc(W.WEAR.other(best.level))}</p>` : '';
  const more = ranked ? `<details class="q"><summary><span>${esc(W.WEAR.all)}</span></summary><div class="q-a wl-all">${page.gear.filter(g => ranked[g.slot] && ranked[g.slot].rest.length).map(g => `<h4>${esc(g.label)}</h4>${lineRows(ranked[g.slot].rest)}`).join('')}<p>${esc(W.WEAR.allNote)}</p></div></details>` : '';
  const body = `${intro}<div class="wear-wrap"><table class="wear"><thead><tr><th scope="col">${esc(W.colSlot)}</th><th scope="col">${esc(W.colLookFor)}</th><th scope="col" class="wear-adds">${esc(W.colAdds)}</th><td></td></tr></thead>
<tbody>${rows}</tbody></table></div>
${more}<div class="panel-foot">${noted ? `<p>${esc(W.tradeNote)}</p>` : ''}${note ? `<p>${P.rich(note, ctx)}</p>` : ''}</div>`;
  return panel(own ? own.id : `l${L}-wear`, own ? own.head : W.wear, body, { cls: 'wear-panel' });
}

// The parts inside the skill's own tooltip in the game, letter for letter, and which of them our numbers count.
function tabsList(page) {
  const T = page.tabs;
  const rows = T.rows.map(t => `<details class="q part"><summary><span>${esc(t.label)}${t.counted ? ` <span class="part-counted">${esc(W.tabs.counted)}</span>` : ''}</span></summary>` +
    `<div class="q-a part-lines">${t.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div></details>`).join('\n');
  return `<div class="parts"><p class="parts-note">${esc(W.tabs.note(T.rows.length, T.gemLevel))}</p>\n${rows}</div>`;
}

// a long note shows its first sentence, and the rest when that is pressed
function note(text, ctx) {
  if (!text) return '';
  const first = /^[\s\S]*?[.!?](?=\s)/.exec(text);
  if (!first || first[0].includes('{') || text.split(/\s+/).length < 50) return `<p class="plays-note">${P.rich(text, ctx)}</p>`;
  return `<details class="q plays-more"><summary><span>${esc(first[0])}</span></summary><p>${P.rich(text.slice(first[0].length).trim(), ctx)}</p></details>`;
}
function playsPanel(page, ctx) {
  const pl = page.plays;
  if (!pl || !pl.steps || !pl.steps.length) return '';
  const cells = pl.steps.map((s, i) => {
    const m = s.mark ? P.mark(s.mark.shape === 'gem' ? 'gem' : s.mark.shape === 'support' ? 'support' : s.mark.shape === 'item' ? 'item' : 'passive', { type: s.mark.type }) : undefined;
    return `<li class="play"><span class="play-n">${i + 1}</span><span class="play-name">${P.markedName(s.card || s.name, s.name, ctx, { mark: m })}</span><span class="play-text">${P.rich(s.text, ctx)}</span></li>`;
  }).join('');
  const body = `<ol class="plays">${cells}</ol>${note(pl.note, ctx)}`;
  return panel('plays', W.plays, body, { h: 'h2' });
}

/* ---------- the page ---------- */

function skillPage(page, site) {
  // which damage colour each skill's diamond takes, from what the page itself says
  const types = {};
  if (page.mark && page.mark.type) types[page.name] = page.mark.type;
  ((page.plays && page.plays.steps) || []).forEach(s => { if (s.mark && s.mark.shape === 'gem' && s.card) types[s.card] = types[s.card] || s.mark.type; });
  const ctx = { words: page.words || {}, types, used: new Set() };

  const plays = playsPanel(page, ctx), fixes = fixesPanel(page, ctx), rated = site && site.ratings && site.ratings.skills[page.slug], jobs = site && site.calc;
  const to = rated && jobs && RATE.rate(rated).key === 'tough' ? openAt(jobs, page.slug, 'tough') : `index.html#${page.slug}`;
  const lead = page.lead ? `<p class="lead">${P.rich(page.lead, ctx)}</p>` : '';
  const cards = [...ctx.used].sort().map(name => P.wordingCard(ctx.words[name], { id: 'card-' + P.slug(name) })).join('\n');

  const main = `<div class="skill">
<div class="page-head">
<p class="back"><a href="skills.html#all-skills">${esc(W.allSkills)}</a></p>
<h1>${P.mark('gem', { type: page.mark && page.mark.type, size: 14 })}<span>${esc(page.name)}</span></h1>
${lead}
<p class="skill-go"><a class="btn" href="${esc(to)}">${esc(W.openInCalc)}</a></p>
</div>
<div class="main">
${plays}
${fixes}
${page.tabs.rows.length ? panel('parts', W.tabs.head(page.tabs.rows.length), tabsList(page), { fold: true, h: 'h2' }) : ''}
<div class="item-played"><div class="btns">${P.playedLink({ played: page.name, version: page.status.gameVersion })}</div><div class="played-slot"></div></div>
</div>
<aside class="rail">${rated ? starPanel(page.name, rated) : ''}</aside>
</div>
<div class="cards" hidden>
${cards}
</div>
${P.playedTemplate()}`;

  return P.frame({
    title: W.title(page.name),
    bodyClass: 'page-skill',
    comment: `${page.name}: how it plays, and what to try when it isn’t working. Its plan is in the calculator.`,
    main,
  });
}

// What to wear for a Minion you set up yourself (data/setup-pages.json): the same ranked lines, with no steps to lean on.
// worn: {slot: unique name} for a build that wears a unique there (its row names it and offers no rare)
function setupWear(set, who, ctx, worn = {}) {
  const G = W.MINIONS.gear, slots = Object.keys(G.slots).filter(s => set.wear[s] && set.wear[s].top.length);
  const plain = r => (r ? `<tr class="is-taken"><th scope="row">${esc(r[0])}</th><td class="wear-look" colspan="3"><span class="wear-text">${esc(r[1])}</span></td></tr>` : '');
  const rows = slots.map(s => worn[s] ? `<tr class="is-taken"><th scope="row">${esc(G.slots[s])}</th><td class="wear-look" colspan="3"><span class="wear-text">${esc(worn[s])}</span></td></tr>` : `<tr><th scope="row">${esc(G.slots[s])}</th><td class="wear-look" colspan="2">${s === 'weapon' ? `<span class="wear-text">${esc(G.weapon)}</span>` : ''}${lineRows(set.wear[s].top)}</td>` +
    `<td class="wear-link">${set.trade[s] ? P.outLink(set.trade[s].url, set.trade[s].label, 'out trade') : ''}</td></tr>${s === 'weapon' ? plain(G.offhand[who]) + plain(G.theirs[who]) : ''}`).join('\n');
  const rest = slots.filter(s => !worn[s] && set.wear[s].rest.length);
  const strong = t => esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const body = `<div class="panel-line"><p>${strong(W.WEAR.first)}</p><p>${esc(G.line)} ${esc(W.WEAR.room)}</p></div>
<div class="wear-wrap"><table class="wear"><thead><tr><th scope="col">${esc(W.colSlot)}</th><th scope="col">${esc(W.colLookFor)}</th><td></td><td></td></tr></thead>
<tbody>${rows}</tbody></table></div>
${rest.length ? `<details class="q"><summary><span>${esc(W.WEAR.all)}</span></summary><div class="q-a wl-all">${rest.map(s => `<h4>${esc(G.slots[s])}</h4>${lineRows(set.wear[s].rest)}`).join('')}<p>${esc(W.WEAR.allNote)}</p></div></details>` : ''}<div class="panel-foot"><p>${esc(W.tradeNote)}</p><p>${esc(G.levels[who])}</p></div>`;
  return panel('wear', G.head[who], body, { cls: 'wear-panel', note: G.note });
}

module.exports = { skillPage, wearPanel, setupWear };
