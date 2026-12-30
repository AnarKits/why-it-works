/*
  todo.js: everything you changed since the build was opened, as a list to take to the game: the passives to give back, the ones to take in an order
  the tree allows, then gems, what runs beside them, gear, and the lines still to find. It compares the build with the one you started from. The passives are put in order
  of what each road gives for its points, with the damage after each: that is asked of the engine once the list is open, and until then they stand nearest first.
*/
(function (root) {
  'use strict';
  root.WIW_TODO = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, setOf, plain, list, slotName } = Q, T = C.todo, cap = t => t.replace(/^./, c => c.toUpperCase()); let shown = false;
    // passives in an order you can take them in: along one way to its end, then the next
    function order(web, from, come) {
      const near = new Map(), link = (a, b) => { if (!near.has(a)) near.set(a, []); near.get(a).push(b); }; web.forEach(n => list(n.e).forEach(([to]) => { link(n.id, to); link(to, n.id); }));
      const want = new Set(come), have = new Set(from); web.forEach(n => { if (n.start) have.add(n.id); }); const out = [];
      while (want.size) {
        const back = new Map(), line = Array.from(have); let end = null; const seen = new Set(line);
        for (let i = 0; i < line.length && end === null; i++) for (const to of near.get(line[i]) || []) { if (seen.has(to) || !want.has(to)) continue; seen.add(to); back.set(to, line[i]); line.push(to); if ((web.get(to) || {}).t !== 'Normal') { end = to; break; } }
        if (end === null) { const last = line[line.length - 1]; if (!want.has(last)) { out.loose = Array.from(want); out.push(out.loose); break; } end = last; }
        const way = []; for (let k = end; back.has(k); k = back.get(k)) way.unshift(k); way.forEach(k => { want.delete(k); have.add(k); }); out.push(way);
      }
      return out;
    }
    // the same passives, the road that gives most for each point first. A road ends at a named passive, or at a small one next to what is taken. An old answer is good enough to say which few are worth asking again
    async function worthFirst(b, on) {
      const web = Q.web(), { was, now } = both(b), had = new Set(was.map(plain)), mark = new Map(now.map(i => [plain(i), i])), kept = now.filter(i => had.has(plain(i))), come = Array.from(mark.keys()).filter(i => !had.has(i)), first = order(web, kept.map(plain), come), want = new Set(first.filter(l => l !== first.loose).flat()); if (!want.size) return { ways: [] };
      const near = new Map(), link = (a, c) => { if (!near.has(a)) near.set(a, []); near.get(a).push(c); }, have = new Set(kept.map(plain)), set = kept.slice(), old = new Map(), ways = [], big = i => web.get(i).t !== 'Normal'; web.forEach(n => { if (n.start) have.add(n.id); list(n.e).forEach(([to]) => { link(n.id, to); link(to, n.id); }); });
      let f0 = (await Q.ask({ cmd: 'eval', sets: [set] }))[0]; if (!on() || f0.err) return null; const start = f0;
      while (want.size) {
        const back = new Map(), line = Array.from(have), far = new Map(line.map(i => [i, 0])), l = []; for (let i = 0; i < line.length; i++) for (const k of near.get(line[i]) || []) { if (far.has(k) || !want.has(k)) continue; far.set(k, far.get(line[i]) + 1); back.set(k, line[i]); line.push(k); if (big(k) || far.get(k) === 1) { const way = []; for (let j = k; back.has(j); j = back.get(j)) way.unshift(j); l.push({ k, way }); } }
        if (!l.length) return null; const guess = o => old.get(o.k) / o.way.length, some = l.filter(o => !old.has(o.k)).concat(l.filter(o => old.has(o.k)).sort((p, q) => guess(q) - guess(p)).slice(0, 6)), r = await Q.ask({ cmd: 'eval', sets: some.map(o => set.concat(o.way.map(i => mark.get(i)))) }); if (!on()) return null;
        some.forEach((o, i) => { o.f = r[i]; o.v = r[i].err ? 0 : Q.care([r[i].d / Math.max(1e-9, f0.d), Q.truly(r[i]) / Q.truly(f0)]); old.set(o.k, o.v); }); const asked = some.filter(o => !o.f.err); if (!asked.length) return null;
        const top = asked.filter(o => o.v > 0.0005).sort((p, q) => q.v / q.way.length - p.v / p.way.length)[0] || asked.sort((p, q) => big(q.k) - big(p.k) || p.way.length - q.way.length)[0]; top.way.forEach(i => { want.delete(i); have.add(i); set.push(mark.get(i)); }); f0 = top.f;
        const last = ways[ways.length - 1]; if (last && !last.big) { last.ids.push(...top.way); last.big = big(top.k); last.f = f0; } else ways.push({ ids: top.way.slice(), big: big(top.k), f: f0 }); // small ones on their own go with the next named one
      }
      return { ways, start, loose: first.loose };
    }
    const opened = b => (b.mine ? b.zero : Object.assign({}, b.zero, { tree: 'none', taken: [], cut: [], gems: [], asc: 'None', ascs: [] })), both = b => ({ was: setOf(Object.assign({}, b, opened(b))), now: setOf(b) });
    // from which level there are points enough for n passives
    const levelFor = n => { let l = 1; while (l < 100 && Q.pointsAt(l) < n) l++; return l; };
    // the notable passive a socket is closest to, to find it by
    const near = (web, id) => { const s = web.get(id); let best = null, d = Infinity; if (s) web.forEach(n => { if (n.t !== 'Notable' || n.asc) return; const e = (n.x - s.x) ** 2 + (n.y - s.y) ** 2; if (e < d) { d = e; best = n; } }); return best ? best.n : ''; };
    // the steps, each a heading and what falls under it
    function steps(b) {
      const z = opened(b), web = Q.web(), out = [], { was, now } = both(b), R = Q.known(), O = R.order, had = new Map(was.map(i => [plain(i), String(i)])), has = new Map(now.map(i => [plain(i), String(i)])), attr = i => C.map.attributes[+String(i).split(':')[1] - 1];
      const name = id => { const n = web && web.get(id), i = has.get(id) || had.get(id); return !n ? '' : n.attr && attr(i) ? say(T.point, { a: attr(i) }) : n.n; };
      const gone = Array.from(had.keys()).filter(i => !has.has(i)), come = Array.from(has.keys()).filter(i => !had.has(i)), same = l => { const m = new Map(); l.forEach(n => m.set(n, (m.get(n) || 0) + 1)); return Array.from(m, ([n, k]) => (k > 1 ? `${n} \u00d7${k}` : n)).join(', '); };
      if (web && gone.length) out.push([say(gone.length === 1 ? T.back1 : T.back, { n: gone.length }), [same(gone.sort((x, y) => (web.get(x).t === 'Normal') - (web.get(y).t === 'Normal')).map(name))]]);
      // passives only a jewel lets you take come after it: the ordinary ones, the jewel and where it goes, then those
      const by = web && come.length ? order(web, Array.from(has.keys()).filter(i => had.has(i)), come) : [], loose = by.loose || [], firm = by.filter(l => l !== loose), n1 = come.length - loose.length, put = loose.length ? Q.looseOnes(b).filter(j => b.items[j.k] && (z.items[j.k] || {}).raw !== j.raw) : [];
      let spent = 0; if (n1) out.push([say(n1 === 1 ? T.take1 : T.take, { n: n1 }), O && O.ways.length ? O.ways.map(w => { spent += w.ids.length; const top = w.big ? w.ids[w.ids.length - 1] : null, rest = same(w.ids.filter(i => i !== top).map(name)); return { t: top ? name(top) : rest, way: top ? rest : '', v: num(w.f.d), at: was.length || b.mine ? '' : say(T.by, { n: levelFor(spent) }) }; }) : firm.map(l => same(l.map(name))), O && O.ways.length ? say(T.after, { d: num(O.start.d), n: b.level }) : '']); if (put.length) out.push([T.jewel, put.map(j => say(T.jewelAt, { a: b.items[j.k].name, b: near(web, j.id) }))]); if (loose.length) out.push([say(loose.length === 1 ? T.loose1 : T.loose, { n: loose.length }), [loose.map(name).join(', ')]]);
      const turned = Array.from(has.keys()).filter(i => had.has(i) && had.get(i) !== has.get(i) && attr(has.get(i))); if (turned.length) out.push([say(turned.length === 1 ? T.turn1 : T.turn, { n: turned.length }), [same(turned.map(i => attr(has.get(i))))]]);
      const asc = b.ascs.filter(t => z.ascs.indexOf(t) < 0).map(t => Q.ascOf(b, t).name), left = b.asc !== z.asc && z.asc !== 'None', off = z.ascs.filter(t => left || b.ascs.indexOf(t) < 0).map(t => Q.ascOf(b, t).name).filter(Boolean); if (off.length || left) out.push([left ? say(T.ascLeave, { a: z.asc }) : T.ascOff, off.length ? [off.join(', ')] : []]); if (b.asc !== z.asc && b.asc !== 'None' || asc.length) out.push([say(T.asc, { a: b.asc }), asc.length ? [asc.join(', ')] : []]);
      const adds = i => { const f = !z.gems[i] && b.gems[i] && R.drop.get(i); return f && !f.err && f.d > 0 ? b.now.d / f.d : 0; }, gem = i => (b.gems[i] ? z.gems[i] ? say(T.swap, { a: b.gems[i], b: z.gems[i] }) : say(T.add, { a: b.gems[i] }) : say(T.off, { a: z.gems[i] })), g = b.extra.gem;
      const gems = [0, 1, 2, 3, 4].filter(i => (z.gems[i] || '') !== (b.gems[i] || '')).sort((i, j) => adds(j) - adds(i)).map(i => { const t = gem(i), v = adds(i); return v > 1.0005 ? { t, v: percent(1, v) } : t; }); if (g) gems.push(say(T.level, { a: b.x.name, n: g.level, q: g.quality })); if (gems.length) out[b.mine ? 'push' : 'unshift']([say(T.gems, { a: b.x.name }), gems, gems.some(x => x.v) ? T.gemsAdd : '']); // a build of ours is read from the first gem on
      const run = b.extra.add.map(n => say(T.start, { a: n })).concat(b.extra.off.map(k => { const o = Q.also.own(k); return o ? say(o.was ? T.stop : T.start, { a: o.n }) : ''; }).filter(Boolean)); if (run.length) out.push([T.beside, run]);
      const gear = Object.keys(b.items).filter(s => (z.items[s] || {}).raw !== b.items[s].raw && !put.some(j => j.k === s)).map(s => { const x = b.items[s], raw = x.raw.split('\n'), old = ((z.items[s] || {}).raw || b.own[s] || '').split('\n'), gone = Q.noAnoint(x.raw) === Q.noAnoint((z.items[s] || {}).raw || b.own[s]) && !/Allocates /.test(x.raw) && (/Allocates (.+?)(?: \(enchant\))?$/m.exec(old.join('\n')) || [])[1], added = raw.filter((l, i) => /^(Rune: |\{enchant\}Allocates )/.test(l) && raw.filter((m, k) => m === l && k <= i).length > old.filter(m => m === l).length).map(l => l.replace(/^Rune: |^\{enchant\}/, '')); return `${cap(slotName(s))}: ${gone ? say(T.without, { a: gone }) : [x.name && !(b.own[s] || '').includes(x.name) ? x.name : '', added.join(', ')].filter(Boolean).join(', ') || x.name || T.changed}${Q.JEWEL.test(s) && /^Rarity: MAGIC/.test(x.raw) ? '. ' + raw.slice(raw.findIndex(l => /^Implicits: /.test(l)) + 1).join('. ') : ''}`; }).concat(Object.keys(b.bare).filter(s => b.bare[s] && !z.bare[s]).map(s => say(T.bare, { a: cap(slotName(s)) })));
      if (gear.length) out.push([T.gear, gear]); const lines = b.lines.filter(l => !z.lines.some(o => o.text === l.text)).map(l => l.text); if (lines.length) out.push([T.lines, lines]); return out;
    }
    const total = b => [[T.damage, b.zeroNow.d, b.now.d], [T.alive, Q.truly(b.zeroNow), Q.truly(b.now)]].map(([n, x, y]) => `${n} ${percent(x, y)}`).join(', ');
    const words = (b, l) => [say(T.title, { a: b.x.name })].concat(l.flatMap(([h, p], i) => [`${i + 1}. ${h}`].concat(p.map(x => '   ' + (x.t ? [x.way ? say(T.way, { a: x.t, b: x.way }) : x.t, x.v].concat(x.at || []).join(', ') : x)))), `${T.sum} ${total(b)}.`).join('\n');
    function make() {
      const box = $('c-todo'), b = Q.at(); box.textContent = ''; box.hidden = !b || !b.touched && b.mine || !b.zero || !!b.squire; if (box.hidden) return; const l = steps(b); if (!l.length) { box.hidden = true; return; }
      const go = button(shown ? T.hide : T.name, () => { shown = !shown; draw(); if (shown) Q.ahead.now('order'); }, 'btn-text calc-free'); go.dataset.k = 'todo'; go.setAttribute('aria-expanded', shown ? 'true' : 'false'); box.appendChild(go); if (!shown) return;
      const o = el('ol', 'cx-todo'); l.forEach(([h, p, more]) => { const li = el('li'); li.appendChild(el('b', null, h)); if (more) li.appendChild(el('span', 'calc-where', more)); p.forEach(x => { const s = el('span', x.t ? 'cx-step' : null, x.t ? '' : x); if (x.t) { s.appendChild(el('span', null, x.t)); s.appendChild(el('b', 'cx-v', x.v)); if (x.way || x.at) { s.appendChild(el('span', 'cx-way', x.way)); s.appendChild(el('i', 'calc-where', x.at)); } } li.appendChild(s); }); o.appendChild(li); }); box.appendChild(o);
      if (b.touched || b.mine) box.appendChild(el('p', 'calc-say', `${T.sum} ${total(b)}.` + (b.start !== b.zeroNow ? ' ' + T.fromOpen : '') + (JSON.stringify(b.conf) !== JSON.stringify(b.zero.conf) ? ' ' + T.assumed : ''))); const s = el('p', 'calc-say'); s.setAttribute('role', 'status'); const t = el('textarea', 'calc-free'); t.rows = 6; t.readOnly = true; t.hidden = true; t.setAttribute('aria-label', T.name);
      const c = button(T.copy, () => { const text = words(b, l); Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => { s.textContent = T.copied; }, () => { t.value = text; t.hidden = false; t.focus(); t.select(); s.textContent = T.byHand; }); }, 'btn calc-free'); c.dataset.k = 'todo-copy'; box.appendChild(c); box.appendChild(t); box.appendChild(s);
    }
    const draw = () => Q.paint('c-todo', make);
    return { draw, find: worthFirst, wanted: () => shown, open() { shown = true; draw(); Q.ahead.now('order'); $('c-todo').scrollIntoView({ block: 'center' }); }, steps, words, order, forget() { shown = false; } };
  };
})(window);
