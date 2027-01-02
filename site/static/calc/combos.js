/*
  combos.js: Combos. You name a skill or a unique you have, or want, and it shows what goes with it: uniques that do more together than apart, what each is worth by itself, why, and the catch.
  All of it was worked out beforehand (tools/sets.mjs, data/sets.json), so nothing waits for the engine. Opening one puts the set on in the calculator, where every figure is worked out afresh.
*/
(function (root) {
  'use strict';
  root.WIW_COMBOS = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, list } = Q, T = C.combos, hitsAt = $('c-combo-hits'), out = $('c-combo'), HITS = 6, ROWS = 5; let D = null, every = null, item = -1, skill = '', at = 0, more = false;
    const bare = t => t.toLowerCase().replace(/[’']/g, ''), has = (s, n) => s.p.some(p => p[0] === n), nameOf = n => D.names[n][0], known = k => (Q.skills() || {})[k], both = l => l.join(' + ');
    const load = () => every || (every = fetch('assets/calc/combos.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => (D = d)).catch(e => { every = null; throw e; }));
    // what the list shows: for an item each skill with its best set, for a skill its sets. Damage of a skill we haven't checked is counted another way, so those come last and by what they gain
    function rows() {
      if (skill) return list(D.sets[skill]).map(s => ({ k: skill, s })); const l = []; Object.keys(D.sets).forEach(k => { const s = known(k) && D.sets[k].filter(x => has(x, item)).sort((a, b) => b.g - a.g)[0]; if (s) l.push({ k, s }); });
      const est = r => (known(r.k).est ? 1 : 0); return l.sort((a, b) => est(a) - est(b) || (est(a) ? b.s.g - a.s.g : b.s.d - a.s.d));
    }
    const open = (k, s) => `#${k}~${Math.max(D.level, s.r)}.set.` + s.p.map(p => D.names[p[0]][1] + '_' + p[1].replace(/ /g, '')).join('.');
    function typed(t) { // the uniques, and the skills with a set, by these letters. Gives how many
      hide(); hitsAt.textContent = ''; hitsAt.hidden = true; const q = bare(t); if (q.length < 2) return 0; if (!D) { load().then(() => { if (bare($('c-skill').value.trim()) === q) $('c-skill').dispatchEvent(new Event('input')); }, () => {}); return 0; }
      const found = D.names.map((x, n) => ({ name: x[0], kind: x[2], go: () => show(n, '') })).concat(Object.keys(D.sets).filter(known).map(k => ({ name: known(k).name, kind: T.skill, go: () => show(-1, k) }))).filter(x => bare(x.name).includes(q)).sort((a, b) => bare(a.name).indexOf(q) - bare(b.name).indexOf(q) || a.name.localeCompare(b.name));
      if (found.length) hitsAt.appendChild(el('li', 'cb-head', T.hits)); found.slice(0, HITS).forEach(x => { const li = el('li'), b = button(x.name, x.go, 'cb-hit calc-free'); b.appendChild(el('small', null, x.kind)); li.appendChild(b); hitsAt.appendChild(li); }); hitsAt.hidden = !found.length; return found.length;
    }
    function hide() { item = -1; skill = ''; out.hidden = true; out.textContent = ''; $('c-doors').classList.remove('is-combo'); }
    function show(n, k) { item = n; skill = k; at = 0; more = false; $('c-skill').value = k ? known(k).name : nameOf(n); hitsAt.hidden = true; $('c-doors').classList.add('is-combo'); $('c-skill-none').hidden = true; draw(); const h = out.querySelector('h3'); h.tabIndex = -1; h.focus({ preventScroll: true }); $('c-doors').scrollIntoView({ block: 'nearest' }); }
    function draw() {
      out.textContent = ''; out.hidden = false; const l = rows(), u = el('ul', 'cb-rows'); out.appendChild(el('h3', null, l.length ? (skill ? say(T.forSkill, { a: known(skill).name }) : T.forItem) : say(T.none, { a: nameOf(item) })));
      if (!l.length) { const s = list(D.alone[item]).filter(x => known(x[0])); out.appendChild(el('p', 'calc-say', s.length ? T.alone : T.nothing)); s.forEach(([k, v]) => u.appendChild(line(known(k).name, '', v, false, () => Q.goTo(`#${k}~wear.${D.names[item][1]}`)))); out.appendChild(u); foot(); return; }
      l.slice(0, more ? l.length : ROWS).forEach((r, i) => u.appendChild(line(skill ? both(r.s.p.map(p => nameOf(p[0]))) : known(r.k).name, known(r.k).est ? '' : num(r.s.d), r.s.g, i === at, () => { at = i; draw(); const b = out.querySelectorAll('.cb-row')[i]; if (b) b.focus({ preventScroll: true }); }))); out.appendChild(u);
      if (!more && l.length > ROWS) out.appendChild(button(say(T.more, { n: l.length - ROWS }), () => { more = true; draw(); const b = out.querySelectorAll('.cb-row')[ROWS]; if (b) b.focus({ preventScroll: true }); }, 'btn-text calc-free cb-more')); out.appendChild(card(l[at])); foot();
    }
    function foot() { const p = el('p', 'calc-say cb-foot', T.foot); out.appendChild(p); }
    function line(name, d, g, on, press) { const li = el('li'), b = button(name, press, 'cb-row calc-free' + (on ? ' is-on' : '')); if (on) b.setAttribute('aria-current', 'true'); b.textContent = ''; b.appendChild(el('span', null, name)); b.appendChild(el('span', 'cb-d', d)); b.appendChild(el('b', 'is-gain', percent(1, g))); li.appendChild(b); return li; }
    // what the pieces they replace gave, and these don't
    function missing(s) { const by = {}; Object.keys(s.m).forEach(k => { (by[s.m[k]] = by[s.m[k]] || []).push(k); }); const and = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + T.and + l[l.length - 1]); return say(T.short, { list: and(Object.keys(by).map(n => say(T.miss, { n, k: and(by[n]) }))), v: percent(1, s.f).slice(1) }); }
    function card({ k, s }) {
      const c = el('div', 'cb-card'), h = el('div', 'cb-top'); h.appendChild(el('h4', null, say(T.with, { a: known(k).name, n: T.count[s.p.length] || s.p.length }))); h.appendChild(el('b', 'is-gain', percent(1, s.g))); c.appendChild(h); c.appendChild(el('p', 'calc-say', say(T.over, { a: percent(1, s.a) })));
      const u = el('ul', 'cb-set'); s.p.forEach(([n, slot, v, why]) => { const li = el('li'), a = el('a', null, nameOf(n)); a.href = 'name.html#' + D.names[n][1]; li.appendChild(a); li.appendChild(el('span', 'cb-own', say(T.own, { v: percent(1, v) }))); if (why) li.appendChild(el('p', 'calc-say', '“' + why + '”')); u.appendChild(li); }); c.appendChild(u);
      const bad = [s.m && missing(s), s.x && say(T.drain, { n: Math.round(s.x * 100) }), s.dry && say(T.dry, { n: s.dry }), ...list(s.no).map(([n, t]) => say(T.says, { a: nameOf(n), t })), s.l < 0.97 && say(s.m ? T.frail : T.frail1, { v: percent(1, s.l).slice(1) }), say(T.level, { n: s.r })].filter(Boolean); c.appendChild(el('p', 'cb-catch', (bad.length > 1 ? T.catch + ' ' : '') + bad.join(' ')));
      c.appendChild(button(T.open, () => Q.goTo(open(k, s)), 'btn calc-free')); return c;
    }
    return { typed, hide, load, names: () => (D ? D.names.map(x => x[0]) : []), first: () => { const b = hitsAt.querySelector('button'); if (b && !hitsAt.hidden) b.click(); } };
  };
})(window);
