/*
  gear.js: the calculator's gear. Paste as many copied items as you like: each is held up against what you wear and told apart, and nothing is put on until you say so.
  Below, every slot says what is on, what each of its lines is worth, and the best line to look for there.
*/
(function (root) {
  'use strict';
  root.WIW_GEAR = function (Q) { // Q: what calc.js lends
    const doc = document, { $, el, button, say, C, num, percent, ask, change, setOf, share, worth, list, slotName, JEWEL } = Q, MOST = 20;
    const ORDER = ['Weapon 1', 'Weapon 2', 'Helmet', 'Body Armour', 'Gloves', 'Boots', 'Amulet', 'Ring 1', 'Ring 2', 'Ring 3', 'Belt']; let open = '', held = null, turn = 0, wait = 0;
    const word = s => { const t = slotName(s); return t[0].toUpperCase() + t.slice(1); };

    // ---------- items pasted ----------
    // Path of Building keeps every version of an item that changed over time: only the lines of the one it is
    const oneOf = raw => { const n = (/^Selected (?:Version|Variant): (\d+)/m.exec(raw) || [])[1]; return n ? raw.split('\n').filter(t => { const m = /\{(?:version|variant):([\d,]+)\}/.exec(t); return !m || m[1].split(',').includes(n); }).join('\n') : raw; };
    // the game copies one item at a time, so several pasted together are cut where each begins
    function cut(text) {
      const out = []; let l = null, had = false; text.replace(/\r/g, '').split('\n').forEach(t => { const cls = /^\s*Item Class:/i.test(t), rar = /^\s*Rarity:/i.test(t); if (!l || cls || rar && had) { if (!t.trim()) return; l = []; out.push(l); had = false; } if (rar) had = true; l.push(t); });
      return out.map(x => x.join('\n').trim()).filter(Boolean);
    }
    async function weigh() {
      const me = ++turn, b = Q.at(), text = $('c-item').value; if (!b) return; const all = cut(text), raws = all.slice(0, MOST), out = $('c-item-say'); if (!raws.length) { held = null; out.hidden = true; return Q.paint('c-weigh', drawHeld); } if (Q.busy()) return; // it runs again once the page is free
      out.hidden = false; out.textContent = C.weighing; const key = b.key, known = raws.map(t => !/^\s*unidentified\s*$/im.test(t)), r = await ask({ cmd: 'weigh', raws: raws.filter((_, i) => known[i]), set: setOf(b) }).catch(() => null); if (me !== turn || Q.at() !== b) return;
      if (b.key !== key) return; const got = r ? list(r.items).slice() : []; held = { key, items: raws.map((raw, i) => (known[i] ? Object.assign({ raw }, r ? got.shift() : { bad: 'unread' }) : { raw, bad: 'unknown' })) }; out.textContent = all.length > MOST ? say(C.many, { n: MOST }) : ''; out.hidden = !out.textContent; Q.paint('c-weigh', drawHeld);
    }
    const WHY = { unread: C.unread, kind: C.noKind, bends: C.bends, socket: C.noSocket, unknown: C.unknown, slot: C.noSlot, hands: C.hands };
    function wearIt(x, t) { const off = t.cleared && Q.wearing(Q.at(), t.cleared); return change(b => { b.items = Object.assign({}, b.items); b.items[t.slot] = { name: x.name, raw: x.raw, unread: list(x.unread) }; b.bare = Object.assign({}, b.bare); delete b.bare[t.slot]; return t.cleared ? say(C.cleared, { name: off }) : ''; }, { items: { [t.slot]: x.raw } }); }
    function drawHeld() {
      const u = $('c-weigh'), b = Q.at(); u.textContent = ''; u.hidden = !held; if (!held || !b) return;
      const rows = held.items.map(x => { const t = tries(x, b); return { x, t, v: t.length ? t[0].v : -1 }; }), top = rows.length > 1 ? Math.max(...rows.map(r => r.v)) : 0;
      rows.sort((p, q) => q.v - p.v).forEach(({ x, t, v }) => {
        const li = el('li'); if (v > 1.0005 && v === top) x.best = true; else delete x.best; piece(li, x, b); u.appendChild(li);
      });
      const li = el('li', 'cx-held-foot'); li.appendChild(button(C.leave, () => { $('c-item').value = ''; held = null; drawHeld(); }, 'btn-text calc-free')); u.appendChild(li);
    }
    // one piece held up: its name, what it does in each place it could go, and what isn't counted. "bare" leaves the name out
    const brings = (x, s, b) => { const l = rawOf(b, s).split('\n'); return l[1] !== x.name && l.some(t => t.replace(/^Grants Skill: Level \d+ /, '') === b.x.name && /^Grants/.test(t)); }; // the piece that grants the skill being counted: nothing can take its place, and the engine would count the skill as if it stayed
    const works = (y, b) => y.f && !y.f.err && (y.f.d > 0 || !(b.now.d > 0)), tries = (x, b) => list(x.tries).filter(y => works(y, b) && !brings(x, y.slot, b)).map(y => Object.assign({ v: worth(share(y.f)) }, y)).sort((p, q) => (Math.abs(q.v - p.v) > 5e-4 ? q.v - p.v : share(q.f)[Q.lens() === 'a' ? 0 : 1] - share(p.f)[Q.lens() === 'a' ? 0 : 1])); // of two places that do the same, the one that costs less
    function piece(li, x, b, bare) {
        const t = tries(x, b), h = el('div', 'cx-held'); h.appendChild(el('b', x.rarity === 'UNIQUE' ? 'is-unique' : '', x.name || C.itemNoName)); if (x.base && x.base !== x.name) h.appendChild(el('span', 'cx-tag', x.base)); if (x.best) h.appendChild(el('span', 'cx-best', C.best)); if (!bare) li.appendChild(h); if (x.leaps) li.appendChild(el('p', 'calc-say', C.nothing2.pasted));
        if (!t.length) { const why = x.bad || (list(x.tries)[0] || {}).bad; li.appendChild(el('p', 'calc-say is-cost', WHY[why] || (list(x.tries).length ? say(C.noUse, { skill: b.x.name }) : C.noSlot))); }
        t.slice(0, 3).forEach(y => {
          const p = el('div', 'cx-try'), s = share(y.f), w = el('p', 'cx-tryline'), one = (name, n) => { const o = el('span', null, name + ' '); o.appendChild(el('span', n > 1.0005 ? 'is-gain' : n < 0.9995 ? 'is-cost' : '', percent(1, n))); w.appendChild(o); }; one(C.map.damage, s[0]); one(Q.named(C.map.alive), s[1]); p.appendChild(w);
          const worn = rawOf(b, y.slot).trim() === (x.raw || '').trim(), go = worn ? el('b', 'cx-best', C.worn) : button(t.length > 1 ? say(C.wearIn, { slot: slotName(y.slot) }) : C.wear, () => wearIt(x, y), 'btn'); if (!worn) go.setAttribute('aria-label', `${go.textContent}: ${x.name}`); p.appendChild(go); if (worn) { li.appendChild(p); return; } const need = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].map(k => [k[0], Math.max(0, y.f[k[1]] - y.f[k[0]]), Math.max(0, b.now[k[1]] - b.now[k[0]])]).filter(k => k[1] > k[2] + 0.5).map(k => `${num(k[1])} ${C.attributes[k[0]]}`), say2 = [y.holds ? say(C.instead, { name: /^Stand-in/.test(y.holds) ? C.plainOne : common(b, y.slot) ? say(C.commonOne, { name: y.holds }) : y.holds }) : C.nothingOn, y.cleared && say(C.offHand, { name: Q.wearing(b, y.cleared) }), need.length && say(C.lacks, { list: need.join(', ') })].filter(Boolean).join('. ').replace(/\.\./g, '.');
          p.appendChild(el('p', 'calc-say', `${word(y.slot)}: ${say2}`)); li.appendChild(p);
        });
        const n = [x.req > b.level && say(C.tooHigh, { n: x.req, lv: b.level })].concat(list(x.unread).slice(0, 4).map(l => say(C.notCounted, { line: l }))).filter(Boolean); n.forEach(l => li.appendChild(el('p', 'calc-say', l)));
    }
    $('c-item').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(weigh, 250); });

    // ---------- each slot ----------
    const shape = t => t.replace(/[\d.]+/g, '#').trim().toLowerCase(), rawOf = (b, s) => (b.items[s] ? b.items[s].raw : b.bare[s] ? '' : b.own[s] || '');
    const slots = b => ORDER.concat(Object.keys(b.own).concat(Object.keys(b.items)).filter((s, i, l) => JEWEL.test(s) && l.indexOf(s) === i));
    // an ordinary piece of armour we put on the build, and nobody chose
    const common = (b, s) => { const m = (!b.mine || b.plan) && !b.items[s] && /^Rarity: NORMAL\n(.+)/.exec(rawOf(b, s).trim()); return m ? m[1] : ''; };
    // the lines found for one slot, the best for what is looked for first
    const best = (R, s, k) => list((R.lines[s] || {}).got).map(x => { const d = x.f.d / x.b.d, a = Q.alive(x.f) / Q.alive(x.b); return { text: x.text, v: k === undefined ? worth([d, a]) : [d, a][k], d, a }; }).filter(x => x.v > 1.003).sort((x, y) => y.v - x.v);
    function make() {
      const u = $('c-gears'), b = Q.at(), R = Q.known(); u.textContent = ''; const some = R.lines;
      slots(b).forEach(s => {
        const mine = b.items[s], own = b.mine && !b.plan && !b.bare[s] && b.o.items[s], on = mine || own, L = some[s]; if (!on && !L && !rawOf(b, s) && (!R.done.kinds || !b.bare[s])) return; const li = el('li', 'cx-gear'), r = el('button', 'cx-gearrow calc-free'), isOpen = open === s; r.type = 'button'; r.dataset.k = 'gear-' + s; const off = R.bare && rawOf(b, s) && R.bare[s]; if (off && !(!on && !off.err && !Q.heat(off, 'gear')) /* a piece we only guessed at, and that does nothing, says nothing about such pieces */) r.classList.add('heat', off.err && !/^Weapon/.test(s) ? 'is-unread' : 'h' + Q.heat(off, 'gear')); r.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        r.appendChild(el('span', 'cx-slot', word(s))); const ours = !on && !!rawOf(b, s) && !JEWEL.test(s); r.appendChild(el('span', 'cx-on' + (on ? ' is-on' : ours ? ' is-guess' : ''), on ? on.name : /Stand-in|^Plain /m.test(rawOf(b, s)) ? (L ? L.base : rawOf(b, s).split('\n')[2] || '') : common(b, s) || C.nothingOn)); const l = best(R, s), unique = L && L.unique; r.appendChild(el('span', 'cx-look', JEWEL.test(s) ? '' : unique ? C.uniqueNote : l.length ? say(C.lookLine, { line: l[0].text }) : L && L.done ? Q.lens() === 'a' ? C.noLineA : C.noLine : '')); r.appendChild(el('b', 'cx-v' + (l.length ? ' is-gain' : ''), l.length ? percent(1, l[0].v) : '')); const m = el('span', 'c-pm'); m.setAttribute('aria-hidden', 'true'); r.appendChild(m); li.appendChild(r);
        r.addEventListener('click', () => { open = isOpen ? '' : s; Q.paint('c-gears', make); if (open) look(s); }); if (isOpen) { const d = body(b, R, s, on, l, L); d.dataset.back = 'gear-' + s; li.appendChild(d); } u.appendChild(li);
      }); if (u.querySelector('.is-guess')) u.insertBefore(el('li', 'cx-held-foot calc-say', C.guess), u.firstChild); const h = $('c-gear').querySelector('.panel-note'); if (h) h.textContent = Q.lens() === 'a' ? C.lookA : C.look;
    }
    // what each line on it is worth is asked when you open it
    async function look(s) { const b = Q.at(), R = Q.known(); if (R.own[s] || Q.busy()) return; const r = await ask({ cmd: 'mine', slot: s, set: setOf(b) }).catch(() => null); if (!r || Q.at() !== b) return; R.own[s] = { base: r.base, lines: list(r.lines) }; if (Q.known() === R) Q.paint('c-gears', make); }
    // our own search for the slot, for the level nearest under yours. It opens the trade site in a new tab, and only when you press it
    let shop = null; const shops = () => shop || (shop = fetch('assets/calc/trade.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { shop = null; return { skills: {} }; }));
    function buy(d, b, s) {
      const p = el('p', 'cx-buy'); d.appendChild(p); if (b.mine || !b.slug) return; shops().then(t => { const by = t.skills[b.slug] || {}, lv = Object.keys(by).map(Number).filter(n => n <= b.level && by[n][s] !== undefined).pop(); if (lv === undefined) return; const a = el('a', 'btn', C.trade); a.href = t.urls[by[lv][s]]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.appendChild(el('span', 'vh', C.newTab)); p.appendChild(a); });
    }
    function body(b, R, s, on, l, L) {
      const d = el('div', 'cx-gearbody'), raw = rawOf(b, s), had = R.own[s], row = (u, text, v, cls) => { const li = el('li'); li.appendChild(el('span', 'cx-gl', text)); li.appendChild(el('span', cls, v)); u.appendChild(li); }; if (!had) look(s);
      if (/^Rarity: (UNIQUE|RELIC)/im.test(raw)) { const u = el('ul'); oneOf(raw).split('\n').slice(3).filter(t => t.trim() && !/^(Version|--|Item (Class|Level)|Rarity|Requires|Requirements|Level|Str|Dex|Int|Quality|Sockets|LevelReq|Implicits|Unique ID|Variant|Selected|Limited|Radius|Rune|Armour|Evasion|Energy Shield|Block|League|Source|Corrupted|Charm Slots|Physical Damage|Critical|Attacks|Spirit):?/i.test(t.trim())).slice(0, 14).forEach(t => row(u, t.replace(/\{[^}]*\}/g, '').replace(/ \((implicit|rune|enchant|fractured|desecrated)\)$/, ''), '', '')); if (u.children.length) d.appendChild(u); d.appendChild(el('p', 'calc-say', C.uniqueNote)); }
      else if (had && had.lines.length) { d.appendChild(el('p', 'cx-sub', C.onNow)); const u = el('ul'); had.lines.forEach(x => { const v = x.without && !x.without.err ? worth(share(x.without)) : null; row(u, x.line, v === null ? '' : Q.setup.both(x.without) || C.nothingGoes, 'cx-worth'); }); d.appendChild(u); }
      list(on && on.unread).slice(0, 6).forEach(t => d.appendChild(el('p', 'calc-say', say(C.notCounted, { line: t }))));
      if (l.length && !(L && L.unique)) { d.appendChild(el('p', 'cx-sub', C.lookFor)); const u = el('ul'); l.slice(0, 6).forEach(x => row(u, x.text, percent(1, x.v), 'cx-v is-gain')); d.appendChild(u); d.appendChild(el('p', 'calc-say', C.gearNote)); }
      buy(d, b, s); if (on || L) Q.runes.draw(d, s, () => Q.paint('c-gears', make));
      const foot = el('p', 'cx-foot'); if (b.items[s]) { const back = b.own[s] && !/Stand-in|^Plain |^Rarity: NORMAL/m.test(b.own[s]), both = s === 'Weapon 1' && b.bare['Weapon 2'] && b.own['Weapon 2'], put = { [s]: b.own[s] || '' }; if (both) put['Weapon 2'] = both; foot.appendChild(button(back ? C.putBack : C.off, () => change(z => { z.items = Object.assign({}, z.items); delete z.items[s]; z.bare = Object.assign({}, z.bare); delete z.bare[s]; if (both) delete z.bare['Weapon 2']; }, { items: put }), 'btn-text')); }
      else if (b.mine && b.own[s] && !b.bare[s]) foot.appendChild(button(C.off, () => change(z => { z.bare = Object.assign({}, z.bare, { [s]: true }); }, { items: { [s]: '' } }), 'btn-text')); else if (b.mine && b.bare[s] && b.own[s]) foot.appendChild(button(C.putBack, () => change(z => { z.bare = Object.assign({}, z.bare); delete z.bare[s]; }, { items: { [s]: b.own[s] } }), 'btn-text')); if (foot.children.length) d.appendChild(foot); return d;
    }
    return {
      held() { if (held) Q.paint('c-weigh', drawHeld); }, draw() { const b = Q.at(); Q.paint('c-gears', make); if (!Q.busy() && $('c-item').value.trim() && (!held || held.key !== b.key)) weigh(); }, best, worn: b => slots(b).filter(s => rawOf(b, s)), shape, slots, tries, piece, word, rawOf, cut, forget() { open = ''; held = null; turn++; $('c-weigh').hidden = true; },
      show(s) { open = s; make(); Q.unfold('c-gear'); look(s); const r = Array.from($('c-gears').querySelectorAll('[data-k]')).find(x => x.dataset.k === 'gear-' + s); if (r) { r.scrollIntoView({ block: 'center' }); r.focus({ preventScroll: true }); } }
    };
  };
})(window);
