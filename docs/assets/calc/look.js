/*
  look.js: "Worth a look". The picks that do nothing for the build as it stands: passive points, support gems, skills kept running, the main skill itself,
  and a unique with a line that waits for something nothing in the build gives.
  Each says why, and what to take instead with the figure the engine gives for exactly that swap. A switch also shows picks that work and could be better.
  A pick these sums can't judge is never called wasted.
*/
(function (root) {
  'use strict';
  root.WIW_LOOK = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, num, percent, ask, change, setOf, plain, share, worth, list, takeOn, takeOff, ASKS, SLOTS } = Q, T = C.warn; let strict = false, found = [], cant = [], cantGems = [];
    const still = f => { const s = share(f); return Math.abs(s[0] - 1) < 0.0005 && Math.abs(s[1] - 1) < 0.0005; }, 
      // a line that only counts at some moment, against some enemies or for something beside the two figures: no change here proves nothing
      MAYBE = /thorns|recently|\ballies|\bally\b|companion|against|enem|target|while|during|when|after|before|for each|\bper\b|first|full life|low life|on hit|on kill|surrounded|empower|exert|combo|break|ailment|ignit|shock|chill|poison|bleed/i, held = x => x.replace(/ while ((dual )?wielding|holding) [\w' -]+/i, ''), // what you hold is known
      DIRECT = /(more|increased|extra)\b.*damage|damage.*\bextra\b|(attack|cast|skill) speed|critical|penetrat|accuracy|maximum life|energy shield|armour|evasion|resistance/i, WORN = /armour|evasion|energy shield/i, // our stand-in gear has little or none of it, so no change says nothing about yours
      STAT = /^\+\d+ to (any Attribute|Strength|Dexterity|Intelligence)\b/, can = l => l.length > 0 && l.every(x => DIRECT.test(x) && (Q.at().mine || !WORN.test(x)) && !MAYBE.test(held(x)) && !ASKS.test(x) && !Q.RECOVERS.test(x) && !Q.picture.fixed(x)), rank = t => ['S+', 'S', 'A', 'B', 'C', 'D'].indexOf(t);

    // lines about what this skill isn't: it summons nothing, throws nothing or stands no totem. Only said of an example character, for yours may have other skills
    const KINDS = [['minion', 'Minion', /\bminions?\b/i], ['totem', 'Totem', /\btotems?\b/i], ['projectile', 'Projectile', /\bprojectiles?\b/i]];
    const foreign = x => { const b = Q.at(), tags = b && !b.mine && b.x.tags; if (!tags || b.extra.add.length) return ''; const k = KINDS.find(k => k[2].test(x) && tags.indexOf(k[1]) < 0); return k ? k[0] : ''; };
    const judged = x => { const l = x.sd || []; let some = false; const ok = l.every((t, i) => { if (STAT.test(t)) return true; some = true; return !!foreign(t) || !list(x.u).includes(i + 1) && can([t]); }); return ok && some; }, about = x => { const l = (x.sd || []).filter(t => !STAT.test(t)).map(foreign); return l.length && l.every(k => k && k === l[0]) ? l[0] : ''; };
    const spare = f => { const s = share(f); return s[0] > 0.9995 && s[1] > 0.9995; }; // without it nothing is worse, and something may be better

    // ---------- the passives ----------
    // ends of a way that change nothing, each with all that hangs from it, and with the switch on also those that a nearby one beats
    function ends(b, R) {
      const web = Q.web(), out = []; cant = []; if (!web || !R.drop2 || !R.done.mine) return out; const zero = new Set(); R.drop2.forEach((f, id) => { const n = web.get(id); if (n && !f.err && spare(f) && !Q.short(f)) zero.add(id); }); const groups = [];
      R.drop2.forEach((f, id) => {
        const n = web.get(id); if (!n || f.err || !Q.picture.map.taken.has(id)) return; const all = Q.picture.hangs(id), nodes = all.map(i => web.get(i)).filter(Boolean); if (nodes.some(x => x.t === 'Socket')) return;
        if (all.every(i => zero.has(i))) { if (nodes.some(x => x.attr) && nodes.every(x => x.attr)) return; if (nodes.every(x => x.attr || judged(x))) groups.push({ id, ids: all, wasted: true }); else if (all.length === 1 || n.t === 'Notable') cant.push(n.n); }
        else if (strict && all.length === 1 && !n.attr && Q.picture.sure(n) && worth(share(f)) < 0.9995 && worth(share(f)) > 0.97) groups.push({ id, ids: all, wasted: false, less: worth(share(f)) });
      });
      const no = o => o.wasted && R.lots && R.lots.get(key(o)) === false; // a branch that is needed as a whole doesn't speak for the ends that hang from it
      return groups.filter(g => !no(g) && !groups.some(o => o !== g && !no(o) && o.wasted === g.wasted && o.ids.length > g.ids.length && o.ids.includes(g.id)));
    }
    // for each of them, the best near passive its points would reach, and what the build comes to with the one in place of the other: asked of the engine
    async function measure(b, R, set, on) {
      if (!Q.web() || !R.done.mine) return; R.look = R.look || new Map(); R.lots = R.lots || new Map(); const near = Array.from(R.near).filter(([, x]) => !x.f.err).map(([id, x]) => ({ id, ids: x.ids, v: worth(share(x.f)), web: Q.web().get(id) })).filter(x => x.v > 1.002 && x.web && !(x.web.sd || []).some(l => ASKS.test(l))).sort((x, y) => y.v - x.v);
      // a branch is only wasted when all of it can go at once: each piece may be spare where the lot is not
      for (let n = 0; n < 4; n++) {
        const lots = ends(b, R).filter(g => g.wasted && g.ids.length > 1 && !R.lots.has(key(g))).slice(0, 24); if (!lots.length) break; const r = await ask({ cmd: 'eval', sets: lots.map(g => set.filter(i => !g.ids.includes(plain(i)))) }); if (!on()) return; lots.forEach((g, i) => R.lots.set(key(g), !r[i].err && spare(r[i]) && !Q.short(r[i])));
      }
      const some = ends(b, R).sort((x, y) => (y.wasted ? 1 : 0) - (x.wasted ? 1 : 0) || (y.less || 0) - (x.less || 0)).slice(0, 16).filter(g => !R.look.has(key(g))).map(g => { const gone = new Set(g.ids), left = set.filter(i => !gone.has(plain(i))), to = near.find(x => x.ids.length <= g.ids.length && !x.ids.some(i => gone.has(plain(i))) && !Q.lost(left, left.concat(x.ids)).length && x.ids.every(i => (Q.web().get(plain(i)).l || []).some(k => !gone.has(k)))); return { g, left, to }; });
      const ready = some.filter(o => o.to), r = ready.length ? await ask({ cmd: 'eval', sets: ready.map(o => o.left.concat(o.to.ids)) }) : []; if (!on()) return; some.forEach(o => R.look.set(key(o.g), null)); ready.forEach((o, i) => { if (!r[i].err && !Q.short(r[i]) && worth(share(r[i])) > (o.g.wasted ? 1.002 : 1.005)) R.look.set(key(o.g), { to: o.to, f: r[i] }); });
    }
    const key = g => Q.aim() + g.ids.join();

    // ---------- all of it ----------
    function find() {
      const b = Q.at(), l = []; found = l; cantGems = []; if (!b) { mark(); return; } const R = Q.known(), web = Q.web();
      // the main skill
      if (!(b.now.d > 0)) l.push({ kind: 'skill', name: b.x.name, why: T.noDamage, bad: true });
      else if (strict && !b.mine && Q.tiers) { const me = Q.tiers[b.slug], S = Q.skills(), best = me && Object.keys(Q.tiers).filter(k => k !== b.slug && S[k] && S[k].weapon === b.x.weapon && S[k].weapon && rank(Q.tiers[k][0]) >= 0).sort((x, y) => rank(Q.tiers[x][0]) - rank(Q.tiers[y][0]) || Q.tiers[y][1] - Q.tiers[x][1])[0]; if (best && rank(me[0]) > rank(Q.tiers[best][0])) l.push({ kind: 'skill', name: b.x.name, why: say(T.tier, { a: me[0], b: S[best].name, t: Q.tiers[best][0], w: b.x.weapon }), acts: [[say(T.tryIt, { a: S[best].name }), () => Q.countSkill(best)]] }); }
      // support gems
      for (let i = 0; i < SLOTS; i++) {
        const name = b.gems[i]; if (!name) continue; const f = R.drop.get(i), off = list(b.off).includes(name), same = f && !f.err && still(f), g = b.fits.find(x => x[0] === name), wasted = off || same && can(String((g || [])[1] || '').split(/\n|\. | \/ /).filter(Boolean)), better = R.done['swap' + i] ? Q.setup.ranked(b, R, i).filter(x => Q.setup.easy(x.g))[0] : null;
        if (same && !wasted) cantGems.push(name);
        if (wasted || strict && better && better.v > 1.01) l.push({ kind: 'gem', slot: i, name, bad: wasted, why: wasted ? off ? T.gemOff : T.nothing : T.weaker, acts: better ? [[say(T.swap, { a: better.g[0], v: percent(1, better.v) }), () => Q.setup.wear(i, better.g[0])]] : [[T.look, () => Q.setup.want(i)]] });
      }
      // skills kept running beside it
      const flip = R.runs && R.runs.flip; if (flip) { const pool0 = list(R.runs.l), pool = list(R.runs.l).filter(o => worth(share(o.f)) > 1.002 && !ASKS.test(o.x.w || '')).sort((x, y) => worth(share(y.f)) - worth(share(x.f))); b.extra.add.forEach(n => { const f = flip.get(n); if (!f || f.err) return; const best = pool.find(o => o.x.n !== n), said = pool0.find(o => o.x.n === n) || list(R.runs.own).find(o => o && (o.n || (o.x || {}).n) === n), idle = still(f) && !!said && can(String(said.w || (said.x || {}).w || '').split(/\n|\. | \/ /).filter(Boolean)), mine = 1 / worth(share(f)); if (still(f) && !idle) { cantGems.push(n); return; } if (!idle && !(strict && best && worth(share(best.f)) > mine + 0.005)) return; const sp = Math.round((f.sp || 0) - (b.now.sp || 0)); l.push({ kind: 'run', name: n, bad: idle, why: (idle ? sp > 0 ? say(T.runNothing, { n: num(sp) }) : T.nothing : T.runLess) + (best ? ' ' + say(T.runOther, { a: best.x.n, v: percent(1, worth(share(best.f))) }) : ''), acts: [[C.map.off, () => change(z => { z.extra = Object.assign({}, z.extra, { add: z.extra.add.filter(x => x !== n) }); })]] }); }); }
      // what a unique worn waits for, and nothing here gives. One row a piece, however many of its lines wait
      const waits = new Map(); list(R.waits).forEach(x => { if (!waits.has(x.slot)) waits.set(x.slot, []); waits.get(x.slot).push(x); }); waits.forEach((w, slot) => l.push({ kind: 'item', name: w[0].name, why: w.map(x => say(T.waits, { line: x.line, what: T.states[x.state] }) + (list(x.could).length ? ' ' + say(list(x.could).length > 1 ? T.gives : T.gives1, { list: list(x.could).join(', ') }) : '')).join(' '), acts: [[T.see, () => Q.gear.show(slot)]] }));
      // passives
      const aimed = new Set(); ends(b, R).sort((x, y) => (y.less || 0) - (x.less || 0)).forEach(g => { // one better passive is offered once, in place of the point worth least
        const n = web.get(g.id), o = R.look && R.look.get(key(g)); if (g.wasted && g.ids.length > 1 && !(R.lots && R.lots.get(key(g)))) return; if (!g.wasted && (!o || aimed.has(o.to.id))) return; if (o && !g.wasted) aimed.add(o.to.id); const nodes = g.ids.map(i => web.get(i)), acts = [];
        if (o) { const to = web.get(o.to.id); acts.push([say(T.swap, { a: to.n, v: percent(1, worth(share(o.f))) }), () => change(z => { takeOff(z, g.ids); takeOn(z, to.n, o.to.ids); })]); } if (g.wasted) acts.push([g.ids.length > 1 ? say(C.map.offMany, { n: g.ids.length }) : C.map.off, () => change(z => Q.hung(takeOff(z, [g.id])))]);
        l.push({ kind: 'point', id: g.id, ids: g.ids, name: (nodes.find(x => x.t !== 'Normal') || n).n, tag: say(g.ids.length === 1 ? C.point : C.cost, { n: g.ids.length }), bad: g.wasted, why: g.wasted ? about(nodes.find(x => x.t !== 'Normal') || n) ? say(T.foreign[about(nodes.find(x => x.t !== 'Normal') || n)], { a: b.x.name }) + (g.ids.length > 1 ? ' ' + T.wayToo : '') : g.ids.length > 1 ? T.branch : still((R.drop2 || new Map()).get(g.id) || b.now) ? T.nothing : T.hurts : T.pointWeak, words: nodes.length === 1 ? n.sd : null, acts });
      });
      l.sort((x, y) => (y.bad ? 1 : 0) - (x.bad ? 1 : 0)); mark();
    }
    function mark() { const m = Q.picture.map; if (m) m.warn = new Set(found.filter(o => o.kind === 'point').flatMap(o => o.ids)); }
    let all = false; const MOST = 6;
    function draw() {
      find(); Q.paint('c-look-in', () => {
        const b = Q.at(), u = $('c-look-list'), s = $('c-look-say'); u.textContent = ''; $('c-look').hidden = !b; if (!b) return; const R = Q.known(), done = R.done.gems && R.done.mine && R.done.runs && R.done.waits && R.done.look && (!strict || R.done.weaker), bare = !setOf(b).length && !b.gems.some(Boolean) && !b.extra.add.length;
        $('c-look-n').textContent = found.length || ''; $('c-look-n').hidden = !found.length; found.slice(0, all ? 99 : MOST).forEach(o => {
          const li = el('li', o.bad ? 'is-warn' : ''), h = el('p', 'look-h'); h.appendChild(o.kind === 'point' ? button(o.name, () => Q.picture.show(o.id), 'wn calc-free own-name') : el('b', null, o.name)); h.appendChild(el('span', 'cx-tag', T.kinds[o.kind] + (o.ids && o.ids.length > 1 ? ', ' + o.tag : ''))); li.appendChild(h); li.appendChild(el('p', 'calc-say', o.why));
          if (o.acts) { const p = el('p', 'look-acts'); o.acts.forEach(([t, go], i) => { const x = button(t, go, i ? 'btn-text' : 'btn own-act'); x.dataset.k = 'look-' + o.name + i; p.appendChild(x); }); li.appendChild(p); } u.appendChild(li);
        });
        if (found.length > MOST) { const li = el('li'), x = button(all ? T.fewer : say(T.more, { n: found.length - MOST }), () => { all = !all; draw(); }, 'btn-text calc-free'); x.dataset.k = 'look-more'; li.appendChild(x); u.appendChild(li); }
        const odd = Array.from(new Set(cantGems.concat(cant))).filter(n => !found.some(o => o.name === n)); s.textContent = [bare ? T.empty : !done ? C.counting : found.length ? '' : strict ? T.clear2 : T.clear, done && odd.length ? say(odd.length === 1 ? T.cant1 : T.cant, { n: odd.length, list: odd.slice(0, 4).join(', ') + (odd.length > 4 ? ' ' + say(T.andMore, { n: odd.length - 4 }) : '') }) : ''].filter(Boolean).join(' '); s.hidden = !s.textContent;
      });
      if (Q.picture.map) Q.picture.map.draw();
    }
    $('c-look-all').addEventListener('change', e => { strict = e.target.checked; draw(); if (Q.at()) { const R = Q.known(); delete R.done.look; delete R.done.weaker; if (!Q.busy()) Q.ahead.run(); } });
    // a gem that changes neither figure nor what one use catches, in words the sums can't judge: nothing says it is spare
    const unread = (name, f) => { const g = list(Q.at().fits).find(x => x[0] === name); if (/how close|farther away/i.test((g || [])[1] || '')) return false; /* where the enemy stands is counted: nothing there is nothing */ return !!f && !f.err && still(f) && Math.abs(Q.packs(f) - Q.packs(Q.at().now)) < 1e-6 && !can(String((g || [])[1] || '').split(/\n|\. | \/ /).filter(Boolean)); };
    return { find, draw, measure, unread, strict: () => strict, gem: i => found.some(o => o.kind === 'gem' && o.slot === i), run: n => found.some(o => o.kind === 'run' && o.name === n), list: () => found };
  };
})(window);
