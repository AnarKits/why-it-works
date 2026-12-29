/*
  versus.js: your character beside another one, a guide's or a friend's. What they have and you don't is put on yours piece by piece, each by itself,
  and listed by what it would do for you. Theirs is read once, in the browser; yours is counted again whenever it changes.
*/
(function (root) {
  'use strict';
  root.WIW_VERSUS = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, ask, change, setOf, copy, share, worth, list, plain, takeOn, takeOff, pieces, mods, slotName, JEWEL, SLOTS } = Q, T = C.vs;
    let their = null, shown = false, turn = 0, going = '', said = '', aim = '';
    const R = () => Q.known(), wear = (z, slot, x) => { z.items = Object.assign({}, z.items, { [slot]: { name: x.name, raw: x.raw, unread: list(x.unread) } }); z.bare = Object.assign({}, z.bare); delete z.bare[slot]; };
    const strip = (z, slot) => { z.items = Object.assign({}, z.items); delete z.items[slot]; z.bare = Object.assign({}, z.bare, { [slot]: true }); };
    const same = (a, b) => String(a || '').replace(/\s+/g, ' ').trim() === String(b || '').replace(/\s+/g, ' ').trim(), nameOn = (b, s) => plainOf(b.items[s] || !b.bare[s] && (b.mine && b.o.items[s] || (b.own[s] ? { name: Q.standName(b.own[s]) } : {})) || {}), plainOf = x => (/^(Stand-in|Plain) /.test(x.name || '') && x.raw && Q.standName(x.raw)) || x.name || '';

    // ---------- what they have and you don't. Each part knows how to be put on a copy of your build ----------
    // their tree cut down to the points you have: the passive at the end of a way that does least comes off first
    async function cut(b, set, room, on) {
      let l = set.slice(); const lens = Q.lens() === 'a';
      while (l.length > room && on()) {
        const ends = l.filter(i => !Q.lost(l, l.filter(j => j !== i)).length); if (!ends.length) break; const f = await ask({ cmd: 'near', set: l, drop: ends }); if (!on()) return null; const v = (x, y) => (x.err ? -1 : lens ? Q.truly(x) / Q.truly(y) : x.d / Math.max(1e-9, y.d));
        const worst = ends.map((i, k) => ({ i, v: v(f.drop[k], f.base) })).sort((x, y) => y.v - x.v), most = Math.min(l.length - room, Math.max(1, Math.floor(ends.length / 3))); let n = 0;
        for (const { i } of worst) { if (n >= most) break; const rest = l.filter(j => j !== i); if (Q.lost(l, rest).length) continue; l = rest; n++; } // two on one loop can each go alone, but not both
      }
      return l;
    }
    async function parts(b, on) {
      const t = their, out = [], put = (k, name, what, make, more) => out.push(Object.assign({ k, name, what, make }, more)), it = t.items, had = s => same((b.items[s] || {}).raw || (b.bare[s] ? '' : b.own[s]), (it[s] || {}).raw);
      if (!t.plan) {
        const hands = ['Weapon 1', 'Weapon 2'].filter(s => it[s]), rings = ['Ring 1', 'Ring 2', 'Ring 3'].filter(s => it[s] && (s !== 'Ring 3' || b.own[s])), both = (l, k, name) => { if (l.length && !l.every(had)) put(k, l.map(s => plainOf(it[s])).join(T.and), say(T.piece, { slot: name, now: l.map(s => nameOn(b, s)).filter(Boolean).join(T.and) || T.none }), z => { l.forEach(s => wear(z, s, it[s])); if (k === 'hands' && l.length === 1 && l[0] === 'Weapon 1' && nameOn(z, 'Weapon 2')) strip(z, 'Weapon 2'); }, { gear: true }); };
        both(hands, 'hands', slotName('Weapon 1')); ['Helmet', 'Body Armour', 'Gloves', 'Boots', 'Amulet', 'Belt'].filter(s => it[s]).forEach(s => both([s], s, slotName(s))); both(rings, 'rings', rings.length > 1 ? T.rings : slotName('Ring 1'));
      }
      if (t.match) {
        const mine = b.gems.filter(Boolean), add = t.gems.filter(g => mine.indexOf(g) < 0), out2 = mine.filter(g => t.gems.indexOf(g) < 0); if (add.length) put('gems', add.join(', '), out2.length ? say(T.swap, { list: out2.join(', ') }) : T.gems, z => { z.gems = t.gems.slice(0, SLOTS); });
        const g = b.extra.gem || Q.gem0(b); if (t.gem && g && (t.gem.level > g.level || t.gem.quality > g.quality)) { const to = { level: Math.max(g.level, t.gem.level), quality: Math.max(g.quality, t.gem.quality) }; put('level', say(T.level, { a: b.x.name, n: to.level, q: to.quality }), say(T.levelNow, { n: g.level, q: g.quality }), z => { z.extra = Object.assign({}, z.extra, { gem: to }); }); }
      }
      const run = await ask({ cmd: 'runs', list: true, set: setOf(b) }); if (!on()) return null; const pool = list(run.pool).map(x => x.n), have = b.extra.add.concat(list(run.own).filter(o => o.on).flatMap(o => o.n.split(', '))); t.runs.filter(n => pool.indexOf(n) >= 0 && have.indexOf(n) < 0).forEach(n => put('run-' + n, n, T.run, z => { z.extra = Object.assign({}, z.extra, { add: z.extra.add.concat(n) }); }));
      if (t.cls === clsOf(b)) {
        if (!Q.web()) return false; const now = new Set(setOf(b).map(String)), room = Math.max(now.size, b.mine ? 0 : Q.pointsAt(b.level)), theirs = t.ids.filter(i => Q.web().has(plain(i))); if (theirs.some(i => !now.has(String(i)))) {
          said = T.cutting; draw(); const jewels = Object.keys(it).filter(k => JEWEL.test(k) && !t.plan), key = room + (Q.lens() === 'a' ? 'a' : 'd') + b.x.name; t.cut = t.cut || {}; const l = theirs.length <= room ? theirs : t.cut[key] || await cut(b, theirs, room, on); if (!l || !on()) return null; if (theirs.length > room) t.cut[key] = l;
          const sock = new Set(l.map(plain)), stay = jewels.filter(k => sock.has(+k.slice(6))), n = l.filter(i => !now.has(String(i))).length, tree = with2 => z => { const ids = new Set(l.map(plain)); takeOff(z, setOf(z).map(plain).filter(i => !ids.has(i))); const at0 = new Map(setOf(z).map(i => [plain(i), String(i)])); const turned = l.filter(i => at0.has(plain(i)) && at0.get(plain(i)) !== String(i)); if (turned.length) takeOff2(z, turned); const at1 = new Set(setOf(z).map(plain)); takeOn(z, T.treeName, l.filter(i => !at1.has(plain(i)))); if (with2) stay.forEach(k => wear(z, k, it[k])); };
          put('tree', T.tree, say(theirs.length > room ? T.treeCut : T.treeAll, { n, all: theirs.length, room }) + (stay.length ? ' ' + (stay.length === 1 ? T.jewel : say(T.jewels, { n: stay.length })) : ''), tree(true), { less: stay.length ? { make: tree(false), what: say(theirs.length > room ? T.treeCut : T.treeAll, { n, all: theirs.length, room }) + ' ' + T.noJewels } : null });
        }
        if (t.asc !== 'None' && !b.fixed && !t.fixed && t.ascs.length && t.ascs.slice().sort().join() !== b.ascs.slice().sort().join()) put('asc', t.asc, say(T.asc, { list: t.ascNames.join(', ') }), z => { z.asc = t.asc; z.ascs = t.ascs.slice(); }, { asc: { name: t.asc, take: t.ascs } });
      }
      return out;
    }
    const clsOf = b => (b.mine ? b.o.class : b.x.job.class);
    // one choice on a passive that offers several, changed to theirs: it comes off without what hangs on it, for they have that too
    function takeOff2(z, ids) { const gone = new Set(ids.map(plain)), base = new Set(z.x.sets[z.tree].map(plain)); z.cut = z.cut.concat(Array.from(gone).filter(i => base.has(i) && z.cut.indexOf(i) < 0)); z.taken = z.taken.map(t => ({ name: t.name, ids: t.ids.filter(i => !gone.has(plain(i))) })).filter(t => t.ids.length); }

    // ---------- each of them on your build, one at a time ----------
    async function hold(b, makes, asc) {
      const z = Object.assign({}, b, copy(b)); makes.forEach(m => m(z)); const p = pieces(b), q = pieces(z), slots = Array.from(new Set(Object.keys(p).concat(Object.keys(q)))).filter(s => p[s] !== q[s]); if (slots.some(s => /^Weapon/.test(s)) || p['Weapon 1'] && p['Weapon 2'] && b.mine) /* a passive may be what holds the two of them: without it the engine takes one off */ ['Weapon 1', 'Weapon 2'].forEach(s => { if (slots.indexOf(s) < 0) slots.push(s); });
      const pack = (x, all) => { const items = {}; slots.forEach(s => { items[s] = all[s] || ''; }); return Object.assign({ supports: x.gems.filter(Boolean), extra: x.extra, mods: mods(x), set: setOf(x) }, slots.length ? { items } : {}); };
      const r = await ask({ cmd: 'hold', with: Object.assign(pack(z, q), asc ? { asc } : {}), back: Object.assign(pack(b, p), asc ? { asc: { name: b.asc, take: b.ascs } } : {}) }); if (r.lost) await Q.work(() => Q.again(b)); return r;
    }
    async function count() {
      const b = Q.at(); if (!their || !shown || !b || Q.busy() || going === b.key + Q.lens() || document.hidden) return; going = ''; const me = ++turn, key = b.key, lens = Q.lens(), on = () => me === turn && Q.at() === b && b.key === key && Q.lens() === lens && !Q.busy() && shown; if ((R().vs || {})[lens]) return draw(); going = key + lens; aim = lens; said = T.start; draw();
      try {
        const l = await parts(b, on); if (l === false) { going = ''; return setTimeout(count, 700); } if (!l || !on()) { if (me === turn) going = ''; return; } const got = [];
        for (const x of l) { let r = await hold(b, [x.make], x.asc); if (!on()) { if (me === turn) going = ''; return; } if (x.less && (r.bad || r.error)) { Object.assign(x, x.less); r = await hold(b, [x.make], x.asc); if (!on()) { if (me === turn) going = ''; return; } } got.push(Object.assign(x, { f: r.f, no: r.bad || r.error || !r.f || r.f.err ? r.bad || 'gone' : '', req: Math.max(r.req || 0, x.k === 'level' ? r.needs || 0 : 0), off: nameOn(b, 'Weapon 2') && (list(r.cleared).length || x.k === 'hands' && !their.items['Weapon 2']) ? nameOn(b, 'Weapon 2') : '' })); said = say(T.trying, { n: Math.round(got.length / (l.length + 1) * 100) }); draw(); }
        const good = got.filter(x => !x.no && worth(share(x.f)) > 1.002); let all = null; if (good.length > 1) { const a = good.find(x => x.asc), r = await hold(b, good.map(x => x.make), a && a.asc); if (!on()) { if (me === turn) going = ''; return; } if (r.f && !r.f.err && !r.bad && !r.error) all = { f: r.f, l: good }; }
        const K = R(); K.vs = Object.assign({}, K.vs, { [lens]: { l: got, all } }); going = ''; draw();
      } catch (e) { if (me === turn) { going = ''; said = T.broke; draw(); } }
    }
    const use = l => { const items = {}, b = Q.at(), z = Object.assign({}, b, copy(b)); l.forEach(x => x.make(z)); const p = pieces(b), q = pieces(z); Object.keys(q).forEach(s => { if (p[s] !== q[s]) items[s] = q[s]; }); return change(async y => { l.forEach(x => { if (!x.asc) x.make(y); }); const a = l.find(x => x.asc); if (a) await Q.ascend(y, a.asc.name, a.asc.take); await Q.needLoose(y); y.says = l.length > 1 ? T.didAll : say(C.did.on, { a: l[0].name }); const off = l.find(x => x.off && x.k === 'hands'); return off ? say(T.handOff, { name: off.off }) : ''; }, Object.keys(items).length ? { items } : undefined); };

    // ---------- reading theirs ----------
    async function read(text) {
      const b = Q.at(); if (!b || Q.busy()) return; if (!text.trim()) { said = C.mineEmpty; return draw(); } turn++; going = ''; their = null; R().vs = null; said = T.reading; draw();
      await Q.work(async () => { const r = await Q.peek(b, text); if (r.bad) { said = r.bad; return draw(); } their = r; said = ''; $('c-vs-code').value = ''; draw(); });
      count();
    }

    // ---------- the list ----------
    function row(u, x, best) {
      const s = share(x.f), k = Q.lens() === 'a' ? 1 : 0, li = el('li'), d = el('div'); d.appendChild(el('b', null, x.name)); d.appendChild(el('p', 'calc-say', [x.what, x.req > Q.at().level ? say(T.req, { n: x.req }) : '', x.off ? say(x.k === 'hands' ? T.handOff : T.handTree, { name: x.off }) : '', Q.short(x.f)].filter(Boolean).join(' '))); if (s[1 - k] < 0.985) d.appendChild(el('p', 'calc-say is-cost', say(k ? C.costsDamage : Q.named(C.costsAlive), { a: percent(1, s[1 - k]).slice(1) })));
      li.appendChild(d); li.appendChild(el('span', 'cx-v is-gain', s[k] === Infinity ? say(T.first, { n: num(x.f.d) }) : percent(1, s[k]))); const a = button(best ? T.useAll : C.use, () => use(best ? best : [x]), 'btn-text cx-act'); a.dataset.k = 'vs-' + x.k; a.setAttribute('aria-label', `${best ? T.useAll : C.use}: ${x.name}`); li.appendChild(a); u.appendChild(li);
    }
    function make() {
      const p = $('c-vs-found'), b = Q.at(), t = their; $('c-versus').hidden = !shown || !b; $('c-vs').setAttribute('aria-expanded', shown ? 'true' : 'false'); p.textContent = ''; $('c-vs-say').textContent = t ? '' : said; if (!t || !b || !shown) return; const add = (s, cls) => s && p.appendChild(el('p', cls || 'calc-say', s)), D = (R().vs || {})[Q.lens()];
      add(t.plan ? say(T.plan, { n: t.level }) : b.mine && t.f && t.f.d > 0 ? say(T.sides, { n: t.level, skill: t.skill, d: num(t.f.d), a: num(Q.truly(t.f)), n2: b.level, d2: num(b.now.d), a2: num(Q.truly(b.now)) }) : say(T.side, { n: t.level, cls: t.asc === 'None' ? t.cls : t.asc, skill: t.skill }), 'cx-vs-top');
      if (!t.match) add(say(T.other, { a: t.skill, b: b.x.name })); if (t.cls !== clsOf(b)) add(say(T.cls, { a: t.cls, b: clsOf(b) })); const sure = list((R().assume || {}).list).filter(x => x.on).map(x => x.var), more = R().assume ? t.takes.filter(x => sure.indexOf(x.var) < 0).slice(0, 6) : []; if (!t.plan && b.mine && more.length) add(say(T.takes, { list: more.map(x => x.n).join('; ') }));
      if (!D) { const q = el('p', 'calc-say', said || T.start); q.setAttribute('role', 'status'); p.appendChild(q); return; }
      const k = Q.lens() === 'a' ? 1 : 0, l = D.l.filter(x => !x.no).map(x => ({ x, v: share(x.f)[k] })).sort((x, y) => y.v - x.v), good = l.filter(o => o.v > 1.002), rest = l.filter(o => o.v <= 1.002), no = D.l.filter(x => x.no), u = el('ul', 'cx-ascs'); good.forEach(o => row(u, o.x)); if (u.children.length) p.appendChild(u);
      if (D.all && worth(share(D.all.f)) > 1.002) { const u2 = el('ul', 'cx-ascs'); row(u2, { k: 'all', name: T.all, what: t.level > b.level ? say(T.allLeft, { n: t.level, n2: b.level }) : T.allLine, f: D.all.f }, D.all.l); p.appendChild(u2); }
      if (!(b.now.d > 0)) add(T.zero); add(good.length ? T.each : say(T.nothing, { a: Q.lens() === 'a' ? T.alive : T.damage })); if (rest.length) add(say(T.rest, { list: rest.map(o => o.x.name).join('; ') })); if (no.length) add(say(T.cant, { list: no.map(x => x.name).join('; ') }));
    }
    function draw() { Q.paint('c-vs-found', make); }
    $('c-vs').addEventListener('click', () => { shown = !shown; if (!their) said = ''; draw(); if (shown) { count(); const f = $('c-vs-code'); if (!their) f.focus(); } }); $('c-vs-go').addEventListener('click', () => read($('c-vs-code').value)); $('c-vs-file').addEventListener('click', () => $('c-vs-file-in').click());
    $('c-vs-file-in').addEventListener('change', () => { const f = $('c-vs-file-in').files[0]; if (!f) return; f.text().then(t => read(/^\ufeff?\s*\{/.test(t) ? t : '{')); $('c-vs-file-in').value = ''; });
    return { draw() { draw(); if (their && shown && !Q.busy()) setTimeout(count, 400); }, count, forget() { turn++; going = ''; their = null; shown = false; said = ''; $('c-versus').hidden = true; } };
  };
})(window);
