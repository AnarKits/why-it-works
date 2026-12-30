/*
  skill.js: makes one skill page from its data file (data/pages/<slug>.json, kind "skill").

  The page prints every level it has, one after another. Script then shows one level and hides
  the rest; without script each level stands under its own heading with every step open.
  What does not follow the level (the sockets, the tree, how it plays) is printed once, after
  the levels, and script moves it into its place in the level on show.

  Nothing here works out a game number. Each figure is a field of the data, printed in the
  form glossary.md gives. The one thing counted is the width of the bar behind a damage figure.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const { treePanel } = require('./tree');
const { fullPanel, jewelOf } = require('./fulltree');
const { starPanel } = require('./star');
const { rate } = require('../static/rate');

const esc = P.esc;

/* ---------- small helpers ---------- */

// the line under the title already says how sure the page is: the rows repeat it only where one differs
const oneStatus = page => page.steps.every(s => s.status === page.status.label);

function nwo() {
  return `<span class="nwo">${esc(W.notWorkedInline)}</span>`;
}

function panel(id, head, body, opts) {
  const o = opts || {};
  // what a first visit doesn't need stands closed, one line high
  if (o.fold) return `<details class="panel fold${o.cls ? ' ' + o.cls : ''}" id="${esc(id)}"><summary><h3 id="${esc(id)}-h">${esc(head)}</h3>${o.note ? `<span class="panel-note">${esc(o.note)}</span>` : ''}</summary>
${body}
</details>`;
  return `<section class="panel${o.cls ? ' ' + o.cls : ''}" id="${esc(id)}" aria-labelledby="${esc(id)}-h">
<header class="panel-head"><h3 id="${esc(id)}-h">${esc(head)}</h3>${o.note ? `<span class="panel-note">${esc(o.note)}</span>` : ''}</header>
${body}
</section>`;
}

function lvRows(rows) {
  const out = rows.filter(r => r && r[1]).map(r => `<div><dt>${esc(r[0])}</dt><dd>${r[1]}</dd></div>`).join('');
  return out ? `<dl class="lv">${out}</dl>` : '';
}

// "Passive. 8 points": the kind's word from the glossary, then the data's short line.
function kindLine(step, row) {
  const kw = W.kind[step.kind] || '';
  const short = row.short || '';
  if (!kw) return short;
  if (!short) return kw;
  return short.toLowerCase().indexOf(kw.toLowerCase()) === 0 ? short : `${kw}. ${short}`;
}

function oneUse(page, row, short) {
  if (row.army) return W.eachDoes(P.dmg(row.army.each));
  if (row.time === null || row.time === undefined) return null;
  if (short) return `${P.dec(row.time)} s`;
  const mana = (row.cost === null || row.cost === undefined) ? '' : `, ${P.num(row.cost)} Mana`;
  return `${P.dec(row.time)} seconds${mana}`;
}

// What the reading shows for one step: every string ready to print.
function readingFor(page, L, row, title) {
  return {
    t: title,
    ts: `${W.levelHead(L)}, ${title.charAt(0).toLowerCase()}${title.slice(1)}`,
    dps: row.dps === null || row.dps === undefined ? W.notWorkedInline : P.dmg(row.dps),
    cast: oneUse(page, row, false) || W.notWorkedInline,
    castS: oneUse(page, row, true) || W.notWorkedInline,
    lasts: row.army ? W.armyIs(row.army.n, row.army.spirit) : P.lasts(row.lasts) || W.notWorkedInline,
    spent: P.spent(row.points, row.ex, false),
    spentS: P.spent(row.points, row.ex, true),
  };
}

/* ---------- the steps ---------- */

