/*
  calc.js: the calculator page. It holds the build, asks the engine (worker.mjs) about it one question at a time, and hands each panel its part:
  sum.js (what it comes to, and why), passives.js and map.js (the tree), setup.js (gems, and what the sums assume), gear.js (gear and pasted pieces), uniques.js (which unique items help), anoint.js (what to put on an amulet),
  ahead.js (what to change next, worked out while you look). What you paste is only ever put on the page as text.
*/
(function () {
  'use strict';
  const doc = document, $ = id => doc.getElementById(id), box = $('calc');
  if (!box || typeof fetch !== 'function') return;
  const W = JSON.parse($('calc-words').textContent), C = W.C, RATE = window.WIW_RATE;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const star = window.WIW_STAR(Object.assign({ alt: (n, t, l) => `${n}, tier ${t}. ${l.map(x => x.join(' ')).join(', ')}` }, W.RATE), esc);
  const say = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => (o && k in o ? o[k] : m));
  const num = n => Math.round(n).toLocaleString('en-US');
  function el(tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function button(text, act, cls) { const b = el('button', cls || 'btn-text', text); b.type = 'button'; b.addEventListener('click', act); return b; }
  // the site's own small marks: a gem, a support, a passive, an item
  function mark(kind, type) {
    const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), at = (t, o) => { const e = doc.createElementNS(s.namespaceURI, t); Object.keys(o).forEach(k => e.setAttribute(k, o[k])); s.appendChild(e); };
    s.setAttribute('class', 'mk c-mark' + (type ? ' t-' + type : '')); s.setAttribute('width', 14); s.setAttribute('height', 14); s.setAttribute('viewBox', '0 0 14 14'); s.setAttribute('aria-hidden', 'true'); const line = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.75 };
    if (kind === 'gem') at('path', { d: 'M7 1.6 12.4 7 7 12.4 1.6 7Z', fill: 'currentColor' }); else if (kind === 'support') at('path', Object.assign({ d: 'M7 2.4 11.6 7 7 11.6 2.4 7Z' }, line)); else if (kind === 'passive') at('circle', Object.assign({ cx: 7, cy: 7, r: 4.4 }, line)); else at('rect', Object.assign({ x: 2.6, y: 2.6, width: 8.8, height: 8.8 }, line)); return s;
  }
  const SLOTS = 5, FAR = 61, NEAR = 20; // tenths of a metre: where the site puts the boss for what is thrown or shot, in the full trees and in the steps on a skill's page
  const POINTS = 88, ASC = 8, plain = id => Number(String(id).split(':')[0]); // what a level 65 character has to spend, and what the trials give
  const list = l => (Array.isArray(l) ? l : []);

  // ---------- the engine, off the page ----------
  let worker, waiting = new Map(), next = 1, skills, at = null, busy = false, halt = false, level = 65, loads = 0;
  function boot() {
    if (worker) return;
    worker = new Worker('assets/calc/worker.mjs', { type: 'module' });
    worker.onmessage = ({ data: m }) => {
      if (m.share !== undefined) return state(m.share < 1 ? say(C.loading, { n: Math.round(m.share * 100) }) : C.starting);
      if (m.failed) return fail();
      if (m.ready) return;
      const w = waiting.get(m.id); waiting.delete(m.id);
      if (w) m.error ? w[1](Error(m.error)) : w[0](m.r);
    };
    worker.onerror = fail;
    state(say(C.loading, { n: 0 }));
  }
  function gone() { at = null; web = null; $('c-in').hidden = $('c-bar').hidden = $('c-lv').hidden = $('c-own').hidden = $('c-other').hidden = $('c-keep').hidden = true; $('c-start').hidden = false; $('c-name').textContent = C.title; $('c-mark').textContent = ''; }
  function fail() { gone(); if (worker) worker.terminate(); worker = null; waiting.forEach(w => w[1](Error('stopped'))); waiting.clear(); state(C.failed); }
  const send = m => new Promise((yes, no) => { if (!worker) return no(Error('stopped')); m.id = next++; waiting.set(m.id, [yes, no]); worker.postMessage(m); });
  const ask = q => send({ ask: q });
  const state = t => { $('c-state').textContent = t; $('c-state').hidden = !t; };

  // ---------- a build in the address: what was changed, packed small. It never leaves the browser unless you share it ----------
  const turnOver = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
  const folded = async t => { const z = await turnOver(new TextEncoder().encode(t), new CompressionStream('deflate')); return btoa(Array.from(z, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_'); };
  async function code(b) {
    if (b.mine) return ''; const head = b.level + (b.hit ? 'h' + b.hit : '') + '.'; if (!b.touched) return head === '65.' ? '' : head; const s = { t: b.tree, p: b.taken.map(t => [t.name, t.ids]), c: b.cut.length ? b.cut : undefined, a: b.asc !== 'None' ? [b.asc].concat(b.ascs) : undefined, g: b.gems, i: {}, l: mods(b), f: Object.keys(b.conf).length ? b.conf : undefined }; Object.keys(b.items).forEach(k => { s.i[k] = b.items[k].raw; });
    return head + (await folded(JSON.stringify(s))).replace(/=+$/, '');
  }
  const JEWEL = /^Jewel \d{1,6}$/, FIGHTS = ['None', 'Boss', 'Pinnacle', 'Uber'];
  // settings out of a link: only a yes, a no or a count, and which enemy
  const confOk = f => f && typeof f === 'object' && !Array.isArray(f) && Object.keys(f).length <= 60 && Object.keys(f).every(k => /^[A-Za-z][A-Za-z0-9]{1,69}$/.test(k) && k !== 'customMods' && (k === 'enemyIsBoss' ? FIGHTS.indexOf(f[k]) >= 0 : typeof f[k] === 'boolean' || Number.isInteger(f[k]) && f[k] >= 0 && f[k] <= 1e5));
  async function decode(text) {
    if (!text || text.length > 20000) return null;
    try {
      const z = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), s = JSON.parse(new TextDecoder().decode(await turnOver(z, new DecompressionStream('deflate'))));
      const str = (x, n) => typeof x === 'string' && x.length <= n, ids = l => Array.isArray(l) && l.length > 0 && l.length < 90 && l.every(i => /^\d{1,6}(:[123])?$/.test(String(i)));
      if (!C.trees[s.t] || !Array.isArray(s.g) || s.g.length > SLOTS || !s.g.every(g => str(g, 60)) || !Array.isArray(s.l) || s.l.length > 60 || !s.l.every(l => str(l, 160))) return null;
      if (!Array.isArray(s.p) || s.p.length > 200 || !s.p.every(p => Array.isArray(p) && str(p[0], 600) && ids(p[1])) || !s.i || !Object.keys(s.i).every(k => (C.slots[k] && k !== 'Ring 3' || JEWEL.test(k)) && str(s.i[k], 6000))) return null;
      if (s.a !== undefined && (!Array.isArray(s.a) || s.a.length > 9 || !str(s.a[0], 30) || !s.a.slice(1).every(i => /^\d{1,6}(:\d)?$/.test(String(i))))) return null;
      if (s.c !== undefined && (!Array.isArray(s.c) || s.c.length > 200 || !s.c.every(i => Number.isInteger(i) && i > 0 && i < 1e6))) return null;
      if (s.f !== undefined && !confOk(s.f)) return null;
      const fam = s.g.filter(Boolean).map(family), all = s.p.flatMap(p => p[1]).map(i => String(i).split(':')[0]);
      return new Set(fam).size === fam.length && new Set(all).size === all.length ? s : null;
    } catch (e) { return null; }
  }
  const where = () => { const m = /^#?([a-z0-9-]*)(?:~(.*))?$/.exec(location.hash) || []; return { slug: m[1] || '', code: m[2] || (m[1] ? '65.' : '') }; }; // a link that names no level means 65
  let shown = '', going = '', goal = 0; // going: the skill being worked out, until it stands. goal: the level it is worked out for
  async function address(b) { const c = await code(b); shown = b.mine ? '' : '#' + b.slug + (c ? '~' + c : ''); if (location.hash !== shown) history.replaceState(null, '', shown || location.pathname + location.search); }

  // ---------- one build ----------
  const family = n => n.replace(/ (I|II|III|IV|V)$/, '');
  const baseOf = b => b.x.sets[b.tree], setOf = b => (b.cut.length ? baseOf(b).filter(i => b.cut.indexOf(plain(i)) < 0) : baseOf(b)).concat(...b.taken.map(t => t.ids)); // cut: passives of the tree you started from that you took off
  const mods = b => b.lines.map(l => l.text);
  // the lines that stand for the gear of a worked skill: the first of each kind. The page shows them as figures you can change. The campaign takes 60% off each Resistance, so 135 is what fills it
  const RESIST = '+135% to all Elemental Resistances', STAND = { life: /^\+(\d+) to maximum Life$/, mana: /^\+(\d+) to maximum Mana$/, regen: /^(\d+)% increased Mana Regeneration Rate$/, spirit: /^\+(\d+) to Spirit$/, resist: /^([+-]\d+)% to all Elemental Resistances$/ };
  const marked = texts => { const had = {}; return texts.map(text => { const k = Object.keys(STAND).find(q => !had[q] && STAND[q].test(text)); if (k) had[k] = true; return k ? { text, kind: k, n: +STAND[k].exec(text)[1] } : { text }; }); };
  const rateOf = (b, f) => b.mine || b.x.est ? { skip: C.mineTier } : b.asc !== 'None' ? { skip: C.tierAsc, bare: true } : RATE.rate(Object.assign({ kept: null, plans: [RATE.plan(b.x, f)] }, b.x.rate));

  // work you asked for: one at a time. What runs ahead by itself stops for it, and goes on after
  // The boxes you type in stay open meanwhile
  const controls = () => box.querySelectorAll('#c-in button:not(.calc-stop):not(.calc-free), #c-in select:not(.calc-free), #c-load, #c-own-skill, #c-keep');
  const lock = () => controls().forEach(c => { if (busy) { if (!c.disabled) { c.disabled = true; c.dataset.locked = '1'; } } else if (c.dataset.locked) { c.disabled = false; delete c.dataset.locked; } });
  // where the keyboard was: the control itself, or the same one after its panel is drawn again
  function place() {
    const f = doc.activeElement; if (!f || !box.contains(f) || f.id === 'c-skill') return () => {};
    const home = f.closest('[id]:not(button):not(select):not(input):not(textarea)'), n = home ? Array.from(home.querySelectorAll('button, select')).indexOf(f) : -1, id = f.id, k = f.dataset.k;
    return () => { if (doc.activeElement && doc.activeElement !== doc.body) return; const seen = l => Array.from(l || []).filter(x => x.offsetParent), panel = home && home.closest('.panel'), to = (id && seen([$(id)].filter(Boolean))[0]) || (k && seen(box.querySelectorAll('[data-k]')).filter(x => x.dataset.k === k)[0]) || seen(home && home.querySelectorAll('button, select')).slice(0, n + 1).pop() || seen(panel && panel.querySelectorAll('button, select, input'))[0]; if (to) to.focus({ preventScroll: true }); };
  }
  // draws one panel again, unless that would take something from under your hand: a button you are pressing, a list you have open, or a box with unsaved typing in it
  let pressed = null, dropped = false, typing = null; const held = new Map(), isText = f => /^(INPUT|TEXTAREA)$/.test(f.tagName);
  const lift = () => setTimeout(() => { pressed = null; const l = Array.from(held); held.clear(); l.forEach(([id, make]) => paint(id, make)); }, 0);
  doc.addEventListener('pointerdown', e => { pressed = e.target; dropped = e.target.tagName === 'SELECT'; }, true); ['pointerup', 'pointercancel'].forEach(k => doc.addEventListener(k, lift, true)); window.addEventListener('blur', lift);
  doc.addEventListener('keydown', e => { if (e.target.tagName === 'SELECT' && e.key !== 'Tab') dropped = true; }, true); doc.addEventListener('input', e => { if (isText(e.target)) typing = e.target; }, true); ['change', 'focusout'].forEach(k => doc.addEventListener(k, () => { typing = null; dropped = false; }, true));
  function paint(id, make) {
    const p = $(id), f = doc.activeElement; if (pressed && p.contains(pressed)) { held.set(id, make); return; }
    if (f && p.contains(f) && (f === typing || f.tagName === 'SELECT' && dropped)) { if (!p.dataset.late) { p.dataset.late = '1'; f.addEventListener('blur', () => { delete p.dataset.late; setTimeout(() => paint(id, make), 0); }, { once: true }); } return; }
    const back = place(); make(); back(); if (busy) lock();
  }
  let waitingFor = null, queue = []; // a skill chosen while something was still running, and the changes pressed meanwhile: they are made in turn
  async function work(job, wait) {
    if (busy) { if (!wait || queue.length > 20) return; halt = true; return new Promise(r => queue.push({ job, r, load: at && at.load })); }
    const back = place(); busy = true; halt = false; box.classList.add('is-busy'); const slow = setTimeout(lock, 180);
    try { await job(); } catch (e) { if (worker) { state(C.broke); throw e; } } finally {
      clearTimeout(slow); busy = false; going = ''; goal = 0; box.classList.remove('is-busy'); lock(); if (at && web) picture.idle(); back();
      if (waitingFor) { const w = waitingFor; waitingFor = null; choose(w.slug, w.code, w.note, w.carry); } else { queue = queue.filter(q => at && q.load === at.load || q.r()); const q = queue.shift(); if (q) work(q.job, true).then(q.r, q.r); else if (at) ahead.run(); }
    }
  }
  const later = (slug, code2, carry) => { if (!skills || !skills[slug]) return; if (busy) { waitingFor = { slug, code: code2, carry }; halt = true; } else choose(slug, code2, '', carry); };
  function open(b) { at = b; $('c-in').hidden = $('c-other').hidden = false; $('c-start').hidden = true; $('c-other').setAttribute('aria-expanded', 'false'); clear(); }

  let home = null; // the full tree you had at level 65, while you look at a lower level. Starting again or changing skill lets go of it
  function choose(slug, packed, note, carry) {
    if (!skills || !skills[slug]) return; const seek = /^wear\.([a-z0-9-]+)$/.exec(packed || ''); if (seek) packed = '65.'; const lv = /^(41|52|65)(?:h(\d))?\.(.*)$/.exec(packed || ''); let hit = 0; if (lv) { level = +lv[1]; hit = +(lv[2] || 0); packed = lv[3]; } const lvl = level; // it stays this one, whatever is pressed meanwhile
    boot(); if (!busy) { going = slug; goal = lvl; }
    return work(async () => {
      const x = skills[slug], H = x.est && x.est.hits[hit], page = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), top = lvl === 65, L = x.job.levels[lvl];
      if (worker && at) state(say(C.working, { name: x.name }));
      web = null; sent = ''; touched.clear(); const job = H && hit ? Object.assign({}, x.job, { k: H.k, part: H.p, once: H.how === 'once', measure: H.how === 'dot' ? 'dot' : undefined }) : x.job, hello = await send({ job, level: lvl });
      const b = { job: { job, level: lvl }, load: ++loads, slug, x, level: lvl, hit: H ? hit : 0, tree: top ? 'hard' : 'steps', taken: [], cut: [], past: [], off: [], gems: page.slice(0, SLOTS), items: {}, conf: {}, lines: marked((L.mods || []).concat(RESIST)) };
      b.bare = {}; b.own = Object.assign({}, L.start, L.items); Object.keys(hello.worn || {}).forEach(k => { b.own[k] = 'Rarity: NORMAL\n' + hello.worn[k]; });
      await stand(b); b.fits = list(await ask({ cmd: 'supports' }));
      b.first = mods(b); b.now = (await ask({ cmd: 'eval', sets: [setOf(b)] }))[0]; b.start = b.now; b.last = null; b.touched = false;
      b.web = await ask({ cmd: 'ascendancy' }); b.asc = 'None'; b.ascs = []; let bad = false;
      if (carry) {
        const steps = carry.home || carry.hit || carry.tree === 'steps' || carry.tree === 'none', first = mods(b), had = carry.first;
        const extra = carry.lines.slice(); had.forEach(t => { const i = extra.indexOf(t); if (i >= 0) extra.splice(i, 1); });
        const now = first.filter((t, i) => i >= had.length || carry.lines.indexOf(had[i]) >= 0).concat(extra); // our own lines are for the new lvl, yours stay
        Object.assign(b, { tree: steps ? carry.tree : b.tree, taken: steps ? carry.taken : [], cut: steps ? carry.cut : [], gems: carry.gems, conf: carry.conf, lines: marked(extra.concat(now.slice(0, now.length - extra.length))) }); if (carry.asc !== 'None') await ascend(b, carry.asc, carry.ascs);
        const put = {}; Object.keys(carry.items).forEach(k => { put[k] = carry.items[k].raw; });
        const r = await settle(b, Object.keys(put).length ? { items: put } : null, true); Object.keys(r.items || {}).forEach(k => { b.items[k] = carry.items[k]; }); b.last = null;
        note = (carry.hit ? C.carried : carry.home ? carry.lost ? C.carriedLost : C.carriedBack : lvl === 65 && steps && b.tree === 'steps' ? C.carriedSteps : steps ? C.carried : C.carriedTree) + (r.req > lvl ? ' ' + say(C.tooHigh, { n: r.req, lv: lvl }) : '');
      }
      if (packed) { const s = await decode(packed); bad = !s || !top && s.t !== 'none' && s.t !== 'steps'; if (!bad) {
        try {
          Object.assign(b, { tree: s.t, taken: s.p.map(p => ({ name: p[0], ids: p[1] })), cut: s.c || [], gems: s.g.slice(), conf: s.f || {}, lines: marked(s.l) }); if (s.a) { const r = await ascend(b, s.a[0], s.a.slice(1)); if (r.spent > ASC || b.ascs.length < s.a.length - 1) throw Error('points'); }
          const r = await settle(b, Object.keys(s.i).length ? { items: s.i } : null, true); Object.keys(r.items || {}).forEach(k => { b.items[k] = { name: r.items[k], raw: s.i[k], unread: list((r.unread || {})[k]) }; });
          if (b.taken.length || b.cut.length) { await needWeb(); const all = setOf(b).map(plain), base = baseOf(b).map(plain); bad = new Set(all).size !== all.length || all.length > 220 || b.cut.some(i => base.indexOf(i) < 0) || all.some(i => !web.has(i)) || lost(baseOf(b), setOf(b)).length > 0; }
          bad = bad || !!r.bad; b.last = null; if (r.req > lvl) note = say(C.tooHigh, { n: r.req, lv: lvl });
        } catch (e) { bad = true; }
      } }
      if (bad) { waitingFor = { slug, code: lvl + (b.hit ? 'h' + b.hit : '') + '.', note: C.badLink }; return; } // never half a build: the skill from the start instead
      open(b); draw(); await address(b); state(note || ''); await withTree();
    }).then(() => { if (at && doc.activeElement === doc.body) $('c-name').focus({ preventScroll: true }); if (seek && at && at.slug === slug) uniques.seek(seek[1]); });
  }
  // ---------- your own character, out of a Path of Building code. It is read here, in the browser, and sent nowhere ----------
  async function unfold(text) {
    const t = text.replace(/\s+/g, ''); if (/^https?:/i.test(t)) return { bad: C.mineLink }; if (t.length > 600000) return { bad: C.mineBad };
    try {
      let xml = text.trim();
      if (xml[0] !== '<') {
        const z = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), read = new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), parts = []; let n = 0;
        for (;;) { const { done, value } = await read.read(); if (done) break; n += value.length; if (n > 6e6) { read.cancel(); return { bad: C.mineBad }; } parts.push(value); }
        xml = await new Blob(parts).text();
      }
      return /<PathOfBuilding2[\s>]/.test(xml.slice(0, 400)) ? { xml } : { bad: C.mineBad };
    } catch (e) { return { bad: C.mineBad }; }
  }
  // the engine started afresh with the build as it stands on the page, after a code that broke it
  async function again(b) {
    sent = ''; b.dist = undefined; await send(b.job); if (b.mine) { const [g, k, p] = b.x.main.split('.').map(Number); await ask({ cmd: 'main', g, k, p }); }
    if (b.asc !== (b.mine ? b.o.asc || 'None' : 'None') || b.ascs.join() !== (b.ascs0 || []).join()) await ascend(b, b.asc, b.ascs); const last = b.last, touched0 = b.touched; await settle(b, { items: pieces(b) }, true); b.last = last; b.touched = touched0;
  }
  // the skills to choose from, and the build as the engine has it with this one counted
  function begin(b, o, now) {
    Object.assign(b, { o, taken: [], cut: [], past: [], gems: o.gems.slice(0, SLOTS), items: {}, lines: [], own: {}, bare: {}, conf: {}, asc: o.asc || 'None', ascs: (b.ascs0 || []).slice(), start: now, now, last: null, touched: false, off: [] });
    b.x.sets.own = o.ids; Object.keys(o.items).forEach(k => { b.own[k] = o.items[k].raw; });
    const s = mainOf(o) || o.skills[0]; b.x.name = s.name; b.x.main = $('c-own-skill').value = pick(s);
  }
  const pick = s => [s.g, s.k, s.p].filter(Boolean).join('.'), mainOf = o => o.skills.find(k => k.g === o.main && k.k === (o.part || 1) && (!k.p || k.p === o.hit)); // one skill can hold several hits, and each is counted on its own
  const mind = o => Object.assign(o, { skills: list(o.skills), gems: list(o.gems), ids: list(o.ids), items: Array.isArray(o.items) ? {} : o.items || {} });
  function load(text, lines) {
    if (busy) return; if (!text.trim()) return state(C.mineEmpty);
    return work(async () => {
      const r = await unfold(text); if (r.bad) return state(r.bad);
      boot();
      state(C.mineReading); let hello;
      try { hello = await send({ job: { xml: r.xml }, level: '00' }); } catch (e) {
        if (!worker) return; const old = /OLDTREE/.test(e.message); if (old) return state(C.mineOld); // found before anything is loaded, so what was open stays
        const was = at; worker.terminate(); worker = null; waiting.clear(); if (!was) return state(C.mineBad); state(C.mineReading); try { boot(); await again(was); } catch (e2) { gone(); } return state(C.mineBad);
      }
      const o = mind(hello.own); if (!o.skills.length) { if (at) await again(at).catch(gone); return state(C.mineNone); }
      web = null; sent = ''; touched.clear(); const u = $('c-own-skill'); u.textContent = ''; o.skills.forEach(s => u.appendChild(new Option(s.name + (s.label && s.label !== s.name ? ': ' + s.label : ''), pick(s))));
      const b = { job: { job: { xml: r.xml }, level: '00' }, load: ++loads, mine: true, slug: '', tree: 'own', level: o.level, x: { name: '', sets: {}, rate: { kind: 'hit' }, time: 1, speed: 1 } };
      const its = await ask({ cmd: 'mineasc' }); b.ascs0 = list(its.on); b.fixed = !!its.fixed; // its own ascendancy passives, each free to change if they could be told apart
      begin(b, o, (await ask({ cmd: 'eval', sets: [o.ids] }))[0]);
      if (!(b.now.d > 0) || !mainOf(o)) { // the code was saved with an aura or the like chosen: start from the skill that does the most
        let best = null; for (const s of o.skills.slice(0, 30)) { const m = await ask({ cmd: 'main', g: s.g, k: s.k, p: s.p }).catch(() => null); if (m && m.now.d > (best ? best.d : 0)) best = { d: m.now.d, s }; }
        const top = best ? best.s : o.skills[0], m = await ask({ cmd: 'main', g: top.g, k: top.k, p: top.p }), now = m.now; begin(b, mind(m), now);
      }
      b.fits = list(await ask({ cmd: 'supports' })); b.web = await ask({ cmd: 'ascendancy' }); if (lines && lines.length) { b.lines = lines.map(text => ({ text })); await settle(b, null, true); Object.assign(b, { start: b.now, last: null, touched: false }); }
      open(b); $('c-code').value = ''; draw(); await address(b); state(b.now.d > 0 ? '' : C.mineZero); $('c-own-skill').focus({ preventScroll: true }); await withTree();
    });
  }
  // another skill of the same character. What you changed comes along, except the gems, which are each skill's own
  const count = (v, clean0) => work(async () => {
    const b = at, kept = copy(b), [g, k, p] = v.split('.').map(Number), clean = Object.assign({}, b, { items: {}, bare: {}, conf: {} }), was0 = b.o.asc || 'None'; if (b.asc !== was0 || b.ascs.join() !== b.ascs0.join()) await ascend(b, was0, b.ascs0); await tune(clean); await ask({ cmd: 'change', supports: b.o.gems, mods: [], items: pieces(clean, Object.keys(b.items)), set: [] });
    const m = await ask({ cmd: 'main', g, k, p }); if (m.error) throw Error(m.error); b.load = ++loads; begin(b, mind(m), m.now); b.fits = list(await ask({ cmd: 'supports' })); web = null; clear(); let note = '';
    const mine = !clean0 && (Object.keys(kept.items).length || Object.keys(kept.bare).some(q => kept.bare[q]) || Object.keys(kept.conf).length || kept.lines.length || kept.taken.length || kept.cut.length || kept.asc !== b.asc || kept.ascs.join() !== b.ascs.join());
    if (mine) { const bare = copy(b); try {
      await needWeb(); const base = new Set(baseOf(b).map(plain)); Object.assign(b, { items: kept.items, bare: kept.bare, conf: kept.conf, lines: kept.lines, cut: kept.cut.filter(i => base.has(plain(i))) }); const had = new Set(setOf(b).map(plain)); b.taken = kept.taken.map(t => ({ name: t.name, ids: t.ids.filter(i => !had.has(plain(i))) })).filter(t => t.ids.length);
      const off = lost(baseOf(b), setOf(b)); if (off.length) takeOff(b, off); if (kept.asc !== b.asc || kept.ascs.join() !== b.ascs.join()) await ascend(b, kept.asc, kept.ascs); await settle(b, { items: pieces(b) }, true); past(b, bare); b.did = C.did.carried; note = C.countKept;
    } catch (e) { const r = await goBack(b, bare); b.now = r.now; b.last = null; note = C.countLost; } }
    draw(); state(b.now.d > 0 ? note : C.mineZero); await withTree();
  }).catch(e => { if (at && at.mine) $('c-own-skill').value = at.x.main; throw e; });

  function clear() { ['c-better-found', 'c-asc-found', 'c-item-say', 'c-line-say', 'c-weigh', 'c-idle'].forEach(i => { $(i).hidden = true; $(i).textContent = ''; }); $('c-item').value = ''; $('c-line').value = ''; gear.forget(); uniques.forget(); anoint.forget(); $('c-uq').value = ''; setup.forget(); }
  // the lists of finds are for the build as it was: any change puts them away
  function shut() { $('c-line-say').hidden = $('c-item-say').hidden = $('c-better-found').hidden = true; }

  // the boss stands where the site puts it for this tree, or where you put it
  const metres = b => (b.x.far ? (b.tree === 'hard' || b.tree === 'tough' ? FAR : NEAR) : 0);
  async function stand(b) { const n = metres(b) && (b.conf.enemyDistance || metres(b)); if (n && n !== b.dist) { await ask({ cmd: 'distance', tenths: n }); b.dist = n; } }
  // the settings you changed. One let go of goes back to what the build came with
  const touched = new Set(); let sent = '';
  async function tune(b) {
    const mine = Object.assign({}, b.conf); if (metres(b)) delete mine.enemyDistance; const key = JSON.stringify(mine); if (key === sent || !sent && key === '{}') return;
    const input = {}; touched.forEach(k => { input[k] = ''; }); Object.keys(mine).forEach(k => { input[k] = mine[k]; touched.add(k); }); const r = await ask({ cmd: 'config', input }); if (r.error) throw Error(r.error); sent = key;
  }

  // asks for the whole build as it now stands. extra: pieces to put on
  async function settle(b, extra, quiet) {
    await stand(b); await tune(b); const was = b.now, r = await ask(Object.assign({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), set: setOf(b) }, extra));
    if (r.now.err) throw Error(r.now.err);
    b.cleared = cleared(b, r); b.now = r.now; b.last = was; b.touched = true; b.off = list(r.gems); if (!quiet) { draw(); await address(b); } return r;
  }
  // every piece as it was before: your own where you have one on, ours elsewhere
  const pieces = (b, more) => { const all = {}; Object.keys(C.slots).concat(Object.keys(b.own).filter(k => JEWEL.test(k)), Object.keys(b.items), more || []).forEach(s => { all[s] = b.items[s] ? b.items[s].raw : (b.bare[s] ? '' : b.own[s]) || ''; }); return all; };
  // a two-handed weapon takes the off hand's piece off
  const cleared = (b, r) => list(r.cleared).map(s => { const x = b.items[s] || (b.mine && b.o.items[s]); delete b.items[s]; b.bare[s] = true; return x && x.name; }).filter(Boolean);
  // the build as it stands, to come back to
  const copy = b => ({ tree: b.tree, taken: b.taken.slice(), cut: b.cut.slice(), gems: b.gems.slice(), lines: b.lines.slice(), items: Object.assign({}, b.items), asc: b.asc, ascs: b.ascs, bare: Object.assign({}, b.bare), conf: Object.assign({}, b.conf), touched: b.touched });
  const past = (b, kept) => { b.past.push(kept); if (b.past.length > 60) b.past.shift(); };
  async function goBack(b, kept) { const moved = b.asc !== kept.asc || b.ascs !== kept.ascs, had = Object.keys(b.items); Object.assign(b, kept); if (moved) await ascend(b, b.asc, b.ascs); await stand(b); await tune(b); return ask({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), items: pieces(b, had), set: setOf(b) }); }
  function undo() {
    return at && work(async () => { const b = at, was = b.now; if (!b.past.length) return; shut(); const r = await goBack(b, b.past.pop()); b.now = r.now; b.off = list(r.gems); b.last = was; b.did = C.undone; draw(); await address(b); state(''); }, true);
  }
  // a change that can't be worked out is taken back
  const change = (make, extra) => work(async () => {
    const b = at, kept = copy(b);
    shut();
    try { const more = await make(b); const r = await settle(b, extra, true); if (r.bad || r.gone) throw Error(r.bad || 'gone'); past(b, kept); Object.keys(r.items || {}).forEach(k => { if (b.items[k]) b.items[k] = Object.assign({}, b.items[k], { name: plainName(r.items[k]), unread: list((r.unread || {})[k]) }); }); b.did = did(kept, b); draw(); await address(b); const held = b.cleared.filter(Boolean); state(more || (held.length && setOf(b).length < setOf(Object.assign({}, b, kept)).length ? say(C.lostHand, { name: held.join(', ') }) : '')); } catch (e) { const r = await goBack(b, kept); b.now = r.now; draw(); state(C.broke); }
  }, true);
  // a stand-in is called what it is: a plain one of its kind
  const plainName = n => (/^(Stand-in|Plain) .+, /.test(n) ? say(C.plain, { name: n.split(', ').slice(1).join(', ') }) : n), runesIn = x => Array.from(((x || {}).raw || '').matchAll(/^Rune: (.+)$/gm)).map(m => m[1]).filter(n => n !== 'None');
  // what the last change was, in a few words
  function did(a, b) {
    const D = C.did, n = setOf(b).length - setOf(Object.assign({}, b, a)).length, i = a.gems.concat(b.gems).length ? [0, 1, 2, 3, 4].find(k => (a.gems[k] || '') !== (b.gems[k] || '')) : undefined, s = Object.keys(Object.assign({}, a.items, b.items)).find(k => (a.items[k] || {}).raw !== (b.items[k] || {}).raw);
    const before = anoint.now(Object.assign({}, b, a)), after = anoint.now(b); if (before !== after && (after || !s)) return after ? say(D.anoint, { a: after }) : say(D.off, { a: before });
    if (i !== undefined) return b.gems[i] ? a.gems[i] ? say(D.swap, { a: b.gems[i], b: a.gems[i] }) : say(D.on, { a: b.gems[i] }) : say(D.off, { a: a.gems[i] });
    if (s && b.items[s]) { const had = runesIn(a.items[s] || { raw: b.own[s] }), r = runesIn(b.items[s]).find((n, k, l) => l.filter(m => m === n).length > had.filter(m => m === n).length); if (r) return say(D.rune, { a: r, slot: slotName(s) }); }
    if (s) return b.items[s] ? say(D.on, { a: b.items[s].name }) : say(D.off, { a: a.items[s].name });
    if (a.asc !== b.asc) return b.asc === 'None' ? say(D.off, { a: a.asc }) : say(D.on, { a: b.asc });
    if (a.ascs !== b.ascs) { const x = b.ascs.find(t => a.ascs.indexOf(t) < 0) || a.ascs.find(t => b.ascs.indexOf(t) < 0); return x ? say(b.ascs.indexOf(x) >= 0 ? D.on : D.off, { a: ascOf(b, x).name }) : ''; }
    const t = b.taken.filter(x => a.taken.indexOf(x) < 0)[0]; if (t && n > 0 && t.name.length < 60) return say(D.on, { a: t.name }); if (n) return say(n > 0 ? n === 1 ? D.more1 : D.more : n === -1 ? D.fewer1 : D.fewer, { n: Math.abs(n) }); if (t) return D.tree; if (a.tree !== b.tree) return C.trees[b.tree];
    const w = Object.keys(Object.assign({}, a.bare, b.bare)).find(k => !!a.bare[k] !== !!b.bare[k]); if (w) return say(b.bare[w] ? D.off : D.on, { a: (b.o && b.o.items[w] || {}).name || slotName(w) });
    return D.assume;
  }

  // ---------- what it comes to ----------
  const alive = f => RATE.plan(at.x, f).alive;
  function percent(a, b) { const p = (b / a - 1) * 100; if (!isFinite(p) || Math.abs(p) < 0.05) return C.same; return (p > 0 ? '+' : '\u2212') + (Math.abs(p) < 10 ? Math.abs(p).toFixed(1).replace('.0', '') : num(Math.abs(p))) + '%'; }
  const way = (a, b) => (b > a * 1.0005 ? 'is-gain' : b < a * 0.9995 ? 'is-cost' : '');
  let lens = 'd'; // what everything on the page is weighed for: damage, or staying alive
  const share = f => [f.d / at.now.d, alive(f) / alive(at.now)], worth = s => s[lens === 'a' ? 1 : 0];
  // what is known about the build exactly as it stands. It is kept for the last few builds, so that undoing shows it at once
  const memo = new Map();
  const keyOf = b => JSON.stringify([b.load, b.x.name, metres(b) && (b.conf.enemyDistance || metres(b)), setOf(b), b.gems, Object.keys(b.items).sort().map(k => [k, b.items[k].raw]), Object.keys(b.bare).filter(k => b.bare[k]).sort(), mods(b), b.asc, b.ascs, b.conf]);
  function known() { let R = memo.get(at.key); if (!R) { R = { done: {}, drop: new Map(), near: new Map(), lines: {}, own: {}, swaps: {}, tree: {} }; memo.set(at.key, R); if (memo.size > 8) memo.delete(memo.keys().next().value); } return R; }
  function draw() {
    $('c-link-say').textContent = ''; $('c-pob-code').hidden = true; const b = at; b.key = keyOf(b);
    $('c-name').textContent = b.x.name; $('c-mark').textContent = ''; $('c-mark').appendChild(mark('gem', b.x.type)); $('c-lv').hidden = !!b.mine; $('c-own').hidden = $('c-keep').hidden = !b.mine; $('c-lv').querySelectorAll('button').forEach(t => t.setAttribute('aria-current', +t.dataset.level === b.level ? 'true' : 'false'));
    const now = rateOf(b, b.now), first = rateOf(b, b.start), p = RATE.plan(b.x, b.now), q = RATE.plan(b.x, b.start);
    const tier = $('c-tier'), pic = $('c-star'), line = $('c-starline-tier'); tier.textContent = pic.textContent = line.textContent = ''; $('c-starline').hidden = !!(b.mine || b.x.est);
    if (b.x.est) guess(b); else if (b.level !== 65 && !b.mine) pic.appendChild(el('p', 'panel-line', C.tierAt));
    else if (now.skip) { if (!b.mine) pic.appendChild(el('p', 'panel-line', now.bare ? now.skip : say(C.noTier, { why: now.skip }))); }
    else {
      const t = el('span', 'tier'); t.appendChild(el('b', null, now.tier)); tier.appendChild(t); line.textContent = now.tier;
      if (now.floor) t.appendChild(el('span', null, 'at least'));
      pic.appendChild(doc.importNode(new DOMParser().parseFromString(star(b.x.name, now, { size: 280, names: true, white: b.touched ? first : null }), 'text/html').body.firstChild, true)); if (b.touched) pic.appendChild(el('p', 'panel-line', C.dashed));
    }
    $('c-hit').hidden = !b.x.est || b.x.est.hits.length < 2; $('c-est').hidden = !b.x.est;
    const l = $('c-last'); l.hidden = !b.last && !b.past.length; $('c-last-say').textContent = b.last ? '' : C.did.from; if (b.last) { const s = $('c-last-say'); s.textContent = ''; if (b.did) s.appendChild(el('b', null, b.did)); s.appendChild(el('span', null, say(C.last, { d: percent(b.last.d, b.now.d), a: percent(alive(b.last), alive(b.now)) }))); }
    const need = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].filter(k => b.now[k[1]] > b.now[k[0]]).map(k => `${num(b.now[k[1]] - b.now[k[0]])} ${C.attributes[k[0]]}`);
    $('c-lack').hidden = !need.length; const worse = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].some(k => Math.max(0, b.now[k[1]] - b.now[k[0]]) > Math.max(0, b.start[k[1]] - b.start[k[0]]) + 0.5); $('c-lack').textContent = need.length ? say(worse ? C.lack : C.lackFirst, { list: need.join(', ') }) : ''; $('c-lack').classList.toggle('is-cost', worse);
    $('c-reset').hidden = $('c-from').hidden = !b.touched; $('c-undo').hidden = !b.past.length; $('c-link').hidden = !!b.mine;
    $('c-basis').textContent = b.mine ? [b.now.minion ? C.mineMinion : '', b.now.boost && say(C.mineBoost, { n: percent(1, b.now.boost) })].filter(Boolean).join(' ') : b.level !== 65 || now.skip || first.skip || now.tier === first.tier ? '' : say(C.moved, { a: first.tier, b: now.tier }); $('c-basis').hidden = !$('c-basis').textContent;
    const bar = $('c-bar'); bar.hidden = false; bar.textContent = '';
    if (!now.skip && b.level === 65) bar.appendChild(el('b', null, now.tier)); bar.appendChild(el('span', null, `${damageName(b)} ${num(b.now.d)}`)); if (b.touched) bar.appendChild(el('span', way(b.start.d, b.now.d), percent(b.start.d, b.now.d))); if (b.touched && percent(q.alive, p.alive) !== C.same) { bar.appendChild(el('span', null, C.barAlive)); bar.appendChild(el('span', way(q.alive, p.alive), percent(q.alive, p.alive))); }
    if (web) picture.draw(); drawTree(); picture.asc(); show(); lock();
  }
  // a skill with no page: what is counted, on what, and what the engine leaves out. Said beside the figures, because nobody has checked them
  const hitOf = b => (b.x.est ? b.x.est.hits[b.hit] : null), damageName = b => { const h = hitOf(b); return h ? C.est.rows[h.how] : C.rows.d; };
  function guess(b) {
    const E = C.est, h = hitOf(b), box2 = $('c-est'), s = $('c-hit-pick'), full = b.tree === 'hard' || b.tree === 'tough', a = t => box2.appendChild(el('p', 'panel-line', t)); box2.textContent = '';
    a(E.line); a(say(E.how[h.how], { label: h.label })); a(say(full && b.level === 65 ? E.onTree : E.on, { weapon: b.x.weapon, name: b.x.est[b.tree] })); if (h.miss) a(say(E.miss, { list: h.miss.join('. ') }));
    s.textContent = ''; b.x.est.hits.forEach((q, i) => s.appendChild(new Option(q.label, i))); s.value = b.hit;
  }
  // everything that waits for what is worked out ahead
  function show() { sum.draw(); setup.gems(); setup.assume(); gear.draw(); uniques.draw(); anoint.draw(); ahead.draw(); picture.tones(); picture.asc(); }
  const hung = ids => { const n = ids.map(i => web.get(i)).filter(n => n && n.t !== 'Normal').map(n => n.n); return n.length ? say(C.hung, { list: n.join(', ') }) : ''; };
  function drawTree() {
    const g = $('c-trees'), n = setOf(at).length, over = n - POINTS; g.textContent = '';
    if (!at.mine) Object.keys(C.trees).filter(k => at.level === 65 || k === 'none' || k === 'steps').filter(k => !at.x.est || k !== 'steps').forEach(k => { const x = button(C.trees[k], () => { if (at.tree !== k || at.taken.length || at.cut.length) change(b => { b.tree = k; b.taken = []; b.cut = []; }); }, 'btn'); x.setAttribute('aria-pressed', at.tree === k ? 'true' : 'false'); g.appendChild(x); });
    $('c-from-tree').hidden = !!at.mine; if (at.mine) g.hidden = true; $('c-from-tree').setAttribute('aria-expanded', g.hidden ? 'false' : 'true');
    $('c-points').textContent = at.mine ? say(C.minePoints, { n, a: at.o.ascs || 0 }) : say(at.level !== 65 && n < at.level - 1 ? C.pointsMore : at.level !== 65 ? C.pointsOnly : over > 0 ? C.pointsOver : C.points, { n, all: POINTS, over, lv: at.level, have: at.level - 1 }) + (at.tree === 'steps' && at.x.picks ? ' ' + say(C.picks, { n: at.x.picks }) : '');
  }

  // ---------- the passives ----------
  let web = null; // every passive this class can reach, by number
  // the ways out from what is taken: how many points each passive is away, and from where
  function ways(ids) {
    const far = new Map(), from = new Map(); let ring = [];
    const begin = id => { if (web.has(id) && !far.has(id)) { far.set(id, 0); ring.push(id); } };
    web.forEach(n => { if (n.start) begin(n.id); }); ids.map(plain).forEach(begin);
    while (ring.length) { const out = []; ring.forEach(a => web.get(a).l.forEach(k => { const n = web.get(k); if (!n || n.asc || n.lock || n.t === 'ClassStart' || far.has(k)) return; far.set(k, far.get(a) + 1); from.set(k, a); out.push(k); })); ring = out; }
    return { far, from };
  }
  // the picture of the tree needs every passive, so it is asked for once the figures are on the page
  const withTree = async () => { await needWeb(); picture.fresh(web); show(); lock(); };
  const needWeb = async () => { if (!web) web = new Map((await ask({ cmd: 'tree' })).nodes.map(n => [n.id, n])); };
  // which of these no path leads to any more. One that stood alone before (a jewel can allow that) may go on doing so
  function apart(ids) { const all = new Set(ids.map(plain)), seen = new Set(), ring = []; web.forEach(n => { if (n.start) ring.push(n.id); }); while (ring.length) { web.get(ring.pop()).l.forEach(k => { if (all.has(k) && !seen.has(k)) { seen.add(k); ring.push(k); } }); } return Array.from(all).filter(i => !seen.has(i)); }
  const lost = (was, now) => { const free = new Set(apart(was)); return apart(now).filter(i => !free.has(i)); };
  // takes passives on or off, from wherever they came. Whatever hung from them comes off too: its names are the answer
  function takeOff(b, ids) {
    const gone = new Set(ids.map(plain)), was = setOf(b); lost(was, was.filter(i => !gone.has(plain(i)))).forEach(i => gone.add(i)); const base = new Set(baseOf(b).map(plain));
    b.cut = b.cut.concat(Array.from(gone).filter(i => base.has(i) && b.cut.indexOf(i) < 0)); b.taken = b.taken.map(t => ({ name: t.name, ids: t.ids.filter(i => !gone.has(plain(i))) })).filter(t => t.ids.length); return Array.from(gone).filter(i => !ids.some(k => plain(k) === i));
  }
  function takeOn(b, name, ids) { const base = new Map(baseOf(b).map(i => [plain(i), String(i)])), back = ids.filter(i => b.cut.indexOf(plain(i)) >= 0 && base.get(plain(i)) === String(i)).map(plain); b.cut = b.cut.filter(i => back.indexOf(i) < 0); const rest = ids.filter(i => back.indexOf(plain(i)) < 0); if (rest.length) b.taken = b.taken.concat({ name, ids: rest }); }

  // ---------- the ascendancy ----------
  // takes these passives for good, with the way to each. The engine drops one that another shuts out
  async function ascend(b, name, ids) {
    const r = await ask({ cmd: 'ascend', name, take: ids }); if (r.error || r.now && r.now.err) throw Error(r.error || r.now.err);
    b.asc = name; b.ascs = list(r.on); b.web = await ask({ cmd: 'ascendancy' }); b.web.spent = r.spent; return r;
  }
  const ascOf = (b, t) => { const [id, c] = String(t).split(':'), n = list(b.web.nodes).find(x => String(x.id) === id) || { n: '', sd: [] }; return c && n.o ? { name: n.o[c - 1].n || n.n, sd: n.o[c - 1].sd || n.sd || [], of: n.n } : { name: n.n, sd: n.sd || [], of: n.n }; };
  const ascTake = t => () => change(async z => { const was = z.ascs, r = await ascend(z, z.asc, was.concat(t)), off = was.filter(i => list(r.on).indexOf(i) < 0).map(i => ascOf(z, i).name); if (r.spent > ASC) throw Error('points'); return off.length ? say(C.ascOff, { list: off.join(', ') }) : ''; });
  const ascDrop = t => () => change(async z => { const id = String(t).split(':')[0], of = i => String(i).split(':')[0], name = ascOf(z, t).name; await ascend(z, z.asc, z.ascs.filter(k => k !== t));
    if (!list(z.web.nodes).some(n => String(n.id) === id && n.on)) return ''; if (!z.ascs.some(i => of(i) === id)) z.ascs = z.ascs.concat(t); return say(C.ascStays, { name }); }); // the way to another one: it can't come off alone

  function progress(into) {
    into.hidden = false; into.textContent = ''; const p = el('p', 'calc-say'); into.appendChild(p); into.appendChild(button(C.stop, () => { halt = true; })).classList.add('calc-stop'); return t => { p.textContent = t; };
  }
  // wording that means something has to happen first: our sums take it as done
  const ASKS = /can only be used|requirement|long Cooldown|every few seconds|sufficient distance|if you |while you |you have moved|when you |periodically|chance to|spend|consum|within \d/i;
  const slotName = s => (JEWEL.test(s) ? C.jewel : C.slots[s] || s.toLowerCase());

  // ---------- the panels ----------
  const Q = { damageName, keepAddress: () => { if (location.hash !== shown) history.replaceState(null, '', shown || location.pathname + location.search); }, $, el, button, mark, say, C, num, percent, way, ask, work, change, copy, past, settle, setOf, mods, marked, plain, ways, takeOn, takeOff, lost, apart, hung, alive, share, worth, paint, progress, shut, state, address, draw, show, list, family, ascend, ascOf, ascTake, ascDrop, slotName, metres, pieces, POINTS, SLOTS, ASC, JEWEL, FIGHTS, ASKS,
    at: () => at, web: () => web, known, lens: () => lens, busy: () => busy, halt: () => halt, stop: () => { halt = true; }, plan: f => RATE.plan(at.x, f), phone: () => window.matchMedia('(max-width: 719px)').matches };
  const sum = window.WIW_SUM(Q), setup = window.WIW_SETUP(Q), gear = window.WIW_GEAR(Q), picture = window.WIW_PASSIVES(Q), uniques = window.WIW_UNIQUES(Q), anoint = window.WIW_ANOINT(Q), runes = Q.runes = window.WIW_RUNES(Q), ahead = window.WIW_AHEAD(Q); Object.assign(Q, { sum, setup, gear, uniques, anoint, picture, ahead });

  // ---------- characters remembered in this browser ----------
  const SHELF = 'wiw-characters', shelf = () => { try { return list(JSON.parse(localStorage.getItem(SHELF) || '[]')).filter(x => x && typeof x.code === 'string' && typeof x.name === 'string'); } catch (e) { return []; } };
  function drawKept() { const l = shelf(), u = $('c-kept-list'); u.textContent = ''; $('c-kept').hidden = !l.length; l.forEach((x, i) => { const li = el('li'); li.appendChild(button(x.name, () => load(x.code, list(x.lines).filter(l => typeof l === 'string' && l.length <= 160).slice(0, 60)), 'btn-text calc-free')); li.appendChild(el('span', 'calc-where', String(x.day || ''))); li.appendChild(button(C.forget, () => { const all = shelf(); all.splice(i, 1); try { localStorage.setItem(SHELF, JSON.stringify(all)); } catch (e) { /* it stays */ } drawKept(); }, 'btn-text calc-free')); u.appendChild(li); }); }
  $('c-keep').addEventListener('click', () => { if (busy || !at || !at.mine) return; work(async () => {
    const b = at, lines = mods(b); if (lines.length) await ask({ cmd: 'change', mods: [], set: setOf(b) }); const text = await folded((await ask({ cmd: 'save', set: setOf(b), turn: 1 })).xml); if (lines.length) await ask({ cmd: 'change', mods: lines, set: setOf(b) }); // your added lines are kept beside it, so that they can be taken off again
    const all = shelf(), first = [b.o.asc && b.o.asc !== 'None' ? b.o.asc : b.o.class, b.level, b.x.name].join(' '), day = new Date().toLocaleDateString(), same = x => x.code === text && JSON.stringify(list(x.lines)) === JSON.stringify(lines); let name = first; for (let n = 2; all.some(x => x.name === name && !same(x)); n++) name = `${first} (${n})`;
    try { localStorage.setItem(SHELF, JSON.stringify([{ name, day, code: text, lines }].concat(all.filter(x => !same(x))).slice(0, 8))); state(C.keptDone); } catch (e) { state(C.keptNo); } drawKept();
  }); });

  // ---------- pressing things ----------
  $('c-load').addEventListener('click', () => load($('c-code').value)); $('c-own-skill').addEventListener('change', e => count(e.target.value));
  $('c-skill').addEventListener('input', () => { const t = $('c-skill').value.trim().toLowerCase(); let any = false; box.querySelectorAll('.cx-door').forEach(d => { let some = false; const all = d.querySelector('h3').textContent.toLowerCase().includes(t); d.querySelectorAll('li').forEach(li => { const on = all || li.textContent.toLowerCase().includes(t); li.hidden = !on; some = some || on; }); d.hidden = !some; any = any || some; }); $('c-skill-none').hidden = any; $('c-more').hidden = !$('c-skills-more').querySelector('li:not([hidden])'); });
  $('c-skill').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const a = $('c-doors').querySelector('li:not([hidden]) a'); if (a) a.click(); } });
  $('c-doors').addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); home = null; level = 65; later(a.getAttribute('href').split('#')[1]); window.scrollTo(0, 0); });
  $('c-other').addEventListener('click', () => { const s = $('c-start'); s.hidden = !s.hidden; $('c-other').setAttribute('aria-expanded', s.hidden ? 'false' : 'true'); if (!s.hidden) $('c-skill').focus(); });
  $('c-lv').addEventListener('click', e => {
    const t = e.target.closest('button'), s = (waitingFor || {}).slug || going || (at || {}).slug, b = at; if (!t || !s) return; const want = +t.dataset.level, up = want === 65, full = k => k === 'hard' || k === 'tough';
    const next = waitingFor ? +String(waitingFor.code).slice(0, 2) || level : goal || (b ? b.level : 0); if (b && b.slug === s && next === want) return; // what is on its way, not what still stands
    if (b && b.slug === s && b.level === 65) home = full(b.tree) ? { slug: s, tree: b.tree, taken: b.taken, cut: b.cut, touched: b.touched } : null;
    const back = up && home && b && home.slug === s ? home : null, lower = back && b.level !== 65 && b.taken.length + b.cut.length; // what was taken lower down belongs to the smaller tree
    const same = b && b.slug === s && { gems: b.gems, items: b.items, conf: b.conf, lines: mods(b), first: b.first, asc: b.asc, ascs: b.ascs };
    later(s, b && b.slug === s && b.hit ? want + 'h' + b.hit + '.' : want + '.', same && (b.touched || back && back.touched) ? Object.assign(same, back ? { tree: back.tree, taken: back.taken, cut: back.cut, home: true, lost: lower } : { tree: b.tree, taken: b.taken, cut: b.cut }) : undefined);
  });
  $('c-hit-pick').addEventListener('change', e => { const b = at; if (!b || busy) return; later(b.slug, `${b.level}h${e.target.value}.`, b.touched ? { gems: b.gems, items: b.items, conf: b.conf, lines: mods(b), first: b.first, asc: b.asc, ascs: b.ascs, tree: b.tree, taken: b.taken, cut: b.cut, hit: true } : undefined); });
  $('c-most').querySelectorAll('[data-lens]').forEach(t => t.addEventListener('click', () => { if (lens === t.dataset.lens) return; lens = t.dataset.lens; $('c-better-found').hidden = true; picture.plan(null); gear.held(); $('c-most').querySelectorAll('[data-lens]').forEach(x => x.setAttribute('aria-pressed', x === t ? 'true' : 'false')); if (at) { show(); if (!busy) ahead.run(); } }));
  $('c-undo').addEventListener('click', undo);
  doc.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA)$/.test((doc.activeElement || {}).tagName || '')) { if (at) { e.preventDefault(); undo(); } } });
  $('c-reset').addEventListener('click', () => { if (busy || !at) return; home = null; const b = at, kept = copy(b), steps = b.past.slice(), was = b.now;
    Promise.resolve(b.mine ? count($('c-own-skill').value, true) : choose(b.slug, `${b.level}h${b.hit}.`)).then(() => { if (at && at.slug === b.slug && !at.touched && !waitingFor) { at.past = steps.concat(kept); at.last = was; at.did = C.did.reset; draw(); } }); }); // one step back brings it all again
  $('c-from').addEventListener('click', () => { if (busy || !at) return; at.start = at.now; at.last = null; draw(); state(C.fromDone); });
  $('c-from-tree').addEventListener('click', () => { const g = $('c-trees'); g.hidden = !g.hidden; $('c-from-tree').setAttribute('aria-expanded', g.hidden ? 'false' : 'true'); });
  $('c-starline').addEventListener('click', () => { const on = $('c-rate').classList.toggle('is-on'); $('c-starline').setAttribute('aria-expanded', on ? 'true' : 'false'); });
  // on a phone each panel folds, its heading holding the button, and gear comes before the small print in the page as it does on the screen
  const fold = (p, on) => { p.classList.toggle('is-open', on); const t = p.querySelector('.cx-foldb'); if (t) t.setAttribute('aria-expanded', on ? 'true' : 'false'); }; Q.unfold = id => fold($(id), true);
  if (Q.phone()) $('c-gear').after($('c-count'));
  box.querySelectorAll('.cx-fold > .panel-head').forEach(h => { const t = h.querySelector('h2'), p = h.parentNode; h.addEventListener('click', () => { if (Q.phone()) fold(p, !p.classList.contains('is-open')); }); if (Q.phone()) { const x = el('button', 'cx-foldb calc-free', t.textContent); x.type = 'button'; x.setAttribute('aria-expanded', 'false'); t.textContent = ''; t.appendChild(x); } });
  window.addEventListener('hashchange', () => { if (location.hash !== shown) { const w = where(); home = null; later(w.slug, w.code); } });
  $('c-pob').addEventListener('click', () => { if (busy || !at) return; work(async () => {
    const b = at, turn = b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1, other = b.now.boost ? ' ' + C.pobBoost : b.x.pob ? ' ' + (b.x.pob === 'one' ? C.pobOne : C.pobOther) : '', picks = b.tree === 'steps' && b.x.picks ? ' ' + say(C.pobPicks, { n: b.x.picks, a: C.attributes[['str', 'dex', 'int'][turn - 1]] }) : '', text = await folded((await ask({ cmd: 'save', set: setOf(b), turn })).xml), out = $('c-link-say'), t = $('c-pob-code');
    await Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => { out.textContent = C.pobDone + picks + other; }, () => { out.textContent = C.pobBar + picks + other; t.value = text; t.hidden = false; });
  }); });
  $('c-link').addEventListener('click', () => { const say2 = $('c-link-say'); if (busy || !at) return; Promise.resolve().then(() => navigator.clipboard.writeText(location.href)).then(() => { say2.textContent = C.linked; }, () => { say2.textContent = C.linkBar; }); });
  drawKept(); fetch('assets/calc/skills.json').then(r => r.json()).then(s => { skills = s; const w = where(); if (skills[w.slug]) choose(w.slug, w.code); else if (w.slug) state(C.noSkill); }, () => state(C.failed));
})();
