/*
  also.js: the skills you keep running beside the one that is counted: a Spirit gem, or a curse. Which of them are on, what each is worth, and what
  could run beside them. The engine has each one really running when it counts it. Also the level and quality of the gem itself.
*/
(function (root) {
  'use strict';
  root.WIW_ALSO = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, ask, change, setOf, share, worth, list, ASKS } = Q, T = C.also, TOP = 6; let shown = false, names = [];
    // what could be on, what is, and what each does here
    async function find(b, R, set, on) {
      const l = await ask({ cmd: 'runs', list: true, set }); if (!on()) return; const own = list(l.own), pool = list(l.pool).filter(x => !own.some(o => o.n === x.n)), mine = b.extra.add.concat(own.filter(o => !o.item).map(o => o.g));
      const r = pool.length ? await ask({ cmd: 'runs', names: pool.map(x => x.n), set }) : { f: [] }; if (!on()) return; const d = mine.length ? await ask({ cmd: 'runs', drop: mine, set }) : { f: [] }; if (!on()) return;
      R.runs = { l: pool.map((x, i) => ({ x, f: list(r.f)[i] })).filter(o => o.f && !o.f.err), own: own.filter(o => !o.item).map(o => Object.assign({}, o, { was: !!o.on !== (b.extra.off.indexOf(o.g) >= 0) })), flip: new Map(mine.map((k, i) => [k, list(d.f)[i]])) }; names = R.runs.own;
    }
    const spirit = (b, f) => Math.round((b.now.sp || 0) - (f.sp || 0)), short = (b, f) => f.sp < -0.5 && f.sp < (b.now.sp || 0) - 0.5;
    const cost = (b, o) => (o.x.curse ? T.curse : spirit(b, o.f) > 0 ? say(T.takes, { n: num(spirit(b, o.f)) }) : ''), add = n => change(z => { if (z.extra.add.indexOf(n) < 0) z.extra = Object.assign({}, z.extra, { add: z.extra.add.concat(n) }); });
    const ranked = R => (R.runs ? R.runs.l.map(o => ({ o, s: share(o.f) })).filter(y => worth(y.s) > 1.0005).sort((x, y) => worth(y.s) - worth(x.s)) : []);
    // for the list of what to change next: the best that simply works and that you have the Spirit for
    const top = (b, R, k, n) => ranked(R).filter(y => !ASKS.test(y.o.x.w || '') && y.s[k] > 1.004).slice(0, n || 2).map(({ o }) => ({ kind: 'skill', name: o.x.n, words: [o.x.w], where: o.x.curse ? T.beside : say(T.besideFor, { n: num(spirit(b, o.f)) }), more: o.x.curse ? T.curse : '', later: short(b, o.f) ? say(C.lacks, { list: say(T.spirit, { n: num(-o.f.sp) }) }) : '', act: C.goUse, go: () => add(o.x.n), f: o.f }));
    function gem(into, b) {
      const g0 = Q.gem0(b); if (!g0) return; const g = b.extra.gem || g0, p = el('p', 'cx-lvq');
      const set = part => n => change(z => { const w = Object.assign({}, z.extra.gem || g0, part(Math.round(n))), same = w.level === g0.level && w.quality === g0.quality; z.extra = Object.assign({}, z.extra, { gem: same ? null : w }); });
      p.appendChild(el('span', null, T.level)); p.appendChild(Q.setup.field(g.level, T.levelOf, set(n => ({ level: Math.max(1, Math.min(40, n)) })))); p.appendChild(el('span', null, T.quality)); p.appendChild(Q.setup.field(g.quality, T.qualityOf, set(n => ({ quality: Math.max(0, Math.min(60, n)) }))));
      into.appendChild(p); if (b.extra.gem && b.needs > b.level) into.appendChild(el('p', 'calc-say', say(T.needs, { g: g.level, n: b.needs })));
    }
    // those left over: some of them help the other way, and that is said
    function rest(R, l) { const o = R.l.filter(x => !l.some(y => y.o === x) && share(x.f)[Q.lens() === 'a' ? 0 : 1] > 1.005).length, n = R.l.length - l.length - o; return [o && say(Q.lens() === 'a' ? T.otherD : T.otherA, { n: o }), n && say(T.rest, { n })].filter(Boolean).join(' '); }
    function make() {
      const u = $('c-also'), b = Q.at(); u.textContent = ''; if (!b) return; const R = Q.known().runs, on = el('ul', 'cx-as'); gem(u, b);
      const worthOf = k => { const f = R && R.flip.get(k); if (!f || f.err) return ''; return Q.setup.both(f); };
      const row = (name, k, is, off) => { const li = el('li', is && Q.look && Q.look.run(name) ? 'is-warn' : ''), t = el('span', is ? '' : 'cx-none', name + ' '), x = button(off, () => k(), 'btn-text'); x.dataset.k = 'beside-' + name; x.setAttribute('aria-label', `${off}: ${name}`); t.appendChild(x); li.appendChild(t); return li; };
      const put = (li, v, is) => { li.appendChild(el('span', 'cx-worth', !R ? '' : v ? say(is ? C.without2 : T.with, { a: v }) : C.nothing)); on.appendChild(li); };
      (R ? R.own : names).map(o => Object.assign({}, o, { on: o.was !== (b.extra.off.indexOf(o.g) >= 0) })).forEach(o => put(row(o.n, () => change(z => { const l = z.extra.off, has = l.indexOf(o.g) >= 0; z.extra = Object.assign({}, z.extra, { off: has ? l.filter(i => i !== o.g) : l.concat(o.g) }); }), o.on, o.on ? T.off : T.on), worthOf(o.g), o.on));
      b.extra.add.forEach(n => put(row(n, () => change(z => { z.extra = Object.assign({}, z.extra, { add: z.extra.add.filter(x => x !== n) }); }), true, T.off), worthOf(n), true));
      const head = el('p', 'cx-sub', T.name); u.appendChild(head); if (on.children.length) u.appendChild(on); const p = el('p', 'cx-foot'), go = button(shown ? T.hide : T.all, () => { shown = !shown; Q.paint('c-also', make); }, 'btn-text calc-free'); go.dataset.k = 'also'; go.setAttribute('aria-expanded', shown ? 'true' : 'false'); p.appendChild(go); u.appendChild(p); if (!shown) return;
      if (!R) { u.appendChild(el('p', 'calc-say', C.counting)); return; } const l = ranked({ runs: R }), some = l.slice(0, TOP), ul = el('ul', 'cx-runes');
      some.forEach(({ o, s }) => {
        const li = el('li'), w = el('div'), n = Q.setup.naming('also-' + o.x.n, o.x.n, [o.x.w], () => Q.paint('c-also', make)), other = s[Q.lens() === 'a' ? 0 : 1]; w.appendChild(n.t); if (ASKS.test(o.x.w || '')) w.appendChild(el('span', 'cx-tag', C.asks)); n.words.forEach(x => w.appendChild(x));
        const more = [cost(b, o), short(b, o.f) && T.short, Q.short(o.f), other < 0.985 && say(Q.lens() === 'a' ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, other).slice(1) })].filter(Boolean); if (more.length) w.appendChild(el('span', 'calc-say', more.join(' '))); li.appendChild(w);
        li.appendChild(el('span', 'cx-v is-gain', percent(1, worth(s)))); const a = button(C.use, () => add(o.x.n), 'btn-text cx-act'); a.setAttribute('aria-label', `${C.use}: ${o.x.n}`); li.appendChild(a); ul.appendChild(li);
      });
      if (some.length) u.appendChild(ul); u.appendChild(el('p', 'calc-say', [some.length ? T.note : T.nothing, rest(R, l), b.mine ? '' : T.check].filter(Boolean).join(' ')));
    }
    return { find, top, short, draw: () => Q.paint('c-also', make), own: g => names.find(o => o.g === g), forget() { shown = false; names = []; } };
  };
})(window);