function stepItem(page, L, top, step, row, ctx, maxDps) {
  const B = page.byLevel[L];
  const id = top ? `step-${step.n}` : `l${L}-step-${step.n}`;
  const bodyId = `l${L}-body-${step.n}`;
  const of = page.steps.length;
  const adds = row.adds ? `<span class="${/^\+/.test(row.adds) ? 'gain' : ''}">${esc(row.adds).replace(/ ×/g, '\u00a0×')}</span>` : nwo(); // "×2" never starts a line
  const hasDps = row.dps !== null && row.dps !== undefined;
  const share = hasDps && maxDps ? Math.max(2, Math.round(row.dps / maxDps * 100)) : 0;
  const lasts = row.army ? String(row.army.n) : P.lasts(row.lasts); // Minions cost no Mana to use: how many you have goes there instead

  // the open step: why, costs, the catch, the game's words, the sum, how sure
  const way = row.onTheWay && row.onTheWay.length ? [
    row.onTheWay.filter(x => x.notable).map(x => P.markedName(x.name, null, ctx, { mark: P.mark('passive') })).join(', '),
    row.onTheWay.filter(x => !x.notable).map(x => `${P.num(x.count)} ${esc(x.name)}`).join(', '),
  ].filter(Boolean).join('. ') : '';
  const say = `<div class="step-say">${row.why ? `<p class="why">${P.rich(row.why, ctx)}</p>` : ''}` +
    lvRows([[W.costs, P.rich(row.costs, ctx)], [W.theCatch, P.rich(row.catch, ctx)], [W.onTheWay, way]]) +
    (row.note ? `<p class="aside">${P.rich(row.note, ctx)}</p>` : '') +
    (row.get ? `<p class="get">${P.rich(row.get, ctx)}</p>` : '') + '</div>';

  let card = '';
  const isWeapon = step.kind === 'weapon' || step.kind === 'item';
  if (step.card && ctx.words[step.card]) {
    card = P.wordingCard(ctx.words[step.card]);
  } else if (row.item) {
    card = P.wordingCard({ name: '', kind: null, sub: null, lines: row.item.lines }, { head: W.slotWithAtLeast(row.item.word), foot: W.linesToLookFor, band: 'plain' });
  } else if (isWeapon && B.weapon && B.weapon.lines && B.weapon.lines.length) {
    card = P.wordingCard({ name: '', kind: null, sub: B.weapon.base, lines: B.weapon.lines },
      { head: W.slotWithAtLeast(page.weaponWord || 'weapon'), foot: W.linesToLookFor, band: 'plain' });
  }

  let sum;
  if (row.sum) {
    const first = row.sum.before === null || row.sum.before === undefined;
    const head = first && row.bare ? W.howMadeAlone(P.dmg(row.sum.result), page.name) : W.howMade(P.dmg(row.sum.result));
    sum = `<h4 class="sum-h">${esc(head)}</h4>` + P.tape(row.sum, { was: row.sum.before, check: true, note: P.sumNote(row.sum, page.use), damage: true });
  } else {
    sum = `<p class="no-sum">${esc(W.noSum)}</p>`; // nothing is missing here, so it is a plain line
  }

  const btns = [];
  if (step.kind === 'passive' && step.treeStep !== null && step.treeStep !== undefined && page.tree) {
    btns.push(`<a class="btn" href="#tree" data-show-tree="${step.n}">${esc(W.showOnTree)}</a>`);
  }
  let tradeNote = '';
  const shop = row.item || B.weapon;
  if (isWeapon && shop && shop.trade) {
    btns.push(P.outLink(shop.trade.url, shop.trade.label, 'btn'));
    tradeNote = `<p class="trade-note">${esc(W.tradeNote)}</p>`;
  }

  const reading = readingFor(page, L, row, W.afterStep(step.n, of));
  return `<li class="step${step.optional ? ' is-optional' : ''}" id="${id}" data-n="${step.n}" data-r="${esc(JSON.stringify(reading))}">
<button type="button" class="step-row" aria-expanded="true" aria-controls="${bodyId}">
<span class="c-n"><span class="vh">${esc(W.stepWord)} </span>${step.n}</span>
<span class="c-mark">${P.markForStep(step)}</span>
<span class="c-name">${esc(step.name)}</span>
<span class="c-kind">${P.plain(kindLine(step, row))}</span>
<span class="c-adds"><span class="vh">${esc(W.adds)} </span>${adds}</span>
<span class="c-dps">${share ? `<span class="share" style="width:${share}%"></span>` : ''}<span class="vh">${esc(W.damageASecond)} </span><span class="c-fig">${hasDps ? P.dmg(row.dps) : nwo()}</span></span>
<span class="c-lasts${row.lasts === -1 && !row.army ? ' is-quiet' : ''}"><span class="vh">${esc(page.army ? W.howMany : W.manaLasts)} </span>${lasts ? esc(lasts) : nwo()}</span>
${oneStatus(page) ? '' : `<span class="c-status">${esc(P.statusLabel(step.status))}</span>\n`}<span class="c-pm" aria-hidden="true"></span>
</button>
<div class="step-body" id="${bodyId}">
<div class="step-top">${say}${card ? `<div class="step-card">${card}</div>` : ''}</div>
${sum}
${P.statusLine(step.status, page.status)}
<div class="btns">${btns.join('')}${P.playedLink({ played: page.name, n: step.n, step: step.name, level: L, version: page.status.gameVersion })}</div>${tradeNote}
<div class="played-slot"></div>
</div>
</li>`;
}

