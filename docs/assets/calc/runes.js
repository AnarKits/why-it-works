/*
  runes.js: which rune, Soul Core or Idol to put in a piece you wear. Each one that fits is tried in its empty socket, or in place of the one that does least,
  and the best are listed with the game's own wording. Runes need no trading, so this is often the cheapest gain there is.
*/
(function (root) {
  'use strict';
  root.WIW_RUNES = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, percent, ask, change, setOf, share, worth, list, slotName } = Q, T = C.runes, TOP = 6, SIZE = 24, TIER = /^(Lesser|Greater|Perfect) /, NONE = /^(Ring|Amulet|Belt|Jewel|Flask|Charm)/;
    const got = s => { const R = Q.known(); R.runes = R.runes || {}; return R.runes[s] = R.runes[s] || { tries: [], all: 1 }; };
    // everything that fits one piece, a few at a time. Asked again, it goes on from where it stopped
    async function find(s, on, tell) {
      const x = got(s), set = setOf(Q.at()); if (NONE.test(s)) x.done = true;
      let size = SIZE; while (!x.done && on()) { const t0 = performance.now(), r = await ask({ cmd: 'runes', slot: s, set, part: x.tries.length, size }); if (performance.now() - t0 > 2500) size = 4; if (!on()) return x; if (r.none || r.base && r.base.err) { x.done = x.none = true; break; } x.all = r.all; x.base = r.base; x.at = r.at; x.instead = r.instead; x.bare = r.bare; x.on = list(r.on); x.tries = x.tries.concat(list(r.tries)); if (x.tries.length >= x.all || !list(r.tries).length) x.done = true; if (tell) tell(); }
      return x;
    }
    // the best first. Of a rune's sizes the best one speaks for all, and the plainer one is named beside it
    function best(s, k) { // k: 0 for damage, 1 for staying alive; left out, what the page is looked at for
      const R = Q.known(), x = R.runes && R.runes[s]; if (!x || x.none || !x.base) return []; const l = x.tries.filter(t => t.f && !t.f.err).map(t => ({ t, s: [t.f.d / x.base.d, Q.alive(t.f) / Q.alive(x.base)] })).map(o => Object.assign(o, { v: k === undefined ? worth(o.s) : o.s[k] })).filter(o => o.v > 1.002).sort((a, b) => b.v - a.v), seen = new Map(), out = [];
      l.forEach(o => { const k = o.t.n.replace(TIER, ''), top = seen.get(k); if (top) { if (o.t.n === k) top.plain = o; } else { seen.set(k, o); out.push(o); } }); return out;
    }
    function put(s, name) { // pressed while something else is being worked out, it waits its turn
      const extra = { items: {} }; return change(async z => {
        const r = await ask({ cmd: 'runes', slot: s, set: setOf(z), put: name }); if (!r || !r.raw) throw Error('rune'); const was = z.items[s] || z.o && !z.bare[s] && z.o.items[s], L = Q.known().lines[s];
        z.items = Object.assign({}, z.items, { [s]: { name: was ? was.name : '', raw: r.raw, unread: list(was && was.unread), rune: name, plain: was ? was.plain : L ? L.base : undefined } }); extra.items[s] = r.raw;
      }, extra);
    }
    let going = '';
    // inside an opened piece: what is in it, and what to put in
    function draw(d, s, redraw) {
      const b = Q.at(), R = Q.known(), x = R.runes && R.runes[s]; if (NONE.test(s) || x && x.none) return; d.appendChild(el('p', 'cx-sub', T.name));
      if (x && x.base) { if (list(x.on).length) { const u = el('ul'); x.on.forEach(o => { const li = el('li'), v = o.without && !o.without.err ? worth([o.without.d / x.base.d, Q.alive(o.without) / Q.alive(x.base)]) : null; li.appendChild(el('span', '', o.n)); li.appendChild(el('span', 'cx-worth', v === null ? '' : Math.abs(v - 1) < 0.0005 ? C.nothingGoes : percent(1, v))); u.appendChild(li); }); d.appendChild(u); } }
      if (!x || !x.done) { const run = async () => { if (going || Q.busy()) return; going = s; redraw(); const on = () => going === s && Q.at() === b && Q.known() === R && !Q.busy(); try { await find(s, on, redraw); } catch (e) { /* what was found so far stays, and the button is offered again */ } going = ''; redraw(); }; const p = el('p', 'cx-foot'); if (going === s) { const y = el('span', 'calc-say', say(T.trying, { n: x ? x.tries.length : 0, all: x && x.base ? x.all : '' }).replace(/ of $/, '')); y.setAttribute('role', 'status'); p.appendChild(y); } else { const go = button(T.all, run, 'btn-text calc-free'); go.dataset.k = 'runes-' + s; p.appendChild(go); } d.appendChild(p); return; }
      const l = best(s).slice(0, TOP); if (!l.length) { d.appendChild(el('p', 'calc-say', Q.lens() === 'a' ? T.nothingA : T.nothing)); return; } const u = el('ul', 'cx-runes');
      l.forEach(o => { const li = el('li'), w = el('div'); w.appendChild(el('b', null, o.t.n)); o.t.l.forEach(t => w.appendChild(el('span', 'cx-gl', t))); const more = [o.t.limit && say(T.limit, { n: o.t.limit }), o.t.bound && T.bound, o.plain && say(T.plainer, { name: o.plain.t.n, v: percent(1, o.plain.v) }), list(o.t.u).length && T.part, o.s[Q.lens() === 'a' ? 0 : 1] < 0.985 && say(Q.lens() === 'a' ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, o.s[Q.lens() === 'a' ? 0 : 1]).slice(1) })].filter(Boolean); if (more.length) w.appendChild(el('span', 'calc-say', more.join(' '))); li.appendChild(w); li.appendChild(el('span', 'cx-v is-gain', percent(1, o.v))); const a = button(T.put, () => put(s, o.t.n), 'btn-text cx-act'); a.setAttribute('aria-label', `${T.put}: ${o.t.n}`); li.appendChild(a); u.appendChild(li); });
      d.appendChild(u); d.appendChild(el('p', 'calc-say', [x.instead ? say(T.instead, { name: x.instead }) : x.bare ? T.bare : T.empty, T.note].join(' ')));
    }
    return { find, best, put, draw, fits: s => !NONE.test(s), stop() { going = ''; } };
  };
})(window);
