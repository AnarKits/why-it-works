/*
  kept.js: the characters this browser remembers. A build you make or paste is kept as you go, and the last one is open again when you come back.
  A build you only look at, by a link, is not yours until you change something on it. It all stays in this browser: nothing is sent.
*/
(function (root) {
  'use strict';
  root.WIW_KEPT = function (Q) { // Q: what calc.js lends
    const { $, el, button, say, C, setOf, list, mods, folded, ask, load } = Q, SHELF = 'wiw-characters', MOST = 8, AT = /^#[a-z0-9-]+~?[A-Za-z0-9_.-]*$/;
    let id = '', next = '', looking = ''; // id: the character that is open. next: the one that is being opened. looking: the address of a build that is only looked at
    const good = x => x && typeof x.name === 'string' && (typeof x.code === 'string' || typeof x.at === 'string' && AT.test(x.at));
    const all = () => { try { return list(JSON.parse(localStorage.getItem(SHELF) || '[]')).filter(good).map(x => Object.assign({}, x, { id: String(x.id || x.day + x.name) })); } catch (e) { return []; } };
    const write = l => { try { localStorage.setItem(SHELF, JSON.stringify(l)); } catch (e) { /* a browser that keeps nothing: the calculator works as well without */ } drawList(); };
    const make = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const nameOf = b => { const who = b.mine ? (b.o.asc && b.asc !== 'None' ? b.asc : b.o.class) : b.asc !== 'None' ? b.asc : b.cls; return b.draft ? who : say(C.keptName, { a: b.x.name, n: b.level, c: who }); };
    function open(x) { next = x.id; looking = ''; if (x.code) load(x.code, list(x.lines).filter(l => typeof l === 'string' && l.length <= 160).slice(0, 60), x.turned); else Q.goTo(x.at); }
    function drawList() {
      const l = all(); $('c-kept').hidden = $('c-kept-foot').hidden = !l.length; // the list stands twice: where a build is started, and folded at the foot of the page, so that Forget is never far
      [$('c-kept-list'), $('c-kept-foot-list')].forEach(u => { u.textContent = ''; l.forEach(x => { const li = el('li'), off = button(C.forget, () => { if (x.id === id) { id = ''; clearTimeout(due); due = null; } write(all().filter(y => y.id !== x.id)); }, 'btn-text calc-free'); off.setAttribute('aria-label', C.forget + ' ' + x.name); li.appendChild(button(x.name, () => open(x), 'btn-text')); li.appendChild(el('span', 'calc-where', String(x.day || ''))); li.appendChild(off); u.appendChild(li); }); });
    }
    // a pasted character has no address, so it is packed as Path of Building would save it. The lines you added are kept beside it, so that they can be taken off again.
    // All of it is asked for in one breath, so that nothing you press can come between
    async function pack(b) {
      const lines = mods(b), set = setOf(b), turned = b.turned || {}, l = lines.length ? [ask({ cmd: 'change', mods: [], set }), ask({ cmd: 'save', set, turn: 1 }), ask({ cmd: 'change', mods: lines, set })] : [ask({ cmd: 'save', set, turn: 1 })];
      return { code: await folded((await Promise.all(l))[lines.length ? 1 : 0].xml), lines, turned };
    }
    // the build as it stands now takes the place of what was kept of the same character
    function keep(b, x) {
      const old = all(), was = old[0]; Object.assign(x, { id: b.rid, name: nameOf(b), day: new Date().toLocaleDateString(), t: b.mine || b.touched || b.draft && setOf(b).length ? 1 : 0 });
      write([x].concat(old.filter(y => y.id !== x.id && !(y === was && y.t === 0))).slice(0, MOST)); // a skill you picked and left as it was makes room for the next one
    }
    // packing takes the engine half a second, so it waits until your change stands on the page
    let due = null; const later = b => { clearTimeout(due); due = setTimeout(() => { if (Q.cur() !== b) return; if (Q.busy()) { later(b); return; } const mine = due; pack(b).then(x => { if (due === mine && id === b.rid) keep(b, x); }, () => { /* what was kept before stays */ }); }, 200); };
    function note(b, at) {
      if (b.preview) return; if (looking && b.mine) looking = ''; if (looking === true) { looking = at; return; } if (looking) { if (looking === at) return; looking = ''; }
      id = b.rid = id || make(); if (b.mine) later(b); else keep(b, { at });
    }
    return {
      note, draw: drawList, last: () => all()[0], open,
      // another build is about to stand here. same: it is still the character you had
      turn(same) { id = next || same && id || make(); next = ''; },
      back(b) { id = b.rid || make(); }, none() { id = next = looking = ''; },
      // a page that opens with a build in its address: one of yours, or one to look at
      arrive(at) { const x = all().find(y => y.at === at); if (x) next = x.id; else looking = true; }
    };
  };
})(typeof window === 'undefined' ? globalThis : window);