function stepsPanel(page, L, top, ctx) {
  const B = page.byLevel[L];
  const rows = B.rows;
  if (rows.length !== page.steps.length) throw new Error(`${page.slug}: level ${L} has ${rows.length} rows for ${page.steps.length} steps.`);
  const maxDps = Math.max(0, ...rows.map(r => r.dps || 0));
  const main = [], extra = [];
  page.steps.forEach((s, i) => (s.optional ? extra : main).push(stepItem(page, L, top, s, rows[i], ctx, maxDps)));
  const T = B.totals || {};
  const firstDps = rows.length && rows[0].dps !== null && rows[0].dps !== undefined ? P.dmg(rows[0].dps) : null;
  const points = extra.length ? (rows.filter((r, i) => !page.steps[i].optional).slice(-1)[0] || {}).points : T.points;
  const ex = extra.length ? T.exBeforeOptional : T.ex;
  const endDps = extra.length ? T.dpsBeforeOptional : T.dps;
  const totals = `<div class="steps-total"><span class="st-name">${esc(W.allSteps(main.length))}</span>` +
    `<span class="st-cost">${P.plain(P.spent(points, ex, false))}</span>` +
    `<span class="st-dps">${firstDps !== null && endDps !== null && endDps !== undefined ? `${firstDps} to ${P.dmg(endDps)}` : nwo()}</span></div>`;
  const prices = page.prices ? W.pricesFrom(page.prices.source, P.date(page.prices.date), page.prices.league) : '';
  const body = `<p class="panel-line">${esc(W.startAtFirst)}</p>
<div class="steps${oneStatus(page) ? ' steps-one' : ''}">
<div class="steps-cols" aria-hidden="true"><span>${esc(W.colNumber)}</span><span></span><span>${esc(W.colStep)}</span><span class="h-kind">${esc(W.colKindCosts)}</span><span class="h-adds">${esc(W.adds)}</span><span class="h-dps">${esc(W.damage)}</span><span class="h-lasts">${esc(page.army ? W.howMany : W.manaLasts)}</span>${oneStatus(page) ? '' : `<span class="h-status">${esc(W.colStatus)}</span>`}<span></span></div>
<ol class="steps-list">${main.join('\n')}</ol>
${totals}
${extra.length ? `<h4 class="steps-group">${esc(W.ifAfford)}</h4><ol class="steps-list" start="${main.length + 1}">${extra.join('\n')}</ol>` : ''}
<div class="panel-foot"><p>${esc(page.listNote ? page.listNote : page.overTime ? W.listNoteOverTime : page.burst ? W.listNoteBurst(page.burst) : page.army ? W.listNoteArmy : W.listNote)}</p>
<p>${B.assumes ? esc(W.theseNumbersFor(B.assumes)) + ' ' : ''}${page.counts ? esc(W.theseCount(page.counts)) : ''}</p>
${prices ? `<p>${esc(prices)}</p>` : ''}</div>
</div>`;
  return panel(`l${L}-steps`, W.stepsHead, body, { cls: 'steps-panel' });
}

/* ---------- the panels that follow the level ---------- */

function factsPanel(page, L, ctx) {
  const facts = page.byLevel[L].facts || [];
  if (!facts.length) return '';
  return panel(`l${L}-facts`, W.factsHead, lvRows(facts.map(f => [f[0], P.rich(f[1], ctx)])), { cls: 'facts', fold: true });
}

function fixesPanel(page, L, top, ctx) {
  const fixes = page.byLevel[L].fixes || [];
  if (!fixes.length) return '';
  const body = fixes.map(f => {
    const link = f.step ? `<p><a href="#${top ? '' : `l${L}-`}step-${f.step}" data-step="${f.step}">${esc(W.step(f.step))}</a></p>` : '';
    return `<details class="q"><summary><span>${esc(f.symptom)}</span></summary><div class="q-a"><p>${P.rich(f.fix, ctx)}</p>${link}</div></details>`;
  }).join('\n');
  return panel(`l${L}-fixes`, W.fixes, body, { cls: 'fixes' });
}

