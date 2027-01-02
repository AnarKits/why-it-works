/*
  sum.js: the calculator's figures, and the sum behind each. Press one and it opens: the steps multiply out to the figure above, and each says what gave it.
  The engine answers "why" (tools/sums/chain.lua). A sum that does not come out at the figure is not shown.
*/
(function (root) {
  'use strict';
  root.WIW_SUM = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, way, alive, list } = Q, S = C.chain, open = new Set(); let rest = false;
    const TYPES = ['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'], two = x => (Math.abs(x) >= 100 ? num(x) : Math.abs(x) >= 10 ? String(+x.toFixed(1)) : String(+x.toFixed(2))), pct = x => (x < 0 ? '\u2212' : '') + (+Math.abs(x).toFixed(Math.abs(x) < 10 ? 1 : 0)) + '%';

    // what gave a step: passives, gems and lines, the largest first. The engine names some passives by number only, and the tree knows them
    function who(rows, unit) {
      const by = new Map(); list(rows).forEach(r => { if (!r.v) return; const n = r.kind === 'passive' && Q.web() && Q.web().get(r.id), name = r.kind === 'line' ? C.chainLine : r.kind === 'setting' ? C.chainSetting : n ? n.n : /^\d+$/.test(r.name) ? C.map.kind.Normal : String(r.name).replace(/\^x[0-9a-f]{6}|\^\d/gi, '').replace(/^Many Sources:\s*/i, '').split(', ')[0]; by.set(name, (by.get(name) || 0) + r.v); });
      const l = Array.from(by).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), top = l.slice(0, 5).map(([n, v]) => (unit ? `${n} ${two(v)}${unit}` : say(C.addFrom, { n: (v < 0 ? '' : '+') + two(v), name: n }))); if (!top.length) return '';
      return l.length > 5 ? say(C.chainMore, { list: top.join(', '), n: l.length - 5 }) : top.join(', ');
    }
    // increases and multipliers differ by kind of damage: the kind it does most of stands for the sum, and is named
    function kindOf(by, types) { const l = list(types).filter(t => by && list(by[t.type]).length).sort((a, b) => b.base * b.inc * b.more - a.base * a.inc * a.more); return l.length ? l[0].type : by && Object.keys(by).find(k => list(by[k]).length); }
    // what makes the enemy take more: lines on it, and what is taken off its Resistance
    const through = t => { const more = who(list(t.inc).concat(list(t.more)), '%'), res = who(list(t.res).filter(r => r.v < 0), '%'); return [more && say(C.takesMore, { list: more }), res && say(C.lowerRes, { list: res })].filter(Boolean).join(' '); };
    function detail(s, h) {
      if (s.k === 'inc' || s.k === 'more') { const t = kindOf(s.by, h.types), top = (list(h.types).slice().sort((x, y) => y.base * y.inc * y.more - x.base * x.inc * x.more)[0] || { type: t }).type, w = t ? who((s.by || {})[t], '%') : ''; return [Object.keys(s.by || {}).length > 1 && w ? say(t === top ? S.other : S.part, { name: S.types[t] }) : '', w].filter(Boolean); }
      if (s.k === 'added') return [who(s.rows, '')]; if (s.k === 'extra') return [who(s.rows, '%')];
      if (s.k === 'crit') return [say(C.critFor, { m: two(s.mult) })]; if (s.k === 'enemy') return [list(s.types).filter(t => t.base > 0).map(t => `${S.types[t.type]} ${Math.round(t.eff * 100)}%`).join(', '), s.taken ? through(s.taken) : ''];
      if (s.k === 'speed') return [[s.inc ? say(C.speedInc, { n: pct(s.inc) }) : '', who((s.rows || {}).inc, '%')].filter(Boolean).join(' ')]; return [];
    }
    function chain(h, into) {
      const ol = el('ol', 'cx-chain'); list(h.steps).forEach((s, i) => {
        if (i && !s.plus && Math.abs((s.f || 1) - 1) < 0.0005) return; const li = el('li'), name = say(S[s.k] || s.k, { n: two(s.chance || 0) }); li.appendChild(el('span', 'cx-cn', name)); li.appendChild(el('b', null, !i ? num(s.after) : s.plus ? '+' + num(s.plus) : '\u00d7' + (+s.f.toFixed(s.f < 1 ? 3 : s.f < 10 ? 2 : 1))));
        detail(s, h).filter(Boolean).forEach(t => li.appendChild(el('span', 'cx-cw', t))); ol.appendChild(li);
      }); into.appendChild(ol);
    }
    const row = (ol, name, b, words) => { const li = el('li'); li.appendChild(el('span', 'cx-cn', name)); li.appendChild(el('b', null, b)); if (words) li.appendChild(el('span', 'cx-cw', words)); ol.appendChild(li); };

    // the other hit of the same skill, that something in the build lets land: added below the sum of the usual one
    function damage(into, R) { together(into, R); resisted(into, R); }
    // the same damage on an ordinary monster, from one that resists none of it to the most a monster can. Only for those who ask
    function resisted(into, R) {
      const by = R.foe && list(R.foe.by); if (!by || by.length !== Q.RESIST.length || !(by[0] > 0)) return; const on = open.has('resist'), b = button(C.resisted.go, () => { if (on) open.delete('resist'); else open.add('resist'); Q.paint('c-figs', make); }, 'btn-text calc-free'); b.dataset.k = 'fig-resist'; b.setAttribute('aria-expanded', on ? 'true' : 'false'); into.appendChild(b); if (!on) return;
      const u = el('ul', 'cx-hits'); by.forEach((d, i) => { const li = el('li'); li.appendChild(el('span', 'cx-cn', i ? say(C.resisted.some, { n: Q.RESIST[i] }) : C.resisted.none)); li.appendChild(el('b', null, num(d))); const bar = el('i', 'cx-gauge'), full = el('i'); full.style.width = Math.min(100, d / by[0] * 100) + '%'; bar.setAttribute('aria-hidden', 'true'); bar.appendChild(full); li.appendChild(bar); u.appendChild(li); }); into.appendChild(u);
    }
    function together(into, R) {
      usual(into, R); const own = Q.at().now, also = list(own.more).filter(x => x.w !== 'instead'); if (!also.length || !R.why || !R.why.you) return;
      const ol = el('ol', 'cx-chain'); also.forEach(x => (x.w === 'cycle' ? turns(ol, x) : row(ol, x.w === 'vines' ? say(S.vines, { n: x.n }) : x.w === 'back' ? S.back : say(S.extraHit, { s: x.s }), '+' + num(x.d)))); row(ol, S.together, num(own.d)); into.appendChild(ol); if (also.some(x => x.w === 'vines')) into.appendChild(el('p', 'calc-say', S.vinesNote)); if (also.some(x => x.w === 'cycle')) into.appendChild(el('p', 'calc-say', say(S.turnsNote, { n: Math.round(also.find(x => x.w === 'cycle').n) })));
    }
    // two skills in turn: the share of the time the counted one gets, and what the other brings
    function turns(ol, x) { row(ol, S.turns, '\u00d7' + x.share.toFixed(2)); [[x.one, S.turnOne, '\u2212'], [x.miss, S.turnMiss, '\u2212'], [x.own, S.turnOwn, '+'], [x.snake, S.turnSnake, '+']].forEach(r => r[0] && row(ol, r[1], r[2] + num(r[0]))); }
    function usual(into, R) {
      const w = R.why; if (!w || !w.you) return into.appendChild(el('p', 'calc-say', C.counting)); const own = Q.at().now, also = list(own.more).filter(x => x.w !== 'instead'), f = Object.assign({}, own, { d: own.d - also.reduce((n, x) => n + x.d, 0) }), you = w.you, m = w.minion;
      // each way of adding up that the engine uses, and the one that comes out at the figure is shown
      const hits = you.hits && you.hits.ok !== false ? you.hits : null, dot = you.dot && you.dot.ok !== false ? you.dot : null, close = v => Math.abs(v - f.d) <= Math.max(0.5, f.d * 0.002), boost = w.boost || 1, ail = list(you.ailments);
      const mh = m && (m.hits && m.hits.ok !== false ? m.hits : m.dot), army = mh && close(mh.product * (w.count || 1) * boost), tail = (ol, parts) => { parts.forEach(p => row(ol, p[0], p[1], p[2])); };
      const small = l => { const ol = el('ol', 'cx-chain'); tail(ol, l); return ol; }, isBoost = Math.abs(boost - 1) > 0.0005 ? [[S.boost, '\u00d7' + two(boost)]] : [];
      if (army) { into.appendChild(el('p', 'calc-say', C.chainMinion)); chain(mh, into); if ((w.count || 1) !== 1 || isBoost.length) into.appendChild(small([(w.count || 1) !== 1 && [S.minions, '\u00d7' + two(w.count)]].filter(Boolean).concat(isBoost))); }
      else if (m && mh && close((mh.product + list(m.ailments).reduce((n, x) => n + x.total, 0)) * boost)) { into.appendChild(el('p', 'calc-say', C.chainMinion)); chain(mh, into); into.appendChild(small(list(m.ailments).map(x => [say(S.ail, { name: S.ailments[x.k] || x.k }), '+' + num(x.total)]).concat(isBoost))); into.appendChild(el('p', 'calc-say', C.chainAdd)); return; }
      else if (dot && close(dot.product * boost)) { chain(dot, into); if (isBoost.length) into.appendChild(small(isBoost)); }
      else if (hits && close((hits.product + (w.poison || 0)) * boost)) { chain(hits, into); const extra = (w.poison ? [[S.poison, '+' + num(w.poison)]] : []).concat(isBoost); if (extra.length) into.appendChild(small(extra)); }
      else if (hits && close(((you.sum || 0)) * boost)) { chain(hits, into); into.appendChild(small((dot && !dot.burning ? [[S.lasting, '+' + num(dot.product)]] : []).concat(ail.map(a => [say(S.ail, { name: S.ailments[a.k] || a.k }), '+' + num(a.total)])).concat(isBoost))); into.appendChild(el('p', 'calc-say', C.chainAdd)); return; }
      else return into.appendChild(el('p', 'calc-say', S.none));
      if (!also.length) into.appendChild(el('p', 'calc-say', C.chainNote));
    }
    // a hit that kills you: everything that stands between it and you, and the share of it that gets through
    function pool(into, R, t) {
      const a = R.about, x = a && a.taken && a.taken[t]; if (!x || !x.most || !x.pool) return into.appendChild(el('p', 'calc-say', C.counting)); const life = Math.abs(x.pool - a.life) < 1 ? say(C.poolLife, { n: num(a.life) }) : Math.abs(x.pool - a.life - a.es) < 1 ? say(C.poolBoth, { n: num(a.life), m: num(a.es) }) : say(C.poolOther, { n: num(x.pool), life: num(a.life) });
      into.appendChild(el('p', 'calc-say', say(C.pool, { life, life2: num(x.pool), n: +(x.pool / x.most * 100).toFixed(1), hit: num(x.most) }) + (t !== 'Physical' && ['Fire', 'Cold', 'Lightning'].some(k => a.taken[k] && Math.abs(a.taken[k].most / x.most - 1) > 0.005) ? ' ' + say(C.elemWhich, { name: S.types[t] }) : '')));
    }
    function hits(into, R) {
      const a = R.about; if (!a || !a.taken) return into.appendChild(el('p', 'calc-say', C.counting)); into.appendChild(el('p', 'cx-sub', C.hitsHead)); const u = el('ul', 'cx-hits');
      TYPES.map(t => { const x = a.taken[t]; return { t, p: x && x.most ? x.hit / x.most : 0, x }; }).filter(o => o.p > 0).sort((p, q) => q.p - p.p).forEach(o => {
        const li = el('li'), r = (a.res || {})[o.t], miss = r ? Math.max(0, r.missing || 0) : 0, words = o.t === 'Physical' ? say(C.physBy, { n: Math.max(0, Math.round((1 - o.x.got / o.x.hit) * 100)) }) : miss >= 1 ? say(C.resistShort, { n: num(r.now), m: num(miss) }) : say(C.resist, { n: num(r ? r.now : 0) });
        li.appendChild(el('span', 'cx-cn', S.types[o.t])); li.appendChild(el('b', o.p >= 1 ? 'is-cost' : '', o.p >= 1 ? C.hitDead : say(C.hitOf, { p: Math.round(o.p * 100) }))); const bar = el('i', 'cx-gauge'), full = el('i', o.p >= 1 ? 'is-dead' : ''); full.style.width = Math.min(100, o.p * 100) + '%'; bar.setAttribute('aria-hidden', 'true'); bar.appendChild(full); li.appendChild(bar); li.appendChild(el('span', 'cx-cw', words)); const go = button(C.foeGo, () => Q.against(['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'].indexOf(o.t), true), 'btn-text calc-free'); go.dataset.k = 'foe-' + o.t; go.setAttribute('aria-label', `${C.foeGo}: ${say(C.foeOf, { kind: S.types[o.t] })}`); li.appendChild(go); u.appendChild(li);
      });
      into.appendChild(u); const more = [[a.evade, C.avoid.evade], [a.block, C.avoid.block], [a.deflect, C.avoid.deflect]].filter(x => x[0] >= 1).map(x => say(x[1], { n: Math.round(x[0]) })); if (more.length) into.appendChild(el('p', 'calc-say', more.join(', ') + '.')); into.appendChild(el('p', 'calc-say', C.aliveIs)); into.appendChild(el('p', 'calc-say', C.hitsNote));
    }
    function dry(into, R, p) {
      const f = Q.at().now, a = R.about; if (!a) return into.appendChild(el('p', 'calc-say', C.counting)); if (p.dry === null) return into.appendChild(el('p', 'calc-say', C.dryNever)); const net = f.mana / p.dry; into.appendChild(el('p', 'calc-say', say(C.dryWhy, { out: two(net + f.regen), back: two(f.regen), n: num(f.mana) })));
    }
    // how fast you walk, beside what you survive and never in it: what it saves depends on walking out of something
    const speed = w => { const n = Math.round((w - 1) * 100); return (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n) + '%'; };
    const walks = (into, w) => into.appendChild(el('p', 'calc-say', say(C.walkWhy, { a: Math.abs(w - 1) < 0.005 ? C.walkSame : say(w > 1 ? C.walkLess : C.walkMore, { n: Math.round(Math.abs(1 / w - 1) * 100) + '%' }) })));
    function make() {
      const u = $('c-figs'), b = Q.at(); if (!b) return; const R = Q.known(), p = Q.plan(b.now), q = Q.plan(b.start), a = b.now, z = b.start, el3 = f => [['Fire', f.mh[1]], ['Cold', f.mh[2]], ['Lightning', f.mh[3]]].sort((x, y) => x[1] - y[1])[0]; u.textContent = '';
      const rows = [['d', a.d, z.d, i => damage(i, R)], a.hit < 99.5 && !a.minion ? ['hit', a.hit, z.hit, null, '%'] : null, ['alive', p.alive, q.alive, i => hits(i, R)], a.walk > 0 && z.walk > 0 ? ['walk', a.walk, z.walk, i => walks(i, a.walk)] : null, ['phys', p.phys, q.phys, i => pool(i, R, 'Physical')], ['elem', p.elem, q.elem, i => pool(i, R, el3(a)[0])], ['life', a.life, z.life], a.es > 0 || z.es > 0 ? ['es', a.es, z.es] : null, ['dry', p.dry, q.dry, i => dry(i, R, p)]];
      const l = rows.filter(Boolean), keep = r => rest || ['d', 'hit', 'alive', 'walk'].indexOf(r[0]) >= 0; l.filter(keep).forEach(([k, now, was, body, unit]) => {
        const li = el('li', 'cx-fig'), on = open.has(k) && !!body, r = el(body ? 'button' : 'div', 'cx-figrow'); if (body) { r.type = 'button'; r.classList.add('calc-free'); r.dataset.k = 'fig-' + k; r.setAttribute('aria-expanded', on ? 'true' : 'false'); }
        r.id = 'fig-' + k; r.appendChild(el('span', null, k === 'd' ? Q.damageName(b) : C.rows[k])); const never = k === 'dry' && now === null; r.appendChild(el('b', null, never ? C.noEnd : k === 'dry' ? say(C.seconds, { n: num(now) }) : k === 'walk' ? speed(now) : num(now) + (unit || ''))); if (never) r.classList.add('is-wordy');
        const moved = b.touched && now !== null && was !== null && percent(was, now) !== C.same; r.appendChild(el('span', 'cx-ch ' + (moved ? way(was, now) : ''), moved ? percent(was, now) : '')); if (body) { const s = el('span', 'c-pm'); s.setAttribute('aria-hidden', 'true'); r.appendChild(s); } li.appendChild(r);
        if (body) { const d = el('div', 'cx-why'); d.hidden = !on; if (on) body(d); li.appendChild(d); r.addEventListener('click', () => { if (open.has(k)) open.delete(k); else open.add(k); Q.paint('c-figs', make); }); } u.appendChild(li);
      });
      const li = el('li', 'cx-later'), x = button(rest ? C.fewerFigs : C.moreFigs, () => { rest = !rest; Q.paint('c-figs', make); }, 'btn-text calc-free'); x.dataset.k = 'fig-rest'; x.setAttribute('aria-expanded', rest ? 'true' : 'false'); li.appendChild(x); u.appendChild(li);
    }
    return { draw: () => Q.paint('c-figs', make) };
  };
})(window);
