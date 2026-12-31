/*
  own.js: a build of your own. Pick a class and an ascendancy, spend points on the tree by hand, and pick a main skill whenever you like. Until there is a
  main skill nothing is worked out, so the engine isn't loaded: the tree is drawn from assets/calc/tree.json. With one, calc.js opens the engine on the class picked, with the
  points already spent. It also looks after the picture of the whole tree: which ascendancy is in the middle, and which passives change with the class.
*/
(function (root) {
  'use strict';
  root.WIW_OWN = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, list, plain, setOf, change, ASC, POINTS } = Q, T = C.own, who = $('c-who'), info = $('c-who-info');
    let all = [], byId = new Map(), asc = [], classes = [], opened = false, full = false;
    const text = x => String(x || '').replace(/[<>{}\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').slice(0, 60).trim();

    function ready(d) {
      all = d.nodes; all.forEach(n => { n.t = n.t || 'Normal'; n.sd = n.sd || []; n.e = n.e || []; n.l = []; byId.set(n.id, n); }); all.forEach(n => n.e.forEach(([to]) => { const o = byId.get(to); if (o) { n.l.push(to); o.l.push(n.id); } }));
      classes = Array.from(new Set(d.asc.map(a => a.c)));
      asc = d.asc.map((a, i) => { const own = all.filter(n => n.a === i), twin = own.length ? undefined : d.asc.findIndex((b, k) => k !== i && b.x === a.x && b.y === a.y || k !== i && a.n.endsWith(' ' + b.n)), s = byId.get(a.s); return Object.assign({}, a, { twin: twin < 0 ? undefined : twin, s: [s.x, s.y], nodes: (twin === undefined ? own : all.filter(n => n.a === twin)).map(n => as(n, a.n)) }); });
      classes.forEach(c => { const g = document.createElement('optgroup'); g.label = c; asc.forEach(a => { if (a.c === c) g.appendChild(new Option(a.n, c + '|' + a.n)); }); g.appendChild(new Option(say(T.noAsc, { c }), c + '|None')); who.appendChild(g); });
      if (Q.picture.map) Q.picture.map.world(asc);
    }
    const as = (n, c) => (n.v && n.v[c] ? Object.assign({}, n, { n: n.v[c][0], sd: n.v[c][1], was: n.n }) : n); // what a passive is for this class or ascendancy
    // the tree of one class as the engine would give it, without the engine
    const hidden = (id, a) => { const n = byId.get(id); return !n || !!(n.lock && !(n.lock === 'Oracle' && a === 'Oracle')); }; // granted by an ascendancy or an item
    function webOf(c, a) { return new Map(all.filter(n => n.a === undefined).map(n => { const o = as(n, c); return [n.id, Object.assign({}, o, { l: n.l, start: !!(n.c && n.c.includes(c)), hid: hidden(n.id, a), was: undefined })]; })); }
    const ascAt = name => asc.find(a => a.n === name), ascNode = id => { const b = Q.cur(), a = b && ascAt(b.asc); return a ? a.nodes.find(n => n.id === id) : null; };

    // ---------- the ascendancy's own small tree ----------
    // which of its passives are taken, the way to each with them, and what they cost
    function taken(name, ids) {
      const a = ascAt(name), lit = new Set(); if (!a) return { lit, cost: 0 }; const at = new Map(a.nodes.map(n => [n.id, n])), first = a.nodes.find(n => n.t === 'AscendClassStart');
      ids.map(plain).forEach(id => { road(at, first, lit, id).forEach(k => lit.add(k)); }); return { lit, cost: Array.from(lit).filter(k => !at.get(k).free).length };
    }
    function road(at, first, lit, id) { // the shortest way from what is taken
      if (lit.has(id) || !at.has(id)) return []; const from = new Map([[first.id, 0]]); lit.forEach(k => from.set(k, 0)); let ring = Array.from(from.keys());
      while (ring.length && !from.has(id)) { const out = []; ring.forEach(k => at.get(k).l.forEach(j => { if (at.has(j) && !from.has(j)) { from.set(j, k); out.push(j); } })); ring = out; } if (!from.has(id)) return []; const l = []; for (let k = id; from.get(k); k = from.get(k)) l.push(k); return l;
    }
    // pressed on the tree or in the list: take it with the way to it, or give it back. t: its number, with which of its choices behind it
    const spentOf = b => (b.draft ? taken(b.asc, b.ascs).cost : (b.web || {}).spent || 0), isOn = (b, id) => (b.draft ? b.ascs.map(plain).includes(id) : taken(b.asc, b.ascs).lit.has(id));
    function costOf(b, id) { const a = ascAt(b.asc), at = new Map(a.nodes.map(n => [n.id, n])); return road(at, a.nodes.find(n => n.t === 'AscendClassStart'), taken(b.asc, b.ascs).lit, id).filter(k => !at.get(k).free).length; }
    function rivals(id) { const a = ascAt(Q.cur().asc), at = new Map(a.nodes.map(n => [n.id, n])), gate = at.get(id).l.map(k => at.get(k)).find(n => n && n.one); return gate ? gate.l.filter(k => k !== id && at.get(k).free) : []; }
    // is there a point left for it, once the ones it can't stand beside are given back
    const fits = (b, id) => { if (b.ascs.some(x => plain(x) === id)) return true; const off = rivals(id); return taken(b.asc, b.ascs.filter(x => !off.includes(plain(x))).concat(String(id))).cost <= ASC; };
    // a lit one you never picked: the names of the ones it is the way to
    function leans(b, id) { const a = ascAt(b.asc), lit = l => taken(b.asc, l).lit.has(id), l = b.ascs.filter(t => plain(t) !== id && !lit(b.ascs.filter(x => x !== t))); return (l.length ? l : b.ascs.filter(t => plain(t) !== id && lit([t]))).map(t => (a.nodes.find(n => n.id === plain(t)) || {}).n).filter(Boolean); }
    function ascPress(id, choice) {
      const b = Q.cur(), t = choice ? id + ':' + choice : String(id), had = b.ascs.find(x => plain(x) === id), off = had === undefined ? rivals(id) : []; full = !fits(b, id); if (full) { card(); return; } if (!b.draft) return had !== undefined && String(had) === t ? Q.ascDrop(had)() : Q.ascTake(t)();
      return change(z => { if (had !== undefined && String(had) === t) z.ascs = z.ascs.filter(x => x !== had); else { z.ascs = z.ascs.filter(x => x !== had && !off.includes(plain(x))).concat(t); } });
    }
    const wants = n => (n.need && !n.need.every(k => isOn(Q.cur(), k)) ? n.need.map(k => byId.get(k).n).join(', ') : '');

    // ---------- a build with no main skill yet ----------
    const blank = (cls, name) => ({ draft: true, load: 0, level: Q.level(), cls, asc: name, ascs: [], tree: 'none', x: { name: '', sets: { none: [] }, job: { class: cls } }, taken: [], cut: [], gems: [], extra: Q.NOEXTRA, lines: [], items: {}, bare: {}, own: {}, conf: {}, past: [] });
    const start = (cls, name) => { Q.draft(blank(cls, name)); };
    function pick(cls, name) {
      if (Q.busy()) { sync(); return; } // the build on its way would land on another class's tree
      const b = Q.cur(); if (b && !b.draft) { if (b.mine) return; if (b.cls === cls) { if (b.asc !== name) change(z => Q.ascend(z, name, []).then(() => '')); return; } return Q.moveTo(cls, name); }
      if (b && b.cls !== cls && (b.taken.length || b.ascs.length)) { const z = blank(cls, name), { past, for: old, ...was } = b; z.past = past.concat(Object.assign({ note: undefined, title: undefined }, was)); Q.draft(z); return; }
      if (b && b.cls === cls) { if (b.asc !== name) change(z => { z.asc = name; z.ascs = []; }); return; } start(cls, name);
    }
    function pickAt(i) { const a = asc[i]; if (a) pick(a.c, a.n); }
    // the address of a build with no skill, and back. {k: class, a: [ascendancy, passives], p: passives, n: a name for it, m: its main skill and whether it can be counted here}
    const packed = b => ({ k: b.cls, a: b.asc !== 'None' ? [b.asc].concat(b.ascs) : undefined, p: b.taken.flatMap(t => t.ids), n: b.title, m: b.main });
    function unpack(s) {
      const id = i => /^\d{1,6}(:\d)?$/.test(String(i)); if (!s || !classes.includes(s.k) || s.a !== undefined && !(Array.isArray(s.a) && s.a.length < 10 && ascAt(s.a[0]) && ascAt(s.a[0]).c === s.k && s.a.slice(1).every(id)) || !Array.isArray(s.p) || s.p.length > 130 || !s.p.every(id) || new Set(s.p.map(plain)).size !== s.p.length) return null;
      const b = blank(s.k, s.a ? s.a[0] : 'None'), web = webOf(s.k, b.asc), there = s.p.filter(i => web.has(plain(i))), left = new Set(there.map(plain)), has = new Set(), ring = Array.from(web.values()).filter(n => n.start).map(n => n.id); while (ring.length) web.get(ring.pop()).l.forEach(k => { if (left.has(k) && !has.has(k)) { has.add(k); ring.push(k); } });
      const ids = there.filter(i => has.has(plain(i))), miss = s.p.length - ids.length; if (miss && (there.length === s.p.length || !ids.length)) return null; // every point has a way to it, unless the tree itself has changed since: then the rest stands
      b.ascs = s.a ? s.a.slice(1).map(String) : []; if (taken(b.asc, b.ascs).cost > ASC) return null; if (ids.length) b.taken = [{ name: text(s.n) || T.points1, ids }]; if (s.n) { b.title = text(s.n); const m = Array.isArray(s.m) && text(s.m[0]) ? [text(s.m[0]), s.m[1] ? 1 : 0] : undefined; b.main = m; b.note = [m ? say(m[1] ? T.itsMain : T.noMain, { a: m[0] }) : '', ids.length ? '' : T.noTree].filter(Boolean).join(' '); }
      if (miss) b.note = [b.note, say(miss === 1 ? C.linkGone1 : C.linkGone, { n: miss })].filter(Boolean).join(' '); return b;
    }

    // ---------- the card beside the tree ----------
    function sync() { // the picture and the card, for the build as it stands
      const b = Q.cur(), map = Q.picture.map; if (!asc.length || !map) return; const name = b ? b.asc || 'None' : '', cls = b ? b.mine ? b.o.class : b.cls : '', i = asc.findIndex(a => a.n === name), was = map.home + '|' + map.cls; map.home = i; map.cls = cls; map.lit = b && i >= 0 ? taken(name, b.ascs).lit : new Set();
      map.marks = new Set(b ? all.filter(n => n.a === undefined && n.v && n.v[cls]).map(n => n.id) : []); who.value = b ? cls + '|' + name : ''; who.disabled = !!(b && b.mine); if (who.selectedIndex < 0 && b) who.value = cls + '|None';
      if (was !== map.home + '|' + map.cls) map.see(b ? 'home' : 'whole', 1200); card(); pass(); map.draw();
    }
    function card() {
      const b = Q.cur(); $('c-who-say').hidden = !!b; info.hidden = !b; if (!b) return; const cls = b.mine ? b.o.class : b.cls; info.textContent = '';
      if (b.title) info.appendChild(el('h3', null, b.title)); const n = setOf(b).length, most = Q.pointsAt(Q.level()); if (b.draft) { info.appendChild(el('p', 'own-n own-pts' + (n > most ? ' is-cost' : ''), say(n > most ? T.over : T.spent, { n, all: most, over: n - most }))); const c = spentOf(b); if (b.asc !== 'None') info.appendChild(el('p', 'own-n' + (c > ASC ? ' is-cost' : ''), say(c > ASC ? T.ascOver : T.ascSpent, { n: c, all: ASC, over: c - ASC }))); } if (b.asc !== 'None' && b.level < 35 && !b.mine) info.appendChild(el('p', 'own-n', T.ascFrom)); if (full) info.appendChild(el('p', 'own-n is-cost', say(T.ascFull, { all: ASC }))); full = false;
      if (b.draft && !b.main) { const p = el('p', 'own-lv'), t = el('label', null, C.level), f = el('input', 'cx-val'); f.type = 'text'; f.id = 'c-who-level'; f.inputMode = 'numeric'; f.maxLength = 3; f.size = 3; f.autocomplete = 'off'; f.value = Q.level(); t.htmlFor = f.id; f.addEventListener('change', () => { const n = Math.round(+f.value); if (n >= 1 && n <= 100) { Q.level(n); b.level = n; Q.picture.draw(); card(); const again = $('c-who-level'); if (again && document.activeElement === document.body) again.focus({ preventScroll: true }); } else f.value = Q.level(); }); p.appendChild(t); p.appendChild(f); info.appendChild(p); }
      if (b.draft) { if (!b.main) info.appendChild(el('p', 'calc-say own-next', T.next)); info.appendChild(el('p', 'calc-say own-wait', T.wait)); } if (b.note) info.appendChild(el('p', 'calc-say', b.note));
      const main = all.filter(o => o.a === undefined && o.v && o.v[cls]).map(o => [o, as(o, cls)]), home = ascAt(b.asc), its = home && home.twin !== undefined ? home.nodes.filter(o => o.was) : [];
      if (main.length) { const d = el('details', 'own-swaps'), u = el('ul'); d.open = opened; d.addEventListener('toggle', () => { opened = d.open; }); d.appendChild(el('summary', null, say(main.length === 1 ? T.swaps1 : T.swaps, { n: main.length, c: cls }))); main.sort((x, y) => (y[0].t === 'Notable') - (x[0].t === 'Notable')).forEach(([o, now]) => { const li = el('li'), x = button('', () => Q.picture.show(o.id), 'calc-free'); x.appendChild(el('b', null, now.n)); x.appendChild(el('span', null, now.n === o.n ? T.sameName : say(T.wasName, { a: o.n }))); li.appendChild(x); u.appendChild(li); }); d.appendChild(u); info.appendChild(d); }
      if (its.length) info.appendChild(el('p', 'calc-say', say(T.twin, { n: its.length, a: b.asc, b: asc[home.twin].n })));
    }
    $('c-again').addEventListener('click', () => { Q.leave(); who.focus({ preventScroll: true }); }); // at the foot of the page: it is pressed once in a long while
    who.addEventListener('change', () => { const [c, a] = who.value.split('|'); if (!c) { Q.leave(); return; } pick(c, a); if (Q.at() && Q.busy()) sync(); });

    // ---------- the passives as a list, below the tree ----------
    const find = $('c-pass-find'); let asked = '';
    const row = (n, words, tag, act) => { const li = el('li'), t = el('div'), x = button(n.n, () => Q.picture.show(n.id), 'wn calc-free own-name'); t.appendChild(x); if (tag) t.appendChild(el('span', 'cx-tag', tag)); words.forEach(l => t.appendChild(el('span', 'cx-words', l))); li.appendChild(t); if (act) li.appendChild(act); return li; };
    const act = (label, name, go, k) => { const x = button(label, go, 'btn own-act'); x.setAttribute('aria-label', `${label}: ${name}`); x.dataset.k = k; return x; };
    function hits() {
      const u = $('c-pass-hits'), out = $('c-pass-say'), b = Q.cur(), web = Q.web(), t = find.value.trim().toLowerCase(); u.textContent = ''; asked = t; out.textContent = ''; if (!b || !web || t.length < 2) return; const w = Q.picture.ways(), has = Q.picture.map.taken;
      const l = Array.from(web.values()).filter(n => !n.asc && !n.lock && n.t !== 'ClassStart' && !has.has(n.id) && w.far.get(n.id) > 0 && (n.n.toLowerCase().includes(t) || list(n.sd).some(x => x.toLowerCase().includes(t)))), rank = n => (n.t === 'Normal' ? 100 : 0) + (n.n.toLowerCase().includes(t) ? 0 : 30) + w.far.get(n.id); l.sort((x, y) => rank(x) - rank(y));
      out.textContent = l.length ? l.length > 8 ? say(T.hitsMore, { n: num(l.length) }) : '' : T.hitsNone; l.slice(0, 8).forEach(n => { const far = Q.picture.road(n.id).length; u.appendChild(row(n, list(n.sd), say(far === 1 ? C.point : C.cost, { n: far }), act(C.map.take, n.n, () => Q.picture.act(n.id, true), 'pass-' + n.id))); });
    }
    function pass() {
      Q.paint('c-pass-list', () => {
        const b = Q.cur(), web = Q.web(), on = $('c-pass-on'), a = $('c-pass-asc'); hits(); on.textContent = a.textContent = ''; $('c-pass-first').hidden = !!b; $('c-pass-in').hidden = !b; if (!b || !web) return; const has = setOf(b).map(plain), l = has.map(i => web.get(i)).filter(n => n && n.t !== 'Normal').sort((x, y) => (x.n < y.n ? -1 : 1)), rest = has.length - l.length;
        $('c-pass-n').textContent = has.length ? say(T.list, { n: l.length, m: rest }) : T.listNone; l.forEach(n => on.appendChild(row(n, list(n.sd), n.t === 'Notable' ? '' : C.map.kind[n.t], act(C.map.off, n.n, () => Q.picture.act(n.id, true), 'pass-' + n.id))));
        const home = ascAt(b.asc); $('c-pass-asc-h').hidden = !home || !b.draft; if (!home || !b.draft) return; $('c-pass-asc-h').textContent = say(T.ascList, { a: b.asc });
        home.nodes.filter(n => (n.t === 'Notable' || n.free) && !n.one || n.o).forEach(n => { const yes = isOn(b, n.id), c = yes ? 0 : costOf(b, n.id), need = wants(n), now = b.ascs.find(x => plain(x) === n.id); const li = row(n, n.o ? [] : n.sd, yes ? C.ascTaken : need ? say(T.needs, { list: need }) : c ? say(c === 1 ? C.point : C.cost, { n: c }) : T.free, n.o || need && !yes ? null : act(yes ? C.map.off : C.map.take, n.n, () => ascPress(n.id), 'asc-' + n.id));
          if (!yes && c > ASC - spentOf(b) && !rivals(n.id).length) li.querySelectorAll('.own-act').forEach(x => { x.disabled = true; x.title = say(T.ascFull, { all: ASC }); });
          if (n.o) { const d = el('div', 'own-choices'); n.o.forEach(([name, sd], i) => { const x = button(name, () => ascPress(n.id, i + 1), 'btn own-act'); x.dataset.k = 'asc-' + n.id + i; x.title = sd.join('. '); x.setAttribute('aria-pressed', now === n.id + ':' + (i + 1) ? 'true' : 'false'); d.appendChild(x); }); li.firstChild.appendChild(d); } a.appendChild(li); });
      });
    }
    find.addEventListener('input', hits); find.addEventListener('keydown', e => { if (e.key === 'Escape') { find.value = ''; hits(); } else if (e.key === 'Enter') { e.preventDefault(); const x = $('c-pass-hits').querySelector('.own-act'); if (x) x.click(); } });
    $('c-mode').addEventListener('click', () => { const x = $('c-skill'); x.focus({ preventScroll: true }); $('c-doors').scrollIntoView({ block: 'start' }); });
    return { ready, webOf, hidden, ascNode, isOn, costOf, spentOf, ascPress, fits, leans, wants, sync, pick, pickAt, start, packed, unpack, text, classes: () => classes, attr: id => !!(byId.get(plain(id)) || {}).attr, find: () => asked };
  };
})(window);
