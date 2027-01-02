/*
  best.js: makes the changes for you. It goes over the gems, what runs beside the skill, and the passives, makes the best change it finds, counts the whole
  build again, and goes on until nothing adds. Gear is left alone. Every change it made is listed with what it gave, and one press takes them all back.
*/
(function (root) {
  'use strict';
  root.WIW_BEST = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, percent, ask, change, setOf, share, list, SLOTS } = Q, T = C.best2, ROUNDS = 3, LEAST = 1.005;
    let turn = 0, going = false, said = '', log = null; // log: { load, from, key, l: [{ t, v }], end }
    async function go() {
      const b = Q.at(); if (going) return halt(); if (!b || Q.busy()) return; const me = ++turn, k = Q.aim(), side = k[0] === 'a' ? 1 : 0, first = b.now, room = f => Q.plan(f).dry === null ? 1e9 : Q.plan(f).dry, dry0 = room(first); let key = b.key;
      const on = () => me === turn && Q.at() === b && !Q.busy() && b.key === key && Q.aim() === k, tell = t => { said = t; draw(); }; going = true; log = { load: b.load, from: b.past.length, key, k, first, l: [], end: '' }; Q.hold(true); tell(T.start);
      // a change has to add, must not cost more than a tenth of the other side in all, and must leave the build able to run: attributes, Spirit and Mana
      const slower = f => { const a = Q.packs(first), b = Q.packs(f); return a && b ? b / a : 1; };
      const whole = f => { const w = [f.d / first.d, Q.alive(f) / Q.alive(first)]; return w[1 - side]; }, fits = f => f && !f.err && whole(f) > 0.9 && (side || slower(f) < 1.1 && f.d >= b.now.d * 0.9995) /* what packs gain is an estimate: it never costs damage that is counted */ && [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].every(([h, n]) => Math.max(0, f[n] - f[h]) <= Math.max(0, first[n] - first[h]) + 0.5) && (f.sp === undefined || f.sp >= Math.min(0, first.sp || 0) - 0.5) && (room(f) >= 60 || room(f) >= dry0 * 0.9);
      // a skill that is thrown or shot is not one to stand next to the enemy for, and a melee one is never far away
      const wrong = b.mine ? /(?!)/ : b.x.far ? /how close/i : /farther away/i, width = f => (f.cov || {}).r || Math.sqrt((f.cov || {}).a || 0), narrow = f => !side && !Q.packs(first) && width(f) < width(first) * 0.98; // with no measure of packs, a smaller area has a price nobody has counted
      const blind = g => !width(first) && /area to be smaller/i.test(g[1] || ''); // no area is known at all for this skill: a smaller one is never taken for free
      const worth = f => (fits(f) && !narrow(f) ? side ? share(f)[1] : Q.both(f) : 0), refused = new Set();
      // makes one, and looks at what it really gave: one that gave nothing goes back
      const make = async (name, act, more) => { const was = b.now, gave = side ? 0 : Q.packs(was), n = b.past.length; await act(); if (me !== turn || Q.at() !== b) return false; key = b.key; const v = [b.now.d / was.d, Q.alive(b.now) / Q.alive(was)][side]; if (b.past.length === n) return false; const all = gave ? Math.sqrt(v * gave / Q.packs(b.now)) : v; if (all < 1.002 || v < 0.9995 || !fits(b.now)) { await Q.undo(); key = b.key; refused.add(name); return false; } log.l.push({ t: [more && more.tree || b.did || name, more && more.also].filter(Boolean).join(' '), v, p: gave ? gave / Q.packs(b.now) : 1 }); log.key = key; draw(); return true; };
      const gems = async round => {
        let any = false; const set = () => setOf(b), S = Q.setup, order = []; for (let i = 0; i < SLOTS && on(); i++) { if (!b.gems[i]) order.push({ i, v: 0 }); else { const f = (await ask({ cmd: 'gems', at: S.place(b, i), names: [''], set: set() })).f[0]; if (Q.look.unread(b.gems[i], f)) continue; order.push({ i, v: f && !f.err ? 1 / Math.max(0.01, share(f)[side]) : 1 }); } } order.sort((x, y) => x.v - y.v);
        for (const [n, { i }] of order.entries()) { if (!on()) return any; const all = S.free(b, i).filter(g => S.easy(g) && !wrong.test(g[1] || '') && !blind(g) && !refused.has(g[0])), at = S.place(b, i); const good = []; for (let j = 0; j < all.length && on(); j += 24) { tell(say(round ? T.again : T.gems, { n: n + 1, all: order.length })); const some = all.slice(j, j + 24), q = { cmd: 'gems', names: some.map(g => g[0]), set: set() }; if (at) q.at = at; const r = await ask(q); some.forEach((g, m) => { const v = worth(r.f[m]); if (v > LEAST) good.push({ g, v }); }); } good.sort((x, y) => y.v - x.v); for (const { g } of good.slice(0, 4)) { if (!on()) break; if (await make(g[0], () => S.wear(i, g[0]))) { any = true; break; } } } return any;
      };
      const beside = async () => { for (let n = 0; n < 2 && on(); n++) { tell(T.beside); const R = {}; await Q.also.find(b, R, setOf(b), on); if (!on()) return; const x = Q.also.top(b, R, side, 6).filter(o => !o.later && !o.spent /* counted as always ready, and it is used up */ && !refused.has(o.name) && worth(o.f) > LEAST)[0]; if (!x || !await make(x.name, x.go, { also: x.more })) return; } };
      const tree = async () => { if (!Q.web() || !on()) return false; tell(T.tree); const r = await Q.picture.find(k, on, t => { said = T.tree + ' ' + (/\d+%/.exec(t) || [''])[0]; draw(); }); if (!on()) return false; const x = r.offers.filter(o => worth(o.f) > LEAST && !Object.values(Q.picture.parts(o, r.set0)).flat().some(n => n && n.t === 'Keystone')) /* a keystone changes how a build plays, and part of its price is in no figure: that is the player's to take or to give back */.sort((p, q) => worth(q.f) - worth(p.f))[0]; if (!x) return false; const p = Q.picture.parts(x, r.set0); return make('tree', () => Q.picture.useTree(x), { tree: say(p.gone.length ? T.moved : T.took, { n: p.gone.length, m: p.come.length }) }); };
      try { await gems(0); if (on()) await beside(); if (on() && await tree()) { /* the passives changed what the gems are worth */ } for (let n = 1; n < ROUNDS && on(); n++) if (!await gems(n)) break; if (on()) log.end = 'done'; } catch (e) { log.end = 'broke'; }
      if (me === turn) { going = false; said = ''; if (!log.end) log.end = 'stopped'; Q.hold(false); draw(); }
    }
    function halt() { turn++; going = false; said = ''; if (log && !log.end) log.end = 'stopped'; Q.hold(false); draw(); }
    function back() { const b = Q.at(), l = log; if (!b || !l || Q.busy()) return; b.past.length = Math.min(b.past.length, l.from + 1); log = null; return Q.undo(); }
    // how much sooner a pack is dead, walking there included. It is an estimate and says so with “about”; under 2% it is left out
    const packs = r => (r > 1.02 ? say(T.quick, { n: Math.round((1 - 1 / r) * 100) }) : r < 0.98 ? say(T.slow, { n: Math.round((1 / r - 1) * 100) }) : '');
    function make() {
      const p = $('c-best'), b = Q.at(); p.textContent = ''; if (!b) return; if (log && (log.load !== b.load || !going && log.key !== b.key)) log = null;
      const a = button(going ? T.stop : T.go, go, going ? 'btn-text calc-free' : 'btn calc-free'); a.dataset.k = 'best'; p.appendChild(a); const s = el('p', 'calc-say', going ? said : log ? '' : T.what); s.setAttribute('role', 'status'); p.appendChild(s); if (!log) return;
      if (log.l.length) { const u = el('ol', 'cx-todo cx-made'); log.l.forEach(x => { const li = el('li'); li.appendChild(el('span', null, x.t + ' ')); li.appendChild(el('b', 'cx-v ' + Q.way(1, x.v), percent(1, x.v))); if (packs(x.p)) li.appendChild(el('span', 'cx-packs', ' ' + packs(x.p))); u.appendChild(li); }); p.appendChild(u); }
      if (going) return; const was = log.l.length && b.past[log.from] ? { fig: log.first } : null; p.appendChild(el('p', 'calc-say', (log.end === 'done' ? log.l.length ? T.done : T.none : log.end === 'broke' ? C.broke : log.l.length ? T.stopped : T.stoppedNone) + (log.end === 'done' && !b.mine ? ' ' + T.spirit : ''))); if (was) { const all = Q.packs(b.now) ? packs(Q.packs(was.fig) / Q.packs(b.now)) : ''; p.lastChild.textContent = `${T.sum} ${C.todo.damage} ${percent(was.fig.d, b.now.d)}, ${C.todo.alive} ${percent(Q.alive(was.fig), Q.alive(b.now))}${all ? ', ' + all : ''}. ` + p.lastChild.textContent; const d = el('p', 'cx-made-a'); d.appendChild(button(T.list, () => { Q.todo.open(); }, 'btn-text calc-free')); d.appendChild(button(T.back, back, 'btn-text')); p.appendChild(d); }
    }
    const draw = () => Q.paint('c-best', make);
    return { draw, go, back, packs, going: () => going, forget() { turn++; going = false; log = null; Q.hold(false); } };
  };
})(window);
