/*
  item.js: makes the page for one unique item from its file in data/pages/.

  The page answers three things for someone who found the item: what it says, keep or sell,
  and what to play it with. Each of the item's lines is printed in the game's own words with
  our meaning beside it. Where the data holds a sum, it is drawn as the same tape a skill page
  uses. No number is worked out here: every figure is a field of the data.
*/
'use strict';

const W = require('./words');
const P = require('./parts');

const esc = P.esc;

function panel(id, head, body, opts) {
  const o = opts || {};
  return `<section class="panel${o.cls ? ' ' + o.cls : ''}" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2>${o.note ? `<span class="panel-note">${o.note}</span>` : ''}</header>
${body}
</section>`;
}

// "What it says, and what that means": the wording card opened out, one strip for each of the
// game's lines, with our meaning beside it (under it on a phone). The card holds only the game's words.
function saidPanel(page) {
  const rows = [];
  rows.push(`<div class="said-row said-first"><div class="said-game gcard-band"><div class="gcard-name">${esc(page.name)}</div>${page.base ? `<div class="gcard-kind">${esc(page.base)}</div>` : ''}</div><div class="said-ours"></div></div>`);
  if (page.req) rows.push(`<div class="said-row"><div class="said-game"><p class="gl gl-prop">${esc(page.req)}</p></div><div class="said-ours"></div></div>`);
  for (const l of page.lines || []) {
    const ours = [l.means ? `<p>${esc(l.means)}</p>` : '', l.read === false ? `<p class="said-unread">${esc(W.notCounted)}</p>` : ''].join('');
    rows.push(`<div class="said-row"><div class="said-game"><p class="gl">${esc(l.text)}</p></div><div class="said-ours">${ours}</div></div>`);
  }
  rows.push(`<div class="said-row said-last"><div class="said-game gcard-foot">${esc(W.gamesWords)}</div><div class="said-ours"></div></div>`);
  return panel('said', W.itemSaid, `<div class="said gcard-unique">${rows.join('\n')}</div>`, { cls: 'said-panel' });
}

function keepPanel(page, ctx) {
  const v = page.verdict || {};
  const trade = page.trade && page.trade.url
    ? `<div class="btns">${P.outLink(page.trade.url, page.trade.label, 'btn btn-main')}</div><p class="trade-note">${esc(W.tradeNote)}</p>` : '';
  const body = `<div class="keep">${v.keep ? `<p class="keep-say">${P.rich(v.keep, ctx)}</p>` : ''}${v.text ? `<p>${P.rich(v.text, ctx)}</p>` : ''}${trade}</div>`;
  return panel('keep', W.keepOrSell, body, { cls: 'keep-panel' });
}

// One skill the item suits or wastes. Its name is a link to its page when it has one, to the page
// for names not worked out when the name is known, and plain words (with its card, if it has one) otherwise.
function skillRow(e, site, ctx) {
  const known = site.byName.get(e.name);
  const m = e.type || (known && known.kind === W.kindSkill) ? P.mark('gem', { type: e.type }) : '';
  let name, state = '';
  if (known && known.worked) name = `<a href="${esc(known.slug)}.html">${esc(e.name)}</a>`;
  else if (known) { name = `<a href="name.html#${esc(known.slug)}">${esc(e.name)}</a>`; state = `<span class="suit-state">${esc(W.notWorked)}</span>`; }
  else if (e.card && ctx.words[e.card]) name = P.markedName(e.card, e.name, ctx, { mark: '' });
  else name = esc(e.name);
  return `<li class="suit"><span class="suit-mark">${m}</span><span class="suit-name">${name}</span>` +
    `<span class="suit-gain">${e.gain ? `<span class="${/^\+0%?$/.test(e.gain) ? '' : 'gain'}">${esc(e.gain)}</span>` : ''}</span>` +
    `<span class="suit-text">${P.rich(e.text, ctx)}${state ? ' ' + state : ''}</span></li>`;
}

function suitPanel(id, head, list, note, site, ctx) {
  if (!list || !list.length) return '';
  const body = `<ul class="suits">${list.map(e => skillRow(e, site, ctx)).join('\n')}</ul>${note ? `<p class="panel-foot">${P.rich(note, ctx)}</p>` : ''}`;
  return panel(id, head, body, { cls: 'suit-panel' });
}

