/*
  passives.js: the tree panel of the calculator. It puts the picture (map.js) and the build (calc.js) together: a press on a passive takes it with the way to it,
  a press on one of yours gives it back, and the strip by the tree, which is always there and never changes size (only in the opened tree on a phone it lies over the foot of the picture, there when it has something to say, and the tree steps clear of it), says what the one you point at, hold or pressed last does
  and is worth to this build, that figure first. A second press on the same passive within 0.4 seconds is a slip of the hand and does nothing; where the dots lie too close for a finger,
  a tap only shows the passive, with Take in the strip. What you went to by the search, a hold or a list is also said to a screen reader, once. What went back together with a passive given back on the tree is said in the strip too. While you work on the tree the panels round it get no smaller, and nothing in them is cut off; what the search found is said on the picture, so the tree never moves. Yours are filled by what they do, and the ones near them coloured by what they would add. Every figure is the engine's answer for this build with that one change.
*/
(function (root) {
  'use strict';
  root.WIW_PASSIVES = function (Q) { // Q: what calc.js lends: its build, its engine and its ways of saying things
    const { $, el, button, say, C, num, percent, ask, work, change, setOf, plain, ways, takeOn, takeOff, lost, alive, share, worth: worthOf, list, pointsAt, POINTS, ASC, ASKS, ascOf, ascTake, ascDrop, ascend } = Q, T = C.map, doc = document;
    const box = $('c-map'), card = $('c-node'), head = $('c-node-h'), body = $('c-node-b'), foot = $('c-node-say'), doer = $('c-node-do'), hunt = $('c-hunt'); if (!box || !root.WIW_MAP) return { draw() {}, fresh() {}, idle() {}, asc() {}, tones() {} };
    let web = null, w = null, seen = new Map(), stamp = 0, wait = 0, sure = null, turned = null, shows = false, tries = false, gone = null;
    const phone = () => root.matchMedia('(pointer: coarse), (max-width: 719px)').matches, full = () => box.classList.contains('is-full');
    const map = root.WIW_MAP(box, { pick: i => Q.own.pickAt(i), pickClass: c => Q.own.pick(c, 'None'), left: () => { const p = $('c-pick'); return p.offsetParent && getComputedStyle(p).position === 'absolute' ? p.offsetWidth + 24 : 0; }, under: () => (getComputedStyle(card).position === 'absolute' && card.offsetLeft < 8 && card.offsetWidth > box.offsetWidth - 16 ? card.offsetHeight : 0), at: (x, y) => { const l = $('c-logo'); if (l) l.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; }, point: () => { look(now()); if (map.at === null && map.pin === null) { map.way = new Set(); map.give = new Set(); map.draw(); } }, press: tapped, hold: id => { press(id); buzz(); }, stay: to => !!to && card.contains(to) });
    // the pointer went from a passive onto the strip, to scroll what it says: the strip stays on that passive until the pointer leaves it again
    card.addEventListener('pointerleave', e => { if (map.at === null || e.relatedTarget && e.relatedTarget.tagName === 'CANVAS' && box.contains(e.relatedTarget)) return; map.at = null; look(now()); map.draw(); });
    // what the strip is about: the passive under the pointer, and otherwise the one pressed, held or found last
    let lastAt = null; // the passive last pointed at: the strip goes on saying it once the pointer has moved off, so a mouse can reach the strip and scroll it
    const now = () => (map.at !== null ? (lastAt = map.at) : map.pin !== null ? map.pin : lastAt !== null && web && (web.has(lastAt) || Q.own.ascNode(lastAt)) ? lastAt : null), buzz = () => { if (phone()) { try { root.navigator.vibrate && root.navigator.vibrate(8); } catch (e) { /* it needn't */ } } };
    const ascCan = (b, n) => { const on = Q.own.isOn(b, n.id); return !b.fixed && !n.o && (n.t === 'Notable' || n.free) && (on ? b.ascs.some(t => plain(t) === n.id) : !Q.own.wants(n)); };
    // a press on the picture takes the passive with the way to it, or gives it back with all that only hung on it. One that can't be had, or asks for a choice, is only shown
    let tap = [null, -1e9];
    function tapped(id, o) {
      const b = Q.cur(); if (id === null || !b || !web) { press(null); return; } const t = performance.now(), twice = tap[0] === id && t - tap[1] < 400; tap = [id, t]; if (twice) return;
      if (o && o.touch && o.dense) { press(id); return; } const small = Q.own.ascNode(id); // dots closer than a fingertip: which one was meant is shown, and Take is in the strip
      if (small) { const mine = b.ascs.find(x => plain(x) === id), back = !!small.o && mine !== undefined && !b.fixed; press(id); if (back || ascCan(b, small) && Q.own.fits(b, id)) { hold(); foot.textContent = doer.textContent = ''; Promise.resolve(Q.own.ascPress(id, back ? +String(mine).split(':')[1] || 0 : 0)).then(() => look(now())); } return; } // pressed while sums run, it waits its turn as a passive of the tree does
      const n = web.get(id); if (!n || n.lock || !map.taken.has(id) && !(w.far.get(id) > 0) && !w.free.has(id)) { press(id); return; } act(id);
    }

    // ---------- the figures for one passive ----------
    const turnOf = () => { const b = Q.cur(); if (b.draft) return turned; return turned || +(setOf(b).map(i => String(i).split(':')[1]).filter(Boolean)[0]) || (b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1); };
    const mark2 = k => { const t = web.get(k).attr && turnOf(); return t ? k + ':' + t : k; };
    // several at once: each travel passive goes to the attribute you are shortest of by then
    const marks = l => { const b = Q.cur(), t = turnOf(), so = l.map(plain).filter(i => web.get(i).attr); if (turned || b.draft || !so.length || !t) return l.map(i => mark2(plain(i))); const m = root.WIW_ROUTE.spread(so, t, [b.now.str, b.now.dex, b.now.int], [b.now.rs, b.now.rd, b.now.ri]); return l.map(plain).map(i => (m.has(i) ? i + ':' + m.get(i) : i)); };
    // the way to a passive: along the gold line where it is on it, and otherwise the shortest
    const line = () => { const P = mode !== 'off' && Q.path && Q.path.now(); return P && !P.turn && P.ids.length ? P : null; };
    let near2 = null; // which of the line's passives touch: worked out once for a line and what you hold
    function along(id) {
      const P = line(); if (!P) return null; const on = new Set(P.ids.map(plain)); if (!on.has(id) || map.taken.has(id)) return null; const back = new Map([[id, null]]), l = [id], as = new Map(P.ids.map(i => [plain(i), i]));
      if (!near2 || near2.P !== P || near2.taken !== map.taken || near2.n !== map.taken.size) near2 = { P, taken: map.taken, n: map.taken.size, by: new Map(P.ids.map(i => [plain(i), new Set(web.get(plain(i)).l)])) }; const by = near2.by; if (!near2.all) web.forEach(n => { if (on.has(n.id) || map.taken.has(n.id) || n.start) n.l.forEach(k => { if (by.has(k)) by.get(k).add(n.id); }); }); near2.all = true; // a line is told of at one of its two ends
      for (const i of l) { if (Array.from(by.get(i)).some(k => map.taken.has(k) || (web.get(k) || {}).start)) { const p = []; for (let k = i; k !== null; k = back.get(k)) p.push(as.get(k)); return p; } by.get(i).forEach(k => { if (on.has(k) && !back.has(k) && !map.taken.has(k)) { back.set(k, i); l.push(k); } }); } return null;
    }
    const road = id => { if (w.free.has(id)) return [mark2(id)]; const g = along(id); if (g) return g; const p = []; for (let k = id; w.chain.get(k) > 0; k = w.from.get(k)) p.unshift(k); return marks(p); };
    const withOut = id => { const was = setOf(Q.cur()), now = was.filter(i => plain(i) !== id); return [id].concat(lost(was, now)); };
    async function priced(id) {
      const b = Q.at(), set = setOf(b), on = map.taken.has(id), ids = on ? withOut(id) : road(id); if (!ids.length) return null;
      const key = (on ? '-' : '+') + ids.join(), had = seen.get(key); if (had) return had; const now = stamp;
      const sets = on ? [set.filter(i => ids.indexOf(plain(i)) < 0)] : ids.length > 1 ? [set.concat(ids), set.concat(ids.slice(0, -1))] : [set.concat(ids)];
      const r = await ask({ cmd: 'eval', sets }); if (now !== stamp || r[0].err) return null;
      const x = { ids, on, f: r[0], way: r[1] && !r[1].err ? r[1] : null }; seen.set(key, x); return x;
    }
    // which of its lines does the work: each is tried alone. One that asks for something, or heals you, or can't be read is left without a word
    async function each(n) {
      const b = Q.at(), key = 'l' + n.id, had = seen.get(key); if (had) return had; const now = stamp, own = Q.mods(b), r = await ask({ cmd: 'trylines', set: setOf(b), tries: [own].concat(n.sd.map(l => own.concat(l))) }); if (now !== stamp || r[0].err) return null; const d0 = r[0].d, a0 = Q.truly(r[0]);
      const x = n.sd.map((l, i) => { const f = r[i + 1]; if (f.err || ASKS.test(l) || Q.RECOVERS.test(l) || list(n.u).includes(i + 1)) return null; const d = f.d / d0, a = Q.truly(f) / a0; return Math.abs(d - 1) < 0.0005 && Math.abs(a - 1) < 0.0005 ? 'none' : [[T.damage, d], [Q.named(T.alive), a]].filter(v => Math.abs(v[1] - 1) >= 0.0005); }); seen.set(key, x); return x;
    }
    function worth(d, a) { // the change in words, coloured. Nothing at all is said in one line
      const p = el('p', 'calc-worth'), part = (name, x) => { const s = el('span', x > 1.0005 ? 'is-gain' : x < 0.9995 ? 'is-cost' : ''); s.textContent = percent(1, x); const o = el('span', 'calc-worth-1', name + ' '); o.appendChild(s); p.appendChild(o); };
      if (Math.abs(d - 1) < 0.0005 && Math.abs(a - 1) < 0.0005) p.textContent = T.nothing; else { part(T.damage, d); part(Q.named(T.alive), a); } return p;
    }

    // ---------- the strip ----------
    function walk(id) { map.way = new Set(id === null || !web || map.taken.has(id) || !w ? [] : road(id).map(plain)); map.draw(); }
    // the strip, empty or headed by a name. Its size is set in the stylesheet and nothing written here changes it
    function fill(name, kind) { head.textContent = body.textContent = foot.textContent = doer.textContent = ''; card.classList.toggle('is-blank', !name); if (name) { head.appendChild(el('b', null, name)); head.appendChild(el('span', null, kind || '')); } else body.appendChild(el('p', 'calc-say', root.matchMedia('(pointer: coarse)').matches ? T.hintTouch : T.hint)); }
    const doIt = (label, go) => { const x = button(label, go, 'btn-text'); x.dataset.k = 'node-do'; x.disabled = Q.busy(); doer.appendChild(x); };
    // an ascendancy passive: its wording and what it costs. One that asks for a choice has the choices here once it is pressed
    function lookAsc(b, n) {
      const on = Q.own.isOn(b, n.id), pinned = map.pin === n.id, mine = b.ascs.find(t => plain(t) === n.id), step = n.t !== 'Notable' && !n.free && !n.o; fill(n.n, b.asc);
      (n.o ? [] : n.sd).forEach(l => body.appendChild(el('p', 'calc-node-l', l))); if (n.o) n.o.forEach(([name, sd]) => { const p = el('p', 'calc-node-l'); p.appendChild(el('b', null, name + ' ')); p.appendChild(el('span', null, sd.join('. '))); body.appendChild(p); });
      const O = C.own, need = Q.own.wants(n), c = on ? 0 : Q.own.costOf(b, n.id), none = !on && !need && !b.fixed && !Q.own.fits(b, n.id), way = on && mine === undefined && !step ? Q.own.leans(b, n.id) : []; if (n.was) body.appendChild(el('p', 'calc-say', say(O.wasName, { a: n.was })));
      foot.textContent = on ? way.length ? say(O.wayTo, { list: way.join(', ') }) : O.yours : need ? say(O.needs, { list: need }) : none ? O.noRoom : c ? say(c === 1 ? C.point : C.cost, { n: c }) : O.free; /* one that came as the way to another goes when that one does. With every point spent, the strip says so */ if (step) { body.appendChild(el('p', 'calc-say', O.onWay)); return; } if (b.fixed) return body.appendChild(el('p', 'calc-say', say(C.ascFixed, { all: ASC }))); if (!pinned) return;
      const go = k => () => { Promise.resolve(Q.own.ascPress(n.id, k)).then(() => look(now())); }; if (ascCan(b, n) && !none) doIt(on ? T.off : T.take, go(0)); else if (n.o && mine !== undefined && !b.fixed) doIt(T.off, go(+String(mine).split(':')[1] || 0));
      if (n.o) { const acts = el('div', 'calc-node-a'); n.o.forEach(([name], i) => { const x = button(name, go(i + 1), 'btn'); x.disabled = Q.busy() || none; x.setAttribute('aria-pressed', mine === n.id + ':' + (i + 1) ? 'true' : 'false'); acts.appendChild(x); }); body.appendChild(acts); }
    }
    function look(id) {
      clearTimeout(wait); map.give = new Set(); const b = Q.cur(); if (!web || !b) { fill(); return; } const small = id !== null && Q.own.ascNode(id); if (small) { map.way = new Set(); return lookAsc(b, small); } walk(id);
      if (id === null) { fill(); return; }
      const n = web.get(id), on = map.taken.has(id), pinned = map.pin === id; fill(n.n, T.kind[n.t] || ''); if (gone && gone.id !== id) gone = null;
      // what it is worth comes first, so that a long passive can't push it out of the strip. Its line is kept free while the sum runs
      const rows = [], sum = el('div', b.draft ? '' : 'calc-node-sum'), un = i => list(n.u).indexOf(i + 1) >= 0; body.appendChild(sum);
      if (n.attr) body.appendChild(el('p', 'calc-node-l', on ? T.attrOn : T.attr)); else (n.sd || []).forEach((l, i) => { const p = body.appendChild(el('p', 'calc-node-l', l)); rows.push(p); if (un(i) && !un(i + 1)) body.appendChild(el('p', 'calc-say', un(i - 1) ? T.unreadLines : T.unreadLine)); });
      if (n.t === 'Socket') { const j = b.items['Jewel ' + id] || b.mine && !b.bare['Jewel ' + id] && b.o.items['Jewel ' + id]; body.appendChild(el('p', 'calc-say', j ? say(T.socketHas, { name: j.name }) : T.socket)); }
      if (n.cq) { if (!(b.turned || {})[id]) body.appendChild(el('p', 'calc-say', T.becameAsk)); if (pinned) body.appendChild(became(n)); }
      const far = on ? 0 : w.far.get(id) && road(id).length, out = el('div'), acts = el('div', 'calc-node-a'); body.appendChild(out); body.appendChild(acts);
      if (n.lock || !w.far.has(id) && !on) { sum.className = ''; out.appendChild(el('p', 'calc-say', T.locked)); return; }
      if (gone && gone.id === id && !on) sum.after(el('p', 'calc-say', gone.t)); const ids = on ? withOut(id) : road(id); foot.textContent = on ? C.own.yours : far > 1 ? say(T.far, { n: far }) : w.free.has(id) ? C.own.free : C.point; if (!on && w.free.has(id)) out.appendChild(el('p', 'calc-say', T.free)); if (on && ids.length > 1) out.appendChild(el('p', 'calc-say', say(ids.length === 2 ? T.hangs1 : T.hangs, { n: ids.length - 1 })));
      const P = on ? null : line(), next = P && P.ids.some(i => plain(i) === id) && P.stops.find(k => k !== id && road(k).some(i => plain(i) === id)); if (next) out.appendChild(el('p', 'calc-say is-next', say(T.onWay, { a: web.get(next).n }))); if (!b.draft && (n.sd || []).some(l => ASKS.test(l))) out.appendChild(el('p', 'calc-say', T.asks)); if ((n.sd || []).some(l => Q.RECOVERS.test(l)) && !b.draft) out.appendChild(el('p', 'calc-say', T.recovers));
      if (pinned) {
        if (n.attr) { const which = on ? +String(setOf(b).find(i => plain(i) === id)).split(':')[1] || 0 : turnOf(); T.attributes.forEach((name, i) => { const k = i + 1, x = button(name, () => { if (on) { if (which !== k) change(z => { turn(z, id, k); }); } else { const mine = doc.activeElement === x; turned = k; look(id); const y = mine && body.querySelector('[data-k="attr' + k + '"]'); if (y) y.focus({ preventScroll: true }); } }, 'btn'); x.dataset.k = 'attr' + k; x.setAttribute('aria-pressed', which === k ? 'true' : 'false'); acts.appendChild(x); }); }
        doIt(on ? T.off : T.take, () => act(id));
        acts.querySelectorAll('button:not(.calc-free)').forEach(x => { x.disabled = Q.busy(); });
      }
      const show = async () => {
        if (Q.busy() || b.draft) return; let x; try { x = await priced(id); } catch (e) { return; } if (!x || now() !== id) return; sum.textContent = ''; const [d, a] = share(x.f); if (!next || Math.abs(d - 1) >= 0.0005 || Math.abs(a - 1) >= 0.0005) { const p = sum.appendChild(worth(d, a)); if (x.on && p.firstElementChild) p.insertBefore(el('span', 'calc-worth-0', T.without), p.firstChild); /* of one of yours the figure is what giving it back would cost */ if (pinned && live.dataset.id === String(id) && !live.dataset.w) { live.dataset.w = '1'; live.appendChild(el('span', null, Array.from(p.children).map(s => s.textContent.trim()).join(', ') || p.textContent)); } } if (map.star.has(id) && d < 1.004 && a > 1.004) sum.appendChild(el('p', 'calc-say', T.bigger));
        if (x.way) { const [wd, wa] = share(x.way), own = [d / wd, a / wa]; if (Math.abs(own[0] - 1) < 0.0005 && Math.abs(own[1] - 1) < 0.0005 && (Math.abs(d - 1) > 0.0005 || Math.abs(a - 1) > 0.0005)) sum.appendChild(el('p', 'calc-say', T.allWay)); }
        if (!x.on && !b.mine && setOf(b).length + x.ids.length > pointsAt(b.level)) sum.appendChild(el('p', 'calc-say', say(T.over, { n: setOf(b).length + x.ids.length - pointsAt(b.level), lv: b.level }))); const give = x.on ? [] : spare(b, x.ids); if (give.length) { sum.appendChild(el('p', 'calc-say', say(give.length === 1 ? T.spare1 : T.spare, { n: give.length }))); map.give = new Set(give.map(n => n.id)); map.draw(); }
        if (!x.on && rows.length > 1) { let r; try { r = await each(n); } catch (e) { return; } if (r && now() === id) r.forEach((v, i) => { if (!v) return; if (v === 'none') return rows[i].classList.add('is-idle'); v.forEach(([name, k]) => rows[i].appendChild(el('span', k > 1 ? 'is-gain' : 'is-cost', `${name} ${percent(1, k)}`))); }); }
      };
      if (pinned) show(); else wait = setTimeout(show, 70);
    }
    // every point is spent: the ends of the tree that do least for you, one for each point this would be too many. The way to what you want is left alone
    function spare(b, ids, keep) { // keep: passives never to give back
      const D = Q.known().drop2, all = setOf(b).concat(ids), n = all.length - (b.mine ? setOf(b).length : pointsAt(b.level)), out = []; if (!D || n < 1 || n > 4) return out; const need = new Set(ids.map(plain)), left = new Set(all.map(plain)), cost = Array.from(D).filter(([i, f]) => left.has(i) && !need.has(i) && !f.err && !(keep && keep(web.get(i)))).map(([i, f]) => [i, Q.care(share(f))]).sort((x, y) => y[1] - x[1]);
      while (out.length < n) { const c = cost.find(([i]) => left.has(i) && !lost(all.filter(k => left.has(plain(k))), all.filter(k => left.has(plain(k)) && plain(k) !== i)).length); if (!c || c[1] < -0.05) return []; left.delete(c[0]); out.push(web.get(c[0])); }
      return out;
    }
    // what a timeless jewel made of a notable: the player's own answer, from everything it can become
    function became(n) {
      const s = el('select', 'cx-became'), b = Q.at(); s.appendChild(new Option(T.becameNot, '')); list(Q.turns()[n.cq]).slice().sort((x, y) => x.n.localeCompare(y.n)).forEach(x => s.appendChild(new Option(x.n + ': ' + x.sd.join(', '), x.id))); s.value = (b.turned || {})[n.id] || ''; s.setAttribute('aria-label', say(T.became, { name: (n.was || n).n })); s.dataset.k = 'became' + n.id;
      s.addEventListener('change', () => { const v = s.value; change(z => { const t = Object.assign({}, z.turned); if (v) t[n.id] = v; else delete t[n.id]; z.turned = t; }).then(() => look(now())); }); return s;
    }
    function changed() {
      const u = $('c-turned'), b = Q.at(); u.textContent = ''; const l = []; web.forEach(n => { if (n.cq && map.taken.has(n.id)) l.push(n); }); u.hidden = !l.length; if (!l.length) return; const left = l.filter(n => !(b.turned || {})[n.id]).length;
      u.appendChild(el('p', left ? 'cx-turn-ask' : 'calc-say', left ? say(left === 1 ? T.turned1 : T.turned, { n: left }) : T.turnedAll)); const o = el('ul', 'cx-turns'); l.forEach(n => { const li = el('li'), x = button((n.was || n).n, () => { map.show(n.id); press(n.id); }, 'btn-text calc-free'); li.appendChild(x); li.appendChild(became(n)); o.appendChild(li); }); u.appendChild(o);
    }
    // the strip follows the pointer, so read out it would never be still. What you went to yourself is said once, here, and its worth when that is known
    const live = $('c-node-live'), tell = id => { live.textContent = ''; live.dataset.id = id === null ? '' : id; delete live.dataset.w; if (id === null || now() !== id) return; Array.from(head.children).concat(Array.from(body.querySelectorAll('.calc-node-l, .calc-say')), foot).forEach(p => { const t = p.textContent.trim(); if (t) live.appendChild(el('span', null, t + (/[.!?:]$/.test(t) ? ' ' : '. '))); }); };
    const free = () => { map.pin = null; tell(null); look(now()); };
    function press(id) { map.pin = id; if (id !== null && full()) $('c-better-found').hidden = true; if (id === null) map.at = null; look(now()); tell(id); if (id !== null) map.clear(id); map.draw(); }
    function turn(b, id, k) { let hit = false; b.taken = b.taken.map(t => ({ name: t.name, ids: t.ids.map(i => { if (plain(i) !== id) return i; hit = true; return id + ':' + k; }) })); if (!hit) { b.cut = b.cut.concat(id); b.taken = b.taken.concat({ name: web.get(id).n, ids: [id + ':' + k] }); } }
    // while you work on the tree, the panels beside it and under it get no smaller, so they don't fold up and open again with every sum; they may grow, and nothing in them is cut off. None of them stands above the tree, so it stays where it is.
    // A press or a change anywhere else, or a new width, lets them go, and what was pressed stays under the pointer
    const STILL = ['c-out', 'c-most', 'c-hand', 'c-every', 'c-gems', 'c-count', 'c-gear', 'c-pass', 'c-late'].map($).filter(Boolean);
    const hold = () => STILL.forEach(p => { if (p.offsetParent) p.style.minHeight = Math.max(parseFloat(p.style.minHeight) || 0, p.getBoundingClientRect().height) + 'px'; });
    function loose(e) { const l = STILL.filter(p => p.style.minHeight), x = e && e.target && e.target.nodeType === 1 && e.target.isConnected ? e.target : null; if (!l.length) return; const top = () => x.getBoundingClientRect().top, was = x && top(); l.forEach(p => { p.style.minHeight = ''; }); const d = x ? top() - was : 0, rail = x && x.closest('.cx-side'); if (!d) return; if (rail && rail.scrollHeight > rail.clientHeight) rail.scrollTop += d; else root.scrollBy(0, d); }
    ['click', 'change', 'input'].forEach(k => doc.addEventListener(k, e => { if (!box.contains(e.target)) loose(e); }, true)); let across = root.innerWidth; root.addEventListener('resize', () => { if (root.innerWidth !== across) { across = root.innerWidth; loose(); } });
    // it lights up, or goes out, at once. The sums follow, and more can be pressed meanwhile
    const soon = new Map(); // gone: what went back with the passive last given back on the tree: said in the strip, where you are looking, and not in a line above the tree, which would grow and push the tree down
    function act(id, stay) { // stay: pressed in a list under the tree, and that is where you go on. Pressed on the tree, the strip stays on it
      const on = map.taken.has(id), n = web.get(id), way = on ? [] : road(id), ids = (on ? withOut(id) : way).map(plain); if (!ids.length) return; ids.forEach(i => { soon.set(i, !on); if (on) map.taken.delete(i); else map.taken.add(i); });
      const keys = !stay && card.contains(doc.activeElement), cv = $('c-map').querySelector('canvas'); // pressed with a key on the strip's own button: the place is kept on the picture. A finger or the mouse needs no ring round it
      if (!stay) hold(); map.pin = stay ? null : id; map.way = new Set(); map.give = new Set(); clearTimeout(wait); if (now() === id) { look(id); foot.textContent = on ? '' : C.own.yours; doer.textContent = ''; } if (!stay) map.clear(id); if (keys) cv.focus({ preventScroll: true }); buzz(); map.draw();
      gone = null; const done = () => { ids.forEach(i => soon.delete(i)); if (gone && gone.id === id) { if (now() === id) look(id); if (!gone.told) { gone.told = true; live.appendChild(el('span', null, gone.t)); } } const b = Q.cur(); if (b) { map.taken = lit(b); map.draw(); } if (keys && doc.activeElement === doc.body) cv.focus({ preventScroll: true }); };
      Promise.resolve(change(b => { const has = setOf(b).some(i => plain(i) === id); if (has !== on) return ''; if (on) { const t = Q.hung(takeOff(b, [id])); if (stay || !t) return t; gone = { id, t }; return ''; } takeOn(b, n.n, way); return ''; })).then(done, done);
    }
    const lit = b => { const l = new Set(setOf(b).map(plain)); soon.forEach((yes, i) => { if (yes) l.add(i); else l.delete(i); }); return l; };

    // ---------- finding one ----------
    let hits = [], turnAt = -1;
    function seek() {
      const t = hunt.value.trim().toLowerCase(), out = $('c-hunt-say'); hits = []; turnAt = -1; if (web && t.length > 1) { web.forEach(n => { if (!n.asc && n.x !== undefined && n.t !== 'ClassStart' && ((n.n || '').toLowerCase().includes(t) || (n.sd || []).some(l => l.toLowerCase().includes(t)))) hits.push(n); }); }
      const rank = n => ((n.n || '').toLowerCase().includes(t) ? 0 : 1000) + (n.t === 'Normal' ? 500 : 0) + (map.taken.has(n.id) ? 0 : (w && w.far.get(n.id)) || 99); hits.sort((a, b) => rank(a) - rank(b)); map.found = new Set(hits.map(n => n.id)); out.textContent = t.length < 2 ? '' : hits.length ? say(hits.length === 1 ? T.found1 : T.found, { n: num(hits.length) }) : T.foundNone; map.draw();
    }
    function step(d) { if (!hits.length) return; turnAt = (turnAt + d + hits.length) % hits.length; const n = hits[turnAt]; map.show(n.id); press(n.id); $('c-hunt-say').textContent = say(T.foundAt, { n: turnAt + 1, all: num(hits.length), name: n.n }); }
    hunt.addEventListener('input', seek); hunt.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') { hunt.value = ''; seek(); } });

    // ---------- tones: what each of yours does, and what each near one would add ----------
    const step3 = (v, a, b, c) => (v >= c ? 3 : v >= b ? 2 : v >= a ? 1 : 0), unsure = n => list(n.u).length > 0;
    // the passives near enough to look at: up to four points away, the way there counted with each
    const nearby = () => { const l = []; web.forEach(n => { const far = w.far.get(n.id); if (n.asc || n.attr || n.lock || n.t === 'ClassStart' || n.t === 'Socket' || n.x === undefined || !(n.sd || []).length || !far || far > 4 || map.taken.has(n.id)) return; l.push(n); }); return l.sort((x, y) => w.far.get(x.id) - w.far.get(y.id)); };
    // what a passive adds by itself, where the way to it already does something
    const itself = x => { const s = share(x.f); if (!x.way || x.way.err) return s; const t = share(x.way); return [s[0] / t[0], s[1] / t[1]]; };
    // the few that help you most now: the best for each point, each on a way of its own. The list beside the tree says the same ones
    function best(n) {
      const R = Q.known(), W = mode === 'all' && R.whole && R.whole.best, l = (W ? W.map(x => ({ id: x.id, f: x.f, ids: road(x.id) })) : Array.from(R.near).map(([id, x]) => ({ id, f: x.f, way: x.way, ids: x.ids }))).filter(x => !x.f.err && !x.f.through && !map.taken.has(x.id) && x.ids.length && !(web.get(x.id).sd || []).some(s => ASKS.test(s)));
      const P = Q.path && Q.path.now(), to = P && P.ids.length && (P.turn || mode === 'best' && !P.soft) && new Set(P.ids.map(plain)); if (to) { for (let i = l.length - 1; i >= 0; i--) if (!l[i].ids.every(k => to.has(plain(k)))) l.splice(i, 1); } // one answer at a time: nothing off the line, or off the finished tree, is starred
      const used = new Set(), out = [], pick = (k, most) => l.map(x => Object.assign(x, { s: share(x.f) })).filter(x => x.s[k] > 1.004 && itself(x)[k] > 1.002).sort((x, y) => (y.s[k] - 1) / y.ids.length - (x.s[k] - 1) / x.ids.length).forEach(x => { if (out.length >= most || x.ids.some(i => used.has(plain(i)))) return; x.ids.forEach(i => used.add(plain(i))); out.push(x); });
      const weak = Q.lens() === 'a' ? 0 : Q.frail(), keep = weak >= 0.5 ? Math.ceil(n / 3) : weak > 0 ? 1 : 0; pick(Q.lens() === 'a' ? 1 : 0, n - keep); if (keep) pick(1, out.length + keep); return out; // a character who is easy to kill gets one or two for staying alive among them
    }
    // the passives whose own words speak of the gem: the same kind of skill and the same kind of damage. It says nothing about how much they help
    const KIND = { Attack: /\battacks?\b/i, Spell: /\bspells?\b/i, Projectile: /\b(projectiles?|arrows?)\b/i, Melee: /\bmelee\b/i, Minion: /\bminions?\b/i, Totem: /\btotems?\b/i, Grenade: /\bgrenades?\b/i, Slam: /\bslams?\b/i, Warcry: /\bwarcr(y|ies)\b/i, Herald: /\bheralds?\b/i, Mark: /\bmarks?\b/i, Companion: /\bcompanions?\b/i, Channelling: /\bchannell?ing\b/i, Shapeshift: /\bshapeshift/i, Hazard: /\bhazards?\b/i, Plant: /\bplants?\b/i }, ALSO = { Area: /\barea (of effect|damage)\b/i, Chaining: /\bchain/i, Strike: /\bstrikes?\b/i };
    const ELEMENT = { Fire: /\b(fire|elemental)\b/i, Cold: /\b(cold|elemental)\b/i, Lightning: /\b(lightning|elemental)\b/i, Physical: /\bphysical\b/i, Chaos: /\bchaos\b/i }, HELD = ['Sword', 'Axe', 'Mace', 'Bow', 'Crossbow', 'Spear', 'Quarterstaff', 'Dagger', 'Claw', 'Flail', 'Wand', 'Sceptre'], GUARD = /resistance|damage taken|armour appl/i;
    const speaks = (l, tags, weapon) => { const has = k => tags.indexOf(k) >= 0, of = o => Object.keys(o).filter(k => o[k].test(l)); if (GUARD.test(l) || of(KIND).some(k => !has(k)) || HELD.some(h => new RegExp('\\b' + h + 's?\\b', 'i').test(l) && String(weapon || '').indexOf(h) < 0)) return false; const e = of(ELEMENT); if (e.length && !e.some(has)) return false; return e.length > 0 || of(KIND).concat(of(ALSO)).some(has); };
    function matching(b) { const x = b.mine ? Object.values(Q.skills() || {}).find(o => o.name === b.x.name) || b.x : b.x, tags = list(x.tags), out = new Set(); if (tags.length) web.forEach(n => { if (!n.asc && n.x !== undefined && (mode === 'all' || n.t !== 'Normal') && (n.sd || []).some(l => speaks(l, tags, x.weapon))) out.add(n.id); }); return out; }
    let mode = 'best', matched = '';
    function tones() {
      const b = Q.at(); if (!web || !w || !b) return; const R = Q.known(), all2 = mode === 'all'; map.tone = new Map();
      R.drop2 && R.drop2.forEach((f, id) => { const n = web.get(id), v = f.err ? 1 : worthOf(share(f)), much = 1 - v; if (n) map.tone.set(id, { mine: true, n: step3(much, 0.0005, 0.01, 0.03), say: much >= 0.0005 ? percent(1, v) : unsure(n) ? '?' : '' }); });
      const helps = (f, id, x) => { if (!f.err && !f.through && !map.tone.has(id) && !map.taken.has(id) && Q.care(x ? itself(x) : share(f)) > 0.002) map.tone.set(id, { n: 1 }); }; if (all2) { R.near.forEach((x, id) => helps(x.f, id, x)); if (R.whole) R.whole.f.forEach((f, id) => helps(f, id)); }
      // the stars stay where they were until the new ones are known, so they move once
      if (mode === 'off') map.star = new Map(); else if (R.done.near) map.star = new Map(best(all2 ? 8 : 5).map(x => { const k = x.s[1] > x.s[0] && x.s[0] < 1.004 || Q.lens() === 'a' ? 1 : 0; return [x.id, percent(1, x.s[k])]; }));
      const P = mode === 'off' ? null : Q.path ? Q.path.now() : R.path; map.soft = !!(P && P.soft); if (!P) { map.path = new Set(); map.back = new Set(); } else { map.path = new Set(P.ids.map(plain)); map.back = new Set(P.gone || []); } if (Q.path) Q.path.draw();
      const named = Array.from(map.star).map(([id, v]) => `${web.get(id).n} ${v}`); $('c-map').querySelector('canvas').setAttribute('aria-label', T.alt + (named.length ? ' ' + say(T.altStar, { list: named.join(', ') }) : '') + (P && (P.stops || []).length ? ' ' + say(T.altPath, { list: P.stops.map(i => web.get(i).n).join(', ') }) : ''));
      const of = [b.load, b.x.name, mode].join(); if (matched !== of) { matched = of; map.tag = mode === 'off' ? new Set() : matching(b); }
      idles(R); Q.paint('c-whole', gold); map.draw();
    }
    // the whole tree: every passive you don't have, by itself wherever it lies, and then the strongest of them with the way there
    const FAR = 40;
    const rest = () => { const l = []; web.forEach(n => { if (n.asc || n.attr || n.lock || n.t === 'ClassStart' || n.t === 'Socket' || n.x === undefined || !(n.sd || []).length || !(w.far.get(n.id) > 0) || map.taken.has(n.id)) return; l.push(n); }); return l; };
    // what each of these adds by itself, wherever it lies. Small ones that say the same are counted once
    async function price(l, R, set, on, tell) {
      const W = R.whole = R.whole || { f: new Map(), got: new Map(), at: 0 }, key = n => (n.t === 'Normal' ? n.sd.join('|') : String(n.id)), kinds = new Map(); l.forEach(n => { const k = key(n); if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(n.id); });
      const todo = []; kinds.forEach((ids, k) => { if (W.got.has(k)) ids.forEach(id => W.f.set(id, W.got.get(k))); else todo.push(k); }); W.n = kinds.size; W.at = kinds.size - todo.length; tell();
      for (let i = 0; i < todo.length && on(); i += 24) { const some = todo.slice(i, i + 24), r = await ask({ cmd: 'eval', through: set, sets: some.map(k => set.concat(kinds.get(k)[0])) }); if (!on()) return null; some.forEach((k, j) => { W.got.set(k, r[j]); kinds.get(k).forEach(id => W.f.set(id, r[j])); }); W.at += some.length; tell(); } return on() ? W : null;
    }
    async function all(R, set, on) {
      const l = rest(), W = await price(l, R, set, on, tones); if (!W) return;
      if (!on()) return; const own = f => (f.err ? 1 : worthOf(share(f))), some = l.filter(n => n.t !== 'Normal' && own(W.f.get(n.id)) > 1.002).map(n => ({ n, far: w.far.get(n.id), v: Math.log(own(W.f.get(n.id))) })).sort((a, b) => b.v / b.far - a.v / a.far).slice(0, FAR).concat(l.filter(n => n.t !== 'Normal' && own(W.f.get(n.id)) > 1.01).sort((a, b) => own(W.f.get(b.id)) - own(W.f.get(a.id))).slice(0, 12).map(n => ({ n, far: w.far.get(n.id) }))).filter((o, i, x) => x.findIndex(y => y.n.id === o.n.id) === i);
      const best = []; for (let i = 0; i < some.length && on(); i += 24) { const p = some.slice(i, i + 24), r = await ask({ cmd: 'eval', through: set, sets: p.map(o => set.concat(road(o.n.id))) }); if (!on()) return; p.forEach((o, j) => { if (!r[j].err) best.push({ id: o.n.id, far: o.far, f: r[j] }); }); } W.best = best; tones();
    }
    function gold() {
      const p = $('c-whole'), W = Q.known().whole; p.textContent = ''; box.dataset.gold = mode; if (mode === 'all' && !(W && W.best)) p.appendChild(el('span', 'calc-say', W && W.n ? Math.floor(W.at / W.n * 100) + '%' : ''));
      [['best', T.goldBest], ['all', T.goldAll], ['off', T.goldOff]].forEach(([k, name]) => { const x = button(name, () => { mode = k; tones(); if (k === 'all' && !Q.busy()) Q.ahead.run(); }, 'calc-free'); x.dataset.k = 'gold-' + k; x.setAttribute('aria-pressed', mode === k ? 'true' : 'false'); p.appendChild(x); });
    }
    // points that change neither figure by themselves. Most are the way to something, so only the notable ones are worth a look
    function idles(R) {
      const p = $('c-idle-say'), u = $('c-idle'), b = Q.at(); p.textContent = ''; if (!R.done.mine || !R.drop2) { u.hidden = true; return; } const none = []; R.drop2.forEach((f, id) => { if (f.err) return; const s = share(f); if (Math.abs(s[0] - 1) < 0.0005 && Math.abs(s[1] - 1) < 0.0005) none.push(web.get(id)); });
      const big = none.filter(n => n && !n.attr && n.t !== 'Normal' && n.t !== 'Socket'), attr = none.filter(n => n && n.attr).length; if (!none.length) { u.hidden = true; return; } p.appendChild(el('span', null, say(C.idleSay, { n: none.length, all: setOf(b).length, k: attr ? say(C.idleAttr, { n: attr }) : '' }) + ' '));
      if (big.length) { const x = button(shows ? C.idleHide : C.idleShow, () => { shows = !shows; Q.paint('c-idle-say', () => idles(Q.known())); }, 'btn-text calc-free'); x.dataset.k = 'idle'; x.setAttribute('aria-expanded', shows ? 'true' : 'false'); p.appendChild(x); }
      u.hidden = !shows || !big.length; u.textContent = ''; if (!u.hidden) big.forEach(n => { const li = el('li'), t = el('div'); t.appendChild(button(n.n, () => { map.show(n.id); press(n.id); }, 'btn-text calc-free')); (n.sd || []).forEach((l, i) => t.appendChild(el('p', 'cx-words', l + (list(n.u).indexOf(i + 1) >= 0 ? ' (' + T.unreadLine + ')' : '')))); li.appendChild(t); u.appendChild(li); });
    }

    // ---------- the ascendancy ----------
    // what comes with it because it lies on the way, by name, and how much of the gain is that
    const byWay = (b, g, v) => { const l = list(g.by).map(t => ascOf(b, t).name).filter(Boolean); return l.length || v > 1.0005 ? say(v > 1.0005 ? l.length ? C.ascByWorth : C.ascWayWorth : C.ascBy, { list: l.join(', '), v: percent(1, v) }) : ''; };
    const ascName = t => ascOf(Q.at(), t).name;
    function asc() {
      const b = Q.at(), p = $('c-asc'), out = $('c-asc-found'); if (!b || !b.web) return; p.textContent = ''; p.appendChild(el('b', null, C.asc));
      if (b.fixed) { p.appendChild(el('span', null, `${b.asc}. ${say(C.ascFixed, { all: ASC })}`)); out.hidden = true; return; }
      const s = el('select'); s.setAttribute('aria-label', C.asc); s.dataset.k = 'asc-name'; ['None'].concat(list(b.web.names)).forEach(n => s.appendChild(new Option(n === 'None' ? C.ascNone : n, n))); if (b.asc !== 'None' && !list(b.web.names).includes(b.asc)) s.appendChild(new Option(b.asc, b.asc)); s.value = b.asc; s.addEventListener('change', () => { const v = s.value; tries = v !== 'None'; change(z => ascend(z, v, []).then(() => '')); }); p.appendChild(s); if (b.asc === 'None') { out.hidden = true; return; }
      p.appendChild(el('span', null, say(b.mine ? C.ascPointsOwn : C.ascPoints, { n: b.web.spent || 0, all: ASC }))); const x = button(tries ? C.ascHide : C.ascNext, () => { tries = !tries; asc(); }, 'btn-text calc-free'); x.dataset.k = 'asc'; x.setAttribute('aria-expanded', tries ? 'true' : 'false'); p.appendChild(x);
      out.hidden = !tries; out.textContent = ''; if (!tries) return; const u = el('ul', 'cx-ascs'), R = Q.known(), got = list(R.asc), free = ASC - (b.web.spent || 0);
      const row = (t, v, act, on, note, by) => { const o = ascOf(b, t), li = el('li'), d = el('div'); d.appendChild(el('b', null, o.name)); if (o.of && o.of !== o.name) d.appendChild(el('span', 'cx-tag', o.of)); if (on) d.appendChild(el('span', 'cx-tag', C.ascTaken)); else if (note) d.appendChild(el('span', 'cx-tag', note)); list(o.sd).forEach(l => d.appendChild(el('p', 'cx-words', l))); if (C.ascKept[o.of] || C.ascKept[o.name]) d.appendChild(el('p', 'calc-say', C.ascKept[o.of] || C.ascKept[o.name])); if (list(o.sd).some(l => /^Grants Skill/.test(l))) d.appendChild(el('p', 'calc-say', C.ascSkill)); if (by) d.appendChild(el('p', 'calc-say', by)); li.appendChild(d); li.appendChild(el('span', on ? 'cx-worth' : 'cx-v ' + (v !== null && v > 1.0005 ? 'is-gain' : ''), v === null ? '' : Math.abs(v - 1) < 0.0005 ? C.nothing : percent(1, v))); li.appendChild(act); u.appendChild(li); };
      b.ascs.forEach(t => row(t, null, button(T.off, ascDrop(t), 'btn-text cx-act'), true));
      if (free <= 0) out.appendChild(el('p', 'calc-say', say(C.ascFull, { all: ASC }))); else { got.map(g => ({ g, v: worthOf(share(g.f)), own: worthOf(itself(g)) })).sort((m, n) => n.v - m.v).filter(o => o.v > 1.0005 && o.own > 1.0005).forEach(({ g, v, own }) => row(g.t, v, button(C.take, ascTake(g.t), 'btn-text cx-act'), false, say(g.n === 1 ? C.point : C.cost, { n: g.n }), byWay(b, g, v / own))); const dull = got.filter(g => { const s2 = share(g.f); const s3 = itself(g); return Math.abs(s2[0] - 1) < 0.0005 && Math.abs(s2[1] - 1) < 0.0005 || worthOf(s2) > 1.0005 && Math.abs(s3[0] - 1) < 0.0005 && Math.abs(s3[1] - 1) < 0.0005; }).map(g => ascName(g.t)); if (dull.length) out.appendChild(el('p', 'calc-say', say(C.ascDull, { list: dull.join(', ') }))); }
      if (!R.done.asc && free > 0) out.appendChild(el('p', 'calc-say', C.counting)); out.insertBefore(u, out.firstChild); if (got.length && free > 0) out.appendChild(el('p', 'calc-say', C.ascNote));
    }

    // ---------- a better tree for the same points ----------
    // search.js looks for the set of passives worth the most, given what each is worth now, and the engine measures whatever it finds. A passive that is
    // already taken gets a head start, larger or smaller, so the finds go from a few points moved to many.
    const FIXED = /spirit|movement speed|area of effect|projectile|arrow|pierc|chain|fork|cooldown|duration|curse|mark|aura|presence|companion|minion|totem|charges?\b|flask|charm|leech|recoup|regenerat|recover|rarity|stun|freez|immun|blind|maim|pin|slow|jewel|limit|trigger|instead|cannot/i;
    const SOMETIMES = /Recently|in the past|haven't|not on Low|on Full|on Low Mana|on Low Life|that are not|in your Presence|within 2 ?m|^Lose .* when you use/i, ALWAYS = /(you have|you've) Hit an Enemy Recently/i;
    const breathe = () => new Promise(r => setTimeout(r, 0));
    // on(): is the answer still wanted. It gives back the offers, or nothing if it was stopped before it had any
    async function find(goal, on, tell) {
        const b = Q.at(), set0 = setOf(b).slice(), base = b.now, now0 = set0.map(plain), has = new Set(now0), room = b.mine ? set0.length : Math.max(pointsAt(b.level), set0.length), far0 = w.far;
        const good = f => !f.err && [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].every(k => Math.max(0, f[k[1]] - f[k[0]]) <= Math.max(0, base[k[1]] - base[k[0]]) + 0.5) && (f.sp === undefined || f.sp >= Math.min(0, base.sp || 0) - 0.5) && dryOk(f);
        const long = f => { const p = Q.plan(f).dry; return p === null ? 1e9 : p; }, L0 = long(base), dryOk = f => { const l = long(f); return l >= 60 || l >= L0 * 0.9; };
        const val = f => [Math.log(f.d / base.d), Math.log(alive(f) / alive(base))];
        // what is near enough to matter, each passive with what it is worth alone
        const loose = new Set(Q.apart(set0)), ofSet = new Set(b.mine ? Q.list(b.o.ofset) : []), near = []; web.forEach(n => { if (n.asc || n.lock || n.t === 'ClassStart' || n.x === undefined || loose.has(n.id)) return; const far = far0.get(n.id); if (far !== undefined && far <= 9) near.push(n); });
        const at = new Map(near.map((n, i) => [n.id, i])), N = near.length, next = near.map(n => n.l.filter(k => at.has(k)).map(k => at.get(k))), first = near.map(n => (n.l.some(k => (web.get(k) || {}).start) || w.free.has(n.id) ? 1 : 0)), W = [new Float64Array(N), new Float64Array(N)];
        const words = n => (n.sd || []).join('\n'), never = near.map(n => (n.sd || []).some(l => SOMETIMES.test(l) && !ALWAYS.test(l)));
        const kinds = new Map(); near.forEach((n, i) => { if (has.has(n.id) || n.attr || n.t === 'Socket' || !words(n) || never[i]) return; const k = words(n); if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(i); }); const all = Array.from(kinds.values());
        for (let i = 0; i < all.length && on(); i += 40) { const some = all.slice(i, i + 40), r = await ask({ cmd: 'near', set: set0, add: some.map(l => near[l[0]].id) }); some.forEach((l, j) => { const f = r.add[j]; if (f && !f.err) { const v = val(f); l.forEach(k => { W[0][k] = v[0]; W[1][k] = v[1]; }); } }); tell(say(T.betterTry, { n: Math.round(Math.min(1, (i + 40) / all.length) * 70) })); }
        const held = [], mine = set0.filter(i => at.has(plain(i))), r0 = await ask({ cmd: 'near', set: set0, drop: mine }), locked = new Uint8Array(N);
        mine.forEach((i, j) => { const k = at.get(plain(i)), n = near[k], f = r0.drop[j]; if (!f || f.err) { locked[k] = 1; return; } const v = val(f); W[0][k] = -v[0]; W[1][k] = -v[1]; if (ofSet.has(n.id) || n.t === 'Socket' && (b.mine || Q.looseOnes(b).some(j => j.id === n.id)) || !n.attr && (n.t !== 'Normal' || words(n)) && Math.abs(v[0]) < 0.0005 && Math.abs(v[1]) < 0.0005 && FIXED.test(words(n))) { locked[k] = 1; held.push(n); } });
        const start = new Uint8Array(N); mine.forEach(i => { start[at.get(plain(i))] = 1; }); const free = room - (set0.length - mine.length), same = new Map(set0.map(i => [plain(i), i]));
        const g = goal[0] === 'a' ? 1 : 0, o = 1 - g, weak = g ? 0 : Q.frail(), sum = v => v[g] + 0.7 * weak * v[o], /* one who dies in a few hits is not made much easier to kill for more damage */ found = new Map(), key = l => l.map(plain).sort((x, y) => x - y).join(); let best = null;
        const full = s => { const l = set0.filter(i => !at.has(plain(i))); for (let i = 0; i < N; i++) if (s[i]) { const n = near[i]; l.push(same.has(n.id) ? same.get(n.id) : n.attr ? n.id + ':' + turnOf() : n.id); } return l; };
        async function measure(sets) { const fresh = sets.map(full).filter(l => !found.has(key(l)) && !Q.lost(set0, l).length); if (!fresh.length) return; const r = []; for (let i = 0; i < fresh.length && (on() || !i); i += 24) r.push(...await ask({ cmd: 'eval', sets: fresh.slice(i, i + 24) })); fresh.length = r.length; fresh.forEach((l, i) => note(l, r[i])); }
        function note(l, f) { const ids = new Set(l.map(plain)), v = f.err ? [-9, -9] : val(f); found.set(key(l), { l, f, v, moved: now0.filter(i => !ids.has(i)).length, added: l.filter(i => !has.has(plain(i))).length, ok: good(f) && v[g] > 0.004 && v[o] > -Math.max(0.01, Math.min(0.16, 0.16 * (1 - 0.9 * weak) + 0.06 * v[g], v[g] * 0.7)) }); }
        const STEPS = [0.03, 0.018, 0.011, 0.007, 0.004, 0.0022, 0.001, 0]; const MIX = [0.12, 0.6, 1.3];
        for (let pass = 0; pass < 4 && on(); pass++) {
          const sets = []; for (let s = 0; s < STEPS.length && on(); s++) { const x = new Float64Array(N); for (let q = 0; q < MIX.length && on(); q++) { for (let i = 0; i < N; i++) x[i] = locked[i] ? 9 : W[g][i] + MIX[q] * W[o][i] + (start[i] ? STEPS[s] : 0); sets.push(root.WIW_SEARCH({ n: N, next, first, w: x, start, points: free, rounds: 24, seed: s * 7 + q + 1 + pass * 31 }).set); await breathe(); } } if (!sets.length) break;
          await measure(sets); tell(say(T.betterTry, { n: 74 + pass * 7 })); const l = Array.from(found.values()); best = l.filter(x => x.ok).sort((x, y) => sum(y.v) - sum(x.v))[0];
          // passives help each other or get in each other's way: price them again from the best tree found, and meet in the middle
          const lead = best || l.sort((x, y) => (y.v[g] + 0.6 * y.v[o]) - (x.v[g] + 0.6 * x.v[o]))[0]; if (!lead) break; const ids = lead.l.map(String).filter(i => at.has(plain(i)) && !has.has(plain(i))), out2 = mine.filter(i => lead.l.map(plain).indexOf(plain(i)) < 0);
          if (ids.length + out2.length) { const r = await ask({ cmd: 'near', set: lead.l, drop: ids, add: out2 }), v0 = val(r.base); ids.forEach((i, j) => { if (!r.drop[j].err) { const v = val(r.drop[j]), k = at.get(plain(i)); [0, 1].forEach(q => { W[q][k] = (W[q][k] + v0[q] - v[q]) / 2; }); } }); out2.forEach((i, j) => { if (!r.add[j].err) { const v = val(r.add[j]), k = at.get(plain(i)); [0, 1].forEach(q => { W[q][k] = (W[q][k] + v[q] - v0[q]) / 2; }); } }); }
        }
        // the search above only looks near what is taken, and a tree that went astray early can't be mended from there: our own finished trees are weighed beside it, counted on this very character
        const keep = held.filter(n => n.t === 'Socket' || ofSet.has(n.id)).map(n => n.id), whole = (Q.path.finished(b)).map(l => l.filter(i => web.has(plain(i))).map(i => same.get(plain(i)) || i)).filter(l => l.length <= room && keep.every(i => l.some(k => plain(k) === i)) && !found.has(key(l)) && !Q.lost(set0, l).length);
        if (whole.length && on()) { const r = await ask({ cmd: 'eval', sets: whole }); whole.forEach((l, i) => { note(l, r[i]); const ids = new Set(l.map(plain)); Object.assign(found.get(key(l)), { ours: true, unknown: held.filter(n => !ids.has(n.id)) }); }); }
        // the offers: the least change that gets something, and each larger one only if it is well worth the more moving
        const sorted = Array.from(found.values()).filter(x => x.ok).sort((x, y) => x.moved + x.added - y.moved - y.added || sum(y.v) - sum(x.v)), offers = []; sorted.forEach(x => { const l = offers[offers.length - 1]; if (!l || sum(x.v) > sum(l.v) + 0.012) { if (l && x.moved + x.added <= (l.moved + l.added) + 2) offers.pop(); offers.push(x); } });
        while (offers.length > 4) { let k = 1, low = 1e9; for (let i = 1; i < offers.length - 1; i++) { const gain = sum(offers[i].v) - sum(offers[i - 1].v); if (gain < low) { low = gain; k = i; } } offers.splice(k, 1); }
        return { offers, held, base, set0 };
    }
    const names = l => { const big = l.filter(n => n.t !== 'Normal').map(n => n.n), small = l.length - big.length; return big.concat(small ? [say(small === 1 ? T.small1 : T.smalls, { n: small })] : []).join(', '); };
    const few = l => { const m = Array.from(new Set(l.map(n => (n.t === 'Socket' ? T.heldSocket : n.n)))); return m.length > 7 ? say(T.more, { list: m.slice(0, 6).join(', '), n: m.length - 6 }) : m.join(', '); };
    let half = false; // the answer on the page came from a search you stopped: the full one takes its place once it is there
    function tellBetter(r, stopped) {
      const { offers, held, base, set0 } = r, out = $('c-better-found'); out.hidden = false; if (full()) free();
      half = !!stopped; out.textContent = ''; if (stopped) out.appendChild(el('p', 'calc-say', C.betterStopped)); else if (!offers.length) out.appendChild(el('p', 'calc-say', T.betterNone)); const has = new Set(set0.map(plain)), ol = el('ol', 'calc-list calc-better');
      offers.forEach(x => {
        const ids = new Set(x.l.map(plain)), gone = set0.map(plain).filter(i => !ids.has(i)).map(i => web.get(i)), come = x.l.filter(i => !has.has(plain(i))), li = el('li'), t = el('div'); t.appendChild(el('b', null, gone.length ? say(gone.length === 1 ? T.move1 : T.move, { n: gone.length }) : say(T.spend, { n: come.length })));
        const [d, a] = [x.f.d / base.d, alive(x.f) / alive(base)]; t.appendChild(worth(d, a)); if (gone.length) t.appendChild(el('p', 'calc-words', say(T.giveUp, { list: names(gone) }))); if (come.length) t.appendChild(el('p', 'calc-words', say(T.takeUp, { list: names(come.map(i => web.get(plain(i)))) })));
        if (x.ours) t.appendChild(el('p', 'calc-say', [T.ours, x.unknown.length ? say(T.unknown, { list: few(x.unknown) }) : ''].filter(Boolean).join(' ')));
        const acts = el('div', 'calc-node-a'), see = button(T.see, () => { const on = see.getAttribute('aria-pressed') === 'true'; out.querySelectorAll('[aria-pressed]').forEach(z => z.setAttribute('aria-pressed', 'false')); if (on) showPlan(null); else {  see.setAttribute('aria-pressed', 'true'); showPlan({ gone: gone.map(n => n.id), come: come.map(plain) }); } }, 'btn'); see.setAttribute('aria-pressed', 'false'); acts.appendChild(see);
acts.appendChild(button(T.doIt, () => useTree(x), 'btn')); t.appendChild(acts); li.appendChild(t); ol.appendChild(li);
      });
      if (offers.length) { out.appendChild(ol); out.appendChild(el('p', 'calc-say', T.betterNote)); } if (offers.length && Q.at().mine) out.appendChild(el('p', 'calc-say', T.betterOne));
      if (held.length) { out.appendChild(el('p', 'calc-say', say(offers.some(x => x.ours) ? T.heldElse : T.held, { list: few(held) }))); }
      out.appendChild(button(T.close, () => { showPlan(null); out.hidden = true; }, 'btn-text cx-shut calc-free'));
    }
    const parts = (x, set0) => { const has = new Set(set0.map(plain)), ids = new Set(x.l.map(plain)); return { gone: set0.map(plain).filter(i => !ids.has(i)).map(i => web.get(i)), come: x.l.filter(i => !has.has(plain(i))).map(i => web.get(plain(i))) }; };
    function useTree(x) { showPlan(null); return change(z => { const ids = new Set(x.l.map(plain)); takeOff(z, setOf(z).map(plain).filter(i => !ids.has(i))); const at0 = new Set(setOf(z).map(plain)), rest = x.l.filter(i => !at0.has(plain(i))); takeOn(z, say(T.group, { list: names(rest.map(i => web.get(plain(i)))) }), rest); }); }
    function showPlan(p) { map.gone = new Set(p ? p.gone : []); map.come = new Set(p ? p.come : []); if (p) { free(); if (phone()) wide(true); setTimeout(() => map.fit(p.gone.concat(p.come), 700), 60); } map.draw(); }
    // pressed: what was already found while you looked, or a search with its progress shown
    const better = () => { if (!web || Q.busy()) return; const R = Q.known(), k = Q.aim(); if (R.tree[k]) return tellBetter(R.tree[k]); return work(async () => { const tell = Q.progress($('c-better-found')); showPlan(null); const r = await find(k, () => !Q.halt(), tell); if (!Q.halt()) R.tree[k] = r; tellBetter(r, Q.halt()); }); };
    $('c-better').addEventListener('click', better);

    // ---------- the buttons on the picture ----------
    // full screen is a page of its own to a phone's Back button, and nothing behind it can be reached with the keyboard
    let pushed = false, closing = false; const behind = yes => { for (let n = box; n && n !== doc.body; n = n.parentElement) Array.from(n.parentElement.children).forEach(s => { if (s !== n && !/^(SCRIPT|STYLE|LINK)$/.test(s.tagName)) s.inert = yes; }); };
    root.addEventListener('popstate', () => { if (closing) { closing = false; Q.keepAddress(); } else if (pushed) { pushed = false; wide(false); Q.keepAddress(); } });
    function wide(yes, then) {
      if (yes === full()) return; const held = map.moved(); if (yes) { try { history.pushState({ tree: true }, ''); pushed = true; } catch (e) { pushed = false; } } else if (pushed) { pushed = false; closing = true; history.back(); } behind(yes); box.classList.toggle('is-full', yes); doc.documentElement.classList.toggle('has-full', yes); $('c-map-full').textContent = yes ? T.small : T.big; sure = yes ? doc.activeElement : sure; map.size();
      if (yes) { box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); $('c-map-full').focus({ preventScroll: true }); } else { box.removeAttribute('role'); box.removeAttribute('aria-modal'); free(); if (sure && sure.focus) sure.focus({ preventScroll: true }); }
      setTimeout(() => { if (then) then(); else if (!held) map.fit(map.taken); }, 30); // moved by hand, the tree stays where you were looking
    }
    $('c-map-in').addEventListener('click', () => map.zoom(1.5)); $('c-map-out').addEventListener('click', () => map.zoom(1 / 1.5)); $('c-map-mine').addEventListener('click', () => { press(null); map.fit(map.taken); }); const undo = $('c-node-undo'); undo.addEventListener('click', () => { const after = () => { const f = doc.activeElement; if (!Q.hasUndo() && (f === undo || f === doc.body || !f)) box.querySelector('canvas').focus({ preventScroll: true }); }; Promise.resolve(Q.undoAny()).then(after, after); }); /* the last Undo goes from under the keyboard: the place is kept on the tree */ $('c-map-full').addEventListener('click', () => wide(!full())); $('c-map-open').addEventListener('click', () => wide(true));
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && (full() || box.contains(e.target))) { if (map.pin !== null) { free(); map.draw(); if (doc.activeElement === doc.body) $('c-map').querySelector('canvas').focus({ preventScroll: true }); } else if (full()) wide(false); else return; e.stopPropagation(); } });

    // ---------- when the build changes ----------
    let first = true, was = '';
    return {
      itself, byWay, better2() { const r = Q.known().tree[Q.aim()]; if (half && r && !$('c-better-found').hidden && !map.gone.size && !map.come.size) tellBetter(r); }, plan: p => { if (web) showPlan(p); }, fresh(all) { web = all; first = true; turned = null; seen = new Map(); map.tone = new Map(); map.star = new Map(); map.tag = new Set(); matched = ''; map.pin = map.at = null; map.set(all); seek(); if (!Q.cur()) { map.taken = new Set(); map.tone = new Map(); } map.give = new Set(); fill(); this.draw(); },
      draw() {
        const b = Q.cur(); if (!web || !b) return; const set = setOf(b); if (b.key !== was) { was = b.key; stamp++; seen = new Map(); map.gone = new Set(); map.come = new Set(); map.tone = new Map(); }
        w = ways(set); map.taken = lit(b); if (b.draft) { map.star = new Map(); map.tag = new Set(); matched = ''; } Q.paint('c-turned', changed); if (first) { first = false; map.fit(map.taken); } const p = $('c-map-sum'), all = pointsAt(b.draft ? Q.level() : b.level); p.textContent = ''; p.appendChild(el('span', set.length > all ? 'is-cost' : '', b.mine ? say(T.points, { n: set.length }) : set.length > all ? say(C.own.spentOver, { n: set.length, over: set.length - all }) : say(C.own.spent, { n: set.length, all }))); undo.classList.toggle('is-none', !Q.hasUndo()); undo.classList.toggle('calc-free', !!b.draft); // Undo is in the strip, one press away at every size
        if (b.draft) { look(now()); return; } [[T.damage, b.start.d, b.now.d], [T.alive, Q.truly(b.start), Q.truly(b.now)]].forEach(([name, x, y]) => { const o = el('span', null, name + ' ' + num(y) + ' '); if (b.touched && Math.abs(y / x - 1) > 0.0005) o.appendChild(el('span', y > x ? 'is-gain' : 'is-cost', percent(x, y))); p.appendChild(o); });
        look(now()); map.draw();
      },
      idle() { look(now()); }, asc: () => Q.paint('c-asc', asc), tones, quiet: () => mode === 'off', mark: mark2, marks, nearby, road, spare, all, price, whole: () => mode === 'all', best, find, parts, names, useTree, better, map, turnOf, wide, act, hangs: withOut, ways: () => w, unsure, fixed: t => FIXED.test(t), sure: n => !unsure(n) && !(n.sd || []).some(l => FIXED.test(l) || Q.RECOVERS.test(l) || ASKS.test(l)),
      reach(ids) { map.reach(Array.from(map.taken).concat(ids.map(plain))); }, // the way to the next stop, in view
      show(id) { $('c-tree').scrollIntoView({ block: 'start' }); map.show(id); press(id); }
    };
  };
})(window);
