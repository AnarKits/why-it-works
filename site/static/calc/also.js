/*
  also.js: the build's skill slots. The first holds the skill that is counted. The others hold any skill or Spirit gem: which are in, what each is worth, and what
  could go in. The engine has a Spirit gem or a curse really running when it counts it. Anything else only holds its slot. Also the level and quality of the gem itself.
*/
(function (root) {
  'use strict';
  const doc = document;
  root.WIW_ALSO = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, ask, change, setOf, share, worth, list, ASKS } = Q, T = C.also, TOP = 6, SPENT = /Infusion|Charges|Parried/; let open = -1, names = [], every = [];
    // the engine counts the slots: nine, one more for each Unset Ring, two for Augmented Flesh on an amulet. What Gemling Legionnaire adds is the owner's word: Path of Building's 1.0 tree has no line for it
    const GEMLING = 3, MORE = 4, bonus = b => (b.asc === 'Gemling Legionnaire' ? GEMLING : 0), total = b => (b.now.sk || 9) + bonus(b);
    const isOn = (b, o) => o.was !== (b.extra.off.indexOf(o.g) >= 0), used = b => 1 + names.filter(o => isOn(b, o)).length + b.extra.add.length, full = b => used(b) >= total(b);
    // what could be on, what is, and what each does here
    async function find(b, R, set, on) {
      const l = await ask({ cmd: 'runs', list: true, set }); if (!on()) return; every = list(l.all); const own = list(l.own), pool = list(l.pool).filter(x => !own.some(o => o.n === x.n)), mine = b.extra.add.concat(own.filter(o => !o.item).map(o => o.g));
      const r = pool.length ? await ask({ cmd: 'runs', names: pool.map(x => x.n), set }) : { f: [] }; if (!on()) return; const d = mine.length ? await ask({ cmd: 'runs', drop: mine, set }) : { f: [] }; if (!on()) return;
      R.runs = { l: pool.map((x, i) => ({ x, f: list(r.f)[i] })).filter(o => o.f && !o.f.err), links: list(l.links), own: own.filter(o => !o.item).map(o => Object.assign({}, o, { was: !!o.on !== (b.extra.off.indexOf(o.g) >= 0) })), flip: new Map(mine.map((k, i) => [k, list(d.f)[i]])) }; names = R.runs.own;
    }
    const spirit = (b, f) => Math.round((b.now.sp || 0) - (f.sp || 0)), short = (b, f) => f.sp < -0.5 && f.sp < (b.now.sp || 0) - 0.5;
    const cost = (b, o) => (o.x.combo ? say(T.feeds, { s: o.x.combo }) + '.' + (SPENT.test(o.x.combo) ? ' ' + T.ready : '') : o.x.curse ? T.curse : spirit(b, o.f) > 0 ? say(T.takes, { n: num(spirit(b, o.f)) }) : ''), without = (x, o) => (!o ? x : o.g === undefined ? Object.assign({}, x, { add: x.add.filter(n => n !== o.n) }) : Object.assign({}, x, { off: x.off.indexOf(o.g) >= 0 ? x.off.filter(i => i !== o.g) : x.off.concat(o.g) }));
    // puts a gem in: in a free slot, or in place of the one that stands there
    const add = (n, instead) => change(z => { if (z.extra.add.indexOf(n) >= 0 || !instead && full(z)) return; const x = without(z.extra, instead), i = instead && instead.g === undefined ? z.extra.add.indexOf(instead.n) : -1, l = x.add.slice(); l.splice(i < 0 ? l.length : i, 0, n); z.extra = Object.assign({}, x, { add: l }); open = -1; });
    // the level a skill gem can first be cut at. Below it the gem is never advised, and its name says so
    const from = n => (Q.gemFrom || {})[n] || 0;
    const ranked = R => (R.runs ? R.runs.l.map(o => ({ o, s: share(o.f) })).filter(y => worth(y.s) > 1.0005 && from(y.o.x.n) <= (Q.at() || { level: 100 }).level).sort((x, y) => worth(y.s) - worth(x.s)) : []);
    // for the list of what to change next: the best that simply works and that you have the Spirit for
    const top = (b, R, k, n) => ranked(R).filter(y => !ASKS.test(y.o.x.w || '') && y.s[k] > 1.004).slice(0, n || 2).map(({ o }) => ({ kind: 'skill', name: o.x.n, words: [o.x.w], where: o.x.combo ? say(T.feeds, { s: o.x.combo }) : o.x.curse ? T.beside : say(T.besideFor, { n: num(spirit(b, o.f)) }), more: o.x.curse ? T.curse : '', spent: SPENT.test(o.x.combo || ''), later: full(b) ? say(C.lacks, { list: T.slot }) : short(b, o.f) ? say(C.lacks, { list: say(T.spirit, { n: num(-o.f.sp) }) }) : '', act: C.goUse, go: () => add(o.x.n), f: o.f }));
    function gem(into, b) {
      const g0 = Q.gem0(b); if (!g0) return; const g = b.extra.gem || g0, p = el('p', 'cx-lvq');
      const set = part => n => change(z => { const w = Object.assign({}, z.extra.gem || g0, part(Math.round(n))), same = w.level === g0.level && w.quality === g0.quality; z.extra = Object.assign({}, z.extra, { gem: same ? null : w }); });
      p.appendChild(el('span', null, T.level)); p.appendChild(Q.setup.field(g.level, T.levelOf, set(n => ({ level: Math.max(1, Math.min(40, n)) })))); p.appendChild(el('span', null, T.quality)); p.appendChild(Q.setup.field(g.quality, T.qualityOf, set(n => ({ quality: Math.max(0, Math.min(60, n)) }))));
      into.appendChild(p); if (b.extra.gem && b.needs > b.level) into.appendChild(el('p', 'calc-say', say(T.needs, { g: g.level, n: b.needs })));
    }
    function make() {
      const u = $('c-also'), b = Q.at(); u.textContent = ''; if (!b) return; const R = Q.known().runs, on = el('ul', 'cx-as'); gem(u, b);
      const worthOf = k => { const f = R && R.flip.get(k); if (!f || f.err) return ''; return Q.setup.both(f); };
      const info = n => every.find(x => x.n === n), gemOf = n => { const x = info(n), i = el('i', 'gem' + (x ? ' g-' + x.c : '')); i.setAttribute('aria-hidden', 'true'); return i; };
      // what a gem in a slot does for the main one: the state it gives, and whether that is in the figure
      const fed = n => { const l = list(R && R.links).map(k => ({ k, by: list(k.by).find(x => x.n === n) })).filter(x => x.by); return l.find(x => x.k.on && x.k.how !== 'note') || l[0]; };
      const row = (o, is) => { const li = el('li', is && Q.look && Q.look.run(o.n) ? 'is-warn' : ''), t = el('span', is ? '' : 'cx-none'), x = button(is ? T.off : T.on, () => change(z => { if (is || !full(z)) z.extra = without(z.extra, o); }), 'btn-text'); if (is) t.appendChild(gemOf(o.n)); t.appendChild(doc.createTextNode(o.n + ' ')); x.dataset.k = 'beside-' + o.n; x.setAttribute('aria-label', `${x.textContent}: ${o.n}`); t.appendChild(x); li.appendChild(t);
        const k = o.g === undefined ? o.n : o.g, v = worthOf(k), link = is && fed(o.n), live = link && link.k.on && link.k.how !== 'note', held = !live && o.g === undefined && info(o.n) && !info(o.n).s; li.appendChild(el('span', 'cx-worth', !R ? '' : held ? T.held : v ? say(is ? C.without2 : T.with, { a: v }) : C.nothing));
        if (link) t.appendChild(el('span', 'cx-link' + (live ? ' is-live' : ''), `${link.k.s}${link.by.when ? ' ' + link.by.when : ''}. ${link.k.w}.${live && SPENT.test(link.k.s) ? ' ' + T.ready : ''}`)); if (is && info(o.n) && !info(o.n).s && Q.canMain(o.n)) { const m = button(T.main, () => Q.makeMain(o.n), 'btn-text'); m.dataset.k = 'main-' + o.n; m.setAttribute('aria-label', `${T.main}: ${o.n}`); t.insertBefore(m, x.nextSibling); }
        on.appendChild(li); };
      const own = names.map(o => ({ n: o.n, g: o.g, on: isOn(b, o) })), mine = own.filter(o => o.on).concat(b.extra.add.map(n => ({ n }))), n = total(b), over = Math.max(0, mine.length + 1 - n), most = Math.max(n, 9 + MORE + bonus(b));
      if (open > 0 && open < n && open > mine.length) open = mine.length + 1; if (open >= most) open = -1;
      // the slots themselves: a gem in its own colour, an empty one to fill, and the ones something still has to open
      const head = el('p', 'cx-sub', T.name), box = el('div', 'gslots'); head.appendChild(el('span', 'gslots-n', say(T.of, { n: mine.length + 1, all: n }))); u.appendChild(head); box.setAttribute('role', 'group'); box.setAttribute('aria-label', T.name);
      const first = el('span', 'gslot is-main'); first.appendChild(gemOf(b.x.name)); first.title = b.x.name; box.appendChild(first);
      for (let i = 1; i < Math.max(most, mine.length + 1); i++) { const o = mine[i - 1], shut = !o && i >= n, a = button('', () => { open = open === i ? -1 : i; Q.paint('c-also', make); }, 'gslot calc-free' + (o ? i >= n ? ' is-over' : '' : shut ? ' is-shut' : ' is-free')); if (o) { a.appendChild(gemOf(o.n)); a.title = o.n; } else a.appendChild(el('i', 'slot-in')); a.dataset.k = 'slot-' + i; a.setAttribute('aria-expanded', open === i ? 'true' : 'false'); a.setAttribute('aria-label', say(T.slotAt, { n: i + 1, a: o ? o.n : shut ? T.shut : C.empty })); box.appendChild(a); }
      u.appendChild(box); wire(box, mine.map(o => { const x = fed(o.n); return x && (x.k.on && x.k.how !== 'note' ? 2 : 1); })); if (over) u.appendChild(el('p', 'gslots-say is-warn', say(over === 1 ? T.over1 : T.over, { n: over }))); if (open > 0) u.appendChild(pick(b, R, open, mine[open - 1], open >= n && !mine[open - 1]));
      mine.forEach(o => row(o, true)); own.filter(o => !o.on).forEach(o => row(o, false)); if (on.children.length) u.appendChild(on);
    }
    // a line from the main gem to each one that does something for it. Whole when it is in the figure, broken when it is not
    function wire(box, l) {
      if (!l.some(Boolean)) return; const NS = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(NS, 'svg'), at = i => { const e = box.children[i]; return [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight]; }; svg.setAttribute('class', 'gwire'); svg.setAttribute('aria-hidden', 'true'); box.classList.add('is-wired');
      const go = () => { if (!box.isConnected) return; svg.textContent = ''; const [x0, y0] = at(0); l.forEach((v, i) => { if (!v) return; const [x, y] = at(i + 1), p = doc.createElementNS(NS, 'path'), low = Math.max(y0, y) + 11; p.setAttribute('d', `M${x0} ${y0} C${x0} ${low} ${x} ${low} ${x} ${y}`); if (v === 1) p.setAttribute('class', 'is-off'); svg.appendChild(p); }); }; box.appendChild(svg); requestAnimationFrame(go); if (window.ResizeObserver) new ResizeObserver(go).observe(box);
    }
    // what can go in one slot: the ones that help most, and every other gem by name
    function pick(b, R, i, old, shut) {
      const u = el('div', 'slot-pick'); if (shut) { const l = el('ul', 'gslots-more'); T.opens.filter(x => !x[2] || !bonus(b)).forEach(x => { const li = el('li'); li.appendChild(el('b', '', x[0])); li.appendChild(doc.createTextNode(x[1])); l.appendChild(li); }); u.appendChild(l); return u; }
      if (!R) { u.appendChild(el('p', 'calc-say', C.counting)); return u; } const l = ranked({ runs: R }), some = l.slice(0, TOP), ul = el('ul', 'cx-runes');
      some.forEach(({ o, s }) => {
        const li = el('li'), w = el('div'), n = Q.setup.naming('also-' + o.x.n, o.x.n, [o.x.w], () => Q.paint('c-also', make)), other = s[Q.lens() === 'a' ? 0 : 1]; w.appendChild(n.t); if (ASKS.test(o.x.w || '')) w.appendChild(el('span', 'cx-tag', C.asks)); n.words.forEach(x => w.appendChild(x));
        const more = [cost(b, o), short(b, o.f) && T.short, Q.short(o.f), other < 0.985 && say(Q.lens() === 'a' ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, other).slice(1) })].filter(Boolean); if (more.length) w.appendChild(el('span', 'calc-say', more.join(' '))); li.appendChild(w);
        li.appendChild(el('span', 'cx-v is-gain', percent(1, worth(s)))); const a = button(C.use, () => add(o.x.n, old), 'btn-text cx-act'); a.setAttribute('aria-label', `${C.use}: ${o.x.n}`); li.appendChild(a); ul.appendChild(li);
      });
      if (some.length) u.appendChild(ul);
      const have = [b.x.name].concat(names.map(o => o.n), b.extra.add), s = el('select'), part = (label, l) => { const g = el('optgroup'); g.label = label; l.forEach(x => g.appendChild(new Option(from(x.n) > b.level ? say(T.from, { a: x.n, n: from(x.n) }) : x.n, x.n))); s.appendChild(g); }, free = every.filter(x => have.indexOf(x.n) < 0); s.setAttribute('aria-label', T.any); s.dataset.k = 'slot-any'; s.appendChild(new Option(T.any, '-')); part(T.lasting, free.filter(x => x.s)); part(T.pressed, free.filter(x => !x.s)); s.addEventListener('change', () => { if (s.value !== '-') add(s.value, old); }); u.appendChild(s);
      u.appendChild(el('p', 'calc-say', [some.length ? T.note : '', b.mine ? '' : T.check].filter(Boolean).join(' '))); return u;
    }
    return { find, top, short, draw: () => Q.paint('c-also', make), own: g => names.find(o => o.g === g), total, used, forget() { open = -1; names = []; } };
  };
})(window);
