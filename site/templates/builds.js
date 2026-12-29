/*
  builds.js: makes the list of builds (builds.html) and one page for each build (build-<slug>.html)
  from data/builds.json.

  A build page says what the build is made of: its skills, its ascendancy passives, its weapon.
  Each share is a count somebody else published, with its date and a link. It shows that people
  play the build. It never stands in for a sum, and the page says so. Where one of its skills has
  a page of its own, the page's damage at the highest level is shown and linked.
*/
'use strict';

const W = require('./words');
const P = require('./parts');
const { fullPanel } = require('./fulltree');
const { starPanel, badge } = require('./star');
const { wearPanel } = require('./skill');
const { rate } = require('../static/rate');
const MIN = require('./minions');
const { openAt } = require('./calc');

const esc = P.esc;
const B = W.BUILDS;

const panel = (id, head, body, note) => `<section class="panel" id="${id}" aria-labelledby="${id}-h">
<header class="panel-head"><h2 id="${id}-h">${esc(head)}</h2>${note ? `<span class="panel-note">${esc(note)}</span>` : ''}</header>
${body}
</section>`;
const hrefOf = b => `build-${b.slug}.html`;
const markOf = (b, site) => { const n = site.byName.get(b.parts[0].name); return P.mark('gem', { type: n && n.type }); };

const fifth = p => (p.steps.find(s => s.optional && s.kind === 'support') || {}).name;

// the same passives can raise one of a build's skills and lower another: then each is named with its own direction
function mixedTree(list) {
  const row = x => [x.name, P.dmg(x.d), P.dmg(x.with)];
  const up = list.filter(x => x.with >= x.d), down = list.filter(x => x.with < x.d);
  return up.length && down.length ? { up: up.map(row), down: down.map(row) } : null;
}

// a build is rated on its main worked skill. Where that would mislead, content/ratings.json says why there is no tier
const ratedOn = (b, site) => { const x = site.ratings && site.ratings.builds[b.slug]; return typeof x === 'string' ? site.ratings.skills[x] : null; };
const MIN_OF = { 'Summon Squire': 'squire', 'Demon Magus': 'magus' };
const setupOf = (b, site) => { const x = site.ratings && site.ratings.builds[b.slug]; return x && x.setup; };
const tierOf = (b, site) => { const e = ratedOn(b, site), who = setupOf(b, site); if (who) return W.MINIONS[who].noTier ? '' : ' ' + MIN.badge(MIN.bestOf(site.setups, who).s); return e ? ' ' + badge(rate(e)) : ''; };
function buildStar(b, site) {
  const e = ratedOn(b, site), x = site.ratings && site.ratings.builds[b.slug];
  if (!x) return '';
  if (x.setup) return (x.setup === 'squire' ? MIN.kitPanels(site, { short: true }) + `\n<p class="np-out"><a href="${esc(W.MINIONS.squire.file)}#strength">${esc(W.MINIONS.kit.more)}</a></p>\n` : '') + MIN.setupPanel(site.setups, x.setup, site, {}) + '\n' + MIN.givePanel(site.setups, x.setup, site, 'give', 5) + `\n<p class="np-out"><a href="${esc(W.MINIONS[x.setup].file)}#give">${esc(W.MINIONS.toBuild)}</a></p>`;
  if (!e) return starPanel(b.name, { skip: x.no });
  const cls = site.classOf[x];
  return starPanel(b.name, e, { line: cls === b.cls ? W.RATE.build(e.skill) : W.RATE.buildOther(e.skill, cls, b.cls), calc: x, jobs: site.calc });
}

function row(b, site) {
  return `<li><a class="wrow" href="${esc(hrefOf(b))}"><span class="wrow-mark">${markOf(b, site)}</span><span class="wrow-name">${esc(b.name)}${tierOf(b, site)}</span>` +
    `<span class="wrow-kind">${esc(b.lead)}</span><span class="wrow-status">${esc(B.share(b.pct, b.asc))}</span></a></li>`;
}

function buildsPage(data, site) {
  const by = data.builds.slice().sort((a, b) => b.chars - a.chars);
  const list = (id, head, line, rows) => rows.length ? panel(id, head, `<p class="panel-line">${esc(line)}</p>\n<ul class="wrows">${rows.map(b => row(b, site)).join('')}</ul>`, String(rows.length)) : '';
  const main = `<div class="builds">
<div class="page-head"><h1><span>${esc(B.title)}</span></h1>
<p class="lead">${esc(B.lead)}</p>
<p class="build-src">${esc(B.source(data.source.date, P.num(data.source.chars)))} ${P.outLink(data.source.url, data.source.name)}</p></div>
${list('kept', B.keptHead, B.keptLine, by.filter(b => b.older.kept))}
${list('now', B.nowHead, B.nowLine, by.filter(b => !b.older.kept))}
<p class="np-out"><a href="jewels.html">${esc(B.jewelsLink)}</a></p>
<p class="np-out">${P.outLink(P.NINJA_URL, W.poeNinja)}</p>
</div>`;
  return P.frame({ title: W.title(B.title), bodyClass: 'page-builds', comment: 'The builds people play, and what each is made of.', main, builds: true });
}