// The item's sums, each drawn as the tape a skill page uses.
function sumsPanel(page) {
  if (!page.sums || !page.sums.length) return '';
  const body = page.sums.map((s, i) => {
    const time = (s.links || []).find(l => l.key === 'time');
    const use = time && /^attack/i.test(time.label || '') ? 'attack' : 'cast';
    return `<div class="item-sum"><p class="item-sum-what">${esc(s.label)}${s.adds ? ` <span class="gain">${esc(s.adds)}</span>` : ''}</p>
<h3 class="sum-h" id="sum-${i + 1}">${esc(W.howMade(P.dmg(s.result)))}</h3>
${P.tape(s, { was: s.before, check: true, note: P.sumNote(s, use), item: true, damage: true })}
${P.statusLine(s.status, page.status)}</div>`;
  }).join('\n');
  return panel('sums', W.itemSums(page.sums.length), body, { cls: 'sums-panel' });
}

// What the item did for every other worked skill it was tried on (data/uniques-tried.json).
function triedPanel(page, site) {
  const t = (site.tried || {})[page.slug], T = W.TRIED;
  if (!t || !t.on) return '';
  const have = new Set((page.with || []).filter(e => e.gain).map(e => e.name)); // its own page has the fuller figure
  const on = t.on.filter(u => !have.has(u.name));
  if (!on.length) return '';
  return panel('tried', T.ownHead, `<ul class="tried-rows">${on.map(u => `<li><a href="${esc(u.slug)}.html">${esc(u.name)}</a><span class="gain">+${esc(u.gain)}%</span></li>`).join('')}</ul><p class="panel-foot">${esc(T.at65)} ${esc(t.weapon ? T.basisWeapon : T.basis)}</p>`, { cls: 'tried' });
}

function itemPage(page, site) {
  const types = {};
  (page.with || []).concat(page.waste || []).forEach(e => { if (e.card && e.type) types[e.card] = e.type; });
  const ctx = { words: page.words || {}, types, used: new Set() };

  const facts = (page.facts || []).length
    ? panel('facts', page.name, `<dl class="lv">${page.facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${P.rich(f[1], ctx)}</dd></div>`).join('')}</dl>`, { cls: 'facts' }) : '';
  const paras = (page.paras || []).map((p, i) => panel(`para-${i + 1}`, p.heading,
    `<div class="sure">${(p.text || []).map(t => `<p>${P.rich(t, ctx)}</p>`).join('')}${p.status ? P.statusLine(p.status, page.status) : ''}</div>`)).join('\n');
  const build = (page.build || []).length
    ? panel('around', W.itemAround, `<div class="sure">${page.build.map(t => `<p>${P.rich(t, ctx)}</p>`).join('')}</div>`) : '';
  const sure = panel('sure', W.sure, `<div class="sure">${P.statusLine(page.status.label, page.status, page.status.except)}${P.statusNote(page.status)}` +
    (page.sure || []).map(s => `<p>${P.rich(s, ctx)}</p>`).join('') + `<p>${P.outLink(P.NINJA_URL, W.poeNinja)}</p></div>`);
  const played = `<div class="item-played"><div class="btns">${P.playedLink({ played: page.name, version: page.status.gameVersion })}</div><div class="played-slot"></div></div>`;

  const head = `<div class="page-head">
<p class="back"><a href="items.html#all-items">${esc(W.allItems)}</a></p>
<h1>${P.mark('item', { unique: true, size: 14 })}<span class="is-unique">${esc(page.name)}</span></h1>
${page.lead ? `<p class="lead">${P.rich(page.lead, ctx)}</p>` : ''}
${P.statusLine(page.status.label, page.status, page.status.except)}
${P.statusNote(page.status)}
</div>`;

  // On a phone the verdict comes first; on a wide screen it stands in the rail beside the item's
  // lines, with the skills to use it with under it. Everything else runs down the main column.
  const body = `<div class="item">
${head}
<div class="item-keep">
${keepPanel(page, ctx)}
</div>
<div class="item-side">
${suitPanel('with', W.itemWith, page.with, page.withNote, site, ctx)}
</div>
<div class="item-main">
${saidPanel(page)}
${facts}
</div>
<div class="item-rest">
${sumsPanel(page)}
${paras}
${triedPanel(page, site)}
${suitPanel('waste', W.itemWaste, page.waste, null, site, ctx)}
${build}
${sure}
${played}
</div>
</div>`;
  const cards = [...ctx.used].sort().map(name => P.wordingCard(ctx.words[name], { id: 'card-' + P.slug(name) })).join('\n');

  return P.frame({
    title: W.title(page.name),
    bodyClass: 'page-item',
    comment: `${page.name}: the page of a unique item on AnarKit’s RespeKit. It holds the item's lines in the game's words with what each means, keep or sell, and the skills it suits.`,
    main: `${body}\n<div class="cards" hidden>\n${cards}\n</div>\n${P.playedTemplate()}`,
  });
}

module.exports = { itemPage };
