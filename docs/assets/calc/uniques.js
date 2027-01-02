/*
  uniques.js: the calculator's unique items. Type the name of one you found and see what it does for this build, or have every one tried and see the few worth changing for.
  Each is held at its middle rolls. A unique is not set against the plain piece we assume: it has to beat a good rare there, it may not cost much of the other side (damage, or
  staying alive), and the second and third are picked with the first ones on. Pieces that only work together are looked for as a set first (sets.js), of as many as it takes. Nothing is put on until you say so.
*/
(function (root) {
  'use strict';
  root.WIW_UNIQUES = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, ask, setOf, share, worth, list } = Q, T = C.uq, box = $('c-uq'), all = $('c-uq-all'), out = $('c-uq-say'); let every = null, turn = 0, open = '', wait = 0, going = false, scanned = '', seenAim = '';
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
    // ours: what a pick has to add over a good rare, the most the picks together may cost of the other side, how many are shown, and how many get the closer look
    const LEAST = 1.03, KEEP = 0.85, PICKS = 3, CLOSE = 8, LINES = 2, ACT2 = 16, side = () => (Q.lens() === 'a' ? 1 : 0);
    const plain = raw => !raw.trim() || /Stand-in|^Plain /m.test(raw) || /^Rarity: NORMAL/.test(raw.trim()), over = (f, r) => { const a = share(f), b = share(r), k = side(); return [a[k] / b[k], a[1 - k] / b[1 - k]]; };
    const fine = v => v[0] > LEAST && v[1] >= KEEP, score = v => Math.log(v[0]) + 0.7 * Math.log(Math.max(0.01, v[1])), works = f => f && !f.err && f.d > 0;
    // a good rare for a slot where we only assume a plain piece: that piece, Life and Resistances and all, with the two lines on it that do most. What you really wear stands for itself
    // before the second act a weapon that has two lines already gets no more: nobody that low holds one with five good lines, and early uniques only ever lost to it
    const early = b => b.level < ACT2, room = (b, p) => LINES - (early(b) ? Math.min(LINES, p.raw.split('\n').slice(4).filter(t => !/ to maximum Life$|Elemental Resistances$/.test(t)).length) : 0);
    // none: an empty slot no rare is known for, and the row says so
    async function rare(b, s, on) {
      const M = mem(), k = Q.aim() + s, raw = Q.gear.rawOf(b, s), set = setOf(b); M.rare = M.rare || {}; if (M.rare[k]) return M.rare[k]; if (!plain(raw)) return (M.rare[k] = { raw, f: b.now });
      M.found = M.found || await ask({ cmd: 'lines' }); const p = M.found[s], L = Q.known().lines[s]; if (!p) return (M.rare[k] = { raw, f: b.now, none: !raw.trim() }); let got = [];
      if (L && L.done) got = list(L.got).map(x => ({ t: x.text, v: over(x.f, x.b) }));
      else { const has = new Set(p.raw.split('\n').map(Q.gear.shape)), l = list(p.lines).filter(x => !x.text.every(t => has.has(Q.gear.shape(t)))); for (let i = 0; i < l.length && on(); i += 20) { const some = l.slice(i, i + 20), r = list(await ask({ cmd: 'wear', set, slot: s, raws: [p.raw].concat(some.map(x => p.raw + '\n' + x.text.join('\n'))) })); some.forEach((x, n) => { if (works(r[n + 1]) && works(r[0])) got.push({ t: x.text.join('. '), v: over(r[n + 1], r[0]) }); }); } }
      if (!on()) return null; const best = got.filter(x => x.v[0] > 1.003).sort((x, y) => y.v[0] - x.v[0]).slice(0, room(b, p)); if (!best.length) return (M.rare[k] = { raw, f: b.now });
      const made = p.raw + '\n' + best.map(x => x.t.split('. ').join('\n')).join('\n'), f = list(await ask({ cmd: 'wear', set, slot: s, raws: [made] }))[0]; return (M.rare[k] = works(f) ? { raw: made, f } : { raw, f: b.now });
    }
    // walking speed is in neither figure: it helps you leave burning ground and does nothing against a hit that lands. So the piece that makes you fastest is named by itself, held against good rare boots, which have a line of it too, and only where it costs little of both figures
    const FASTER = 1.1, SPEED = /^(\d+)% increased Movement Speed$/, LOWEST = '10% increased Movement Speed'; // the least any boots roll, from level 1 on
    async function fastest(b, rated, base, on) {
      const M = mem(), s = 'Boots', own = Q.gear.rawOf(b, s), line = list(((M.found || {})[s] || {}).lines).map(x => x.text.join('\n')).find(t => SPEED.test(t)) || LOWEST; if (!rated.length) return null; let boots = b.now.walk;
      if (plain(own)) { const at = (base[s] && base[s].raw || '').trim(), raw = at && !/^Rarity: NORMAL/.test(at) ? at : `Rarity: RARE\nPlain Boots\n${at.split('\n')[1] || 'Rough Greaves'}\nImplicits: 0`, f = list(await ask({ cmd: 'wear', set: setOf(b), slot: s, raws: [raw + '\n' + line] }))[0]; if (!on() || !f || !(f.walk > 0)) return null; boots = f.walk; }
      const l = rated.filter(c => c.slot === s && c.f.walk > 0 && c.v[0] >= KEEP && c.v[1] >= KEEP && c.f.walk / boots >= FASTER).sort((x, y) => y.f.walk - x.f.walk || score(y.v) - score(x.v)); return l.length ? Object.assign({}, l[0], { walk: l[0].f.walk / boots, yours: !plain(own) }) : null;
    }
    const sets = async (b, l) => list((await ask({ cmd: 'together', set: setOf(b), supports: b.gems.filter(Boolean), sets: l })).f);
    // what of it does the work: the line it loses most without, and the piece of yours it does far less without
    async function reason(b, x, world, r, v, others) {
      const l = x.x.raw.split('\n'), at = l.findIndex(t => /^Implicits: /.test(t)), from = at + 1 + +(l[at] || ': 0').split(': ')[1], own = l.map((t, i) => i).filter(i => i >= from && !/^Radius: /.test(l[i])), on2 = raw => Object.assign({}, world, { [x.slot]: raw });
      const f = await sets(b, [on2(x.x.raw)].concat(own.map(i => on2(l.filter((_, n) => n !== i).join('\n'))))), k = side(), whole = f[0], lost = own.map((i, n) => ({ t: l[i], v: works(f[n + 1]) ? share(whole)[k] / share(f[n + 1])[k] : f[n + 1] && !f[n + 1].err ? Infinity : 1 })).sort((p, q) => q.v - p.v)[0], out = { why: lost && lost.v > 1.02 ? lost.t : '', most: !!lost && Math.log(lost.v) >= Math.log(v[0]) / 2, needs: '' };
      if (others.length) { const g = await sets(b, others.flatMap(o => [Object.assign(on2(x.x.raw), { [o.slot]: '' }), Object.assign(on2(r.raw), { [o.slot]: '' })])); let low = 0.5; others.forEach((o, i) => { const [a, c] = [g[2 * i], g[2 * i + 1]]; if (!works(a) || !works(c)) return; const still = Math.log(over(a, c)[0]) / Math.log(v[0]); if (still < low) { low = still; out.needs = o.name; } }); }
      return out;
    }
    all.addEventListener('click', async () => {
      if (going) { turn++; going = false; tell(''); return draw(); } const b = Q.at(); if (!b || Q.busy()) return; box.value = ''; const aim = Q.aim(), same = watch(b), me = turn, on = () => same() && Q.aim() === aim; going = true; scanned = b.key; seenAim = aim; draw();
      try {
        const M = mem(), l = (await load()).filter(x => kindOk(x) && x.r <= b.level), worn = x => Object.keys(b.own).concat(Object.keys(b.items)).some(s => Q.gear.rawOf(b, s).split('\n')[1] === x.n), todo = l.filter(x => !worn(x)); M.scan = M.scan || [];
        for (let i = M.scan.length; i < todo.length && on(); i += 12) { tell(say(T.trying, { n: i, all: todo.length })); const some = todo.slice(i, i + 12), r = await ask({ cmd: 'weigh', raws: some.map(x => x.raw), set: setOf(b), quick: true }); if (!on()) return; Q.list(r.items).forEach((x, k) => M.scan.push({ x: some[k], t: Q.gear.tries(x, b).map(t => ({ slot: t.slot, f: t.f })) })); }
        if (!on()) return; const slots = Array.from(new Set(M.scan.flatMap(c => c.t.map(t => t.slot)))), base = {}; for (const [n, s] of slots.entries()) { tell(say(T.rares, { n: n + 1, all: slots.length })); base[s] = await rare(b, s, on); if (!on()) return; }
        tell(T.last); const rated = M.scan.flatMap(c => c.t.map(t => ({ x: c.x, slot: t.slot, f: t.f, v: over(t.f, base[t.slot].f) }))), dear = new Set(rated.filter(c => c.v[0] > LEAST && c.v[1] < KEEP).map(c => c.x.n)), seen = new Set(), close = rated.filter(c => fine(c.v)).sort((p, q) => score(q.v) - score(p.v)).filter(c => seen.has(c.x.n) || seen.size < CLOSE && seen.add(c.x.n)); // a ring is tried on either hand
        const nameOf = new Map(l.map(x => [x.n, x])), set = await root.WIW_SETS.find({ cands: rated.filter(c => c.v.every(isFinite)), close, rare: s => base[s].raw, links: n => (nameOf.get(n) || {}).w || [], weigh: async worlds => { const r = list((await ask({ cmd: 'weigh', set: setOf(b), worlds, supports: b.gems.filter(Boolean) })).worlds); return worlds.map((o, n) => ({ base: r[n].base, items: o.raws.map((_, k) => list((list(r[n].items)[k] || {}).tries)) })); }, together: w => sets(b, w), over, works, score, LEAST, KEEP, on, tell: (n, all) => tell(say(T.sets, { n: n + 1, all })) });
        if (!on()) return; tell(T.last); const mine = Array.from(new Set(Object.keys(b.own).concat(Object.keys(b.items)))).map(s => ({ slot: s, raw: Q.gear.rawOf(b, s) })).filter(o => /^Rarity: UNIQUE/m.test(o.raw)).map(o => ({ slot: o.slot, name: o.raw.split('\n')[1] }));
        let world = {}, cost = 1, left = close, total = 0; const picks = [];
        while (picks.length < PICKS && left.length && on()) {
          const at = Array.from(new Set(left.map(c => c.slot))), f = await sets(b, at.map(s => Object.assign({}, world, { [s]: base[s].raw })).concat(left.map(c => Object.assign({}, world, { [c.slot]: c.x.raw })))); if (!on()) return;
          const tried = left.map((c, i) => { const g = f[at.length + i], r = f[at.indexOf(c.slot)]; return works(g) && works(r) ? Object.assign({}, c, { v: over(g, r), f: g }) : null; }).filter(c => c && fine(c.v) && score(c.v) > 0 && c.v[1] * cost >= KEEP).sort((p, q) => score(q.v) - score(p.v)), c = tried[0]; if (!c) break; total += score(c.v);
          c.none = !!base[c.slot].none; Object.assign(c, await reason(b, c, world, base[c.slot], c.v, mine.filter(o => o.slot !== c.slot && !(o.slot in world)).concat(picks.map(o => ({ slot: o.slot, name: o.x.n }))))); if (!on()) return; picks.push(c); world = Object.assign({}, world, { [c.slot]: c.x.raw }); cost *= Math.min(1, c.v[1]); left = tried.slice(1).filter(o => o.slot !== c.slot && o.x.n !== c.x.n);
        }
        if (!on()) return; if (set) { const w = Object.assign({}, ...set.p.map(c => ({ [c.slot]: c.x.raw }))); set.first = score(set.v) > total; for (const c of set.p) { c.left = set.v[0] / c.v[0]; c.many = set.p.length > 2; c.none = !!base[c.slot].none; Object.assign(c, await reason(b, c, w, base[c.slot], c.v, [])); if (!on()) return; } }
        const quick = await fastest(b, rated, base, on); if (!on()) return; const fast = quick && !picks.concat(set ? set.p : []).some(c => c.x.n === quick.x.n) ? quick : null; await weigh(b, picks.concat(set ? set.p : [], fast || []).map(c => c.x), on); if (!on()) return; M.tops[aim] = { l: picks, set, fast, n: todo.length, dear: dear.size }; going = false; tell(''); draw();
      } catch (e) { if (on()) { going = false; tell(T.failed); draw(); } } finally { if (going && me === turn) { going = false; tell(''); draw(); } } // something else took the engine: the button is free again, and what was tried is kept
    });

    // ---------- what came of it ----------
    function row(u, b, x, c) { // c: one that was picked, and why. Otherwise one that was asked for by name
      const r = mem().of.get(x.raw); if (!r) return; const li = el('li', 'cx-gear'), h = el('button', 'cx-gearrow calc-free'), id = (c && c.leans ? 'set-' : c && c.walk ? 'fast-' : '') + x.raw, is = open === id, t = Q.gear.tries(r, b), v = c ? c.v[0] : t.length ? t[0].v : 0, s = t.length ? share(t[0].f) : null, other = c ? c.v[1] : s ? s[Q.lens() === 'a' ? 0 : 1] : 1, costs = costOf(other); h.type = 'button'; h.dataset.k = 'uq-' + id; h.setAttribute('aria-expanded', is ? 'true' : 'false');
      h.appendChild(el('span', 'cx-slot', c ? Q.gear.word(c.slot) : t.length ? Q.gear.word(t[0].slot) : x.t)); h.appendChild(el('span', 'cx-on is-unique', x.n)); h.appendChild(el('span', 'cx-look', [c && c.walk && say(c.yours ? T.fastYours : T.fast, { a: percent(1, c.walk).slice(1), b: percent(1, 1 / c.walk).slice(1) }), c && c.none && T.empty, c && c.why && say(c.most ? T.why : T.best, { line: c.why }), c && c.needs && say(T.needs, { name: c.needs }), c && c.many && say(T.leans, { names: both(c.leans) }), c && c.leans && say(T.left, { left: percent(1, c.left) }), c && c.walk && v < 0.985 && say(Q.lens() === 'a' ? Q.named(C.costsAlive) : C.costsDamage, { a: percent(1, v).slice(1) }), costs].filter(Boolean).join(' '))); h.appendChild(el('b', 'cx-v' + (v > 1.0005 ? ' is-gain' : v && v < 0.9995 ? ' is-cost' : ''), c && (c.leans || c.walk) ? '' : v ? percent(1, v) : T.no)); const m = el('span', 'c-pm'); m.setAttribute('aria-hidden', 'true'); h.appendChild(m); li.appendChild(h);
      h.addEventListener('click', () => { open = is ? '' : id; Q.paint('c-uqs', make); });
      if (is) {
        const d = el('div', 'cx-gearbody cx-uqbody'), w = el('ul'); x.raw.split('\n').slice(3).filter(l => !/^(Radius|Implicits): /.test(l)).forEach(l => { const i = el('li'); i.appendChild(el('span', 'cx-gl', l)); w.appendChild(i); }); d.appendChild(w); Q.gear.piece(d, r, b, true); if (x.v) d.appendChild(el('p', 'calc-say', say(T.many, { n: x.v })));
        const a = el('a', null, T.page); a.href = 'name.html#' + x.s; const p = el('p', 'calc-say'); p.appendChild(a); d.appendChild(p); li.appendChild(d);
      }
      u.appendChild(li);
    }
    const costOf = v => (v < 0.985 ? say(Q.lens() === 'a' ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, v).slice(1) }) : '');
    const both = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + T.and + l[l.length - 1]);
    let names = null; // the list, once it is here
    function make() {
      const u = $('c-uqs'), b = Q.at(); u.textContent = ''; u.hidden = true; if (!b) return; const M = mem(), top = M.tops[Q.aim()], typed = box.value.trim().length > 1; let l = [], note = '';
      if (typed) { if (!names) return; l = named(names).filter(x => M.of.has(x.raw)); note = l.length ? T.rolls : ''; }
      else if (top) {
        // a set, and the best on their own: both are shown, the better first
        const s = top.set, n = s ? s.p.length : 0, head = t => u.appendChild(el('li', 'cx-held-foot cx-uqset', t)), ofSet = () => { head([say(s.first || !top.l.length ? T.set : T.orSet, { n, what: T.what[Q.lens() === 'a' ? 1 : 0], all: percent(1, s.v[0]), apart: percent(1, s.apart) }), costOf(s.v[1])].filter(Boolean).join(' ')); s.p.forEach(c => row(u, b, c.x, c)); };
        if (s && s.first) { ofSet(); if (top.l.length) head(T.alone); } top.l.forEach(c => row(u, b, c.x, c)); if (s && !s.first) ofSet(); if (top.fast) { if (top.l.length || s) head(T.faster); row(u, b, top.fast.x, top.fast); }
        note = [top.l.length || s || top.fast ? say(early(b) ? T.ofEarly : T.of, { n: num(top.n), lv: b.level }) : say(T.nothing, { n: num(top.n), lv: b.level }), s && !b.mine && n > PICKS && say(T.room, { n }), top.l.length > 1 && !(s && s.first) && T.order, top.dear && say(Q.lens() === 'a' ? T.dearA : T.dear, { n: num(top.dear) })].filter(Boolean).join(' '); }
      l.forEach(x => row(u, b, x)); if (note) u.appendChild(el('li', 'cx-held-foot calc-say', note)); u.hidden = !u.children.length;
    }
    function draw() { const b = Q.at(); if (!b) return; if (going && (b.key !== scanned || Q.aim() !== seenAim)) { going = false; turn++; tell(''); } all.textContent = going ? T.stop : T.all; if (!going && !Q.busy() && box.value.trim().length > 1 && every) { every.then(l => { names = l; if (named(l).some(x => !mem().of.has(x.raw))) { clearTimeout(wait); wait = setTimeout(look, 50); } Q.paint('c-uqs', make); }, () => {}); } else Q.paint('c-uqs', make); }
    // the page of a unique item sends you here with it in hand
    async function seek(slug) { let l; try { l = await load(); } catch (e) { return; } const x = l.find(y => y.s === slug); if (!x || !Q.at()) return; box.value = x.n; open = x.raw; Q.unfold('c-gear'); await look(); Q.state(T.seek); $('c-gear').scrollIntoView({ block: 'start' }); }
    return { seek, load, draw, forget() { open = ''; turn++; going = false; tell(''); } };
  };
})(window);