function buildPage(b, data, site, pages) {
  const types = {};
  b.parts.forEach(x => { const n = site.byName.get(x.name); if (n) types[x.name] = n.type; });
  const ctx = { words: Object.assign({}, data.jewels, b.words), types, used: new Set() };
  const early = b.parts.some(x => x.early);
  const li = (mark, x, text) => `<li class="suit"><span class="suit-mark">${mark}</span><span class="suit-name">${P.markedName(x.name, null, ctx, { mark: '' })}</span>` +
    `<span class="suit-gain">${x.share ? esc(`${x.share}%${x.early ? '*' : ''}`) : ''}</span><span class="suit-text">${text}</span></li>`;
  // the skill the build is rated on comes first: its tree and gear are the ones drawn
  const main1 = ratedOn(b, site);
  const worked = b.parts.map(x => pages.find(p => p.kind === 'skill' && p.name === x.name)).filter(Boolean).sort((p, q) => (main1 && q.name === main1.skill ? 1 : 0) - (main1 && p.name === main1.skill ? 1 : 0));
  // worked skills that fit the build's weapon, where its source doesn't say which attack people use
  const near = (b.near ? b.near.slugs : []).map(s => pages.find(p => p.slug === s)).filter(Boolean);
  // a skill with no page of its own that raises others: its name's page lists them
  const helps = name => { const t = site.tried[P.slug(name)]; return t && t.skill && t.on && t.on.length; };
  const skills = b.parts.map(x => {
    const page = worked.find(p => p.name === x.name);
    const link = page ? `<a href="${esc(page.slug)}.html">${esc(B.toSteps(x.name))}</a>` : MIN_OF[x.name] ? `<a href="#give">${esc(W.MINIONS[MIN_OF[x.name]].giveHead)}</a>` : helps(x.name) ? `<a href="name.html#${esc(P.slug(x.name))}">${esc(B.helps(x.name))}</a>` : `<span class="suit-state">${esc(W.notWorked)}</span>`;
    return li(P.mark('gem', { type: types[x.name] }), x, `${esc(x.text)} ${x.adds ? `${esc(B.partAdds(x.adds))} ` : ''}${x.say ? `${esc(x.say)} ` : ''}${x.from ? `${esc(B.from(x.from.item, b.asc))} ${P.markedName(x.from.name, null, ctx, { mark: '' })}. ` : ''}${link}`);
  }).join('\n');
  const facts = [[B.cls, `${b.cls}, ${b.asc}`], [B.weapon, b.weapon]];
  const top = p => Math.max(...Object.keys(p.byLevel).map(Number));
  // a build that stands on a Minion you set up: that Minion's own tree and gear, not those of another skill people also carry
  const who = setupOf(b, site);
  const steps = (who ? [] : worked).map(p => {
    const L = p.byLevel[top(p)];
    const rows = p.steps.map((s, i) => ({ s, r: L.rows[i] }));
    const core = rows.filter(x => !x.s.optional);
    const line = (head, body) => `<div><dt>${esc(head)}</dt><dd>${body}</dd></div>`;
    const items = p.uniques['65'].rows.slice(0, 3).map(u => {
      ctx.words[u.name] = p.words[u.name];
      return `<span class="build-item">${P.markedName(u.name, null, ctx, { mark: '' })} ${esc(u.gain)}</span>`;
    }).join('');
    // every point placed: drawn below for the build's first worked skill, a link for the others
    // another class starts elsewhere on the tree, so its full tree is no plan for this build
    const own = p.class === b.cls, F = own ? p.full : null, best = F && F.plans.find(x => x.by);
    const tree = F ? `${esc(B.tree(P.dmg(F.plans[0].d), F.points, p.burst, p.given))}${fifth(p) ? ` ${esc(B.fifth(fifth(p)))}` : ''} <a href="${p === worked[0] ? '' : esc(p.slug) + '.html'}#full">${esc(B.seeTree)}</a>` : '';
    const jewel = best ? `${P.markedName(best.by.name, null, ctx, { mark: '' })} ${esc(B.treeJewel(P.dmg(best.d), P.dmg(F.plans[0].d), P.num(best.hit), P.num(F.plans[0].hit)))}` : '';
    const names = kind => core.filter(x => x.s.kind === kind).map(x => x.s.name).join(', ');
    return `<div class="build-steps"><h3><a href="${esc(p.slug)}.html">${esc(p.name)}</a></h3>
<p>${esc((p.burst ? B.fromToBurst : B.fromTo)(P.dmg(core[0].r.dps), P.dmg(core[core.length - 1].r.dps), top(p), p.burst, p.given))}${own ? '' : ` ${esc(B.otherClass(p.class, b.cls))}`}</p>
<dl class="lv"><div><dt>${esc(B.supports)}</dt><dd>${esc(names('support'))}</dd></div><div><dt>${esc(B.passives)}</dt><dd>${esc(names('passive'))}</dd></div>${items ? line(B.uniques, items) : ''}${tree ? line(W.FULL.link, tree) : ''}${jewel ? line(B.jewel, jewel) : ''}</dl></div>`;
  }).join('\n');
  if (worked[0]) Object.keys(worked[0].words).forEach(k => { ctx.words[k] = ctx.words[k] || worked[0].words[k]; });
  const full = who ? MIN.planPanels(site, who, ctx) : worked[0] && worked[0].class === b.cls ? fullPanel(worked[0], ctx, { build: true }) : '';
  // the gear is ranked on the same tree, so it shows only where that tree does
  const wear = full && !who ? wearPanel(worked[0], '65', ctx, site.wear, { id: 'build-wear', head: B.wearHead(worked[0].name) }) : '';
  const nodes = b.nodes.map(x => li(P.mark('passive'), x, esc([x.text, x.adds ? B.adds(x.adds) : '', x.say || ''].filter(Boolean).join(' ')))).join('\n');
  const counted = b.nodes.some(x => x.adds);
  const bare = b.nodes.some(x => !x.adds);
  const uniques = b.uniques.map(x => li(P.mark('item', { unique: true }), x, esc(x.text))).join('\n');
  const main = `<div class="build">
<div class="page-head">
<p class="back"><a href="builds.html">${esc(B.title)}</a></p>
<h1>${markOf(b, site)}<span>${esc(b.name)}</span></h1>
<p class="lead">${esc(b.lead)}</p>
<p class="status">${esc(who ? B.statusOwn : worked.length ? B.status : B.statusNone)}</p>
</div>
${panel('build-facts', B.factsHead, `<dl class="lv">${facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>`).replace('class="panel"', 'class="panel facts"')}
${panel('build-why', B.whyHead, `<div class="sure"><p>${esc(b.why.text)}</p></div>\n<h3 class="breaks-h">${esc(B.breaksHead)}</h3>\n<ul class="breaks">${b.why.breaks.map(x => `<li><b>${esc(x.when)}</b> ${esc(x.then)}</li>`).join('')}</ul>\n<p class="panel-foot">${esc(B.whyFoot)}</p>`, B.whyNote)}
${buildStar(b, site)}
${panel('build-skills', B.skillsHead, `<ul class="suits">${skills}</ul>${early ? `<p class="panel-foot">${esc(B.early(data.early.date))} ${P.outLink(data.early.url, data.source.name)}</p>` : ''}`, B.shareNote(b.plural))}
${b.second ? panel('build-second', b.second.head, `<div class="sure">${b.second.lines.map(t => `<p>${P.rich(t, ctx)}</p>`).join('')}</div>`) : ''}
${steps ? panel('build-steps', B.stepsHead, (b.stepsNote ? `<p class="panel-line">${esc(b.stepsNote)}</p>` : '') + steps) : ''}
${full}
${wear}
${near.length ? panel('build-near', b.near.head, `<div class="sure"><p>${esc(b.near.text)}</p>${near.map(p => `<p><a href="${esc(p.slug)}.html">${esc(p.name)}</a></p><p class="near-lead">${esc(p.lead)}${p.full ? ` ${esc(B.tree(P.dmg(p.full.plans[0].d), p.full.points, p.burst, p.given))} <a href="${esc(p.slug)}.html#full">${esc(B.seeTree)}</a>` : ''}</p>`).join('')}</div>`) : ''}
${nodes ? panel('build-nodes', B.nodesHead(b.asc), `<ul class="suits">${nodes}</ul>${b.onTree.length ? `<p class="panel-line">${esc(B.onTree(b.onTree.map(x => [x.name, P.dmg(x.d), P.dmg(x.with)]), b.onTree[0].points, b.onTree[0].over, b.nodes.length, b.onTree[0].choice, b.onTree[0].uncounted, b.onTree.every(x => x.with < x.d), mixedTree(b.onTree)))}</p>` : ''}${b.onTree.length ? b.onTree.map(x => `<p class="panel-line"><a href="${esc(openAt(site.calc, x.slug, 'hard', b.asc, x.ids))}">${esc(B.open(x.name))}</a></p>`).join('') : ''}${counted ? `<p class="panel-foot">${esc(bare ? `${B.addsLine} ${B.addsNone}` : B.addsLine)}</p>` : ''}`) : ''}
${uniques ? panel('build-items', B.itemsHead, `<ul class="suits">${uniques}</ul>`) : ''}
${panel('build-older', B.olderHead, `<div class="sure"><p>${esc(b.older.text)}</p>${b.older.links.map(l => `<p>${P.outLink(l[1], l[0])}</p>`).join('')}</div>`)}
${panel('build-sure', W.sure, `<div class="sure"><p>${esc(B.played(b.pct, P.num(b.chars), b.plural, data.source.date))}</p><p>${P.outLink(data.source.url, data.source.name)}</p>${b.caution ? `<p>${esc(b.caution)}</p>` : ''}<p>${esc(B.missing)}</p><ul class="build-miss">${b.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>`)}
</div>
${P.cards(ctx)}`;
  return P.frame({ title: W.title(b.name), bodyClass: 'page-build', comment: `${b.name}: what the build is made of, and which parts of it are worked out.`, main });
}

module.exports = { buildsPage, buildPage, hrefOf };
