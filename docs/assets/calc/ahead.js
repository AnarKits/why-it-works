/*
  ahead.js: what to change next. While you look at the page, the engine tries what could be changed, one small batch after another: gems, passives near yours,
  a line on each piece, your ascendancy, a better tree. Anything you press stops it at the end of its batch, and it goes on from there afterwards.
  What it finds belongs to the build exactly as it stands (calc.js, known), so that undoing a change shows it again at once.
*/
(function (root) {
  'use strict';
  root.WIW_AHEAD = function (Q) { // Q: what calc.js lends
    const { $, el, button, mark, say, C, num, percent, ask, change, setOf, mods, plain, alive, share, worth, list, slotName, takeOn, pointsAt, ASC, SLOTS, ASKS, JEWEL } = Q;
    let turn = 0, still = '', running = false, held = false, seen2 = 0;

    // every step asks a little, keeps the answer (unless something else is being worked out by then: that one asks for it again), and looks whether it is still wanted. Each can be stopped and taken up again
    function steps(b, R, on) {
      const set = setOf(b), rel = f => [f.d / b.now.d, Q.truly(f) / Q.truly(b.now)].concat(list(f.mh).map((v, i) => v / Math.max(1, b.now.mh[i]))), S = Q.setup;
      const swaps = async i => {
        const all = S.free(b, i), got = R.swaps[i] = R.swaps[i] || []; while (got.length < all.length && on()) { const some = all.slice(got.length, got.length + 24), q = { cmd: 'gems', names: some.map(g => g[0]), set }, at = S.place(b, i); if (at) q.at = at; const r = await ask(q); if (!on()) return; some.forEach((g, k) => got.push({ g, f: r.f[k] })); Q.setup.gems(); }
        if (got.length >= all.length) R.done['swap' + i] = true;
      };
      return [
        ['sum', async () => { R.about = await ask({ cmd: 'about', set }); if (on()) { R.why = await ask({ cmd: 'why', set }); } if (on()) { R.foe = await ask({ cmd: 'foe', set, resist: Q.RESIST }); } }],
        ['assumed', async () => { R.assume = await ask({ cmd: 'assume', set }); if (on() && b.lines.length) R.lines2 = list(await ask({ cmd: 'trylines', set, tries: b.lines.map((_, i) => mods(b).filter((__, k) => k !== i)) })); }],
        ['gems', async () => { for (let i = 0; i < SLOTS && on(); i++) if (b.gems[i] && !R.drop.has(i)) { const r = await ask({ cmd: 'gems', at: S.place(b, i), names: [''], set }); R.drop.set(i, r.f[0]); } }],
        ['every', async () => { await Q.every.find(b, R, set, on); }],
        ['order', async () => { if (!Q.web() || !Q.todo.wanted()) return false; const r = await Q.todo.find(b, on); if (on()) { R.order = r; Q.todo.draw(); } }],
        ['runs', async () => { await Q.also.find(b, R, set, on); if (on()) Q.also.draw(); }],
        ['waits', async () => { const r = await ask({ cmd: 'waits', set }); if (on()) R.waits = list(r.l); }],
        ['wanted', async () => { const i = S.open(); if (i >= 0 && !R.done['swap' + i]) await swaps(i); }],
        ['weakest', async () => {
          // the socket to change: an empty one, or the gem that does least
          const i = weakest(b, R); if (i >= 0) await swaps(i);
        }],
        ['res', async () => { const m = b.now.miss || {}, usual = b.mine && !b.plan ? {} : (b.zeroNow || {}).miss || {}, short = ['Fire', 'Cold', 'Lightning'].filter(k => m[k] >= 1 && m[k] - (usual[k] || 0) >= (usual[k] ? 10 : 1)); /* what plain gear lacks at this level is nobody's fault */ if (!short.length) return; const r = list(await ask({ cmd: 'trylines', set, tries: [mods(b).concat(short.map(k => `+${Math.ceil(m[k])}% to ${k} Resistance`))] })); if (r[0] && !r[0].err) R.res = { short, f: r[0] }; }],
        ['mine', async () => { if (!Q.web()) return false; R.drop2 = R.drop2 || new Map(); const l = set.filter(i => !R.drop2.has(plain(i))); for (let i = 0; i < l.length && on(); i += 24) { const some = l.slice(i, i + 24), r = await ask({ cmd: 'near', set, drop: some }); some.forEach((k, j) => R.drop2.set(plain(k), r.drop[j])); if (on()) Q.picture.tones(); } }],
        ['bare', async () => { const l = Q.gear.worn(b), r = l.length ? list(await ask({ cmd: 'bare', set, slots: l })) : []; if (on()) { R.bare = {}; l.forEach((s, i) => { R.bare[s] = r[i]; }); Q.gear.draw(); } }],
        ['near', async () => { if (!Q.web()) return false; const l = Q.picture.nearby().filter(n => !R.near.has(n.id)); for (let i = 0; i < l.length && on(); i += 20) { const some = l.slice(i, i + 20), roads = some.map(n => Q.picture.road(n.id)), r = await ask({ cmd: 'eval', through: set, sets: roads.map(x => set.concat(x)) }); some.forEach((n, j) => R.near.set(n.id, { f: r[j], ids: roads[j] }));
          // where the way there does something, what the passive itself adds is the rest
          const by = R.roads = R.roads || new Map(); some.forEach((n, j) => by.set(roads[j].join(), r[j])); const far = some.map((n, j) => ({ x: R.near.get(n.id), k: roads[j].slice(0, -1) })).filter(o => o.k.length && !o.x.f.err && rel(o.x.f).some(v => v > 1.002)), ask2 = Array.from(new Set(far.map(o => o.k.join()).filter(k => !by.has(k)))), r2 = ask2.length ? await ask({ cmd: 'eval', sets: ask2.map(k => set.concat(far.find(o => o.k.join() === k).k)) }) : []; ask2.forEach((k, j) => by.set(k, r2[j])); far.forEach(o => { o.x.way = by.get(o.k.join()); }); if (on()) Q.picture.tones(); } }],
        ['path', async () => { if (!Q.web()) return false; await Q.path.find(b, R, set, on); if (on()) { Q.picture.tones(); Q.path.draw(); } const P = R.path, id = P && !P.turn && !P.soft && P.stops[0]; if (id && on()) { const ids = Q.picture.road(id), r = await ask({ cmd: 'eval', sets: [set.concat(ids)] }); if (on() && !r[0].err) { R.next = { id, ids, f: r[0] }; if (seen2 !== b.load) { seen2 = b.load; Q.picture.reach(ids); } } } }],
        ['jewel', async () => { if (!Q.web()) return false; await Q.jewels.find(b, R, set, on); }],
        ['look', async () => { await Q.look.measure(b, R, set, on); }],
        ['weaker', async () => { if (!Q.look.strict()) return false; for (let i = 0; i < SLOTS && on(); i++) if (b.gems[i] && !R.done['swap' + i]) { await swaps(i); if (on()) Q.look.draw(); } }],
        ['all', async () => { if (!Q.web() || !Q.picture.whole()) return false; await Q.picture.all(R, set, on); }],
        ['kinds', async () => { if (!R.found) { const found = await ask({ cmd: 'lines' }); if (!on()) return; R.found = found; Object.keys(R.found).forEach(s => { const p = R.found[s]; R.lines[s] = { base: p.base, got: [], raw: p.raw, unique: /^Rarity: (UNIQUE|RELIC)/im.test(p.raw) }; }); } }],
        ['gear', async () => {
          for (const s of Object.keys(R.lines)) {
            const L = R.lines[s]; if (L.done || !on()) continue; if (L.unique) { L.done = true; continue; } const has = new Set(L.raw.split('\n').map(Q.gear.shape)), l = list(R.found[s].lines).filter(x => !x.text.every(t => has.has(Q.gear.shape(t)))); // a piece holds each kind of line once
            let size = 20; for (; (L.at || 0) < l.length && on();) { const t0 = performance.now(), some = l.slice(L.at || 0, (L.at || 0) + size), r = await ask({ cmd: 'wear', set, slot: s, raws: [L.raw].concat(some.map(x => L.raw + '\n' + x.text.join('\n'))) }).catch(() => []); if (!on()) return; some.forEach((x, k) => { const f = r[k + 1]; if (f && !f.err && r[0] && !r[0].err) { L.got.push({ slot: s, text: x.text.join('. '), f, b: r[0] }); } }); L.at = (L.at || 0) + some.length; if (performance.now() - t0 > 2500) size = 4; /* a sceptre has to be put on each time: fewer at once, so that a press is not kept waiting */ }
            if ((L.at || 0) >= l.length) L.done = true; if (on()) Q.gear.draw();
          }
        }],
        ['runes', async () => { for (const s of Q.gear.slots(b).filter(k => Q.runes.fits(k) && R.lines[k])) { if (!on()) return; await Q.runes.find(s, on); if (on()) { Q.gear.draw(); draw(); } } }],
        ['asc', async () => {
          const spent = b.web && b.web.spent || 0; if (b.asc === 'None' || b.fixed || spent >= ASC) return; R.asc = R.asc || []; const had = new Set(R.asc.map(x => x.t).concat(R.no || [])), ts = list(b.web.nodes).filter(n => !n.on).flatMap(n => (n.o ? n.o.map((_, i) => n.id + ':' + (i + 1)) : [String(n.id)])).filter(t => !had.has(t));
          for (const t of ts) { if (!on()) return; const r = await ask({ cmd: 'asctry', take: b.ascs, try: t, set }).catch(() => null); if (!on()) return; if (r && !r.error && r.now && !r.now.err && r.spent <= ASC) R.asc.push({ t, f: r.now, way: r.way, by: list(r.on).filter(i => i !== t && b.ascs.indexOf(i) < 0), n: r.spent - spent }); else R.no = (R.no || []).concat(t); if (on()) Q.picture.asc(); }
        }],
        ['tree:' + Q.aim(), async () => { if (!Q.web()) return false; const k = Q.aim(); if (!R.tree[k]) { const r = await Q.picture.find(k, on, () => {}); if (on()) { R.tree[k] = r; Q.picture.better2(); } } }]
      ];
    }
    function weakest(b, R) { let at = -1, least = Infinity; for (let i = 0; i < SLOTS; i++) { if (!b.gems[i]) return i; const f = R.drop.get(i); if (!f || f.err) continue; const v = b.now.d / f.d; if (v < least) { least = v; at = i; } } return at; }
    const KIND = { gems: 'gems', runs: 'gems', order: 'near', wanted: 'gems', weakest: 'gems', kinds: 'gear', gear: 'gear', runes: 'runes', mine: 'near', near: 'near', path: 'near', jewel: 'near', all: 'near', asc: 'asc', res: 'gear' };
    async function run() {
      const me = ++turn, b = Q.at(); if (held) { running = false; still = ''; return; } if (!b || Q.busy()) return; const key = b.key, R = Q.known(), lens = Q.aim(), on = () => me === turn && !Q.busy() && Q.at() === b && b.key === key && lens === Q.aim() && !document.hidden; running = true;
      const l = steps(b, R, on); if (R.done.wanted) delete R.done.wanted;
      for (const [what, go] of l) {
        if (R.done[what]) continue; if (!on()) break; still = what.startsWith('tree') ? 'tree' : KIND[what] || ''; draw(); let r;
        try { r = await go(); } catch (e) { if (!on()) break; r = undefined; } // one that can't be worked out is passed over: the page says nothing about it
        if (!on()) break; if (r === false) continue; R.done[what] = true; Q.show();
      }
      if (me === turn) { still = ''; running = false; if (Q.at() === b && !Q.busy()) draw(); }
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Q.at() && !Q.busy()) run(); });

    // ---------- the list ----------
    const unseen = (b, f) => { const s = f && !f.err && share(f); return !!s && Math.abs(s[0] - 1) < 0.002 && Math.abs(s[1] - 1) < 0.002; }; // the sums find nothing in this gem, which may only mean that they can't see what it does
    function rows(b, R) {
      const out = [], k = Q.lens() === 'a' ? 1 : 0, was = Q.plan(b.now), add = (f, x) => { const s = Array.isArray(f) ? f : share(f), v = s[k]; const safer = !k && !x.first && v <= 1.004 && s[1] > 1.004 && Q.frail() > 0, c = Q.care(s); if (!(v > 1.004 || safer) || !(c > 0.004)) return; const later = [x.later, x.f && Q.short(x.f)].filter(Boolean).join(' '); const other = s[1 - k], dry = x.f ? Q.plan(x.f).dry : null; out.push(Object.assign({ safer, v: safer ? s[1] : v, c, note: [safer && C.bigger, other < 0.985 && say(k ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, other).slice(1) }), dry !== null && dry < 30 && (was.dry === null || dry < was.dry * 0.9) && say(C.runsDry, { n: num(dry) }), x.more, later].filter(Boolean).join(' ') }, x, { later: !!later })); };
      const names = { Fire: C.elements.Fire, Cold: C.elements.Cold, Lightning: C.elements.Lightning };
      const kindOf = ['Fire', 'Cold', 'Lightning'][Q.foe() - 1]; if (R.res) { const s = share(R.res.f), safe = !k && s[0] <= 1.004 && s[1] > 1.004; /* it adds no damage, and is still the first thing to mend */ add(safe ? [s[1], s[1]] : R.res.f, { kind: 'item', name: say(C.fillRes, { list: R.res.short.filter(e => !k || !kindOf || e === kindOf).map(e => names[e]).join(', ') }), where: safe ? `${C.fillTo}, ${C.forAlive}` : C.fillTo, first: true }); }
      const i = weakest(b, R); if (R.done['swap' + i]) { const x = Q.setup.ranked(b, R, i).filter(y => Q.setup.easy(y.g))[0]; if (x) add(x.f, { kind: 'support', name: x.g[0], words: [x.g[1]], more: b.gems[i] && unseen(b, R.drop.get(i)) ? say(C.unseen, { name: b.gems[i] }) : '', where: b.gems[i] ? say(C.inPlace, { name: b.gems[i] }) : C.inEmpty, act: C.goUse, go: () => Q.setup.wear(i, x.g[0]), f: x.f }); }
      Q.also.top(b, R, k).forEach(x => add(x.f, x));
      // gear: the best line of each piece, no line twice
      const seen = new Set(); Object.keys(R.lines).map(s => ({ s, x: Q.gear.best(R, s)[0] })).filter(y => y.x).sort((x, y) => y.x.v - x.x.v).forEach(({ s, x }) => { if (seen.size >= 3 || seen.has(x.text)) return; seen.add(x.text); add([x.d, x.a], { kind: 'item', name: x.text, game: true, where: say(C.onYour, { slot: slotName(s) }), act: C.goGear, go: () => Q.gear.show(s), free: true }); });
      // the best rune of the ordinary kind, for each of two pieces. Those you can wear only one of are in the piece's own list
      Object.keys(R.runes || {}).map(s => ({ s, o: Q.runes.best(s).filter(o => !o.t.limit && !o.t.bound).sort((x, y) => y.s[k] - x.s[k])[0] })).filter(y => y.o).sort((x, y) => y.o.s[k] - x.o.s[k]).slice(0, 2).forEach(({ s, o }) => add(o.t.f, { kind: 'item', name: o.t.n, words: o.t.l, where: say(R.runes[s].instead ? C.runes.inPlace : C.runes.inYour, { slot: slotName(s), name: R.runes[s].instead }), more: R.runes[s].bare ? C.runes.ifOpen : '', act: C.runes.put, go: () => Q.runes.put(s, o.t.n), f: o.t.f }));
      // someone who is easy to kill hears of the best line and the best rune for staying alive too, even where they add no damage
      if (!k && Q.frail() > 0) {
        const l = Object.keys(R.lines).map(s => ({ s, x: Q.gear.best(R, s, 1)[0] })).filter(y => y.x).sort((x, y) => y.x.a - x.x.a)[0]; if (l && !seen.has(l.x.text)) add([l.x.d, l.x.a], { kind: 'item', name: l.x.text, game: true, where: say(C.onYour, { slot: slotName(l.s) }), act: C.goGear, go: () => Q.gear.show(l.s), free: true });
        const r = Object.keys(R.runes || {}).map(s => ({ s, o: Q.runes.best(s, 1).filter(o => !o.t.limit && !o.t.bound)[0] })).filter(y => y.o).sort((x, y) => y.o.s[1] - x.o.s[1])[0]; if (r && !(r.o.s[0] > 1.004)) add(r.o.t.f, { kind: 'item', name: r.o.t.n, words: r.o.t.l, where: say(R.runes[r.s].instead ? C.runes.inPlace : C.runes.inYour, { slot: slotName(r.s), name: R.runes[r.s].instead }), more: R.runes[r.s].bare ? C.runes.ifOpen : '', act: C.runes.put, go: () => Q.runes.put(r.s, r.o.t.n), f: r.o.t.f });
      }
      const full = !b.mine && setOf(b).length >= pointsAt(b.level); const P = Q.path.now(), first = P && !P.turn && !P.soft && R.next; if (first) { const w = Q.web().get(first.id), n = first.ids.length; add(first.f, { kind: 'passive', id: first.id, name: w.n, words: w.sd, where: n === 1 ? C.treePt : say(C.treePts, { n }), act: C.goTake, go: () => change(z => { takeOn(z, w.n, first.ids); }), f: first.f }); } else if (!full && R.done.near && Q.web()) { Q.picture.best(2).forEach(({ id, f, ids }) => { const n = ids.length, x = { f, ids }; const w = Q.web().get(id); add(x.f, { kind: 'passive', id, name: w.n, words: w.sd, where: n === 1 ? C.treePt : say(C.treePts, { n }), act: C.goTake, go: () => change(z => { takeOn(z, w.n, x.ids); }), f: x.f }); }); }
      list(R.asc).filter(g => Q.picture.itself(g)[k] > 1.001).map(g => ({ g, s: share(g.f) })).sort((x, y) => y.s[k] - x.s[k]).slice(0, 2).forEach(({ g }) => { const o = Q.ascOf(b, g.t); add(g.f, { kind: 'passive', name: o.name, words: o.sd, where: say(g.n === 1 ? C.ascPt : C.ascPts, { n: g.n, asc: b.asc }), more: Q.picture.byWay(b, g, 1) || C.ascKept[o.of] || C.ascKept[o.name] || (list(o.sd).some(l => ASKS.test(l)) ? C.map.asks : ''), act: C.goTake, go: Q.ascTake(g.t), f: g.f }); });
      const jewel = Q.jewels.row(R); if (jewel) add(jewel.f, jewel);
      const t = R.tree[Q.aim()], o = t && t.offers[0]; if (o) { const p = Q.picture.parts(o, t.set0), n = p.gone.length, shown = out.filter(x => x.kind === 'passive').map(x => x.name); if (P && P.ids.length && !P.turn) { /* the gold line says where new points go, and moving some meanwhile would argue with it */ } else if (n > 1 || p.come.length > 3 || !p.come.some(x => shown.includes(x.n))) add(o.f, { kind: 'passive', name: n ? n === 1 ? C.move1 : say(C.movePts, { n }) : say(C.spendPts, { n: p.come.length }), where: n ? say(C.fromTo, { give: big(p.gone), take: big(p.come) }) : big(p.come), act: C.goTree, go: () => { Q.picture.better(); $('c-better-found').scrollIntoView({ block: 'center' }); }, f: o.f, free: true }); }
      const l = out.sort((x, y) => (y.first ? 1 : 0) - (x.first ? 1 : 0) || y.c - x.c); const can = l.filter(x => !x.later), top = can.slice(0, 8), safe = can.find(x => x.safer); if (safe && !top.includes(safe)) top[Math.min(top.length, 7)] = safe; /* what keeps you alive is never crowded out, and for one who dies in a few hits it is among the first three */ if (safe && Q.frail() >= 0.5 && top.indexOf(safe) > 2) { top.splice(top.indexOf(safe), 1); top.splice(2, 0, safe); } return top.concat(l.filter(x => x.later).slice(0, 5)); // what you can use now, then what you can't yet
    }
    const big = l => { const n = l.filter(x => x.t !== 'Normal'), s = l.length - n.length, t = n.slice(0, 2).map(x => x.n); if (n.length > 2) return say(C.map.more, { list: t.join(', '), n: l.length - 2 }); return t.concat(s ? [say(s === 1 ? C.map.small1 : C.map.smalls, { n: s })] : []).join(', '); };
    let opened = '', ahead2 = false, old = { load: 0, key: '', l: [] }, used = ''; // what the list said before your last change stays, faint, until the same has been counted again
    function make() {
      const u = $('c-helps'), b = Q.at(); if (!b) return; const R = Q.known(), l = rows(b, R), done = !running && R.done['tree:' + Q.aim()]; u.textContent = '';
      if (old.load !== b.load || old.lens !== Q.aim()) { old = { load: b.load, lens: Q.aim(), key: b.key, l: [] }; used = ''; } if (old.key === b.key || done || l.length >= old.l.length) { old.key = b.key; old.l = l; } const faint = old.l === l ? [] : old.l.filter(x => x.name !== used && !(x.id && Q.picture.map.taken.has(x.id)) && !l.some(y => y.name === x.name)).slice(0, Math.max(0, Math.min(3, old.l.length) - l.length));
      const MOST = 3, wait = l.filter(x => x.later).length, rest = l.filter((x, i) => x.later || i >= MOST).length; let told = false; l.forEach((x, i) => { const under = x.later || i >= MOST;
        if (under && !told) { told = true; const li = el('li', 'cx-later'), t = button(ahead2 ? C.laterHide : say(wait ? C.moreLater : C.moreHelps, { n: rest }), () => { ahead2 = !ahead2; Q.paint('c-helps', make); }, 'btn-text calc-free'); t.dataset.k = 'help-later'; t.setAttribute('aria-expanded', ahead2 ? 'true' : 'false'); li.appendChild(t); u.appendChild(li); } if (under && !ahead2) return;
        const li = el('li', 'cx-help' + (x.wide ? ' is-jewel' : '')); li.appendChild(mark(x.kind)); const n = el('span', 'cx-name'); let words = [];
        if (x.wide) { n.appendChild(el('span', '', x.name)); words = x.words; } else if (list(x.words).filter(Boolean).length) { const t = button('', () => { opened = opened === x.name ? '' : x.name; Q.paint('c-helps', make); }, 'wn calc-free'); t.appendChild(el('span', 'wn-t', x.name)); t.dataset.k = 'help-' + x.name; t.setAttribute('aria-expanded', opened === x.name ? 'true' : 'false'); n.appendChild(t); if (opened === x.name) words = list(x.words).filter(Boolean); } else n.appendChild(el('span', x.game ? 'cx-gl' : '', x.name));
        words.forEach(w => n.appendChild(el('span', 'cx-words', w))); li.appendChild(n); const w = el('span', 'cx-where', x.where); if (x.note) w.appendChild(el('span', 'cx-note', x.note)); li.appendChild(w); li.appendChild(el('b', 'cx-v is-gain', percent(1, x.v)));
        if (x.act) { const a = button(x.act, () => { used = x.name; return x.go(); }, 'btn-text cx-act' + (x.free ? ' calc-free' : '')); a.setAttribute('aria-label', `${x.act}: ${x.name}`); li.appendChild(a); } else li.appendChild(el('span', 'cx-act')); u.appendChild(li);
      });
      faint.forEach(x => { const li = el('li', 'cx-help is-old'); li.appendChild(mark(x.kind)); const n = el('span', 'cx-name'); n.appendChild(el('span', x.game ? 'cx-gl' : '', x.name)); li.appendChild(n); li.appendChild(el('span', 'cx-where', x.where)); li.appendChild(el('b', 'cx-v', '')); li.appendChild(el('span', 'cx-act')); u.appendChild(li); });
      const p = $('c-still'); p.textContent = running && still ? say(C.still, { what: C.stillOf[still] || C.stillOf.gems }) + '.' + (faint.length ? ' ' + C.again : '') : done ? [l.length ? C.mostDone : C.mostNone, b.asc === 'None' ? C.mostNoAsc : ''].filter(Boolean).join(' ') : ''; if (held) p.textContent = ''; p.hidden = !p.textContent;
      if (p.textContent && !running && b.asc === 'None') { const x = button(C.mostAsc, () => { Q.unfold('c-late'); $('c-late').scrollIntoView({ block: 'start' }); const s = $('c-asc').querySelector('select'); if (s) s.focus({ preventScroll: true }); }, 'btn-text calc-free'); x.dataset.k = 'most-asc'; p.appendChild(document.createTextNode(' ')); p.appendChild(x); } // the chooser is folded away far below: the note takes you there
    }
    const draw = () => Q.paint('c-helps', make);
    return { run, draw, hold(v) { if (held === v) return; held = v; if (v) { turn++; running = false; still = ''; draw(); } else if (Q.at() && !Q.busy()) run(); }, want(i) { const R = Q.known(); if (!R.done['swap' + i] && !Q.busy()) run(); }, now(what) { if (!Q.known().done[what] && !Q.busy()) run(); }, state: () => ({ running, still }) };
  };
})(window);
