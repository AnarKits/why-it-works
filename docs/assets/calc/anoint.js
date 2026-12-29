/*
  anoint.js: the one passive an amulet can give you from anywhere on the tree. Every one is tried at once, the best are counted again exactly, and each says
  which three emotions it takes. On an amulet you wear it goes on the amulet itself. With none worn it is a line of its own, and travels with the build either way.
*/
(function (root) {
  'use strict';
  root.WIW_ANOINT = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, percent, ask, change, setOf, mods, share, worth, alive, list, plain } = Q, T = C.anoint, TOP = 5, LINE = /^((?:\{[^}]*\})*)Allocates (.+?)(?: \(enchant\))?$/m; let turn = 0, going = '', kind = -1, said = '', shown = false;
    const amulet = b => { const raw = Q.gear.rawOf(b, 'Amulet'); return raw && !/Stand-in/.test(raw) ? raw : ''; };
    const now = b => { const raw = amulet(b), m = LINE.exec(raw); if (m) return m[2]; const l = b.lines.find(x => LINE.test(x.text)); return l ? LINE.exec(l.text)[2] : ''; };
    const onto = (raw, name) => { const l = 'Allocates ' + name; return LINE.test(raw) ? raw.replace(LINE, (_, tag) => (name ? tag + l : '')).replace(/\n\n+/g, '\n') : raw.trimEnd() + '\n' + l; }, lines = (b, name) => b.lines.filter(l => !LINE.test(l.text)).concat(name ? { text: 'Allocates ' + name } : []);
    const onAmulet = b => { const raw = amulet(b); return raw && (LINE.test(raw) || !b.lines.some(l => LINE.test(l.text))) ? raw : ''; };
    function put(name) {
      const b = Q.at(), raw = onAmulet(b), on = b.items.Amulet || b.o && b.o.items.Amulet; if (!raw) return change(z => { z.lines = lines(z, name); });
      const next = onto(raw, name); return change(z => { z.items = Object.assign({}, z.items, { Amulet: { name: on ? on.name : '', raw: next, unread: list(on && on.unread) } }); z.bare = Object.assign({}, z.bare); delete z.bare.Amulet; }, { items: { Amulet: next } });
    }
    async function hunt() {
      const b = Q.at(); if (going) { turn++; going = ''; return draw(); } if (!b || !Q.web() || Q.busy()) return; const me = ++turn, key = b.key, set = setOf(b), R = Q.known(), foe = Q.foe(), on = () => me === turn && Q.at() === b && b.key === key && Q.foe() === foe && !Q.busy(); going = key; kind = foe; shown = true;
      try {
        const have = new Set(set.map(plain)), l = Array.from(Q.web().values()).filter(n => n.t === 'Notable' && !n.asc && list(n.r).length && !have.has(n.id) && n.n !== now(b)), got = [];
        for (let i = 0; i < l.length && on(); i += 25) { said = say(T.trying, { n: i, all: l.length }); draw(); const some = l.slice(i, i + 25), r = await ask({ cmd: 'eval', sets: some.map(n => set.concat(n.id)) }); some.forEach((n, k) => { if (r[k] && !r[k].err) got.push({ n, d: r[k].d / b.now.d, a: alive(r[k]) / alive(b.now) }); }); }
        if (!on()) return; const most = k => got.slice().sort((x, y) => y[k] - x[k]).filter(x => x[k] > 1.002).slice(0, TOP + 2).map(x => x.n), top = Array.from(new Set(most('d').concat(most('a')))), raw = onAmulet(b);
        const f = top.length ? list(raw ? await ask({ cmd: 'wear', set, slot: 'Amulet', raws: top.map(n => onto(raw, n.n)) }) : await ask({ cmd: 'trylines', set, tries: top.map(n => lines(b, n.n).map(x => x.text)) })) : []; if (!on()) return;
        R.anoints = Object.assign({}, R.anoints, { [foe]: { n: l.length, l: top.map((n, i) => ({ n, f: f[i] })).filter(x => x.f && !x.f.err) } }); going = ''; draw();
      } catch (e) { if (on()) { going = ''; said = ''; draw(); } }
    }
    function make() {
      const p = $('c-anoint'), out = $('c-anoint-found'), b = Q.at(); p.textContent = out.textContent = ''; out.hidden = true; if (!b || !Q.web()) return; const was = now(b), R = (Q.known().anoints || {})[Q.foe()];
      p.appendChild(el('b', null, T.name)); p.appendChild(el('span', null, was || T.none)); const go = button(going ? T.stop : R ? shown ? T.hide : T.show : T.all, () => { if (R && !going) { shown = !shown; Q.paint('c-anoint', make); } else hunt(); }, 'btn-text calc-free'); go.dataset.k = 'anoint'; p.appendChild(go); if (was) { const x = button(T.off, () => put(''), 'btn-text'); x.setAttribute('aria-label', `${T.off}: ${was}`); p.appendChild(x); }
      if (going) { out.hidden = false; const s = el('p', 'calc-say', said); s.setAttribute('role', 'status'); out.appendChild(s); return; } if (!R || !shown) return; out.hidden = false;
      const l = R.l.map(x => ({ x, s: share(x.f) })).filter(y => worth(y.s) > 1.0005).sort((x, y) => worth(y.s) - worth(x.s)).slice(0, TOP), u = el('ul', 'cx-ascs'); l.forEach(({ x, s }) => {
        const li = el('li'), d = el('div'), other = s[Q.lens() === 'a' ? 0 : 1]; d.appendChild(el('b', null, x.n.n)); list(x.n.sd).forEach(t => d.appendChild(el('p', 'cx-words', t))); d.appendChild(el('p', 'calc-say', say(T.takes, { list: list(x.n.r).map(r => T.of[r] || r).join(', ') }))); if (other < 0.985) d.appendChild(el('p', 'calc-say is-cost', say(Q.lens() === 'a' ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, other).slice(1) }))); li.appendChild(d);
        li.appendChild(el('span', 'cx-v is-gain', percent(1, worth(s)))); const a = button(T.put, () => put(x.n.n), 'btn-text cx-act'); a.setAttribute('aria-label', `${T.put}: ${x.n.n}`); li.appendChild(a); u.appendChild(li);
      });
      if (l.length) out.appendChild(u); out.appendChild(el('p', 'calc-say', say(l.length ? T.best : was ? T.yours : T.nothing, { n: R.n, name: was }) + (l.length && was ? ' ' + say(T.instead, { name: was }) : '')));
    }
    function draw() { const b = Q.at(); if (going && b && (b.key !== going || Q.foe() !== kind)) { going = ''; turn++; } Q.paint('c-anoint', make); }
    return { now, draw, forget() { turn++; going = ''; shown = false; } };
  };
})(window);