function aliveTape(L, sum, i) {
  const id = `l${L}-alive-${i}`;
  return `<div class="opens">
<button type="button" class="opens-row" aria-expanded="true" aria-controls="${id}"><span class="or-name">${esc(sum.label)}</span><span class="or-fig">${P.num(sum.result)}</span><span class="c-pm" aria-hidden="true"></span><span class="or-status">${esc(P.statusLabel(sum.status))}</span></button>
<div class="opens-body" id="${id}">${P.tape(sum, { small: true, resultName: sum.label, hideName: true, note: sum.note })}</div>
</div>`;
}

function alivePanel(page, L, ctx) {
  const A = page.byLevel[L].alive;
  const note = W.atLevel(L);
  const id = `l${L}-alive`;
  if (!A || ((!A.targets || !A.targets.length) && (!A.lines || !A.lines.length))) {
    return panel(id, W.alive, P.notWorkedPanel(`${W.alive}: ${W.notWorkedInline}.`), { note, cls: 'alive', fold: true });
  }
  if (!A.targets || !A.targets.length) {
    return panel(id, W.alive, `<div class="alive-lines">${A.lines.map(l => `<p>${P.rich(l, ctx)}</p>`).join('')}</div>`, { note, cls: 'alive', fold: true });
  }
  const sums = A.sums || [];
  const taken = new Set();
  const targets = A.targets.map(t => {
    const own = (t.sums || []).filter(i => sums[i]);
    own.forEach(i => taken.add(i));
    return `<div class="target"><h4>${esc(t.label)}</h4>` +
      lvRows([[W.aimFor, `<span class="target-fig">${P.rich(t.target, ctx)}</span>`], [W.compare, P.rich(t.against, ctx)]]) +
      (t.why ? `<p class="target-why">${P.rich(t.why, ctx)}</p>` : '') +
      `<p class="status"><b>${esc(P.statusLabel(t.status))}</b></p>` +
      own.map(i => aliveTape(L, sums[i], i)).join('') + '</div>';
  }).join('');
  const rest = sums.map((s, i) => (taken.has(i) ? '' : aliveTape(L, s, i))).join('');
  const body = targets + (rest ? `<div class="target"><h4>${esc(W.howTheseMade)}</h4>${rest}</div>` : '') +
    (A.status ? `<div class="panel-foot">${P.statusLine(A.status, page.status)}</div>` : '');
  return panel(id, W.alive, body, { note, cls: 'alive', fold: true });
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

// The unique items tried on this skill: the best for each place on the body, counted at one level only.
function uniquesPanel(page, L, ctx) {
  const u = page.uniques && page.uniques[L], T = W.TRIED;
  if (!u) return '';
  const rows = u.rows.map(r => `<tr><th scope="row">${esc(r.slot)}</th>` +
    `<td class="wear-look"><span class="wear-text">${P.markedName(r.name, null, ctx)}</span>${[r.asks && r.asks.length ? T.asks(r.asks, r.left) : null, r.mind, r.lasts ? T.lasts(r.lasts[0], r.lasts[1]) : null].filter(Boolean).map(t => `<span class="wear-sub">${esc(t)}</span>`).join('')}</td>` +
    `<td class="wear-adds"><span class="gain">${esc(r.gain)}</span></td><td class="wear-link">${P.outLink(r.trade.url, r.trade.label, 'out trade')}</td></tr>`).join('\n');
  const body = rows ? `<div class="wear-wrap"><table class="wear"><thead><tr><th scope="col">${esc(W.colSlot)}</th><th scope="col">${esc(W.colLookFor)}</th><th scope="col" class="wear-adds">${esc(W.colAdds)}</th><td></td></tr></thead>
<tbody>${rows}</tbody></table></div><div class="panel-foot"><p>${esc(T.line)}</p><p>${esc(T.wear)}</p></div>` : `<div class="sure"><p>${esc(T.none)}</p></div>`;
  return panel(`l${L}-uniques`, T.head, body, { cls: 'wear-panel tried-wear', note: T.noteAt(u.level), fold: true });
}

// The curses, marks and banners that raise the skill, best first. Counted at one level, like the unique items.
function helpsPanel(page, L, ctx) {
  const h = page.helps, T = W.HELPS;
  if (!h || !h.rows.length || Number(L) !== h.level) return '';
  const rows = h.rows.map(r => `<li class="suit"><span class="suit-mark">${P.mark('gem', { type: r.type })}</span><span class="suit-name">${P.markedName(r.name, null, ctx, { mark: '' })}</span>` +
    `<span class="suit-gain"><span class="gain">${esc(T.gain(r.gain))}</span></span><span class="suit-text">${esc(r.text)}</span></li>`).join('\n');
  return panel(`l${L}-helps`, T.head, `<ul class="suits">${rows}</ul><div class="panel-foot"><p>${esc(T.line)}</p></div>`, { note: W.TRIED.note, fold: true });
}

function surePanel(page, L, ctx) {
  const sure = page.byLevel[L].sure || [];
  const body = `<div class="sure">${P.statusLine(page.status.label, page.status, page.status.except)}` +
    P.statusNote(page.status) +
    sure.map(s => `<p>${P.rich(s, ctx)}</p>`).join('') +
    `<p>${P.outLink(P.NINJA_URL, W.poeNinja)}</p></div>`;
  return panel(`l${L}-sure`, W.sure, body, { fold: true });
}

function readingBlock(page, L, top) {
  const rows = page.byLevel[L].rows;
  const of = page.steps.length;
  const last = readingFor(page, L, rows[rows.length - 1], W.afterStep(page.steps[rows.length - 1].n, of));
  // With nothing opened yet: "Before step 1" and the bare skill's figures. An attack page has no bare
  // skill (its first step is the weapon), so there the reading starts after step 1 (screens.md 2.17).
  const before = readingFor(page, L, rows[0], rows[0].bare ? W.beforeStep1 : W.afterStep(page.steps[0].n, of));
  const use = page.use === 'cast';
  return `<div class="reading" id="l${L}-reading"${before ? ` data-r0="${esc(JSON.stringify(before))}"` : ''}>
<p class="rd-head"><span class="long" data-k="t">${esc(last.t)}</span><span class="short" data-k="ts">${esc(last.ts)}</span><span class="rd-level long">${esc(W.levelHead(L).toLowerCase())}</span></p>
<dl class="rd-rows">
<div class="rd-dps"><dt><span class="long">${esc(W.damageASecond)}</span><span class="short">${esc(W.damage)}</span></dt><dd data-k="dps">${esc(last.dps)}</dd></div>
<div><dt><span class="long">${esc(page.army ? W.eachOne : page.ready ? W.readyEvery : use ? W.oneCast : page.burst || page.upFor ? W.oneUse : W.oneAttack)}</span><span class="short">${esc(page.army ? W.eachOne : page.ready ? W.untilReady : use ? W.aCast : page.burst || page.upFor ? W.aUse : W.anAttack)}</span></dt><dd><span class="long" data-k="cast">${esc(last.cast)}</span><span class="short" data-k="castS">${esc(last.castS)}</span></dd></div>
<div><dt>${esc(page.army ? W.howMany : W.manaLasts)}</dt><dd data-k="lasts">${esc(last.lasts)}</dd></div>
<div><dt><span class="long">${esc(W.spentSoFar)}</span><span class="short">${esc(W.spent)}</span></dt><dd><span class="long" data-k="spent">${P.plain(last.spent)}</span><span class="short" data-k="spentS">${esc(last.spentS)}</span></dd></div>
</dl>
</div>`;
}

function onThisPage(page, L, has) {
  const tried = page.uniques && page.uniques[L];
  const links = [
    has.plays && ['plays', W.plays], has.fixes && [`l${L}-fixes`, W.fixes], has.ends && ['ends', W.endsUp], has.tree && ['tree', W.tree], page.full && ['full', W.FULL.link],
    has.wear && [`l${L}-wear`, W.wear], page.helps && page.helps.rows.length && Number(L) === page.helps.level && [`l${L}-helps`, W.HELPS.head], tried && [`l${L}-uniques`, W.TRIED.head], [`l${L}-sure`, W.sure],
  ].filter(Boolean);
  return `<nav class="onpage" aria-labelledby="l${L}-onpage-h"><h2 id="l${L}-onpage-h">${esc(W.onThisPage)}</h2><ul>` +
    links.map(l => `<li><a href="#${esc(l[0])}" data-jump="${esc(l[0])}">${esc(l[1])}</a></li>`).join('') + '</ul></nav>';
}

/* ---------- the panels printed once ---------- */

function endsPanel(page, ctx) {
  const sockets = page.sockets || [];
  const sock = sockets.map(s => {
    const name = s.plain ? esc(s.skill)
      : P.markedName(s.skill, null, ctx, { mark: P.mark('gem', { type: s.type }) });
    const sup = (s.supports || []).map(x => {
      const n = /step (\d+)/.exec(x.note || '');
      const note = x.note ? (n ? `<a href="#step-${n[1]}" data-step="${n[1]}">${esc(x.note)}</a>` : esc(x.note)) : '';
      return `<li><span class="sock-name">${P.markedName(x.name, null, ctx, { mark: P.mark('support') })}</span><span class="sock-note">${note}</span></li>`;
    }).join('');
    return `<li class="sock"><span class="sock-skill">${name}</span>${sup ? `<ul>${sup}</ul>` : ''}${s.note ? `<p class="sock-none">${P.rich(s.note, ctx)}</p>` : ''}</li>`;
  }).join('');
  let onTree = '';
  if (page.tree && page.tree.steps && page.tree.steps.length) {
    const top = page.byLevel[Math.max(...page.levels)];
    onTree = `<div class="ends-col"><h4>${esc(W.onYourTree)}</h4><ul class="socks"><li class="sock"><ul>` + page.tree.steps.map(ts => {
      const i = page.steps.findIndex(s => s.n === ts.step);
      const shorts = page.levels.map(L => (page.byLevel[L].rows[i] || {}).short);
      const same = shorts.every(x => x === shorts[0]) && top.rows[i] ? shorts[0] : '';
      return `<li><span class="sock-name">${P.markedName(ts.name, null, ctx, { mark: P.mark('passive') })}</span>` +
        `<span class="sock-note"><a href="#step-${ts.step}" data-step="${ts.step}">${esc(W.takenBy)} ${ts.step}</a>${same ? ', ' + esc(same) : ''}</span></li>`;
    }).join('') + '</ul></li></ul></div>';
  }
  if (!sock && !onTree) return '';
  const first = sockets.find(s => !s.plain) || { skill: page.name };
  const body = `<div class="ends">${sock ? `<div class="ends-col"><h4>${esc(W.inSockets(first.skill))}</h4><ul class="socks">${sock}</ul></div>` : ''}${onTree}</div>`;
  return panel('ends', W.endsUp, body);
}

// The parts inside the skill's own tooltip in the game, letter for letter, and which of them our numbers count.
function tabsList(page) {
  const T = page.tabs;
  const rows = T.rows.map(t => `<details class="q part"><summary><span>${esc(t.label)}${t.counted ? ` <span class="part-counted">${esc(W.tabs.counted)}</span>` : ''}</span></summary>` +
    `<div class="q-a part-lines">${t.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div></details>`).join('\n');
  return `<div class="parts"><p class="parts-note">${esc(W.tabs.note(T.rows.length, T.gemLevel))}</p>\n${rows}</div>`;
}

function playsPanel(page, ctx) {
  const pl = page.plays;
  if (!pl || !pl.steps || !pl.steps.length) return '';
  const cells = pl.steps.map((s, i) => {
    const m = s.mark ? P.mark(s.mark.shape === 'gem' ? 'gem' : s.mark.shape === 'support' ? 'support' : s.mark.shape === 'item' ? 'item' : 'passive', { type: s.mark.type }) : undefined;
    return `<li class="play"><span class="play-n">${i + 1}</span><span class="play-name">${P.markedName(s.card || s.name, s.name, ctx, { mark: m })}</span><span class="play-text">${P.rich(s.text, ctx)}</span></li>`;
  }).join('');
  const body = `<ol class="plays">${cells}</ol>${pl.note ? `<p class="plays-note">${P.rich(pl.note, ctx)}</p>` : ''}`;
  return panel('plays', W.plays, body);
}

/* ---------- the page ---------- */

function skillPage(page, site) {
  const levels = page.levels.slice().sort((a, b) => b - a); // highest first
  const top = levels[0];
  for (const L of levels) if (!page.byLevel[L]) throw new Error(`${page.slug}: "levels" names level ${L} but "byLevel" has no entry for it.`);

  // which damage colour each skill's diamond takes, from what the page itself says
  const types = {};
  if (page.mark && page.mark.type) types[page.name] = page.mark.type;
  page.steps.forEach(s => { if (s.card && s.type) types[s.card] = s.type; });
  (page.sockets || []).forEach(s => { if (s.type) types[s.skill] = s.type; });
  ((page.plays && page.plays.steps) || []).forEach(s => { if (s.mark && s.mark.shape === 'gem' && s.card) types[s.card] = types[s.card] || s.mark.type; });
  const ctx = { words: page.words || {}, types, used: new Set() };

  const ends = endsPanel(page, ctx);
  const tree = treePanel(page, ctx, W.pointsInAll(P.num((page.byLevel[top].totals || {}).points || 0)));
  // only where the calculator stands on the very tree drawn here
  const J = jewelOf('skills', page.slug, site), full = fullPanel(page, ctx, { jewel: J && page.full && Math.abs(page.full.plans[0].d / J.was - 1) < 0.002 ? J : null });
  const plays = playsPanel(page, ctx);
  const rated = site && site.ratings && site.ratings.skills[page.slug], star = rated ? starPanel(page.name, rated, { calc: page.slug, jobs: site.calc }) : '';

  const sections = levels.map(L => {
    const isTop = L === top;
    const fixes = fixesPanel(page, L, isTop, ctx);
    const wear = wearPanel(page, L, ctx, site && site.wear);
    const points = W.pointsInAll(P.num((page.byLevel[L].totals || {}).points || 0));
    return `<section class="level" id="level-${L}" data-level="${L}" data-points="${esc(points)}">
<h2 class="level-head">${esc(W.levelHead(L))}</h2>
<div class="main">
<div class="slot" data-slot="plays"></div>
${stepsPanel(page, L, isTop, ctx)}
${fixes}
<div class="slot" data-slot="rated-main"></div>
<div class="slot" data-slot="alive-main">${alivePanel(page, L, ctx)}</div>
<div class="slot" data-slot="ends"></div>
<div class="slot" data-slot="tree"></div>
<div class="slot" data-slot="full"></div>
${wear}
${helpsPanel(page, L, ctx)}
${uniquesPanel(page, L, ctx)}
<div class="slot" data-slot="parts"></div>
${factsPanel(page, L, ctx)}
${surePanel(page, L, ctx)}
</div>
<aside class="rail">
${readingBlock(page, L, isTop)}
<div class="slot" data-slot="rated-rail"></div>
<div class="slot" data-slot="alive-rail"></div>
${onThisPage(page, L, { fixes: !!fixes, ends: !!ends, tree: !!tree, wear: !!wear, plays: !!plays })}
</aside>
</section>`;
  }).join('\n');

  const tabs = `<nav class="levels" aria-label="${esc(W.yourLevel)}"><span class="levels-l">${esc(W.yourLevel)}</span><span class="tabs">` +
    levels.slice().reverse().map(L => `<a class="tab" href="?level=${L}#level-${L}" data-level="${L}"${L === top ? ' aria-current="true"' : ''}>${L}</a>`).join('') +
    `</span><span class="levels-line">${esc(W.levelLine)} ${esc(W.betweenTwo)}</span></nav>`;

  const head = `<div class="page-head">
<p class="back"><a href="skills.html#all-skills">${esc(W.allSkills)}</a></p>
<h1>${P.mark('gem', { type: page.mark && page.mark.type, size: 14 })}<span>${esc(page.name)}</span></h1>
${page.lead ? `<p class="lead">${P.rich(page.lead, ctx)}</p>` : ''}
${P.statusLine(page.status.label, page.status, page.status.except)}
${P.statusNote(page.status)}
<div class="slot" data-slot="onpage"></div>
${tabs}
</div>`;

  // every card a marked name on this page opens, printed once and kept out of sight
  const cards = [...ctx.used].sort().map(name => P.wordingCard(ctx.words[name], { id: 'card-' + P.slug(name) })).join('\n');

  const main = `<div class="skill" data-top="${top}" data-levels="${levels.join(',')}">
${head}
${sections}
<div class="shared">
<div data-shared="rated">${star}</div>
<div data-shared="ends">${ends}</div>
<div data-shared="tree">${tree}</div>
<div data-shared="full">${full}</div>
<div data-shared="plays">${plays}</div>
<div data-shared="parts">${page.tabs.rows.length ? panel('parts', W.tabs.head(page.tabs.rows.length), tabsList(page), { fold: true }) : ''}</div>
</div>
</div>
<div class="cards" hidden>
${cards}
</div>
${P.playedTemplate()}`;

  return P.frame({
    title: W.title(page.name),
    bodyClass: 'page-skill',
    comment: `${page.name}: a skill page of AnarKit’s RespeKit. It holds the steps, sums and wording for every level it has.`,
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
