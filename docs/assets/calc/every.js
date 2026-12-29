/*
  every.js: every skill of a character you pasted, side by side, each with the damage it does as the build stands now. Press one to count that one.
  A skill that holds several hits is shown by its biggest, and the one you count by the hit you count. Worked out while you look, and again after each change.
*/
(function (root) {
  'use strict';
  root.WIW_EVERY = function (Q) {
    const { $, el, C, ask, say, num } = Q, T = C.every, TOP = 6; let all = false;
    const pick = s => [s.g, s.k, s.p].filter(Boolean).join('.');
    // one row a skill: its hits together. A skill set up twice has two rows
    function rows(b, R) {
      const by = new Map(), asks = x => (/infused/i.test(x.label || '') ? 1 : 0); // a hit that first needs something spent is not what the skill does by itself
      b.o.skills.forEach((s, i) => { const f = (R.every || [])[i]; if (!f || f.err) return; const k = s.g + '.' + s.k, x = by.get(k), on = pick(s) === b.x.main; if (!x || on || !x.on && (asks(s) - asks(x.s) || x.f.d - f.d) < 0) by.set(k, { s, f, on }); });
      return Array.from(by.values()).sort((x, y) => y.f.d - x.f.d);
    }
    function make() {
      const b = Q.at(), box = $('c-every'), u = $('c-every-list'); box.hidden = true; u.textContent = ''; $('c-every-say').textContent = ''; if (!b || !b.mine || b.o.skills.length < 2) return;
      const R = Q.known(), l = rows(b, R), does = l.filter(x => x.f.d >= 1), none = l.length - does.length; if (does.length < 2 || !R.done.every) return; box.hidden = false; const top = does[0].f.d;
      (all ? does : does.filter((x, i) => i < TOP || x.on)).forEach(x => {
        const li = el('li'), r = el('button', 'cx-fig cx-every' + (x.on ? ' is-on' : '')); r.type = 'button'; r.dataset.k = 'every-' + pick(x.s); if (x.on) r.setAttribute('aria-current', 'true'); const n = el('span', 'cx-every-n', x.s.name); if (x.s.label && x.s.label !== x.s.name) n.appendChild(el('small', null, x.s.label)); r.appendChild(n);
        const bar = el('span', 'cx-every-bar'); bar.setAttribute('aria-hidden', 'true'); bar.appendChild(el('i')).style.width = Math.max(1, Math.round(x.f.d / top * 100)) + '%'; r.appendChild(el('b', null, num(x.f.d))); r.appendChild(bar);
        r.addEventListener('click', () => { if (!x.on) Q.count(pick(x.s)); }); li.appendChild(r); u.appendChild(li);
      });
      if (does.length > TOP) { const li = el('li'), t = Q.button(all ? T.fewer : say(T.more, { n: does.length - TOP }), () => { all = !all; Q.paint('c-every', make); }, 'btn-text calc-free'); t.dataset.k = 'every-more'; li.className = 'cx-every-more'; li.appendChild(t); u.appendChild(li); }
      $('c-every-say').textContent = [T.line, none === 1 ? T.none1 : none ? say(T.none, { n: none }) : ''].filter(Boolean).join(' ');
    }
    async function find(b, R, set, on) {
      if (!b.mine || b.o.skills.length < 2) return; const l = b.o.skills.slice(0, 60), got = R.every = R.every || [];
      while (got.length < l.length && on()) { const some = l.slice(got.length, got.length + 3), r = await ask({ cmd: 'every', set, l: some.map(s => ({ g: s.g, k: s.k, p: s.p })) }); if (r.lost) throw Error('lost'); r.f.forEach(f => got.push(f)); }
    }
    return { find, draw() { Q.paint('c-every', make); } };
  };
})(window);
