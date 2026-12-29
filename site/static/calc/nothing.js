/*
  nothing.js: the two jewels that let you take passives with no way to them, From Nothing and Controlled Metamorphosis. Every version is tried in the nearest
  socket with the few passives in its ring that do most for this build, all of it counted together, the way to the socket and what the jewel costs you included.
*/
(function (root) {
  'use strict';
  root.WIW_NOTHING = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, percent, ask, change, setOf, share, worth, list, plain, takeOn, JEWEL } = Q, T = C.nothing2, TAKE = 4, TOP = 4, doc = document; let turn = 0, going = '', said = '', shown = false, aim = '';
    const worn = b => Object.keys(Object.assign({}, b.own, b.items)).filter(k => JEWEL.test(k) && (b.items[k] || !b.bare[k])), sum = f => (f && !f.err ? worth(share(f)) : 1);
    // sockets a jewel can go in: the ones of yours that are empty, or the nearest you don't have
    function sockets(b, set) {
      const have = new Set(set.map(plain)), full = new Set(worn(b).map(k => +k.slice(6))), l = []; Q.web().forEach(n => { if (n.t !== 'Socket' || n.asc || n.lock || full.has(n.id)) return; if (have.has(n.id)) l.push({ id: n.id, road: [] }); });
      if (l.length) return l; const far = Q.ways(set).far; Q.web().forEach(n => { if (n.t === 'Socket' && !n.asc && !n.lock && far.get(n.id) > 0) l.push({ id: n.id, far: far.get(n.id) }); }); l.sort((x, y) => x.far - y.far); return l.slice(0, 3).map(s => ({ id: s.id, road: Q.picture.road(s.id) }));
    }
    async function hunt() {
      const b = Q.at(); if (going) { turn++; going = ''; return draw(); } if (!b || !Q.web() || Q.busy()) return; const me = ++turn, key = b.key, set = setOf(b), R = Q.known(), k = Q.aim(), on = () => me === turn && Q.at() === b && b.key === key && Q.aim() === k && !Q.busy(); going = key; aim = k; shown = true; said = T.start; draw();
      try {
        const U = await Q.uniques.load(), web = Q.web(), S = sockets(b, set); if (!on()) return; const end = r => { R.nothing = Object.assign({}, R.nothing, { [k]: r }); going = ''; draw(); }; if (!S.length) return end({ l: [], full: true });
        const of = n => (U.find(x => x.n === n) || {}).all || [], tries = of('From Nothing').map(x => ({ name: 'From Nothing', v: x.v, raw: x.raw, s: S[0] })).concat(S.flatMap(s => of('Controlled Metamorphosis').map(x => ({ name: 'Controlled Metamorphosis', v: x.v, raw: x.raw, s }))));
        const rings = await ask({ cmd: 'loose', l: tries.map(t => ({ raw: t.raw, socket: t.s.id })) }); if (!on()) return; const has = new Set(set.map(plain)); tries.forEach((t, i) => { const way = new Set(t.s.road.map(plain)); t.ids = list(rings[i]).filter(id => { const n = web.get(id); return n && !has.has(id) && !way.has(id) && !n.attr && !n.lock && list(n.sd).length; }); });
        const every = Array.from(new Set(tries.flatMap(t => t.ids))).map(i => web.get(i)), W = await Q.picture.price(every, R, set, on, () => { const w = R.whole; said = say(T.trying, { n: Math.floor(w.at / Math.max(1, w.n) * 90) }); draw(); }); if (!W || !on()) return;
        const got = []; for (const t of tries) { t.pick = t.ids.map(id => ({ id, v: sum(W.f.get(id)) })).filter(x => x.v > 1.004).sort((x, y) => y.v - x.v).slice(0, TAKE).map(x => x.id); if (!t.pick.length) continue; const s2 = set.concat(t.s.road, t.pick), r = await ask({ cmd: 'wear', set: s2, slot: 'Jewel ' + t.s.id, raws: [t.raw] }); if (!on()) return; if (r[0] && !r[0].err) { t.f = r[0]; got.push(t); } said = say(T.trying, { n: 90 + Math.floor(got.length / tries.length * 10) }); draw(); }
        // the same passives can lie in more than one ring: one of each, the smaller first
        const seen = new Set(); end({ l: got.sort((x, y) => sum(y.f) - sum(x.f)).filter(t => { const q = t.pick.map(i => list(web.get(i).sd).join()).sort().join('|'); if (seen.has(q) || sum(t.f) < 1.002) return false; seen.add(q); return true; }), n: tries.length });
      } catch (e) { if (on()) { going = ''; said = ''; draw(); } }
    }
    const use = t => { const slot = 'Jewel ' + t.s.id; return change(async z => { z.items = Object.assign({}, z.items, { [slot]: { name: t.name, raw: t.raw, unread: [] } }); z.bare = Object.assign({}, z.bare); delete z.bare[slot]; await Q.needLoose(z); takeOn(z, t.name, t.s.road.concat(t.pick)); }, { items: { [slot]: t.raw } }); };
    function make() {
      const p = $('c-nothing'), out = $('c-nothing-found'), b = Q.at(); p.textContent = out.textContent = ''; out.hidden = true; if (!b || !Q.web()) return; const R = (Q.known().nothing || {})[Q.aim()], on = worn(b).map(k => b.items[k] || { name: ((b.o || {}).items || {})[k] && b.o.items[k].name, raw: b.own[k] }).filter(x => /without being connected/i.test(x.raw || ''))[0];
      p.appendChild(el('b', null, T.name)); p.appendChild(el('span', null, on ? on.name || 'From Nothing' : T.none)); const go = button(going ? T.stop : R ? shown ? T.hide : T.show : T.all, () => { if (R && !going) { shown = !shown; Q.paint('c-nothing', make); } else hunt(); }, 'btn-text calc-free'); go.dataset.k = 'nothing'; p.appendChild(go);
      if (going) { out.hidden = false; const s = el('p', 'calc-say', said); s.setAttribute('role', 'status'); out.appendChild(s); return; } if (!R || !shown) return; out.hidden = false;
      const u = el('ul', 'cx-ascs'); R.l.slice(0, TOP).forEach(t => {
        const n = t.s.road.length + t.pick.length, s = share(t.f), other = s[Q.lens() === 'a' ? 0 : 1], li = el('li'), d = el('div'); d.appendChild(el('b', null, `${t.name}: ${t.v}`)); const same = new Map(); t.pick.map(i => Q.web().get(i)).sort((x, y) => (x.t === 'Normal') - (y.t === 'Normal')).forEach(x => { const q = x.n + list(x.sd).join(); if (same.has(q)) same.get(q).k++; else same.set(q, { x, k: 1 }); }); same.forEach(({ x, k }) => { const w = el('p', 'cx-words'); w.appendChild(el('span', 'cx-pick', (k > 1 ? `${k} \u00d7 ` : '') + x.n)); w.appendChild(doc.createTextNode(' ' + list(x.sd).join('. '))); d.appendChild(w); });
        d.appendChild(el('p', 'calc-say', say(t.s.road.length ? T.costs : T.costsOnly, { n, k: t.s.road.length, p: t.pick.length }))); if (other < 0.985) d.appendChild(el('p', 'calc-say is-cost', say(Q.lens() === 'a' ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, other).slice(1) }))); li.appendChild(d); li.appendChild(el('span', 'cx-v is-gain', percent(1, worth(s)))); const a = button(C.use, () => use(t), 'btn-text cx-act'); a.setAttribute('aria-label', `${C.use}: ${t.name}, ${t.v}`); li.appendChild(a); u.appendChild(li);
      }); if (u.children.length) out.appendChild(u); out.appendChild(el('p', 'calc-say', R.full ? T.full : R.l.length ? T.note : T.nothing));
    }
    function draw() { const b = Q.at(); if (going && b && (b.key !== going || Q.aim() !== aim)) { going = ''; turn++; } Q.paint('c-nothing', make); }
    return { draw, forget() { turn++; going = ''; shown = false; } };
  };
})(window);
