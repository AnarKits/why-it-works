/*
  todo.js: everything you changed since the build was opened, as a list to take to the game: the passives to give back, the ones to take in an order
  the tree allows, then gems, what runs beside them, gear, and the lines still to find. It compares the build with the one you started from and asks the engine nothing.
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
    // the notable passive a socket is closest to, to find it by
    const near = (web, id) => { const s = web.get(id); let best = null, d = Infinity; if (s) web.forEach(n => { if (n.t !== 'Notable' || n.asc) return; const e = (n.x - s.x) ** 2 + (n.y - s.y) ** 2; if (e < d) { d = e; best = n; } }); return best ? best.n : ''; };
    // the steps, each a heading and what falls under it
    function steps(b) {
      const z = b.mine ? b.zero : Object.assign({}, b.zero, { tree: 'none', taken: [], cut: [], gems: [], asc: 'None', ascs: [] }), web = Q.web(), out = [], was = setOf(Object.assign({}, b, z)), now = setOf(b), had = new Map(was.map(i => [plain(i), String(i)])), has = new Map(now.map(i => [plain(i), String(i)])), attr = i => C.map.attributes[+String(i).split(':')[1] - 1];
      const name = id => { const n = web && web.get(id), i = has.get(id) || had.get(id); return !n ? '' : n.attr && attr(i) ? say(T.point, { a: attr(i) }) : n.n; };
      const gone = Array.from(had.keys()).filter(i => !has.has(i)), come = Array.from(has.keys()).filter(i => !had.has(i)), same = l => { const m = new Map(); l.forEach(n => m.set(n, (m.get(n) || 0) + 1)); return Array.from(m, ([n, k]) => (k > 1 ? `${n} \u00d7${k}` : n)).join(', '); };
      if (web && gone.length) out.push([say(gone.length === 1 ? T.back1 : T.back, { n: gone.length }), [same(gone.sort((x, y) => (web.get(x).t === 'Normal') - (web.get(y).t === 'Normal')).map(name))]]);
      // passives only a jewel lets you take come after it: the ordinary ones, the jewel and where it goes, then those
      const by = web && come.length ? order(web, Array.from(has.keys()).filter(i => had.has(i)), come) : [], loose = by.loose || [], firm = by.filter(l => l !== loose), n1 = come.length - loose.length, put = loose.length ? Q.looseOnes(b).filter(j => b.items[j.k] && (z.items[j.k] || {}).raw !== j.raw) : [];
      if (n1) out.push([say(n1 === 1 ? T.take1 : T.take, { n: n1 }), firm.map(l => same(l.map(name)))]); if (put.length) out.push([T.jewel, put.map(j => say(T.jewelAt, { a: b.items[j.k].name, b: near(web, j.id) }))]); if (loose.length) out.push([say(loose.length === 1 ? T.loose1 : T.loose, { n: loose.length }), [loose.map(name).join(', ')]]);
      const turned = Array.from(has.keys()).filter(i => had.has(i) && had.get(i) !== has.get(i) && attr(has.get(i))); if (turned.length) out.push([say(turned.length === 1 ? T.turn1 : T.turn, { n: turned.length }), [same(turned.map(i => attr(has.get(i))))]]);
      const asc = b.ascs.filter(t => z.ascs.indexOf(t) < 0).map(t => Q.ascOf(b, t).name), left = b.asc !== z.asc && z.asc !== 'None', off = z.ascs.filter(t => left || b.ascs.indexOf(t) < 0).map(t => Q.ascOf(b, t).name).filter(Boolean); if (off.length || left) out.push([left ? say(T.ascLeave, { a: z.asc }) : T.ascOff, off.length ? [off.join(', ')] : []]); if (b.asc !== z.asc && b.asc !== 'None' || asc.length) out.push([say(T.asc, { a: b.asc }), asc.length ? [asc.join(', ')] : []]);
      const gems = [0, 1, 2, 3, 4].filter(i => (z.gems[i] || '') !== (b.gems[i] || '')).map(i => (b.gems[i] ? z.gems[i] ? say(T.swap, { a: b.gems[i], b: z.gems[i] }) : say(T.add, { a: b.gems[i] }) : say(T.off, { a: z.gems[i] }))), g = b.extra.gem; if (g) gems.push(say(T.level, { a: b.x.name, n: g.level, q: g.quality })); if (gems.length) out.push([say(T.gems, { a: b.x.name }), gems]);
      const run = b.extra.add.map(n => say(T.start, { a: n })).concat(b.extra.off.map(k => { const o = Q.also.own(k); return o ? say(o.was ? T.stop : T.start, { a: o.n }) : ''; }).filter(Boolean)); if (run.length) out.push([T.beside, run]);
      const gear = Object.keys(b.items).filter(s => (z.items[s] || {}).raw !== b.items[s].raw && !put.some(j => j.k === s)).map(s => { const x = b.items[s], raw = x.raw.split('\n'), old = ((z.items[s] || {}).raw || b.own[s] || '').split('\n'), gone = Q.noAnoint(x.raw) === Q.noAnoint((z.items[s] || {}).raw || b.own[s]) && !/Allocates /.test(x.raw) && (/Allocates (.+?)(?: \(enchant\))?$/m.exec(old.join('\n')) || [])[1], added = raw.filter((l, i) => /^(Rune: |\{enchant\}Allocates )/.test(l) && raw.filter((m, k) => m === l && k <= i).length > old.filter(m => m === l).length).map(l => l.replace(/^Rune: |^\{enchant\}/, '')); return `${cap(slotName(s))}: ${gone ? say(T.without, { a: gone }) : [x.name && !(b.own[s] || '').includes(x.name) ? x.name : '', added.join(', ')].filter(Boolean).join(', ') || x.name || T.changed}${Q.JEWEL.test(s) && /^Rarity: MAGIC/.test(x.raw) ? '. ' + raw.slice(raw.findIndex(l => /^Implicits: /.test(l)) + 1).join('. ') : ''}`; }).concat(Object.keys(b.bare).filter(s => b.bare[s] && !z.bare[s]).map(s => say(T.bare, { a: cap(slotName(s)) })));
      if (gear.length) out.push([T.gear, gear]); const lines = b.lines.filter(l => !z.lines.some(o => o.text === l.text)).map(l => l.text); if (lines.length) out.push([T.lines, lines]); return out;
    }
    const total = b => [[T.damage, b.zeroNow.d, b.now.d], [T.alive, Q.truly(b.zeroNow), Q.truly(b.now)]].map(([n, x, y]) => `${n} ${percent(x, y)}`).join(', ');
    const words = (b, l) => [say(T.title, { a: b.x.name })].concat(l.flatMap(([h, p], i) => [`${i + 1}. ${h}`].concat(p.map(x => '   ' + x))), `${T.sum} ${total(b)}.`).join('\n');
    function make() {
      const box = $('c-todo'), b = Q.at(); box.textContent = ''; box.hidden = !b || !b.touched && b.mine || !b.zero || !!b.squire; if (box.hidden) return; const l = steps(b); if (!l.length) { box.hidden = true; return; }
      const go = button(shown ? T.hide : T.name, () => { shown = !shown; draw(); }, 'btn-text calc-free'); go.dataset.k = 'todo'; go.setAttribute('aria-expanded', shown ? 'true' : 'false'); box.appendChild(go); if (!shown) return;
      const o = el('ol', 'cx-todo'); l.forEach(([h, p]) => { const li = el('li'); li.appendChild(el('b', null, h)); p.forEach(x => li.appendChild(el('span', null, x))); o.appendChild(li); }); box.appendChild(o);
      box.appendChild(el('p', 'calc-say', `${T.sum} ${total(b)}.` + (b.start !== b.zeroNow ? ' ' + T.fromOpen : '') + (JSON.stringify(b.conf) !== JSON.stringify(b.zero.conf) ? ' ' + T.assumed : ''))); const s = el('p', 'calc-say'); s.setAttribute('role', 'status'); const t = el('textarea', 'calc-free'); t.rows = 6; t.readOnly = true; t.hidden = true; t.setAttribute('aria-label', T.name);
      const c = button(T.copy, () => { const text = words(b, l); Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => { s.textContent = T.copied; }, () => { t.value = text; t.hidden = false; t.focus(); t.select(); s.textContent = T.byHand; }); }, 'btn calc-free'); c.dataset.k = 'todo-copy'; box.appendChild(c); box.appendChild(t); box.appendChild(s);
    }
    const draw = () => Q.paint('c-todo', make);
    return { draw, open() { shown = true; draw(); $('c-todo').scrollIntoView({ block: 'center' }); }, steps, words, order, forget() { shown = false; } };
  };
})(window);
