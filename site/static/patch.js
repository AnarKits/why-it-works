/*
  patch.js: patch.html. Reads patch notes the visitor pastes, here in the page: nothing is sent anywhere.
  It finds the names this site knows (window.WIW_PATCH, made by site/build.js), and the old and new value where a line gives both.
*/
(function (root) {
  'use strict';
  const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]");
  const nums = s => (s.match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => +x.replace(/,/g, ''));
  // the new value and the old one, from the ways patch notes put it: "now A (previously B)", "A instead of B", "from B to A"
  function change(line) {
    const tidy = s => s.trim().replace(/^[\s,(]+|[\s,.()]+$/g, '');
    let m = line.match(/\bfrom (.{1,60}?\d.{0,40}?) to (.{0,60}?\d[^.,;]*(?:\.\d+[^.,;]*)?)/i);
    if (m && /\b(increased|reduced|lowered|raised|decreased|changed)\b/i.test(line.slice(0, m.index))) return { was: tidy(m[1]), now: tidy(m[2]) };
    m = line.match(/^(.*?)[\s,(]+(?:previously|instead of|rather than|(?:up|down) from) ([^();]*)/i);
    if (!m) return null;
    const now = (m[1].match(/\bnow (.*)$/i) || [, m[1]])[1];
    return { was: tidy(m[2]), now: tidy(now) };
  }
  // how far it moved, only where the two sides are the same kind of figure: one number each, or one range each
  function moved(c) {
    if (!c) return null;
    const bare = s => s.replace(/\bat (?:Gem )?Level \d+/gi, ''), a = nums(bare(c.was)), b = nums(bare(c.now)), range = /\d to -?\d/;
    const same = (a.length === 1 && b.length === 1) || (a.length === 2 && b.length === 2 && range.test(c.was) && range.test(c.now));
    const s = x => x.reduce((p, q) => p + q, 0);
    if (!same || !s(a) || (/%/.test(c.was) !== /%/.test(c.now))) return null;
    return Math.round((s(b) / s(a) - 1) * 100);
  }
  function finder(terms) {
    const by = {};
    terms.forEach(t => { by[t.n.toLowerCase()] = t; });
    const alt = Object.values(by).map(t => t.n).sort((x, y) => y.length - x.length).map(n => re(n) + (/ /.test(n) ? 's?' : '')).join('|'); // "Skeletal Snipers", but not sparks
    const rx = new RegExp(`(^|[^\\p{L}\\d])(${alt})(?=$|[^\\p{L}\\d])`, 'gu');
    return line => { const out = []; let m; rx.lastIndex = 0; while ((m = rx.exec(line))) { const k = m[2].replace(/’/g, "'").toLowerCase(), t = by[k] || by[k.replace(/s$/, '')]; if (t && !out.includes(t)) out.push(t); } return out; };
  }
  function read(text, terms) {
    const find = finder(terms), hit = [], rest = [];
    text.split(/\r?\n/).map(l => l.replace(/^[\s•*\-–·]+/, '').trim()).filter(Boolean).forEach(line => {
      const found = find(line);
      if (!found.length) return rest.push(line);
      const c = change(line); hit.push({ line, found, change: c, moved: moved(c) });
    });
    return { hit, rest };
  }
  if (typeof module !== 'undefined') { module.exports = { read, change, moved }; return; }

  const $ = id => document.getElementById(id), W = root.WIW_PATCH, box = $('pn-text');
  const el = (t, a, ...kids) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([k, v]) => v != null && v !== false && n.setAttribute(k, v)); kids.flat().forEach(k => k != null && n.append(k)); return n; };
  function show() {
    const r = read(box.value, W.terms), out = $('pn-out'), builds = new Map(); out.textContent = '';
    if (!box.value.trim()) { $('pn-say').textContent = W.say.empty; box.focus(); return; }
    r.hit.forEach(h => h.found.forEach(t => (t.b || []).forEach(s => builds.set(s, (builds.get(s) || new Set()).add(t.n)))));
    $('pn-say').textContent = r.hit.length ? W.say.found.replace('{n}', r.hit.length).replace('{all}', r.hit.length + r.rest.length) : W.say.none;
    const panel = (head, note, body) => el('section', { class: 'panel' }, el('header', { class: 'panel-head' }, el('h2', {}, head), note ? el('span', { class: 'panel-note' }, note) : null), body);
    if (builds.size) out.append(panel(W.say.builds, null, el('ul', { class: 'pn-builds' }, [...builds].sort((a, b) => b[1].size - a[1].size).map(([s, set]) => el('li', {}, el('a', { href: `build-${s}.html` }, W.builds[s]), el('span', {}, [...set].join(', ')))))));
    if (r.hit.length) out.append(panel(W.say.lines, null, el('ul', { class: 'pn-lines' }, r.hit.sort((a, b) => !!b.change - !!a.change).map(h => el('li', {},
      el('p', { class: 'pn-name' }, h.found.map((t, i) => [i ? ', ' : '', t.h ? el('a', { href: t.h }, t.n) : t.n]).flat()),
      h.change ? el('p', { class: 'pn-vals' }, el('span', { class: 'pn-was' }, h.change.was), el('span', { class: 'pn-to', 'aria-label': W.say.to }, '›'), el('b', {}, h.change.now), h.moved == null ? null : el('span', { class: 'pn-by' }, h.moved ? (h.moved > 0 ? '+' : '−') + Math.abs(h.moved) + '%' : W.say.same)) : null,
      el('p', { class: 'pn-line' }, h.line))))));
    if (r.rest.length) out.append(el('details', { class: 'panel fold' }, el('summary', {}, el('h2', {}, W.say.rest.replace('{n}', r.rest.length))), el('ul', { class: 'pn-rest' }, r.rest.map(l => el('li', {}, l)))));
  }
  $('pn-go').addEventListener('click', show);
  box.addEventListener('paste', () => setTimeout(show, 0));
})(typeof window === 'undefined' ? globalThis : window);
