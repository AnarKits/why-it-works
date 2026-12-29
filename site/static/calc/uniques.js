/*
  uniques.js: the calculator's unique items. Type the name of one you found and see what it does for this build, or let every one be tried and see which do most.
  Each is held at its middle rolls against what you wear, and nothing is put on until you say so. What is found belongs to the build as it stands.
*/
(function (root) {
  'use strict';
  root.WIW_UNIQUES = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, ask, setOf, share, worth, alive } = Q, T = C.uq, TOP = 10, box = $('c-uq'), all = $('c-uq-all'), out = $('c-uq-say'); let every = null, turn = 0, open = '', wait = 0, going = false, scanned = '', seenFoe = -1;
    const bare = t => t.toLowerCase().replace(/[^a-z0-9 ]/g, ''), kindOk = x => x.t !== 'Flask' && x.t !== 'Charm';
    const load = () => every || (every = fetch('assets/calc/uniques.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { every = null; throw e; }));
    const mem = () => { const R = Q.known(); return R.uq || (R.uq = { of: new Map(), tops: {} }); };
    // what each does here, remembered for the build as it stands
    async function weigh(b, l, on) { const M = mem(), left = l.filter(x => !M.of.has(x.raw)); for (let i = 0; i < left.length && on(); i += 3) { const some = left.slice(i, i + 3), r = await ask({ cmd: 'weigh', raws: some.map(x => x.raw), set: setOf(b) }); some.forEach((x, k) => M.of.set(x.raw, Object.assign({ raw: x.raw }, Q.list(r.items)[k]))); } }
    const watch = b => { const me = ++turn, key = b.key; return () => me === turn && Q.at() === b && b.key === key && !Q.busy(); };
    const tell = t => { out.textContent = t || ''; out.hidden = !t; };

    // ---------- one by name ----------
    const named = l => { const q = bare(box.value.trim()); return q.length < 2 ? [] : l.filter(x => bare(x.n).includes(q)).sort((x, y) => (bare(y.n).startsWith(q) ? 1 : 0) - (bare(x.n).startsWith(q) ? 1 : 0)).slice(0, 6); };
    async function look() {
      const b = Q.at(); if (!b || Q.busy()) return; const on = watch(b); going = false; let l; try { l = await load(); } catch (e) { return tell(C.failed); } if (!on()) return;
      const hits = named(l); if (!hits.length) { tell(box.value.trim().length > 1 ? T.none : ''); return draw(); } tell(T.weighing);
      try { await weigh(b, hits, on); } catch (e) { if (on()) tell(T.failed); return; } if (!on()) return; tell(''); draw();
    }
    box.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(look, 300); });

    // ---------- all of them ----------
    // a quick look at every one, and then a proper one at whatever came out on top, for damage and for staying alive
    all.addEventListener('click', async () => {
      if (going) { turn++; going = false; tell(''); return draw(); } const b = Q.at(); if (!b || Q.busy()) return; box.value = ''; const foe = Q.foe(), same = watch(b), on = () => same() && Q.foe() === foe; going = true; scanned = b.key; seenFoe = foe; draw(); let l;
      try { l = (await load()).filter(x => kindOk(x) && x.r <= b.level); const got = [];
        for (let i = 0; i < l.length && on(); i += 12) { tell(say(T.trying, { n: i, all: l.length })); const some = l.slice(i, i + 12), r = await ask({ cmd: 'weigh', raws: some.map(x => x.raw), set: setOf(b), quick: true }); Q.list(r.items).forEach((x, k) => { const t = Q.gear.tries(x, b); if (t.length) got.push({ x: some[k], d: Math.max(...t.map(y => y.f.d / b.now.d)), a: Math.max(...t.map(y => alive(y.f) / alive(b.now))) }); }); }
        if (!on()) return; tell(T.last); const most = k => got.slice().sort((x, y) => y[k] - x[k]).filter(x => x[k] > 1.002).slice(0, TOP + 4).map(x => x.x), some = Array.from(new Set(most('d').concat(most('a')))); await weigh(b, some, on); if (!on()) return; mem().tops[foe] = { l: some, n: l.length }; going = false; tell(''); draw();
      } catch (e) { if (on()) { going = false; tell(T.failed); draw(); } }
    });

    // ---------- what came of it ----------
    function row(u, b, x) {
      const r = mem().of.get(x.raw); if (!r) return; const li = el('li', 'cx-gear'), h = el('button', 'cx-gearrow calc-free'), is = open === x.raw, t = Q.gear.tries(r, b), v = t.length ? t[0].v : 0, s = t.length ? share(t[0].f) : null, other = s ? s[Q.lens() === 'a' ? 0 : 1] : 1; h.type = 'button'; h.dataset.k = 'uq-' + x.raw; h.setAttribute('aria-expanded', is ? 'true' : 'false');
      h.appendChild(el('span', 'cx-slot', t.length ? Q.gear.word(t[0].slot) : x.t)); h.appendChild(el('span', 'cx-on is-unique', x.n)); h.appendChild(el('span', 'cx-look', other < 0.985 ? say(Q.lens() === 'a' ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, other).slice(1) }) : '')); h.appendChild(el('b', 'cx-v' + (v > 1.0005 ? ' is-gain' : v && v < 0.9995 ? ' is-cost' : ''), v ? percent(1, v) : T.no)); const m = el('span', 'c-pm'); m.setAttribute('aria-hidden', 'true'); h.appendChild(m); li.appendChild(h);
      h.addEventListener('click', () => { open = is ? '' : x.raw; Q.paint('c-uqs', make); });
      if (is) {
        const d = el('div', 'cx-gearbody cx-uqbody'), w = el('ul'); x.raw.split('\n').slice(3).filter(l => !/^(Radius|Implicits): /.test(l)).forEach(l => { const i = el('li'); i.appendChild(el('span', 'cx-gl', l)); w.appendChild(i); }); d.appendChild(w); Q.gear.piece(d, r, b, true); if (x.v) d.appendChild(el('p', 'calc-say', say(T.many, { n: x.v })));
        const a = el('a', null, T.page); a.href = 'name.html#' + x.s; const p = el('p', 'calc-say'); p.appendChild(a); d.appendChild(p); li.appendChild(d);
      }
      u.appendChild(li);
    }
    let names = null; // the list, once it is here
    function make() {
      const u = $('c-uqs'), b = Q.at(); u.textContent = ''; u.hidden = true; if (!b) return; const M = mem(), top = M.tops[Q.foe()], typed = box.value.trim().length > 1; let l = [], note = '';
      if (typed) { if (!names) return; l = named(names).filter(x => M.of.has(x.raw)); note = l.length ? T.rolls : ''; }
      else if (top) { const k = x => { const t = Q.gear.tries(M.of.get(x.raw), b); return t.length ? t[0].v : 0; }; l = top.l.filter(x => k(x) > 1.002).sort((x, y) => k(y) - k(x)).slice(0, TOP); note = l.length ? say(T.of, { n: num(top.n), lv: b.level }) + ' ' + T.rolls : say(T.nothing, { n: num(top.n), lv: b.level }); }
      l.forEach(x => row(u, b, x)); if (note) u.appendChild(el('li', 'cx-held-foot calc-say', note)); u.hidden = !u.children.length;
    }
    function draw() { const b = Q.at(); if (!b) return; if (going && (b.key !== scanned || Q.foe() !== seenFoe)) { going = false; turn++; tell(''); } all.textContent = going ? T.stop : T.all; if (!going && !Q.busy() && box.value.trim().length > 1 && every) { every.then(l => { names = l; if (named(l).some(x => !mem().of.has(x.raw))) { clearTimeout(wait); wait = setTimeout(look, 50); } Q.paint('c-uqs', make); }, () => {}); } else Q.paint('c-uqs', make); }
    // the page of a unique item sends you here with it in hand
    async function seek(slug) { let l; try { l = await load(); } catch (e) { return; } const x = l.find(y => y.s === slug); if (!x || !Q.at()) return; box.value = x.n; open = x.raw; Q.unfold('c-gear'); await look(); Q.state(T.seek); $('c-gear').scrollIntoView({ block: 'start' }); }
    return { seek, load, draw, forget() { open = ''; turn++; going = false; tell(''); } };
  };
})(window);
