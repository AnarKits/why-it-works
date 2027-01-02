/*
  setup.js: the calculator's gems, and what its sums take as true. Each gem shows what goes without it, and each thing assumed shows what the figures would be
  otherwise, so that nothing the total rests on is hidden.
*/
(function (root) {
  'use strict';
  const doc = document;
  root.WIW_SETUP = function (Q) { // Q: what calc.js lends
    const { $, el, button, mark, say, C, percent, way, ask, work, change, past, copy, settle, setOf, mods, share, worth, list, family, ASKS, SLOTS } = Q;
    // what a gem takes away that neither figure shows: it is still offered by hand, with its tag, and never picked for you
    const TAKES = /unable to|cannot (themselves )?(build up|inflict|Heavy Stun)|preventing (it|them) from (inflicting|damaging|Breaking)|sacrific|you lose Life|take more damage|move slower|Energy Shield cost|Runic Ward|reflecting|Corrupted Blood|remove all Rage/i;
    let open = -1, wordy = '';
    const rel = f => (f && !f.err ? worth(share(f)) : null), change1 = v => (v === null || Math.abs(v - 1) < 0.0005 ? null : percent(1, v));
    // a name that shows the game's wording under it
    const naming = (key, name, lines, redraw) => { const t = button('', () => { wordy = wordy === key ? '' : key; redraw(); }, 'wn calc-free'); t.dataset.k = key; t.setAttribute('aria-expanded', wordy === key ? 'true' : 'false'); t.appendChild(el('span', 'wn-t', name)); return { t, words: wordy === key ? lines.filter(Boolean).map(l => el('p', 'cx-words', l)) : [] }; };

    // ---------- gems ----------
    const gemOf = (b, n) => b.fits.find(x => x[0] === n), easy = g => !ASKS.test(g[1] || '') && !TAKES.test(g[1] || '') && !g[2];
    const free = (b, i) => { const early = !b.mine && b.level < 65, had = b.gems.filter((x, k) => x && k !== i).map(family); return b.fits.filter(x => had.indexOf(family(x[0])) < 0 && x[0] !== b.gems[i] && !(early && x[2])); };
    const place = (b, i) => (b.gems[i] ? b.gems.slice(0, i).filter(Boolean).length + 1 : undefined); // the engine counts only the sockets that hold a gem
    const wear = (i, name) => change(b => { b.gems = b.gems.slice(); while (b.gems.length < SLOTS) b.gems.push(''); b.gems[i] = name; open = -1; });
    // the best of what was tried in one socket: gems that simply work first, then the ones that ask for something
    function ranked(b, R, i) { return list(R.swaps[i]).map(x => ({ g: x.g, f: x.f, v: rel(x.f) })).filter(x => x.v !== null && x.v > 1.003).sort((x, y) => y.v - x.v); }
    function makeGems() {
      const b = Q.at(), R = Q.known(), box = $('c-slots'); box.textContent = ''; const top = el('p', 'sock-skill'); top.appendChild(mark('gem', b.x.type)); top.appendChild(doc.createTextNode(' ' + b.x.name)); box.appendChild(top); const u = el('ul'); box.appendChild(u);
      for (let i = 0; i < SLOTS; i++) {
        const name = b.gems[i], li = el('li', 'cx-gem'), row = el('span', 'cx-gemrow'), g = name && gemOf(b, name); li.appendChild(row); row.appendChild(mark('support')); if (name && Q.look && Q.look.gem(i)) row.classList.add('is-warn'); let words = [];
        if (name) { const n = naming('gem-' + i, name, [g && g[1], b.off.indexOf(name) >= 0 && say(C.gemOff, { name })], () => Q.paint('c-slots', makeGems)); row.appendChild(n.t); words = n.words; } else row.appendChild(el('span', 'cx-none', C.empty));
        const v = name ? rel(R.drop.get(i)) : null; if (v !== null) row.classList.add('heat', !Q.heat(R.drop.get(i), 'gem') && Q.look && Q.look.unread(name, R.drop.get(i)) ? 'is-unread' : 'h' + Q.heat(R.drop.get(i), 'gem')); row.appendChild(el('span', 'cx-worth', !name ? '' : b.off.indexOf(name) >= 0 ? C.nothing : v === null ? '' : change1(v) || both(R.drop.get(i)) || Q.best.packs(Q.packs(b.now) / Q.packs(R.drop.get(i))) || C.nothing));
        const act = button(name ? C.swap : C.fill, () => { open = open === i ? -1 : i; Q.paint('c-slots', makeGems); if (open === i) Q.ahead.want(i); }, 'btn-text cx-act calc-free'); act.dataset.k = 'swap-' + i; act.setAttribute('aria-expanded', open === i ? 'true' : 'false'); act.setAttribute('aria-label', `${name ? C.swap : C.fill}: ${name || C.empty}`); row.appendChild(act); words.forEach(w => li.appendChild(w));
        if (open === i) li.appendChild(swap(b, R, i)); u.appendChild(li);
      }
    }
    function swap(b, R, i) {
      const box = el('div', 'cx-swap'), all = free(b, i), done = R.done['swap' + i], got = list(R.swaps[i]);
      if (!done) box.appendChild(el('p', 'calc-say', say(C.trying, { n: Math.round(got.length / Math.max(1, all.length) * 100) })));
      const l = ranked(b, R, i), top = l.filter(x => easy(x.g)).slice(0, 5).concat(l.filter(x => !easy(x.g)).slice(0, 3)), u = el('ul'); if (done && !top.length) box.appendChild(el('p', 'calc-say', C.gemNone));
      top.forEach(x => { const li = el('li'), n = naming('swap-' + i + x.g[0], x.g[0], [x.g[1]], () => Q.paint('c-slots', makeGems)), t = el('span'); t.appendChild(n.t); const tag = x.g[2] ? C.lineage : !easy(x.g) ? C.asks : ''; if (tag) t.appendChild(el('span', 'cx-tag', tag)); n.words.forEach(w => t.appendChild(w)); li.appendChild(t); li.appendChild(el('span', 'cx-v is-gain', percent(1, x.v))); const use = button(C.use, () => wear(i, x.g[0]), 'btn-text cx-act'); use.setAttribute('aria-label', `${C.use}: ${x.g[0]}`); li.appendChild(use); u.appendChild(li); }); box.appendChild(u);
      if (top.some(x => !easy(x.g))) box.appendChild(el('p', 'calc-say', C.gemWarn));
      const s = el('select'); s.setAttribute('aria-label', C.gemAny); s.appendChild(new Option(C.gemAny, '-')); if (b.gems[i]) s.appendChild(new Option(C.gemEmpty, '')); all.slice().sort((x, y) => (x[0] < y[0] ? -1 : 1)).forEach(x => s.appendChild(new Option(x[0], x[0]))); s.addEventListener('change', () => { if (s.value !== '-') wear(i, s.value); }); box.appendChild(s); return box;
    }

    // ---------- what the sums assume ----------
    const conf = (k, v) => change(b => { b.conf = Object.assign({}, b.conf); if (v === undefined) delete b.conf[k]; else b.conf[k] = v; });
    const line = (into, text, price) => { const li = el('li'), t = el('span'); text.forEach(x => t.appendChild(typeof x === 'string' ? doc.createTextNode(x) : x)); li.appendChild(t); li.appendChild(el('span', 'cx-worth', price || '')); into.appendChild(li); return li; };
    function field(value, name, go, cls) { const i = el('input', 'cx-val ' + (cls || '')); i.type = 'text'; i.inputMode = 'numeric'; i.maxLength = 6; i.value = value; i.size = Math.max(2, String(value).length); i.setAttribute('aria-label', name); i.dataset.k = 'f-' + name; const send = () => { const n = Number(i.value.replace(/[, %]/g, '').replace('\u2212', '-')); if (!isFinite(n) || i.value.trim() === '' || String(n) === String(value)) { i.value = value; return; } go(n); }; i.addEventListener('change', send); return i; }
    // other sums could go either way: only those that move a figure are worth a line
    const both = f => { const s = share(f), t = Q.lens() === 'a' ? [s[1], s[0]] : s; return Math.abs(t[0] - 1) >= 0.0005 ? percent(1, t[0]) : Math.abs(t[1] - 1) >= 0.0005 ? (Q.lens() === 'a' ? `${percent(1, t[1])} ${C.damageToo}` : say(Q.named(C.aliveToo), { a: percent(1, t[1]) })) : ''; };
    const size = f => Math.max(...share(f).map(x => Math.abs(Math.log(Math.max(x, 0.01)))));
    function makeAssume() {
      const b = Q.at(), R = Q.known(), u = $('c-as'), more = $('c-claim-list'), a = R.about, s = R.assume; u.textContent = more.textContent = ''; const sure = a && !a.err;
      if (sure) {
        const sel = el('select', 'cx-val'); sel.setAttribute('aria-label', C.fight); sel.dataset.k = 'fight'; Q.FIGHTS.forEach(k => { const f = s && s.boss && s.boss[k], p = f && k !== a.boss ? both(f) : ''; sel.appendChild(new Option((k === 'Boss' && a.boss === k && a.level ? say(C.enemies.At, { n: a.level }) : C.enemies[k]) + (p ? ` (${p})` : ''), k)); }); sel.value = a.boss; sel.addEventListener('change', () => conf('enemyIsBoss', sel.value));
        line(u, [C.fight + ' ', sel], ''); if (a.guessed && !b.conf.enemyIsBoss) u.lastChild.appendChild(el('p', 'calc-say cx-under', C.guessed));
        const far = b.conf.enemyDistance || Q.metres(b) || a.distance, near = s && s.at; if (far !== undefined && near && (size(near['20']) > 0.0005 || size(near['60']) > 0.0005)) { const other = far > 40 ? '20' : '60', p = both(near[other]); line(u, [C.stands + ' ', field(far / 10, C.stands, n => conf('enemyDistance', Math.max(1, Math.min(200, Math.round(n * 10))))), ' ' + C.metresAway], p && say(C.atMetres, { a: p, n: other / 10 })); }
      }
      if (s) {
        const l = list(s.list).filter(x => x.f && !x.f.err && size(x.f) >= 0.0005 || x.var in b.conf).sort((x, y) => size(y.f) - size(x.f)), mainly = l.filter(x => x.on || x.count || x.asked || x.var in b.conf), rest = l.filter(x => mainly.indexOf(x) < 0);
        const put = (into, x) => {
          const now = x.count !== undefined && x.count !== null ? x.count > 0 : !!x.on, p = x.f && !x.f.err ? both(x.f) : '', who = list(x.by).slice(0, 2).join(', '); let c;
          if (x.count !== undefined && x.count !== null) c = field(x.count, x.label, n => conf(x.var, Math.max(0, Math.min(1000, Math.round(n))))); else { c = button(now ? C.yes : C.no, () => conf(x.var, x.var in b.conf ? undefined : !now), 'cx-val'); c.dataset.k = 'as-' + x.var; c.setAttribute('aria-label', `${x.label} ${now ? C.yes : C.no}`); }
          const li = line(into, [x.label.replace(/\?$/, '') + (x.count !== undefined && x.count !== null ? ': ' : '? '), c], p && say(x.count !== undefined && x.count !== null ? now ? C.without2 : C.each : now ? C.ifNot : C.if, { a: p })); if (who) li.appendChild(el('p', 'calc-say cx-under', say(C.by, { list: who })));
        };
        mainly.slice(0, 14).forEach(x => put(u, x)); rest.slice(0, 20).forEach(x => put(more, x)); $('c-claims').hidden = !rest.length;
      } else { $('c-claims').hidden = true; u.appendChild(el('li', 'calc-say', C.counting)); }
      if (sure && b.mine) { const sel = el('select', 'cx-val'); sel.setAttribute('aria-label', C.penalty); sel.dataset.k = 'penalty'; [0, 10, 20, 30, 40, 50, 60].forEach(n => sel.appendChild(new Option(n + '%', n))); sel.value = Math.abs(a.penalty); sel.addEventListener('change', () => conf('resistancePenalty', sel.value === '0' ? 0 : -sel.value)); const li = line(u, [C.penalty + ' ', sel, ' ' + C.penaltyAfter], ''); if (b.level < 65 && !('resistancePenalty' in b.conf) && a.penalty === -60) li.appendChild(el('p', 'calc-say cx-under', C.penaltyLow)); }
      // the lines that stand for the rest of the gear, as figures to change, and any you typed
      b.lines.forEach((l, i) => {
        const v = R.lines2 && R.lines2[i], p = v && !v.err ? both(v) : '', price = p && say(C.without2, { a: p }); const set = make => n => change(z => { const text = make(Math.round(n)); z.lines = z.lines.map((x, k) => (x === l || k === i && x.kind === l.kind && l.kind ? { text, kind: l.kind, n: Math.round(n) } : x)); });
        if (l.kind) { const make = { spirit: m => `+${m} to Spirit`, str: m => `+${m} to Strength` }[l.kind], own = l.kind === 'str' && b.squire && b.now && b.now.str >= l.n ? b.now.str - l.n : -1;
          if (own >= 0) line(u, [C.theirStr + ' ', field(b.now.str, C.theirStr, n => set(make)(Math.max(0, Math.min(100000, n) - own)))], price).appendChild(el('p', 'calc-say cx-under', say(C.theirStrOwn, { n: own })));
          else line(u, [C.gives + ' ', field(l.n, C.words[l.kind], n => set(make)(Math.max(0, Math.min(100000, n)))), ' ' + C.words[l.kind]], price); }
        else { const x = button(C.remove, () => change(z => { z.lines = z.lines.filter(x => x !== l); }), 'btn-text'); x.setAttribute('aria-label', `${C.remove}: ${l.text}`); line(u, [el('span', 'cx-gl', l.text), ' ', x], price); }
      });
    }
    function add() {
      const text = $('c-line').value.trim(), out = $('c-line-say'); if (!text || !Q.at()) return;
      return work(async () => {
        if ($('c-line').value.trim() !== text) return; const b = Q.at(), lines = b.lines.concat({ text }), r = await ask({ cmd: 'change', mods: lines.map(l => l.text), set: setOf(b) }), ok = list(r.lines)[lines.length - 1]; out.hidden = !!ok; out.textContent = ok ? '' : C.lineBad;
        if (!ok) { await ask({ cmd: 'change', mods: mods(b), set: setOf(b) }); return; } past(b, copy(b)); b.lines = lines; b.did = say(C.did.on, { a: text }); if ($('c-line').value.trim() === text) $('c-line').value = ''; Q.shut(); Q.state(''); await settle(b); if (Q.RECOVERS.test(text)) Q.state(C.map.recovers);
      }, true);
    }
    $('c-add').addEventListener('click', add); $('c-line').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    return { gems: () => Q.paint('c-slots', makeGems), assume: () => Q.paint($('c-claims').contains(doc.activeElement) ? 'c-claims' : 'c-as', makeAssume), forget() { open = -1; wordy = ''; }, both, field, free, place, easy, ranked, open: () => open, want(i) { open = i; Q.unfold('c-gems'); this.gems(); Q.ahead.want(i); $('c-gems').scrollIntoView({ block: 'start' }); }, naming, wear };
  };
})(window);
