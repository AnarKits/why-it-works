/*
  calc.js: the opening page, which is the calculator. It holds the build, asks the engine (worker.mjs) about it one question at a time, and hands each panel its part:
  sum.js (what it comes to, and why), passives.js and map.js (the tree), setup.js (gems, and what the sums assume), gear.js (gear and pasted pieces), uniques.js (which unique items help), anoint.js (what to put on an amulet),
  ahead.js (what to change next, worked out while you look), own.js (picking a class, and a build with no main skill yet), look.js (picks that do nothing). What you paste is only ever put on the page as text.
*/
(function () {
  'use strict';
  const doc = document, $ = id => doc.getElementById(id), box = $('calc');
  if (!box || typeof fetch !== 'function') return;
  const W = JSON.parse($('calc-words').textContent), C = W.C, RATE = window.WIW_RATE;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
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
  const LASTS = 20; // seconds a fight goes on, for the gold line (tools/gold-line.mjs has the same)
  const SLOTS = 5, FAR = 61, NEAR = 20; // tenths of a metre: where the site puts the boss for what is thrown or shot, in the full trees and in the steps on a skill's page
  const POINTS = 88, QUESTS = [[61, 20], [54, 16], [46, 12], [33, 8], [16, 4]], pointsAt = l => (l >= 65 ? POINTS + l - 65 : l - 1 + (QUESTS.find(q => l >= q[0]) || [0, 0])[1]), ASC = 8, // from level 65 on, all there are. Below it, one a level and those the campaign has given by then (Path of Building's own table)
     plain = id => Number(String(id).split(':')[0]); // what a level 65 character has to spend, and what the trials give
  const list = l => (Array.isArray(l) ? l : []);

  // ---------- the engine, off the page ----------
  let worker, waiting = new Map(), next = 1, skills, at = null, draft = null, busy = false, halt = false, level = 65, loads = 0;
  // the build on the page: one the engine works out, or one that has no main skill yet
  const cur = () => at || draft, mode = () => ['bare', 'draft', 'open'].forEach(k => box.classList.toggle('is-' + k, k === (at ? 'open' : draft ? 'draft' : 'bare')));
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
  function gone() { at = null; web = null; mode(); $('c-bar').hidden = $('c-lv').hidden = $('c-own').hidden = $('c-other').hidden = $('c-vs').hidden = $('c-versus').hidden = true; $('c-start').hidden = false; $('c-name').textContent = C.title; $('c-mark').textContent = ''; if (draft) setDraft(draft); else own.sync(); }
  function fail() { gone(); if (worker) worker.terminate(); worker = null; waiting.forEach(w => w[1](Error('stopped'))); waiting.clear(); state(C.failed); }
  const send = m => new Promise((yes, no) => { if (!worker) return no(Error('stopped')); m.id = next++; if (m.job) m.job = Object.assign({ combos: true }, m.job); /* what one gem does for another is counted here, and not on the skill's own page */ waiting.set(m.id, [yes, no]); worker.postMessage(m); });
  const ask = q => send({ ask: q });
  // the line keeps its room once a build is open (the stylesheet), and as many lines as it has needed, so that a word said or taken back moves nothing
  const state = t => { const s = $('c-state'), open = box.classList.contains('is-open'); s.textContent = t; s.hidden = !t && !open; if (!open) s.style.minHeight = ''; else if (t) s.style.minHeight = Math.max(parseFloat(s.style.minHeight) || 0, s.offsetHeight) + 'px'; };

  // ---------- a build in the address: what was changed, packed small. It never leaves the browser unless you share it ----------
  const turnOver = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
  const folded = async t => { const z = await turnOver(new TextEncoder().encode(t), new CompressionStream('deflate')); return btoa(Array.from(z, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_'); };
  // the passives are in it by number, not only the name of our tree they came from: our tree gets better, and a link must go on showing what was shared. pin: a link to share, which holds the build even when nothing was changed
  async function code(b, pin) {
    if (b.mine) return ''; const head = b.level + (b.hit ? 'h' + b.hit : '') + '.'; if (!b.touched && !b.free && !pin) return head === '65.' ? '' : head; const w = b.cut.length ? baseOf(b).filter(i => b.cut.indexOf(plain(i)) < 0) : baseOf(b), s = { w: w.length ? w.map(String) : undefined, u: b.touched ? undefined : 1, k: b.free || b.cls !== b.x.job.class ? b.cls : undefined, n: b.title, t: b.tree, p: b.taken.map(t => [t.name, t.ids]), c: b.cut.length ? b.cut : undefined, a: b.asc !== 'None' ? [b.asc].concat(b.ascs) : undefined, g: b.gems, i: {}, l: mods(b), x: some(b.extra) ? b.extra : undefined, f: Object.keys(b.conf).length ? b.conf : undefined, q: b.squire ? 1 : undefined, o: b.goal ? { i: b.goal.ids, g: Object.fromEntries(Object.entries(b.goal.items).map(([k, x]) => [k, [x.name, x.raw]])), l: b.goal.lv, n: b.goal.name } : undefined, v: 2 }; Object.keys(b.items).forEach(k => { s.i[k] = b.items[k].raw; });
    return head + (await folded(JSON.stringify(s))).replace(/=+$/, '');
  }
  const JEWEL = /^Jewel \d{1,6}$/, FIGHTS = ['None', 'Boss', 'Pinnacle', 'Uber'];
  // settings out of a link: only a yes, a no or a count, and which enemy
  // the gem's own level and quality, the gems in the other skill slots (sixteen at most, with the skill itself), and which of a character's own are switched over
  const NOEXTRA = { gem: null, add: [], off: [] }, some = x => !!(x.gem || x.add.length || x.off.length), whole = (n, a, z) => Number.isInteger(n) && n >= a && n <= z;
  const extraOk = x => x && typeof x === 'object' && Array.isArray(x.add) && x.add.length <= 15 && x.add.every(n => typeof n === 'string' && /^[A-Za-z' -]{2,40}$/.test(n)) && new Set(x.add).size === x.add.length && Array.isArray(x.off) && x.off.length <= 6 && x.off.every(n => typeof n === 'string' && /^[A-Za-z' ]{2,40}$/.test(n)) && (x.gem === null || x.gem && whole(x.gem.level, 1, 40) && whole(x.gem.quality, 0, 60));
  const confOk = f => f && typeof f === 'object' && !Array.isArray(f) && Object.keys(f).length <= 60 && Object.keys(f).every(k => /^[A-Za-z][A-Za-z0-9]{1,69}$/.test(k) && k !== 'customMods' && (k === 'enemyIsBoss' ? FIGHTS.indexOf(f[k]) >= 0 : typeof f[k] === 'boolean' || Number.isInteger(f[k]) && f[k] >= 0 && f[k] <= 1e5));
  async function decode(text) {
    if (!text || text.length > 20000) return null;
    try {
      const z = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), s = JSON.parse(new TextDecoder().decode(await turnOver(z, new DecompressionStream('deflate'))));
      const str = (x, n) => typeof x === 'string' && x.length <= n, ids = l => Array.isArray(l) && l.length > 0 && l.length < 130 && l.every(i => /^\d{1,6}(:[123])?$/.test(String(i)));
      if (s.k !== undefined && !(typeof s.k === 'string' && own.classes().includes(s.k)) || s.n !== undefined && !str(s.n, 60)) return null;
      if (!C.trees[s.t] || !Array.isArray(s.g) || s.g.length > SLOTS || !s.g.every(g => str(g, 60)) || !Array.isArray(s.l) || s.l.length > 60 || !s.l.every(l => str(l, 160))) return null;
      if (!Array.isArray(s.p) || s.p.length > 200 || !s.p.every(p => Array.isArray(p) && str(p[0], 600) && ids(p[1])) || !s.i || !Object.keys(s.i).every(k => (C.slots[k] && k !== 'Ring 3' || JEWEL.test(k)) && str(s.i[k], 6000))) return null;
      if (s.w !== undefined && !ids(s.w)) return null;
      if (s.a !== undefined && (!Array.isArray(s.a) || s.a.length > 9 || !str(s.a[0], 30) || !s.a.slice(1).every(i => /^\d{1,6}(:\d)?$/.test(String(i))))) return null;
      if (s.c !== undefined && (!Array.isArray(s.c) || s.c.length > 200 || !s.c.every(i => Number.isInteger(i) && i > 0 && i < 1e6))) return null;
      if (s.o !== undefined && !(s.o && ids(s.o.i) && whole(s.o.l, 65, 100) && str(s.o.n, 60) && s.o.g && typeof s.o.g === 'object' && Object.keys(s.o.g).every(k => (C.slots[k] || JEWEL.test(k)) && Array.isArray(s.o.g[k]) && str(s.o.g[k][0], 120) && str(s.o.g[k][1], 6000)))) return null;
      if (s.f !== undefined && !confOk(s.f) || s.x !== undefined && !extraOk(s.x)) return null;
      const fam = s.g.filter(Boolean).map(family), all = s.p.flatMap(p => p[1]).map(i => String(i).split(':')[0]);
      return new Set(fam).size === fam.length && new Set(all).size === all.length ? s : null;
    } catch (e) { return null; }
  }
  const where = () => { const m = /^#?([a-z0-9-]*)(?:~(.*))?$/.exec(location.hash) || []; return { slug: m[1] || '', code: m[2] || (m[1] ? (draft && !at ? level : 65) + '.' : '') }; }; // a link that names no level means 65, or the one you gave with your class
  // the other pages' link to the calculator comes back to it, for as long as this tab is open. A pasted character has no address: it is the last one kept
  const hold = () => { try { sessionStorage.setItem('wiw-at', at && at.mine ? '#kept' : shown); } catch (e) { /* then it opens empty */ } };
  let shown = '', going = '', goal = 0; // going: the skill being worked out, until it stands. goal: the level it is worked out for
  async function address(b) { const c = await code(b); shown = b.mine ? '' : '#' + b.slug + (c ? '~' + c : ''); if (location.hash !== shown) history.replaceState(null, '', shown || location.pathname + location.search); hold(); memory.note(b, shown); }

  // ---------- one build ----------
  const family = n => n.replace(/ (I|II|III|IV|V)$/, '');
  const upTo = (x, k, lv) => { const l = list(x.sets[k]); return k === 'hard' && lv < 65 ? (x.line || l).slice(0, pointsAt(lv)) : l; }; // our tree stands in the order to take it: below level 65 it is as much of it as that level has points for
  const baseOf = b => upTo(b.x, b.tree, b.level), setOf = b => (b.cut.length ? baseOf(b).filter(i => b.cut.indexOf(plain(i)) < 0) : baseOf(b)).concat(...b.taken.map(t => t.ids)); // cut: passives of the tree you started from that you took off
  const mods = b => b.lines.map(l => l.text);
  // the lines that stand for the gear of a worked skill: the first of each kind. The page shows them as figures you can change. Life, Mana and Resistances are on the plain pieces themselves (ordinary.js)
  const PLAIN = window.WIW_ORDINARY, STAND = { spirit: /^\+(\d+) to Spirit$/, str: /^\+(\d+) to Strength$/ };
  const marked = texts => { const had = {}; return texts.map(text => { const k = Object.keys(STAND).find(q => !had[q] && STAND[q].test(text)); if (k) had[k] = true; return k ? { text, kind: k, n: +STAND[k].exec(text)[1] } : { text }; }); };
  const rateOf = (b, f) => b.squire ? { skip: C.squireTier, bare: true } : b.mine || b.x.est ? { skip: C.mineTier } : b.free ? { skip: b.title ? C.own.scores : C.own.noTier, bare: true } : b.asc !== 'None' ? { skip: C.tierAsc, bare: true } : RATE.rate(Object.assign({ kept: null, plans: [RATE.plan(b.x, f)] }, b.x.rate));

  // work you asked for: one at a time. What runs ahead by itself stops for it, and goes on after
  // The boxes you type in stay open meanwhile
  const controls = () => box.querySelectorAll('#c-in button:not(.calc-stop):not(.calc-free), #c-in select:not(.calc-free), #c-load, #c-own-skill, #c-versus button:not(#c-vs-file)');
  const lock = () => controls().forEach(c => { if (busy) { if (!c.disabled) { if (c === doc.activeElement) wasOn = place(); c.disabled = true; c.dataset.locked = '1'; } } else if (c.dataset.locked) { c.disabled = false; delete c.dataset.locked; } });
  let wasOn = null; // the control the keyboard was on when it was greyed out for a moment
  // where the keyboard was: the control itself, or the same one after its panel is drawn again
  function place() {
    const f = doc.activeElement; if (!f || !box.contains(f) || f.id === 'c-skill') return () => {};
    const home = f.closest('[id]:not(button):not(select):not(input):not(textarea)'), n = home ? Array.from(home.querySelectorAll('button, select')).indexOf(f) : -1, id = f.id, k = f.dataset.k, safe = (f.closest('[data-back]') || { dataset: {} }).dataset.back;
    return () => { if (doc.activeElement && doc.activeElement !== doc.body) return; const seen = l => Array.from(l || []).filter(x => x.offsetParent), panel = home && home.closest('.panel'), to = (id && seen([$(id)].filter(Boolean))[0]) || (k && seen(box.querySelectorAll('[data-k]')).filter(x => x.dataset.k === k)[0]) || (safe && (safe[0] === '#' ? seen([$(safe.slice(1))].filter(Boolean)) : seen(box.querySelectorAll('[data-k]')).filter(x => x.dataset.k === safe))[0]) || seen(home && home.querySelectorAll('button, select')).slice(0, n + 1).pop() || seen(panel && panel.querySelectorAll('button, select, input'))[0]; if (to) to.focus({ preventScroll: true }); };
  }
  // draws one panel again, unless that would take something from under your hand: a button you are pressing, a list you have open, or a box with unsaved typing in it
  let pressed = null, dropped = false, typing = null; const held = new Map(), isText = f => /^(INPUT|TEXTAREA)$/.test(f.tagName);
  const lift = () => setTimeout(() => { pressed = null; const l = Array.from(held); held.clear(); l.forEach(([id, make]) => paint(id, make)); }, 0);
  doc.addEventListener('pointerdown', e => { pressed = e.target; dropped = e.target.tagName === 'SELECT'; }, true); ['pointerup', 'pointercancel'].forEach(k => doc.addEventListener(k, lift, true)); window.addEventListener('blur', lift);
  doc.addEventListener('keydown', e => { if (e.target.tagName === 'SELECT' && e.key !== 'Tab') dropped = true; }, true); doc.addEventListener('input', e => { if (isText(e.target)) typing = e.target; }, true); ['change', 'focusout'].forEach(k => doc.addEventListener(k, () => { typing = null; dropped = false; }, true));
  function paint(id, make) {
    const p = $(id), f = doc.activeElement; if (pressed && p.contains(pressed)) { held.set(id, make); return; }
    if (f && p.contains(f) && (f === typing || f.tagName === 'SELECT' && dropped)) { if (!p.dataset.late) { p.dataset.late = '1'; f.addEventListener('blur', () => { delete p.dataset.late; setTimeout(() => paint(id, make), 0); }, { once: true }); } return; }
    const back = place(), chosen = p.contains(f) && isText(f) && f.selectionStart !== null && f.selectionEnd > f.selectionStart ? [f.selectionStart, f.selectionEnd, f.value] : null; make(); back(); const g = doc.activeElement; if (chosen && g !== f && isText(g) && g.value === chosen[2]) g.setSelectionRange(chosen[0], chosen[1]); if (busy) lock(); // what you had selected in a box stays selected, or typing would add to it
  }
  let waitingFor = null, queue = []; // a skill chosen while something was still running, and the changes pressed meanwhile: they are made in turn
  async function work(job, wait) {
    if (busy) { if (!wait || queue.length > 20) return; halt = true; return new Promise(r => queue.push({ job, r, load: at && at.load })); }
    const back = place(); busy = true; halt = false; box.classList.add('is-busy'); const slow = setTimeout(lock, 180);
    try { await job(); } catch (e) { if (worker) { state(C.broke); throw e; } } finally {
      clearTimeout(slow); busy = false; going = ''; goal = 0; box.classList.remove('is-busy'); lock(); if (at && web) picture.idle(); if (wasOn) { wasOn(); wasOn = null; } back();
      if (waitingFor) { const w = waitingFor; waitingFor = null; choose(w.slug, w.code, w.note, w.carry); } else { queue = queue.filter(q => at && q.load === at.load || q.r()); const q = queue.shift(); if (q) work(q.job, true).then(q.r, q.r); else if (at) ahead.run(); }
    }
  }
  const later = (slug, code2, carry) => { if (!skills || !skills[slug]) return; if (busy) { waitingFor = { slug, code: code2, carry }; halt = true; } else choose(slug, code2, '', carry); };
  const steps = b => b.past.length || b.before; // what Undo has to go back to
  // one build opened over another remembers it, whole, so that Undo can bring it back. A few of them are kept
  function open(b, back) {
    const was = cur(); if (!back && was && was !== b && !was.preview && (was.touched || was.mine || !was.draft || setOf(was).length || was.ascs.length)) { b.before = !b.draft && !was.draft && b.slug === was.slug && b.cls === was.cls && b.level !== was.level ? was.before : was; let k = b; /* another level of the same skill is one press away in its own box */ for (let n = 0; k && n < 6; n++) k = k.before; if (k) k.before = null; }
    at = b; draft = null; mode(); $('c-other').hidden = false; $('c-start').hidden = true; $('c-other').setAttribute('aria-expanded', 'false'); clear(); }

  let home = null; // the full tree you had at level 65, while you look at a lower level. Starting again or changing skill lets go of it
  function choose(slug, packed, note, carry) {
    if (!skills || !skills[slug]) return; const seek = /^wear\.([a-z0-9-]+)$/.exec(packed || ''); if (seek) packed = '65.'; const asked = /^(\d{1,3}\.)set\.([a-z0-9-]+_[A-Za-z0-9]+(?:\.[a-z0-9-]+_[A-Za-z0-9]+){1,3})$/.exec(packed || ''); if (asked) packed = asked[1]; const lv = /^(\d{1,3})(?:h(\d))?\.(.*)$/.exec(packed || ''); let hit = 0; if (lv && whole(+lv[1], 1, 100)) { level = +lv[1]; hit = +(lv[2] || 0); packed = lv[3]; } const lvl = level; // it stays this one, whatever is pressed meanwhile
    boot(); if (!busy) { going = slug; goal = lvl; }
    return work(async () => {
      const x = skills[slug], pre = packed ? await decode(packed) : null, cls = carry && carry.cls || pre && pre.k || x.job.class, free = !!(carry && carry.free || pre && pre.k), H = x.est && x.est.hits[hit], page = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), top = lvl >= 65;
      if (worker) state(say(C.working, { name: x.name }));
      if (!at && (!draft || draft.preview)) { const d = own.unpack({ k: cls, a: pre && pre.a, p: pre ? pre.p.flatMap(p => p[1]).concat(pre.w || (free ? [] : upTo(x, pre.t, lvl)).filter(i => !(pre.c || []).includes(plain(i)))) : upTo(x, 'hard', lvl), n: pre && pre.n }); if (d) { d.preview = true; setDraft(d); } } // the tree at once, while the engine is on its way
      web = null; sent = ''; touched.clear(); const job0 = H && hit ? Object.assign({}, x.job, { k: H.k, part: H.p, once: H.how === 'once', measure: H.how === 'dot' ? 'dot' : undefined }) : x.job, job = cls === x.job.class ? job0 : Object.assign({}, job0, { class: cls }), start = free ? [] : page.slice(0, lvl < 41 ? 2 : SLOTS), first = Object.assign({}, job, top ? {} : { config: Object.assign({ enemyIsBoss: 'Boss' }, job.config), steps: job.steps.filter(q => q.kind !== 'support' || start.indexOf(q.name) >= 0) }), hello = await send({ job: first, level: lvl }), L = x.job.levels[lvl] || hello.made; // below level 65 the fight is with a boss of that level, as it is for a character you paste
      const b = { job: { job: first, level: lvl }, L, load: ++loads, slug, x, cls, free, level: lvl, hit: H ? hit : 0, tree: free ? 'none' : 'hard', taken: [], cut: [], past: [], off: [], gems: start.slice(), items: {}, conf: {}, extra: NOEXTRA, lines: [], stage: PLAIN.stage(lvl) };
      b.bare = {}; b.own = Object.assign({}, L.start, L.items); Object.keys(hello.worn || {}).forEach(k => { b.own[k] = 'Rarity: NORMAL\n' + hello.worn[k]; });
      const on = PLAIN.dress(b.own, list(L.mods), lvl), was = b.own; b.own = on.own; b.lines = marked(on.lines); const put0 = {}; Object.keys(on.own).forEach(k => { if (on.own[k] !== was[k]) put0[k] = on.own[k]; });
      await stand(b); await tune(b); const r0 = await ask({ cmd: 'change', supports: b.gems.filter(Boolean), extra: NOEXTRA, mods: mods(b), items: put0, set: setOf(b) }); if (r0.now.err) throw Error(r0.now.err); b.fits = list(await ask({ cmd: 'supports' }));
      b.first = mods(b); b.now = r0.now; if (carry && carry.turn) { const k = b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1; carry.taken = carry.taken.map(t => ({ name: t.name, ids: t.ids.map(i => (own.attr(i) && !/:/.test(String(i)) ? i + ':' + k : i)) })); } b.zero = copy(b); b.zero.ascs = []; b.zero.asc = 'None'; b.zeroNow = b.now; b.start = b.now; b.last = null; b.touched = false;
      b.web = await askAsc(); b.asc = 'None'; b.ascs = []; let bad = false;
      if (carry) {
        const steps = !carry.fresh && !(carry.whole && carry.taken.reduce((n, t) => n + t.ids.length, 0) > (top ? Infinity : pointsAt(lvl))) && (carry.home || carry.hit || carry.full || carry.tree === 'steps' || carry.tree === 'none') && (carry.hit || carry.tree !== 'steps' || list(x.sets.steps).length <= pointsAt(lvl)), first = mods(b), had = carry.first;
        const extra = carry.lines.slice(); had.forEach(t => { const i = extra.indexOf(t); if (i >= 0) extra.splice(i, 1); });
        const now = first.filter((t, i) => i >= had.length || carry.lines.indexOf(had[i]) >= 0).concat(extra); // our own lines are for the new lvl, yours stay
        // the same skill at another level: what you did before can still be undone, as far as it fits the points of this level
        if (at && at.slug === slug && at.free === free && at.cls === cls) b.past = at.past.filter(p => p.tree === 'none' && p.taken.reduce((n, t) => n + t.ids.length, 0) <= pointsAt(lvl)).map(p => { const its = p.lines.slice(); had.forEach(t => { const i = its.indexOf(t); if (i >= 0) its.splice(i, 1); }); return Object.assign({}, p, { gems: p.gems.join() === at.zero.gems.join() ? start.slice() : p.gems, lines: marked(its.concat(first.filter((t, i) => i >= had.length || p.lines.indexOf(had[i]) >= 0))), extra: p.extra.gem ? Object.assign({}, p.extra, { gem: carryGem(p.extra.gem, carry.gem0, L.gemLevel) }) : p.extra }); });
        Object.assign(b, { squire: carry.squire, tree: steps ? carry.tree : b.tree, taken: steps ? carry.taken : [], cut: steps ? carry.cut : [], gems: carry.asIs ? b.gems : carry.gems, conf: carry.conf, extra: Object.assign({}, carry.extra, carry.hit || !carry.extra.gem ? {} : { gem: carryGem(carry.extra.gem, carry.gem0, L.gemLevel) }), lines: marked(extra.concat(now.slice(0, now.length - extra.length))) }); if (carry.asc !== 'None') await ascend(b, carry.asc, carry.ascs);
        const put = {}; Object.keys(carry.items).forEach(k => { put[k] = carry.items[k].raw; });
        const r = await settle(b, Object.keys(put).length ? { items: put } : null, true); Object.keys(r.items || {}).forEach(k => { b.items[k] = carry.items[k]; }); b.last = null; b.title = carry.title; b.goal = carry.goal; b.auto = carry.auto; if (b.squire || carry.fromDraft) b.start = b.now; // the squire is compared with the squire, not with the page's own character
        if (!steps && !carry.fresh) b.left = { tree: carry.tree, taken: carry.taken, cut: carry.cut, whole: carry.whole };
        note = carry.say !== undefined ? carry.say : (carry.hit || carry.fresh ? C.carried : carry.home ? C.carriedBack : top && steps && b.tree === 'steps' ? C.carriedSteps : steps ? at && at.slug === slug ? '' : C.carried : C.carriedTree) + (r.req > lvl ? ' ' + say(C.tooHigh, { n: r.req, lv: lvl }) : '');
      }
      if (asked) { // a set out of Combos: our own build of the skill, with these uniques on
        const U = await uniques.load(), put = {}; asked[2].split('.').forEach(t => { const [n, k] = t.split('_'), u = U.find(x => x.s === n), s = Object.keys(C.slots).find(x => x.replace(/ /g, '') === k); if (u && s) put[s] = u.raw; });
        const r = await settle(b, { items: put }, true); Object.keys(r.items || {}).forEach(k => { b.items[k] = { name: whichOne(plainName(r.items[k]), put[k]), raw: put[k], unread: list((r.unread || {})[k]) }; }); b.last = null; b.touched = true; note = say(C.combos.opened, { n: lvl });
      }
      if (packed) { const s = pre; bad = !s || s.t !== 'none' && cls !== x.job.class || !top && s.t === 'tough'; if (!bad) {
        try {
          let miss = 0; if (s.w || s.p.length) { // what the tree no longer has is left out, and the rest stands
            await needWeb(); const still = l => { const k = l.filter(i => web.has(plain(i))); miss += l.length - k.length; return k; }; s.p = s.p.map(p => [p[0], still(p[1])]).filter(p => p[1].length);
            if (s.w) { const had = new Set(still(s.w).map(String)), ours = new Set(upTo(x, s.t, lvl).map(String)), more = Array.from(had).filter(i => !ours.has(i)); s.c = Array.from(ours).filter(i => !had.has(i)).map(plain); if (more.length) s.p.unshift([C.linkTree, more]); }
          }
          Object.assign(b, { tree: s.t, taken: s.p.map(p => ({ name: p[0], ids: p[1] })), cut: s.c || [], gems: s.g.slice(), conf: s.f || {}, extra: s.x ? { gem: s.x.gem ? { level: s.x.gem.level, quality: s.x.gem.quality } : null, add: s.x.add.slice(), off: s.x.off.slice() } : NOEXTRA, lines: marked(s.v === 2 ? s.l : s.l.filter((t, i, l) => !PLAIN.stands(t) || l.findIndex(o => o.replace(/\d+/, '') === t.replace(/\d+/, '')) !== i)), squire: s.q === 1, title: own.text(s.n) || undefined, goal: s.o ? { ids: s.o.i.map(String), items: Object.fromEntries(Object.entries(s.o.g).map(([k, x]) => [k, { name: x[0], raw: x[1] }])), lv: s.o.l, name: own.text(s.o.n) || '' } : undefined }); if (b.title) note = Object.keys(s.i).length ? C.own.geared : C.own.plain; if (s.a) { const r = await ascend(b, s.a[0], s.a.slice(1)); if (r.spent > ASC || b.ascs.length < s.a.length - 1) throw Error('points'); }
          const r = await settle(b, Object.keys(s.i).length ? { items: s.i } : null, true); Object.keys(r.items || {}).forEach(k => { b.items[k] = { name: whichOne(plainName(r.items[k]), s.i[k]), raw: s.i[k], unread: list((r.unread || {})[k]) }; });
          if (b.taken.length || b.cut.length) { await needWeb(); await needLoose(b); if (miss) { const off = lost(baseOf(b), setOf(b), b); if (off.length) { miss += off.length; takeOff(b, off); await settle(b, null, true); } note = say(miss === 1 ? C.linkGone1 : C.linkGone, { n: miss }); } const all = setOf(b).map(plain), base = baseOf(b).map(plain); bad = new Set(all).size !== all.length || all.length > 220 || b.cut.some(i => base.indexOf(i) < 0) || all.some(i => !web.has(i)) || lost(baseOf(b), setOf(b), b).length > 0; }
          bad = bad || !!r.bad; b.last = null; if (s.u && !b.taken.length && !b.cut.length) b.touched = false; if ((b.squire || b.free) && !bad) b.start = b.now; if (r.req > lvl) note = say(C.tooHigh, { n: r.req, lv: lvl });
        } catch (e) { bad = true; }
      } }
      if (bad) { waitingFor = { slug, code: lvl + (b.hit ? 'h' + b.hit : '') + '.', note: C.badLink }; return; } // never half a build: the skill from the start instead
      if (b.free) b.touched = true; const old = cur(); memory.turn(!!carry || !!old && !old.preview && old.slug === slug); open(b); draw(); await address(b); state(note || ''); await withTree();
    }).then(() => { if (at && doc.activeElement === doc.body) $('c-name').focus({ preventScroll: true }); if (seek && at && at.slug === slug) uniques.seek(seek[1]); });
  }
  // ---------- your own character, out of a Path of Building code. It is read here, in the browser, and sent nowhere ----------
  // a build file of the game's own Build Planner: a plan, not a character. The engine makes one of it, with the ordinary gear of our own skill it matches, since the file holds none
  async function fromPlan(text) {
    let p = null; try { p = text.length <= 2e6 ? JSON.parse(text) : null; } catch (e) { /* said below */ } const slim = (x, deep) => (typeof x === 'string' ? x : x && typeof x === 'object' && typeof x.id === 'string' ? { id: x.id, weapon_set: x.weapon_set === 1 || x.weapon_set === 2 ? x.weapon_set : undefined, additional_text: typeof x.additional_text === 'string' ? x.additional_text.slice(0, 2000) : undefined, level_interval: Array.isArray(x.level_interval) ? x.level_interval.slice(0, 2).map(Number) : typeof x.level_interval === 'number' ? x.level_interval : undefined, support_skills: deep && Array.isArray(x.support_skills) ? x.support_skills.slice(0, 12).map(y => slim(y)).filter(Boolean) : undefined } : null), rows = k => (p && Array.isArray(p[k]) ? p[k].slice(0, 3000).map(x => slim(x, true)).filter(Boolean) : []) /* only what the format has, one level deep */, plan = p && typeof p === 'object' && { ascendancy: typeof p.ascendancy === 'string' ? p.ascendancy : undefined, passives: rows('passives'), skills: rows('skills').slice(0, 60) }; if (!plan || !plan.passives.length && !plan.skills.length) return { bad: C.planBad };
    boot(); state(C.mineReading); if (!at) await send({ job: skills['ice-shot'].job, level: 65 }); const l = await ask({ cmd: 'planlook', plan }), named = p.author === C.gameBy && typeof p.name === 'string' && /level (\d{1,3})$/.exec(p.name), ours = named && whole(+named[1], 1, 100); // our own file says its level in its name: below 65 not every point is spent, and a jewel can hold up more than a level has
    if (ours) l.level = +named[1]; const all = list(l.skills), may = list(l.classes); if (!all.length) return { bad: C.planNone };
    const known2 = all.map((s, i) => ({ i, n: s.n, x: Object.values(skills).find(x => x.name === s.name) })), like = known2.filter(k => k.x).sort((a, b) => b.n - a.n || a.i - b.i)[0], main = like ? like.i : 0, cls = like && (may.indexOf(like.x.job.class) >= 0 || !may.length) ? like.x.job.class : may[0]; if (!cls) return { bad: C.planBad };
    const r = await ask({ cmd: 'planread', plan, level: l.level, like: like ? like.x.job : null, main: main + 1, class: cls }); if (!r.xml) return { bad: C.planBad }; const name = typeof p.name === 'string' ? p.name.replace(/[<>{}\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').slice(0, 80).trim() : '';
    return { xml: r.xml, like: like && like.x.job, points: l.points, near: ours && l.level < 65, plan: list(r.mods), far: !!(like && like.x.far), note: [say(ours ? C.planOurs : name ? C.planNote : C.planNoteBare, { name, lv: l.level, n: l.points }), like ? '' : say(C.planNoGear, { name: all[0].name }), l.unknown ? say(l.unknown === 1 ? C.planLeft1 : C.planLeft, { n: l.unknown }) : ''].filter(Boolean).join(' ') };
  }
  async function unfold(text) {
    if (/^\ufeff?\s*\{/.test(text)) return fromPlan(text.replace(/^\ufeff/, ''));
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
    Object.assign(b, { o, taken: [], cut: [], past: [], gems: o.gems.slice(0, SLOTS), items: {}, lines: [], own: {}, bare: {}, conf: {}, extra: NOEXTRA, asc: o.asc || 'None', ascs: (b.ascs0 || []).slice(), start: now, now, last: null, touched: false, off: [] }); b.zero = copy(b); b.zeroNow = now;
    b.x.sets.own = o.ids; Object.keys(o.items).forEach(k => { b.own[k] = o.items[k].raw; });
    const s = mainOf(o) || o.skills[0]; b.x.name = s.name; b.x.main = $('c-own-skill').value = pick(s);
  }
  const pick = s => [s.g, s.k, s.p].filter(Boolean).join('.'), mainOf = o => o.skills.find(k => k.g === o.main && k.k === (o.part || 1) && (!k.p || k.p === o.hit)); // one skill can hold several hits, and each is counted on its own
  const options = b => { const u = $('c-own-skill'); u.textContent = ''; b.o.skills.forEach(s => u.appendChild(new Option(s.name + (s.label && s.label !== s.name ? ': ' + s.label : ''), pick(s)))); if (b.x) u.value = b.x.main; };
  const mind = o => Object.assign(o, { skills: list(o.skills), gems: list(o.gems), ids: list(o.ids), items: Array.isArray(o.items) ? {} : o.items || {} });
  function load(text, lines, turned) {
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
      web = null; sent = ''; touched.clear(); options({ o });
      const b = { job: { job: { xml: r.xml }, level: '00' }, load: ++loads, mine: true, slug: '', tree: 'own', level: o.level, x: { name: '', sets: {}, rate: { kind: 'hit' }, time: 1, speed: 1 } };
      const its = await ask({ cmd: 'mineasc' }); b.ascs0 = list(its.on); b.fixed = !!its.fixed; // its own ascendancy passives, each free to change if they could be told apart
      begin(b, o, (await ask({ cmd: 'eval', sets: [o.ids] }))[0]);
      const J = r.like, part = J && (J.part && J.part.part || J.part), mates = J ? o.skills.filter(s => s.g === o.main && s.k === (J.k || 1)) : [], hit = part ? mates.find(s => s.p === part) : J && J.measure === 'dot' ? mates.find(s => /over time/i.test(s.label || '')) : null; // a file says which gem, not which part of it: the one our own page counts
      if (hit && hit !== mainOf(o)) { const m = await ask({ cmd: 'main', g: hit.g, k: hit.k, p: hit.p }); if (!m.error) begin(b, mind(m), m.now); }
      if (!(b.now.d > 0) || !mainOf(b.o)) { // the code was saved with an aura or the like chosen: start from the skill that does the most
        let best = null; for (const s of o.skills.slice(0, 30)) { const m = await ask({ cmd: 'main', g: s.g, k: s.k, p: s.p }).catch(() => null); if (m && m.now.d > (best ? best.d : 0)) best = { d: m.now.d, s }; }
        const top = best ? best.s : o.skills[0], m = await ask({ cmd: 'main', g: top.g, k: top.k, p: top.p }), now = m.now; begin(b, mind(m), now);
      }
      b.fits = list(await ask({ cmd: 'supports' })); b.web = await askAsc(); b.plan = !!r.plan; if (b.plan) { b.x.far = r.far; b.x.near = r.near; } if (r.plan) { const on = PLAIN.dress(b.own, r.plan, b.level); b.own = on.own; b.stage = PLAIN.stage(b.level); r.plan = marked(on.lines); } b.given = r.plan || (lines && lines.length ? lines.map(text => ({ text })) : null); b.turned = turnedOf(turned); if (Object.keys(b.turned).length) b.given = b.given || []; if (b.given) await assumed(b);
      memory.turn(); open(b); $('c-code').value = ''; window.scrollTo(0, 0); draw(); await address(b); const short2 = r.plan ? r.points - list(o.ids).length : 0; state([r.note, short2 > 0 ? say(short2 === 1 ? C.planLoose1 : C.planLoose, { n: short2 }) : '', b.now.d > 0 ? '' : C.mineZero].filter(Boolean).join(' ')); await withTree();
    }).then(() => { if (at && at.mine && doc.activeElement === doc.body) $('c-own-skill').focus({ preventScroll: true }); });
  }
  // somebody else's character, read beside yours: what it wears, takes and runs. The engine holds one build at a time, so yours is loaded again afterwards
  async function peek(b, text) {
    const r = await unfold(text); if (r.bad) return r; let out;
    try {
      const o = mind((await send({ job: { xml: r.xml }, level: '00' })).own), its = await ask({ cmd: 'mineasc' }), ascs = list(its.on); if (!o.skills.length) return (out = { bad: C.mineNone });
      const same = o.skills.filter(s => s.name === b.x.name), first = mainOf(o), pool = same.length ? same : first ? [first] : []; let best = null; const look = async l => { for (const s of l.slice(0, 30)) { const m = await ask({ cmd: 'main', g: s.g, k: s.k, p: s.p }).catch(() => null); if (m && !m.error && m.now && (!best || m.now.d > best.m.now.d)) best = { m: mind(m), s }; } }; await look(pool); if (!same.length && !(best && best.m.now.d > 0)) await look(o.skills); if (!best) return (out = { bad: C.mineNone });
      if (o.skills.length > 1) await ask({ cmd: 'main', g: best.s.g, k: best.s.k, p: best.s.p }); const m = best.m, run = await ask({ cmd: 'runs', list: true, set: m.ids }), a = await ask({ cmd: 'assume', set: m.ids }), ascWeb = ascs.length ? await askAsc() : null;
      out = { plan: !!r.plan, level: o.level, cls: o.class, asc: o.asc || 'None', ascs, fixed: !!its.fixed, ascNames: ascs.map(t => ascOf({ web: ascWeb }, t).name), ids: m.ids, items: m.items, gems: m.gems, gem: m.gem, skill: best.s.name, match: same.length > 0, f: m.now, runs: Array.from(new Set(list(run.own).filter(x => x.on && !x.item).flatMap(x => x.n.split(', ')))).filter(n => n !== b.x.name), takes: list(a.list).filter(x => x.on && x.f && !x.f.err && x.f.d < a.base.d * 0.99).map(x => ({ var: x.var, n: x.label.replace(/\?$/, '') + (x.count ? ': ' + num(x.count) : '') })) };
    } catch (e) { if (!worker) throw e; out = { bad: /OLDTREE/.test(e.message) ? C.mineOld : C.mineBad }; if (!/OLDTREE/.test(e.message)) { worker.terminate(); worker = null; waiting.clear(); boot(); } } finally { if (worker) { try { await again(b); state(''); } catch (e) { gone(); } } }
    return out;
  }
  // the lines a character is opened with, those that stand for a plan's gear or those you kept beside it, are where it starts from and not a change
  async function assumed(b) { b.lines = b.given.slice(); await settle(b, b.plan ? { items: pieces(b) } : null, true); Object.assign(b, { start: b.now, last: null, touched: false }); b.zero = copy(b); b.zeroNow = b.now; }
  // another skill of the same character. What you changed comes along, except the gems, which are each skill's own
  const count = (v, clean0) => work(async () => {
    const b = at, kept = copy(b), [g, k, p] = v.split('.').map(Number), clean = Object.assign({}, b, { items: {}, bare: {}, conf: {} }), was0 = b.o.asc || 'None'; if (b.asc !== was0 || b.ascs.join() !== b.ascs0.join()) await ascend(b, was0, b.ascs0); await tune(clean); await ask({ cmd: 'change', supports: b.o.gems, extra: NOEXTRA, mods: [], items: pieces(clean, Object.keys(b.items)), set: b.o.ids }); // its own passives are named, for one of them may be what holds a shield beside a two-handed weapon
   
    const m = await ask({ cmd: 'main', g, k, p }); if (m.error) throw Error(m.error); b.load = ++loads; begin(b, mind(m), m.now); b.fits = list(await ask({ cmd: 'supports' })); if (b.given) await assumed(b); web = null; clear(); let note = '';
    const mine = !clean0 && (Object.keys(kept.items).length || Object.keys(kept.bare).some(q => kept.bare[q]) || Object.keys(kept.conf).length || JSON.stringify(kept.lines) !== JSON.stringify(b.given || []) || kept.extra.add.length || kept.extra.off.length || kept.taken.length || kept.cut.length || kept.asc !== b.asc || kept.ascs.join() !== b.ascs.join());
    if (mine) { const bare = copy(b); try {
      await needWeb(); const base = new Set(baseOf(b).map(plain)); Object.assign(b, { items: kept.items, bare: kept.bare, conf: kept.conf, extra: { gem: null, add: kept.extra.add, off: kept.extra.off.filter(n => n !== g) }, lines: kept.lines, cut: kept.cut.filter(i => base.has(plain(i))) }); const had = new Set(setOf(b).map(plain)); b.taken = kept.taken.map(t => ({ name: t.name, ids: t.ids.filter(i => !had.has(plain(i))) })).filter(t => t.ids.length);
      const off = lost(baseOf(b), setOf(b)); if (off.length) takeOff(b, off); if (kept.asc !== b.asc || kept.ascs.join() !== b.ascs.join()) await ascend(b, kept.asc, kept.ascs); await settle(b, { items: pieces(b) }, true); past(b, bare); b.did = C.did.carried; note = C.countKept;
    } catch (e) { const r = await goBack(b, bare); b.now = r.now; b.last = null; note = C.countLost; } }
    draw(); memory.note(b, ''); state(b.now.d > 0 ? note : C.mineZero); await withTree();
  }).catch(e => { if (at && at.mine) $('c-own-skill').value = at.x.main; throw e; });

  function clear() { ['c-better-found', 'c-asc-found', 'c-item-say', 'c-line-say', 'c-weigh', 'c-idle'].forEach(i => { $(i).hidden = true; $(i).textContent = ''; }); $('c-item').value = ''; $('c-line').value = ''; gear.forget(); uniques.forget(); anoint.forget(); nothing.forget(); versus.forget(); best.forget(); also.forget(); todo.forget(); $('c-uq').value = ''; setup.forget(); }
  // the lists of finds are for the build as it was: any change puts them away
  function shut() { $('c-line-say').hidden = $('c-item-say').hidden = $('c-better-found').hidden = true; }

  // the boss stands where the site puts it for this tree, or where you put it
  const metres = b => (b.x.far ? (b.tree === 'hard' || b.tree === 'tough' || b.plan && !b.x.near ? FAR : NEAR) : 0);
  async function stand(b) { const n = metres(b) && (b.conf.enemyDistance || metres(b)); if (n && n !== b.dist) { await ask({ cmd: 'distance', tenths: n }); b.dist = n; } }
  // the settings you changed. One let go of goes back to what the build came with
  const touched = new Set(); let sent = '';
  async function tune(b) {
    const mine = Object.assign({}, b.stage, b.conf); if (metres(b)) delete mine.enemyDistance; const key = JSON.stringify(mine); if (key === sent || !sent && key === '{}') return;
    const input = {}; touched.forEach(k => { input[k] = ''; }); Object.keys(mine).forEach(k => { input[k] = mine[k]; touched.add(k); }); const r = await ask({ cmd: 'config', input }); if (r.error) throw Error(r.error); sent = key;
  }

  // asks for the whole build as it now stands. extra: pieces to put on
  async function settle(b, extra, quiet) {
    await stand(b); await tune(b); const was = b.now, r = await ask(Object.assign({ cmd: 'change', supports: b.gems.filter(Boolean), extra: b.extra, turned: b.turned, mods: mods(b), set: setOf(b) }, extra));
    if (r.now.err) throw Error(r.now.err);
    b.cleared = cleared(b, r); b.now = r.now; b.last = was; b.touched = true; b.needs = r.needs; b.req = r.req; b.off = list(r.gems); if (!quiet) { draw(); await address(b); } return r;
  }
  // every piece as it was before: your own where you have one on, ours elsewhere
  const pieces = (b, more) => { const all = {}; Object.keys(C.slots).concat(Object.keys(b.own).filter(k => JEWEL.test(k)), Object.keys(b.items), more || []).forEach(s => { all[s] = b.items[s] ? b.items[s].raw : (b.bare[s] ? '' : b.own[s]) || ''; }); return all; };
  // a two-handed weapon takes the off hand's piece off
  const wearing = (b, s) => (b.items[s] || !b.bare[s] && b.mine && b.o.items[s] || {}).name || slotName(s);
  const cleared = (b, r) => list(r.cleared).map(s => { const x = b.items[s] || (b.mine && b.o.items[s]); delete b.items[s]; b.bare[s] = true; return x && x.name; }).filter(Boolean);
  // the build as it stands, to come back to
  const copy = b => ({ tree: b.tree, taken: b.taken.slice(), cut: b.cut.slice(), gems: b.gems.slice(), extra: b.extra, needs: b.needs, lines: b.lines.slice(), items: Object.assign({}, b.items), asc: b.asc, ascs: b.ascs, title: b.title, goal: b.goal, bare: Object.assign({}, b.bare), conf: Object.assign({}, b.conf), touched: b.touched, squire: b.squire, turned: b.turned });
  const past = (b, kept) => { b.past.push(kept); if (b.past.length > 60) b.past.shift(); };
  async function goBack(b, kept) { const moved = b.asc !== kept.asc || b.ascs !== kept.ascs, had = Object.keys(b.items); Object.assign(b, kept); if (moved) await ascend(b, b.asc, b.ascs); await stand(b); await tune(b); return ask({ cmd: 'change', supports: b.gems.filter(Boolean), extra: b.extra, turned: b.turned, mods: mods(b), items: pieces(b, had), set: setOf(b) }); }
  function undo() {
    if (!at && draft) { if (draft.past.length) { Object.assign(draft, draft.past.pop()); fresh(); } return; } if (at && !at.past.length && at.before && !busy) return reopen(at.before); return at && work(async () => { const b = at, was = b.now; if (!b.past.length) return; shut(); const r = await goBack(b, b.past.pop()); b.now = r.now; b.off = list(r.gems); b.last = was; b.did = C.undone; draw(); await address(b); state(''); }, true);
  }
  // back to the build this one was opened over, as it stood
  const reopen = p => work(async () => {
    const b = at; shut(); home = null; memory.back(p); if (p.draft) { gone(); setDraft(p); return; }
    boot(); state(say(C.working, { name: p.x.name })); web = null; touched.clear(); level = p.mine ? level : p.level;
    try { await again(p); } catch (e) { if (!worker) throw e; web = null; await again(b); draw(); await withTree(); state(C.broke); return; }
    if (p.mine) options(p); p.last = null; open(p, true); draw(); await address(p); state(''); await withTree();
  });
  // a change that can't be worked out is taken back
  const change = (make, extra) => (at || !draft ? changed(make, extra) : Promise.resolve().then(() => { if (busy) return; const kept = copy(draft); draft.preview = false; make(draft); past(draft, kept); fresh(); })), changed = (make, extra) => work(async () => {
    const b = at, kept = copy(b);
    shut();
    try {
      const had = web ? apart(setOf(b)) : [], jewels = looseOnes(b).map(j => j.k + j.raw).join(); let more = await make(b); if (!extra && JSON.stringify(copy(b)) === JSON.stringify(kept)) return; // pressed twice: the second press has nothing left to do
      if (web && looseOnes(b).map(j => j.k + j.raw).join() !== jewels) { await needLoose(b); const off = apart(setOf(b)).filter(i => had.indexOf(i) < 0); if (off.length) { const l = Array.from(new Set(off.map(i => (web.get(i) || {}).n).filter(Boolean))); takeOff(b, off); more = more || say(C.nothing2.gone, { list: l.join(', ') }); } } // the jewel that let you take them is gone, and they go with it
      const r = await settle(b, extra, true); if (r.bad || r.gone) throw Error(r.bad || 'gone'); past(b, kept); Object.keys(r.items || {}).forEach(k => { if (b.items[k]) b.items[k] = Object.assign({}, b.items[k], { name: whichOne(plainName(r.items[k]), b.items[k].raw), unread: list((r.unread || {})[k]) }); }); b.did = b.says || did(kept, b); b.says = ''; draw(); await address(b); const held = b.cleared.filter(Boolean); state(more || (held.length && setOf(b).length < setOf(Object.assign({}, b, kept)).length ? say(C.lostHand, { name: held.join(', ') }) : '')); } catch (e) { const r = await goBack(b, kept); b.now = r.now; draw(); state(C.broke); }
  }, true);
  // a build with no main skill yet: there is nothing to work out, so it only has to be drawn
  function setDraft(d) { draft = d; at = null; mode(); web = d ? own.webOf(d.cls, d.asc) : null; if (d) { d.for = d.cls + '|' + d.asc; picture.fresh(web); } fresh(); }
  function fresh() {
    if (!draft) return; const b = draft; if (b.for !== b.cls + '|' + b.asc) return setDraft(b); b.key = JSON.stringify([b.cls, b.asc, b.ascs, setOf(b)]); picture.draw(); own.sync(); const c = own.packed(b), bare = !b.taken.length && !b.ascs.length && b.asc === 'None';
    folded(JSON.stringify(c)).then(t => { if (draft !== b || at || busy) return; shown = '#own~' + t.replace(/=+$/, ''); if (location.hash !== shown) history.replaceState(null, '', shown); hold(); memory.note(b, shown); }); if (!busy) state(''); $('c-bar').hidden = true;
  }
  // back to the opening screen, or another skill or class for the build as it stands
  function leave() { if (busy) return; draft = at = null; home = null; memory.none(); picture.fresh(own.webOf('', '')); gone(); shown = ''; hold(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); state(''); window.scrollTo(0, 0); }
  function count2(slug) {
    const b = cur(), x = skills && skills[slug]; if (!x) return; home = null; const lv = at ? at.mine ? 65 : at.level : level; if (b && b.preview) return later(slug, '65.'); const open2 = !b || b.auto && b.asc === 'None' && !b.ascs.length && !setOf(b).length; if (open2 && (!b || b.cls !== x.job.class)) { if (at) at = null; own.start(x.job.class, 'None'); } const c = cur(); if (open2) c.auto = true; // the class came with the skill, so it goes with it too
    if (c.mine) return later(slug, lv + '.');
    const keep = { auto: c.auto, cls: c.cls, free: true, turn: true, fromDraft: true, title: c.draft ? c.title : undefined, asc: c.asc, ascs: c.ascs, tree: 'none', cut: [], taken: c.draft || c.free ? c.taken : [], gems: [], items: c.draft ? {} : c.items, conf: {}, extra: NOEXTRA, lines: [], first: [], say: C.own.opened };
    later(slug, lv + '.', keep); window.scrollTo(0, 0);
  }
  // another of the build's skills as the one that is counted. The tree, the ascendancy, the gear and the other slots stay, and the two gems change places
  const makeMain = name => {
    const b = at; if (!b || busy) return; if (b.mine) { const s = b.o.skills.find(x => x.name === name); if (s) count(pick(s)); return; }
    const slug = Object.keys(skills).find(k => skills[k].name === name); if (!slug) return; home = null;
    later(slug, b.level + '.', { cls: b.cls, free: true, turn: true, fromDraft: true, title: b.title, asc: b.asc, ascs: b.ascs, tree: 'none', cut: [], taken: [{ name: C.linkTree, ids: setOf(b).map(String) }], gems: [], items: b.items, conf: {}, extra: { gem: null, add: b.extra.add.map(n => (n === name ? b.x.name : n)), off: [] }, lines: [], first: [], say: '' });
  };
  const canMain = name => { const b = at; return !!b && (b.mine ? b.o.skills.some(x => x.name === name) : Object.keys(skills || {}).some(k => skills[k].name === name)); };
  const moveTo = (cls, asc) => { const b = at; if (!b || b.mine) return; home = null; later(b.slug, b.level + (b.hit ? 'h' + b.hit : '') + '.', { cls, free: true, asc, ascs: [], tree: 'none', cut: [], taken: [], gems: b.gems, gem0: gem0(b), items: b.items, conf: b.conf, extra: b.extra, lines: mods(b), first: b.first, hit: !!b.hit, squire: b.squire, say: say(C.own.moved, { c: cls }) }); };
  // a stand-in is called what it is: a plain one of its kind
  const whichOne = (n, raw) => { const m = LOOSE.test(raw || '') && /in radius of (.+?) can be Allocated|Passives in (.+? Ring)/i.exec(raw); return m ? `${n.split(',')[0]} (${m[1] || m[2]})` : n; }; // these jewels come in many versions, and the version is what matters
  const plainName = n => (/^(Stand-in|Plain) .+, /.test(n) ? say(C.plain, { name: n.split(', ').slice(1).join(', ') }) : n), runesIn = x => Array.from(((x || {}).raw || '').matchAll(/^Rune: (.+)$/gm)).map(m => m[1]).filter(n => n !== 'None');
  const carryGem = (g, was, now) => { const level = g.level === was.level ? now : g.level; return level === now && !g.quality ? null : { level, quality: g.quality }; }; // at another level: the one you set stays, one you left alone follows your level
  const gem0 = b => (b.mine ? b.o.gem || null : { level: b.L.gemLevel, quality: 0 }); // as it came
  // what the last change was, in a few words
  const noAnoint = raw => String(raw || '').replace(/\n[^\n]*Allocates [^\n]*/g, '').trim();
  function did(a, b) {
    if (JSON.stringify(a.turned) !== JSON.stringify(b.turned)) return C.did.turned;
    const D = C.did, n = setOf(b).length - setOf(Object.assign({}, b, a)).length, i = a.gems.concat(b.gems).length ? [0, 1, 2, 3, 4].find(k => (a.gems[k] || '') !== (b.gems[k] || '')) : undefined, s = Object.keys(Object.assign({}, a.items, b.items)).find(k => (a.items[k] || {}).raw !== (b.items[k] || {}).raw);
    const before = anoint.now(Object.assign({}, b, a)), after = anoint.now(b); if (before !== after && (after || !s || noAnoint((b.items[s] || {}).raw) === noAnoint((a.items[s] || { raw: b.own[s] }).raw))) return after ? say(D.anoint, { a: after }) : say(D.off, { a: before });
    if (i !== undefined) return b.gems[i] ? a.gems[i] ? say(D.swap, { a: b.gems[i], b: a.gems[i] }) : say(D.on, { a: b.gems[i] }) : say(D.off, { a: a.gems[i] });
    if (s && b.items[s]) { const had = runesIn(a.items[s] || { raw: b.own[s] }), r = runesIn(b.items[s]).find((n, k, l) => l.filter(m => m === n).length > had.filter(m => m === n).length); if (r) return say(D.rune, { a: r, slot: slotName(s) }); }
    if (s) return b.items[s] ? say(D.on, { a: b.items[s].name }) : say(D.off, { a: a.items[s].name });
    if (a.asc !== b.asc) return b.asc === 'None' ? say(D.off, { a: a.asc }) : say(D.on, { a: b.asc });
    if (a.ascs !== b.ascs) { const x = b.ascs.find(t => a.ascs.indexOf(t) < 0) || a.ascs.find(t => b.ascs.indexOf(t) < 0); return x ? say(b.ascs.indexOf(x) >= 0 ? D.on : D.back, { a: ascOf(b, x).name }) : ''; }
    const t = b.taken.filter(x => a.taken.indexOf(x) < 0)[0]; if (t && n > 0 && t.name.length < 60) return say(D.on, { a: t.name }); if (n) return say(n > 0 ? n === 1 ? D.more1 : D.more : n === -1 ? D.fewer1 : D.fewer, { n: Math.abs(n) }); if (t) return D.tree; if (a.tree !== b.tree) return C.trees[b.tree];
    const w = Object.keys(Object.assign({}, a.bare, b.bare)).find(k => !!a.bare[k] !== !!b.bare[k]); if (w) return say(b.bare[w] ? D.off : D.on, { a: (b.o && b.o.items[w] || {}).name || slotName(w) });
    const on = b.extra.add.find(k => a.extra.add.indexOf(k) < 0), out = a.extra.add.find(k => b.extra.add.indexOf(k) < 0); if (on) return say(D.on, { a: on }); if (out) return say(D.off, { a: out });
    const flip = b.extra.off.concat(a.extra.off).find(k => b.extra.off.indexOf(k) < 0 || a.extra.off.indexOf(k) < 0); if (flip !== undefined) { const o = also.own(flip); return say((o ? o.was : true) === (b.extra.off.indexOf(flip) < 0) ? D.on : D.off, { a: o ? o.n : typeof flip === 'string' ? flip : '' }); }
    if (JSON.stringify(a.extra.gem) !== JSON.stringify(b.extra.gem)) return say(D.gem, { a: b.x.name, n: (b.extra.gem || gem0(b)).level, q: (b.extra.gem || gem0(b)).quality });
    const l = b.lines.find((x, i) => x.kind && a.lines[i] && a.lines[i].kind === x.kind && a.lines[i].text !== x.text); if (l) return say(D.line, { a: C.words[l.kind], n: num(l.n) });
    if (a.conf.enemyIsBoss !== b.conf.enemyIsBoss && b.conf.enemyIsBoss) return say(D.fight, { a: C.enemies[b.conf.enemyIsBoss] }); return D.assume;
  }

  // ---------- what it comes to ----------
  const alive = f => RATE.plan(at.x, f).alive;
  function percent(a, b) { const p = (b / a - 1) * 100; if (p === Infinity) return C.up0; if (!isFinite(p) || Math.abs(p) < 0.05) return C.same; return (p > 0 ? '+' : '\u2212') + (Math.abs(p) < 10 ? Math.abs(p).toFixed(1).replace('.0', '') : num(Math.abs(p))) + '%'; }
  const way = (a, b) => (b > a * 1.0005 ? 'is-gain' : b < a * 0.9995 ? 'is-cost' : '');
  let lens = 'd'; // what everything on the page is weighed for: damage, or staying alive
  // staying alive can be looked at for one kind of hit alone, the kind that kills you: how big a hit of it you survive
  let foe = -1; const KINDS = ['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'], tough = f => (foe < 0 ? alive(f) : Math.max(1, (f.mh || [])[foe] || 1)), aim = () => (lens === 'a' && foe >= 0 ? 'a' + foe : lens);
  const against = () => say(C.against, { kind: C.chain.types[KINDS[foe]] }), named = t => (foe < 0 ? t : t.replace(/(of )?staying alive/, against()).replace(/Staying alive/, against().replace(/^./, c => c.toUpperCase())));
  const share = f => [at.now.d > 0 ? f.d / at.now.d : f.d > 0 ? Infinity : 1, tough(f) / tough(at.now)], worth = s => s[lens === 'a' ? 1 : 0];
  // how easy the character is to kill, 0 to 1: the worst ordinary hit of the boss, against what they survive. The engine knows no boss's big slam, so this counts how few ordinary ones it takes: twenty is safe, seven or fewer is not. Where those two lie is our own judgement
  const lasts = a => { const p = a && a.taken ? Math.max(0, ...KINDS.map(k => { const x = a.taken[k]; return x && x.most ? x.hit / x.most : 0; })) : 0; return p ? 1 / p : 0; }; // how many ordinary hits of the worst kind it takes to kill you
  const frail = of => { const a = of || at && known().about; if (!a || !a.taken) return 0; const p = Math.max(0, ...KINDS.map(k => { const x = a.taken[k]; return x && x.most ? x.hit / x.most : 0; })); return Math.max(0, Math.min(1, (p - 0.05) * 10)); };
  // what a change does for damage against a boss and a pack alike, half and half, for choosing only: the figure shown is always the plain damage. Packs are the practice packs of rate.js
  const packs = f => { const e = at.x.rate; return e && e.foes && e.kind !== 'army' ? RATE.one(Object.assign({}, e, { reach: RATE.caught(e.reach, at.start.cov, f.cov) }), RATE.plan(at.x, f)).perPack : 0; };
  const both = f => { const d = share(f)[0], a = packs(at.now), b = f.d > 0 ? packs(f) : 0; return a && b && isFinite(d) ? Math.sqrt(d * a / b) : d; };
  // what a change is worth to this character, for sorting only: the figures shown are always the plain ones
  const care = s => (lens === 'a' ? s[1] - 1 : Math.min(s[0], 1e6) - 1 + 0.7 * frail() * (s[1] - 1));
  // what is known about the build exactly as it stands. It is kept for the last few builds, so that undoing shows it at once
  const memo = new Map();
  const keyOf = b => JSON.stringify([b.load, b.x.name, metres(b) && (b.conf.enemyDistance || metres(b)), setOf(b), b.gems, Object.keys(b.items).sort().map(k => [k, b.items[k].raw]), Object.keys(b.bare).filter(k => b.bare[k]).sort(), mods(b), b.asc, b.ascs, b.conf, b.extra, b.turned]);
  // what a change would leave you short of, said before you make it
  const short = f => { const l = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].map(([h, n]) => [h, Math.max(0, f[n] - f[h]), Math.max(0, at.now[n] - at.now[h])]).filter(k => k[1] > k[2] + 0.5).map(k => `${num(k[1])} ${C.attributes[k[0]]}`); return l.length ? say(C.lacks, { list: l.join(', ') }) : ''; };
  function known() { let R = memo.get(at.key); if (R) { memo.delete(at.key); memo.set(at.key, R); } else { R = { done: {}, drop: new Map(), near: new Map(), lines: {}, own: {}, swaps: {}, tree: {} }; memo.set(at.key, R); if (memo.size > 8) memo.delete(memo.keys().next().value); } return R; }
  function draw() {
    $('c-link-say').textContent = ''; $('c-pob-code').hidden = true; const b = at; b.key = keyOf(b); retell(b);
    $('c-name').textContent = b.squire ? say(C.squireName, { a: b.x.name }) : b.x.name; $('c-mark').textContent = ''; $('c-mark').appendChild(mark('gem', b.x.type)); $('c-lv').hidden = !!b.mine; if (doc.activeElement !== $('c-level') || !typing) $('c-level').value = b.level; $('c-own').hidden = !b.mine; $('c-vs').hidden = false;
    const p = RATE.plan(b.x, b.now), q = RATE.plan(b.x, b.start);
    if (b.x.est) guess(b);
    $('c-hit').hidden = !b.x.est || b.x.est.hits.length < 2; $('c-est').hidden = !b.x.est && (!!b.mine || b.touched); if (!b.x.est) { $('c-est').textContent = ''; $('c-est').appendChild(el('p', 'panel-line', say(C.example, { n: b.level }) + (b.level < 41 ? ' ' + C.twoGems : ''))); }
    const l = $('c-last'); l.hidden = !b.last && !steps(b); $('c-last-say').textContent = b.last ? '' : b.past.length || !b.before ? C.did.from : say(C.did.before, { a: b.before.draft ? b.before.cls : b.before.x.name + (b.before.x.name !== b.x.name ? '' : b.before.cls !== b.cls ? ', ' + b.before.cls : b.before.level !== b.level ? ', ' + say(C.atLevel, { n: b.before.level }) : '') }); if (b.last) { const s = $('c-last-say'); s.textContent = ''; if (b.did) s.appendChild(el('b', null, b.did)); s.appendChild(el('span', null, say(C.last, { d: percent(b.last.d, b.now.d), a: percent(alive(b.last), alive(b.now)) }) + (foe < 0 ? '' : say(C.lastFoe, { a: percent(tough(b.last), tough(b.now)), against: against() })))); }
    const need = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].filter(k => b.now[k[1]] > b.now[k[0]]).map(k => `${num(b.now[k[1]] - b.now[k[0]])} ${C.attributes[k[0]]}`);
    const over = Math.max(0, -(b.now.sp || 0)); if (over > 0.5) need.push(say(C.also.spirit, { n: num(over) }));
    $('c-lack').hidden = !need.length || !!b.squire; const worse = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].some(k => Math.max(0, b.now[k[1]] - b.now[k[0]]) > Math.max(0, b.start[k[1]] - b.start[k[0]]) + 0.5) || over > Math.max(0, -(b.start.sp || 0)) + 0.5; $('c-lack').textContent = need.length ? say(worse ? C.lack : C.lackFirst, { list: need.join(', ') }) : ''; $('c-lack').classList.toggle('is-cost', worse);
    $('c-reset').hidden = !b.touched; $('c-undo').hidden = !steps(b); $('c-link').hidden = !!b.mine;
    $('c-basis').textContent = b.mine ? [b.now.minion ? C.mineMinion : pageOf(b) && pageOf(b).pob === 'other' ? say(C.mineOther, { a: b.x.name }) : '', b.now.boost && say(C.mineBoost, { n: percent(1, b.now.boost) })].filter(Boolean).join(' ') : b.squire ? C.squire : ''; $('c-basis').hidden = !$('c-basis').textContent;
    const bar = $('c-bar'); bar.hidden = false; bar.textContent = '';
    bar.appendChild(el('span', null, `${damageName(b)} ${num(b.now.d)}`)); if (b.touched) bar.appendChild(el('span', way(b.start.d, b.now.d), percent(b.start.d, b.now.d))); if (b.touched && percent(q.alive, p.alive) !== C.same) { bar.appendChild(el('span', null, C.barAlive)); bar.appendChild(el('span', way(q.alive, p.alive), percent(q.alive, p.alive))); }
    if (web) picture.draw(); drawTree(); picture.asc(); show(); own.sync(); lock();
  }
  // a skill with no page: what is counted, on what, and what the engine leaves out. Said beside the figures, because nobody has checked them
  const pageOf = b => (skills && b.mine ? Object.values(skills).find(x => x.name === b.x.name && !x.est) : null); // the same skill as a page of ours has it
  const hitOf = b => (b.x.est ? b.x.est.hits[b.hit] : null), damageName = b => { const h = hitOf(b); return h ? C.est.rows[h.how] : C.rows.d; };
  function guess(b) {
    const E = C.est, h = hitOf(b), box2 = $('c-est'), s = $('c-hit-pick'), full = b.tree === 'hard' || b.tree === 'tough', a = t => box2.appendChild(el('p', 'panel-line', t)); box2.textContent = '';
    if (!b.title) a(E.line); a(say(E.how[h.how], { label: h.label })); a(say(b.x.est.own ? E.own : full && b.level >= 65 ? E.onTree : E.on, { weapon: b.x.weapon, name: b.x.est[b.tree] })); if (h.miss) a(say(E.miss, { list: h.miss.join('. ') }));
    s.textContent = ''; b.x.est.hits.forEach((q, i) => s.appendChild(new Option(q.label, i))); s.value = b.hit;
  }
  // everything that waits for what is worked out ahead
  function show() { look.find(); foes(); sum.draw(); setup.gems(); also.draw(); path.draw(); every.draw(); todo.draw(); setup.assume(); gear.draw(); uniques.draw(); anoint.draw(); nothing.draw(); versus.draw(); best.draw(); ahead.draw(); look.draw(); picture.tones(); picture.asc(); }
  // the steps' tree leaves the attribute of some passives to you: how many of those you still have
  const picksOf = b => (b.tree !== 'steps' || !b.x.picks ? 0 : web ? baseOf(b).filter(i => !/:/.test(String(i)) && (web.get(plain(i)) || {}).attr && b.cut.indexOf(plain(i)) < 0).length : b.x.picks);
  const hung = ids => { const n = ids.map(i => web.get(i)).filter(n => n && n.t !== 'Normal').map(n => n.n); return n.length ? say(C.hung, { list: n.join(', ') }) : ''; };
  function drawTree() {
    const g = $('c-trees'), n = setOf(at).length, all = at.mine ? 0 : pointsAt(at.level), over = n - all; g.textContent = '';
    if (!at.mine && at.cls === at.x.job.class) Object.keys(C.trees).filter(k => at.level >= 65 || k !== 'tough').forEach(k => { const x = button(k === 'hard' && at.level < 65 ? C.treeSoFar : C.trees[k], () => { if (at.tree !== k || at.taken.length || at.cut.length) change(b => { b.tree = k; b.taken = []; b.cut = []; }); }, 'btn'); x.setAttribute('aria-pressed', at.tree === k ? 'true' : 'false'); g.appendChild(x); });
    $('c-from-tree').hidden = !g.children.length; if (!g.children.length) g.hidden = true; $('c-from-tree').setAttribute('aria-expanded', g.hidden ? 'false' : 'true');
    $('c-points').classList.toggle('is-cost', !at.mine && over > 0); $('c-points').textContent = at.level < 2 && !n ? '' : at.mine ? say(C.minePoints, { n, a: at.o.ascs || 0 }) : say(over > 0 ? at.level < 65 ? C.pointsOverMore : C.pointsOver : at.level < 65 ? C.pointsMore : C.points, { n, all, over }) + (picksOf(at) ? ' ' + say(C.picks, { n: picksOf(at) }) : '');
  }

  // ---------- the passives ----------
  let web = null; // every passive this class can reach, by number
  // the ways out from what is taken: how many points each passive is away, and from where
  // jewels that let you take the passives in a ring with no way to them, and which those are. The socket has to be taken, and such a passive leads nowhere further
  const LOOSE = /can be Allocated without being connected/i, rings = new Map(), looseOnes = b => Object.keys(Object.assign({}, b.own, b.items)).filter(k => JEWEL.test(k)).map(k => ({ k, id: +k.slice(6), raw: b.items[k] ? b.items[k].raw : b.bare[k] ? '' : b.own[k] || '' })).filter(j => LOOSE.test(j.raw));
  async function needLoose(b) { const l = looseOnes(b).filter(j => !rings.has(j.k + j.raw)); if (!l.length) return; const r = await ask({ cmd: 'loose', l: l.map(j => ({ raw: j.raw, socket: j.id })) }); l.forEach((j, i) => rings.set(j.k + j.raw, list(r[i]))); }
  const loose = (b, ids) => { const has = new Set(ids.map(plain)), out = new Set(); looseOnes(b).forEach(j => { if (has.has(j.id)) (rings.get(j.k + j.raw) || []).forEach(i => out.add(i)); }); return out; };
  function ways(ids) {
    const far = new Map(), from = new Map(); let ring = [];
    const begin = id => { if (web.has(id) && !far.has(id)) { far.set(id, 0); ring.push(id); } };
    web.forEach(n => { if (n.start) begin(n.id); }); ids.map(plain).forEach(begin);
    while (ring.length) { const out = []; ring.forEach(a => web.get(a).l.forEach(k => { const n = web.get(k); if (!n || n.asc || n.lock || n.t === 'ClassStart' || far.has(k)) return; far.set(k, far.get(a) + 1); from.set(k, a); out.push(k); })); ring = out; }
    const free = loose(cur(), ids), chain = new Map(far); free.forEach(i => { const n = web.get(i); if (!n || n.lock || far.get(i) === 0) free.delete(i); else far.set(i, 1); });
    return { far, from, chain, free };
  }
  // the picture of the tree needs every passive, so it is asked for once the figures are on the page
  const withTree = async () => { await needWeb(); if (at) await needLoose(at); web.forEach(n => { n.hid = own.hidden(n.id, at.asc); }); picture.fresh(web); show(); own.sync(); lock(); };
  const needWeb = async () => { if (!web) { const t = await ask({ cmd: 'tree' }); turns = t.turns || {}; web = new Map(t.nodes.map(n => [n.id, n])); web.forEach(n => { if (n.cq) n.was = ((at || {}).turned || {})[n.id] ? null : { n: n.n, sd: n.sd, u: n.u }; }); retell(at); } };
  // a timeless jewel turns the notables in its ring into others. Which, only the player can see, so each is what they say it became
  let turns = {};
  const turnedOf = o => { const r = {}; Object.keys(o || {}).slice(0, 60).forEach(k => { if (/^\d{1,6}$/.test(k) && /^(abyss|kalguur)_notable_?\d{1,2}$/.test(o[k])) r[k] = o[k]; }); return r; };
  function retell(b) { if (web && b) web.forEach(n => { if (!n.cq) return; const x = (turns[n.cq] || []).find(t => t.id === (b.turned || {})[n.id]) || n.was; if (x) Object.assign(n, { n: x.n, sd: x.sd, u: x.u }); }); }
  // which of these no path leads to any more. One that stood alone before (a jewel can allow that) may go on doing so
  function apart(ids, b) { const free = loose(b || cur(), ids), all = new Set(ids.map(plain)), seen = new Set(), ring = []; web.forEach(n => { if (n.start) ring.push(n.id); }); while (ring.length) { web.get(ring.pop()).l.forEach(k => { if (all.has(k) && !seen.has(k)) { seen.add(k); ring.push(k); } }); } return Array.from(all).filter(i => !seen.has(i) && !free.has(i)); }
  const lost = (was, now, b) => { const free = new Set(apart(was, b)); return apart(now, b).filter(i => !free.has(i)); };
  // takes passives on or off, from wherever they came. Whatever hung from them comes off too: its names are the answer
  function takeOff(b, ids) {
    const gone = new Set(ids.map(plain)), was = setOf(b); lost(was, was.filter(i => !gone.has(plain(i))), b).forEach(i => gone.add(i)); const base = new Set(baseOf(b).map(plain));
    b.cut = b.cut.concat(Array.from(gone).filter(i => base.has(i) && b.cut.indexOf(i) < 0)); b.taken = b.taken.map(t => ({ name: t.name, ids: t.ids.filter(i => !gone.has(plain(i))) })).filter(t => t.ids.length); return Array.from(gone).filter(i => !ids.some(k => plain(k) === i));
  }
  function takeOn(b, name, wanted) { const have = new Set(setOf(b).map(plain)), ids = wanted.filter(i => !have.has(plain(i))), base = new Map(baseOf(b).map(i => [plain(i), String(i)])), back = ids.filter(i => b.cut.indexOf(plain(i)) >= 0 && base.get(plain(i)) === String(i)).map(plain); b.cut = b.cut.filter(i => back.indexOf(i) < 0); const rest = ids.filter(i => back.indexOf(plain(i)) < 0); if (rest.length) b.taken = b.taken.concat({ name, ids: rest }); }

  // ---------- the ascendancy ----------
  // every ascendancy passive seen, by number: the ones of an ascendancy you left still have their names
  const ascSeen = new Map(), askAsc = async () => { const w = await ask({ cmd: 'ascendancy' }); list(w.nodes).forEach(n => ascSeen.set(String(n.id), n)); return w; };
  // takes these passives for good, with the way to each. The engine drops one that another shuts out
  async function ascend(b, name, ids) {
    const r = await ask({ cmd: 'ascend', name, take: ids }); if (r.error || r.now && r.now.err) throw Error(r.error || r.now.err);
    b.asc = name; b.ascs = list(r.on); b.web = await askAsc(); b.web.spent = r.spent; return r;
  }
  const ascOf = (b, t) => { const [id, c] = String(t).split(':'), n = list(b.web.nodes).find(x => String(x.id) === id) || ascSeen.get(id) || { n: '', sd: [] }; return c && n.o ? { name: n.o[c - 1].n || n.n, sd: n.o[c - 1].sd || n.sd || [], of: n.n } : { name: n.n, sd: n.sd || [], of: n.n }; };
  const ascTake = t => () => change(async z => { const was = z.ascs, more = [].concat(t).filter(i => was.indexOf(i) < 0); if (!more.length) return ''; const r = await ascend(z, z.asc, was.concat(more)), off = was.filter(i => list(r.on).indexOf(i) < 0).map(i => ascOf(z, i).name); if (r.spent > ASC) throw Error('points'); return off.length ? say(C.ascOff, { list: off.join(', ') }) : ''; });
  const ascDrop = t => () => change(async z => { const id = String(t).split(':')[0], of = i => String(i).split(':')[0], name = ascOf(z, t).name; await ascend(z, z.asc, z.ascs.filter(k => k !== t));
    if (!list(z.web.nodes).some(n => String(n.id) === id && n.on)) return ''; if (!z.ascs.some(i => of(i) === id)) z.ascs = z.ascs.concat(t); return say(C.ascStays, { name }); }); // the way to another one: it can't come off alone

  function progress(into) {
    into.hidden = false; into.textContent = ''; const p = el('p', 'calc-say'); into.appendChild(p); into.appendChild(button(C.stop, () => { halt = true; })).classList.add('calc-stop'); return t => { p.textContent = t; };
  }
  // wording that means something has to happen first: our sums take it as done
  const RECOVERS = /(recover|regenerat|leech).*(life|energy shield)|(life|energy shield).*(recover|regenerat|leech)|movement speed/i; // counted in neither figure
  const ASKS = /can only be used|requirement|long Cooldown|every few seconds|sufficient distance|if you |while you |you have moved|when you |periodically|chance to|spend|consum|accumulat|within \d|not Poisoned|if you've Hit/i;
  const slotName = s => (JEWEL.test(s) ? C.jewel : C.slots[s] || s.toLowerCase());

  // ---------- the panels ----------
  const Q = { lasts, safeFor: x => window.WIW_ROUTE.safe(x, skills), cur, folded, load, goTo: to => { if (location.hash === to) route(true); else location.hash = to; }, baseOf, draft: d => setDraft(d), setDraft, undoAny: () => undo(), hasUndo: () => { const b = cur(); return !!b && !!(b.draft ? b.past.length : steps(b)); }, leave, moveTo, makeMain, canMain, countSkill: count2, RESIST: [0, 25, 50, 75], NOEXTRA, POINTS, skills: () => skills, tiers: W.tiers, gemFrom: W.from, level: n => { if (n !== undefined && whole(n, 1, 100)) level = n; return level; }, damageName, peek, again, standName: raw => { const l = String(raw).split('\n'); return /NORMAL/.test(l[0]) ? say(C.common, { name: l[1] }) : plainName(`${l[1]}, ${l[2]}`); }, keepAddress: () => { if (location.hash !== shown) history.replaceState(null, '', shown || location.pathname + location.search); }, $, el, button, mark, say, C, num, percent, way, ask, work, change, undo, hold: v => ahead.hold(v), copy, past, settle, setOf, mods, marked, plain, ways, takeOn, takeOff, lost, apart, hung, needLoose, loose, looseOnes, short, alive: tough, truly: alive, share, worth, care, frail, paint, progress, shut, state, address, draw, show, list, family, ascend, ascOf, ascTake, ascDrop, slotName, wearing, noAnoint, metres, pieces, pointsAt, SLOTS, ASC, JEWEL, FIGHTS, ASKS, RECOVERS,
    // how hot a pick glows, 0 to 6, by the share of your damage, of what you survive, or of how fast packs die, that goes without it: the largest, so that armour never looks idle. A passive is one of many and a piece of gear one of few, so each kind has steps of its own
    heat: (f, kind, much = f.err ? 1 : 1 - Math.min(...share(f), packs(at.now) / packs(f) < 0.98 ? packs(at.now) / packs(f) : 1)) /* under 2% of a pack's time is left unsaid, as the button leaves it */ => ({ passive: [0.0005, 0.003, 0.006, 0.012, 0.025, 0.05], gem: [0.0005, 0.05, 0.1, 0.16, 0.22, 0.28], gear: [0.0005, 0.05, 0.12, 0.2, 0.3, 0.45] })[kind].filter(x => much >= x).length, at: () => at, packs, both, web: () => web, turns: () => turns, known, lens: () => lens, aim, foe: () => foe, named, against: (k, go) => look2('a', k, go), busy: () => busy, halt: () => halt, stop: () => { halt = true; }, gem0, plan: f => RATE.plan(at.x, f), lives: f => RATE.plan(at.x, f).live, dries: f => !RATE.alone(at.x) && (RATE.plan(at.x, f).dry || LASTS) < LASTS, held: f => (RATE.alone(at.x) ? f.d : RATE.held(RATE.plan(at.x, f), LASTS, at.level)), phone: () => window.matchMedia('(max-width: 719px)').matches };
  let own = null, look = null, memory = null; const sum = window.WIW_SUM(Q), setup = window.WIW_SETUP(Q), also = window.WIW_ALSO(Q), every = window.WIW_EVERY(Q), todo = window.WIW_TODO(Q), gear = window.WIW_GEAR(Q), picture = window.WIW_PASSIVES(Q), uniques = window.WIW_UNIQUES(Q), anoint = window.WIW_ANOINT(Q), nothing = window.WIW_NOTHING(Q), jewels = window.WIW_JEWELS(Q), combos = window.WIW_COMBOS(Q), versus = window.WIW_VERSUS(Q), best = window.WIW_BEST(Q), path = window.WIW_PATH(Q), runes = Q.runes = window.WIW_RUNES(Q), ahead = window.WIW_AHEAD(Q); Object.assign(Q, { own, look, sum, setup, also, every, count: v => { $('c-own-skill').value = v; count(v); }, todo, gear, uniques, anoint, nothing, jewels, versus, best, path, picture, ahead });

  // ---------- pressing things ----------
  $('c-load').addEventListener('click', () => load($('c-code').value)); $('c-file').addEventListener('click', () => $('c-file-in').click());
  $('c-file-in').addEventListener('change', () => { const f = $('c-file-in').files[0]; if (!f) return; f.text().then(t => load(/^\ufeff?\s*\{/.test(t) ? t : '{')); $('c-file-in').value = ''; }); $('c-saved').addEventListener('click', () => $('c-saved-in').click()); $('c-saved-in').addEventListener('change', () => { const f = $('c-saved-in').files[0]; if (!f) return; f.text().then(t => load(t.replace(/^\ufeff/, '') || '-')); $('c-saved-in').value = ''; }); $('c-own-skill').addEventListener('change', e => count(e.target.value));
  $('c-skill').addEventListener('input', () => { const t = $('c-skill').value.trim().toLowerCase(); let any = false; box.querySelectorAll('.cx-door').forEach(d => { let some = false; const all = d.querySelector('h3').textContent.toLowerCase().includes(t); d.querySelectorAll('li').forEach(li => { const on = all || li.textContent.toLowerCase().includes(t); li.hidden = !on; some = some || on; }); d.hidden = !some; any = any || some; }); const none = $('c-skill-none'); any = combos.typed(t) > 0 || any; none.hidden = any; if (!any) { const names = Array.from(box.querySelectorAll('.cx-door li a')).map(a => a.textContent.trim()).concat(combos.names()), meant = window.WIW_NEAR && window.WIW_NEAR(t, names); none.textContent = meant ? C.meant + ' ' : C.noSuch; if (meant) none.appendChild(button(meant, () => { $('c-skill').value = meant; $('c-skill').dispatchEvent(new Event('input')); $('c-skill').focus(); }, 'btn-text calc-free')); } $('c-more').hidden = !$('c-skills-more').querySelector('li:not([hidden])'); });
  $('c-skill').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const a = $('c-doors').querySelector('li:not([hidden]) a'); if (a) a.click(); else combos.first(); } });
  $('c-doors').addEventListener('click', e => { const a = e.target.closest('.cx-door a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); count2(a.getAttribute('href').split('#')[1]); });
  $('c-other').addEventListener('click', () => { const s = $('c-start'); s.hidden = !s.hidden; $('c-other').setAttribute('aria-expanded', s.hidden ? 'false' : 'true'); if (!s.hidden) { $('c-skill').focus({ preventScroll: true }); s.scrollIntoView({ block: 'start' }); } });
  // your level: any from 1 to 100. What you changed comes along
  function toLevel() {
    const f = $('c-level'), want = Math.round(+f.value), s = (waitingFor || {}).slug || going || (at || {}).slug, b = at; if (!s || !f.value.trim() || !whole(want, 1, 100)) { if (b) f.value = b.level; return; } const top = want >= 65, full = k => k === 'hard' || k === 'tough'; f.value = want;
    const next = waitingFor ? parseInt(waitingFor.code, 10) || level : goal || (b ? b.level : 0); if (b && b.slug === s && next === want) return; // what is on its way, not what still stands
    if (b && b.slug === s && b.level >= 65) home = full(b.tree) ? { slug: s, tree: b.tree, taken: b.taken, cut: b.cut, touched: b.touched } : null;
    const mineNow = b && b.slug === s && b.level < 65 && b.taken.length + b.cut.length, back = top && home && b && home.slug === s && !mineNow ? home : null; // points you took lower down stay yours, and the tree shows the way from them to the full one
    // the finished build steps back while you level, with the gear it is built on, and is what the path leads to
    let goal2 = b && b.slug === s ? b.goal : undefined, put = null; if (b && b.slug === s && !b.squire) {
      if (!top && b.level >= 65 && (full(b.tree) || b.tree === 'none' && setOf(b).length > pointsAt(want))) { goal2 = { ids: setOf(b).map(String), items: b.title ? b.items : {}, lv: Math.max(65, Math.min(100, b.title && b.req || 0)), name: b.title || '' }; put = { tree: 'none', taken: [], cut: [], items: b.title ? {} : b.items }; if (!b.touched) put.say = ''; }
      else if (back) goal2 = undefined; else if (top && b.goal && !setOf(b).length) { goal2 = undefined; put = { tree: 'none', cut: [], taken: [{ name: b.goal.name || C.path.full, ids: b.goal.ids }], items: Object.assign({}, b.items, b.goal.items) }; }
      else if (top && !b.goal && mineNow && !b.free && list(b.x.sets.hard).length) goal2 = { ids: b.x.sets.hard.map(String), items: {}, lv: 65, name: '' };
    }
    const same = b && b.slug === s && { cls: b.cls, free: b.free, title: b.title, gem0: gem0(b), gems: b.gems, asIs: b.gems.join() === b.zero.gems.join(), items: b.items, conf: b.conf, extra: b.extra, lines: mods(b), first: b.first, asc: b.asc, ascs: b.ascs, squire: b.squire };
    later(s, b && b.slug === s && b.hit ? want + 'h' + b.hit + '.' : want + '.', same && (b.touched || put || back && back.touched) ? Object.assign(same, back ? { tree: back.tree, taken: back.taken, cut: back.cut, home: b.level < 65, full: true } : b.left && !b.taken.length && !b.cut.length && b.tree === b.zero.tree ? b.left : mineNow && b.tree === 'hard' ? { tree: 'none', taken: [{ name: C.linkTree, ids: setOf(b) }], cut: [], whole: true } : { tree: b.tree, taken: b.taken, cut: b.cut, fresh: !b.goal && b.level < 65 && !b.taken.length && !b.cut.length && b.tree === b.zero.tree }, { goal: goal2 }, put ? Object.assign(put, { fresh: false }) : {}) : undefined);
  }
  $('c-level').addEventListener('change', toLevel); $('c-level').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  $('c-hit-pick').addEventListener('change', e => { const b = at; if (!b || busy) return; later(b.slug, `${b.level}h${e.target.value}.`, b.touched ? { cls: b.cls, free: b.free, title: b.title, goal: b.goal, gems: b.gems, items: b.items, conf: b.conf, extra: b.extra, lines: mods(b), first: b.first, asc: b.asc, ascs: b.ascs, tree: b.tree, taken: b.taken, cut: b.cut, hit: true, squire: b.squire } : undefined); });
  function look2(l, k, go) {
    if (lens !== l || foe !== k) { lens = l; foe = l === 'a' ? k : -1; $('c-better-found').hidden = true; picture.plan(null); gear.held(); $('c-most').querySelectorAll('[data-lens]').forEach(x => x.setAttribute('aria-pressed', x.dataset.lens === l ? 'true' : 'false')); if (at) { show(); picture.draw(); if (!busy) ahead.run(); } }
    foes(); if (go) { $('c-most').scrollIntoView({ block: 'start' }); $('c-foe').focus({ preventScroll: true }); }
  }
  // what is killing you: each kind, with what one big hit of it takes
  function foes() {
    const s = $('c-foe'), a = at && known().about; $('c-foe-row').hidden = lens !== 'a';
    paint('c-foe-row', () => { s.textContent = ''; s.appendChild(new Option(C.foeAll, -1)); KINDS.forEach((k, i) => { const x = a && a.taken && a.taken[k], p = x && x.most ? x.hit / x.most : 0; s.appendChild(new Option(say(C.foeOf, { kind: C.chain.types[k] }) + (p > 0 ? ' ' + (p >= 1 ? C.foeDead : say(C.foePart, { p: Math.round(p * 100) })) : ''), i)); }); s.value = foe; $('c-foe-by').textContent = a && a.boss && C.enemies[a.boss] ? say(C.foeBy, { a: C.enemies[a.boss] }) : ''; });
  }
  $('c-foe').addEventListener('change', () => look2('a', +$('c-foe').value));
  $('c-most').querySelectorAll('[data-lens]').forEach(t => t.addEventListener('click', () => look2(t.dataset.lens, -1)));
  $('c-undo').addEventListener('click', undo);
  doc.querySelectorAll('.bar-nav a[aria-current="page"]').forEach(a => a.addEventListener('click', e => { if (!cur() || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); window.scrollTo(0, 0); })); // you are already here
  doc.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA)$/.test((doc.activeElement || {}).tagName || '')) { if (cur()) { e.preventDefault(); undo(); } } });
  $('c-reset').addEventListener('click', () => { if (busy || !at) return; home = null; const b = at, kept = copy(b), had = b.past.slice(), was = b.now;
    Promise.resolve(b.mine ? count($('c-own-skill').value, true) : choose(b.slug, `${b.level}h${b.hit}.`, '', b.free ? { cls: b.cls, free: true, asc: b.asc, ascs: [], tree: 'none', cut: [], taken: [], gems: [], items: {}, conf: {}, extra: NOEXTRA, lines: [], first: [], say: '' } : undefined)).then(() => { if (at && at.slug === b.slug && (!at.touched || at.free) && !waitingFor) { at.past = had.concat(kept); at.before = b.before; at.last = was; at.did = C.did.reset; draw(); } }); }); // one step back brings it all again
  $('c-from-tree').addEventListener('click', () => { const g = $('c-trees'); g.hidden = !g.hidden; $('c-from-tree').setAttribute('aria-expanded', g.hidden ? 'false' : 'true'); });
  // what changes late in the game is folded until you open it. On a phone each panel folds, its heading holding the button: gems and gear start open, and what the sums assume comes last in the page as it does on the screen
  const fold = (p, on) => { p.classList.toggle('is-open', on); const t = p.querySelector('.cx-foldb'); if (t) t.setAttribute('aria-expanded', on ? 'true' : 'false'); }; Q.unfold = id => fold($(id), true);
  if (Q.phone()) $('c-late').after($('c-count'));
  box.querySelectorAll('.cx-fold > .panel-head').forEach(h => { const t = h.querySelector('h2'), p = h.parentNode; if (!Q.phone() && !p.classList.contains('cx-late')) return; p.classList.add('can-fold'); h.addEventListener('click', () => fold(p, !p.classList.contains('is-open'))); const x = el('button', 'cx-foldb calc-free', t.textContent); x.type = 'button'; x.setAttribute('aria-expanded', 'false'); t.textContent = ''; t.appendChild(x); });
  ['c-gems', 'c-gear'].forEach(Q.unfold);
  window.addEventListener('hashchange', () => { if (location.hash !== shown) { route(true); } });
  $('c-pob').addEventListener('click', () => { if (busy || !at) return; work(async () => {
    const b = at, turn = b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1, other = b.now.boost ? ' ' + C.pobBoost : b.x.pob ? ' ' + (b.x.pob === 'one' ? C.pobOne : C.pobOther) : '', picks = picksOf(b) ? ' ' + say(C.pobPicks, { n: picksOf(b), a: C.attributes[['str', 'dex', 'int'][turn - 1]] }) : '', text = await folded((await ask({ cmd: 'save', set: setOf(b), turn })).xml), out = $('c-link-say'), t = $('c-pob-code');
    await Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => { out.textContent = C.pobDone + picks + other; }, () => { out.textContent = C.pobBar + picks + other; t.value = text; t.hidden = false; });
  }); });
  // the build as a file for the game's own Build Planner, its passives in an order you can take them in
  $('c-game').addEventListener('click', () => { if (busy || !at) return; work(async () => {
    const b = at, turn = b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1; await needWeb(); const best2 = b.mine ? null : known().order || await todo.find(b, () => true), order = best2 && best2.ways.length ? best2.ways.flatMap(w => w.ids).concat(best2.loose || []) : todo.order(web, [], setOf(b).map(plain)).flat(), title = say(C.gameName, { a: b.x.name, n: b.level });
    const r = await ask({ cmd: 'planfile', set: setOf(b), turn, name: title, order, spread: !b.mine, slots: b.mine ? undefined : ['Weapon 1', 'Weapon 2'].concat(Object.keys(b.items)), description: say(C.gameSays, { cls: b.mine ? (b.o.asc && b.asc !== 'None' ? b.asc : b.o.class) : b.asc !== 'None' ? b.asc : b.cls, d: num(b.now.d), a: num(tough(b.now)), dn: damageName(b) }) });
    const a = el('a'), u = URL.createObjectURL(new Blob([r.text], { type: 'application/json' })); a.href = u; a.download = `${b.x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${b.level}.build`; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1e4); $('c-link-say').textContent = C.gameDone;
  }); });
  $('c-link').addEventListener('click', () => { const say2 = $('c-link-say'), b = at; if (busy || !b) return; code(b, true).then(c => { shown = '#' + b.slug + '~' + c; history.replaceState(null, '', shown); hold(); memory.note(b, shown); return navigator.clipboard.writeText(location.href); }).then(() => { say2.textContent = C.linked; }, () => { say2.textContent = C.linkBar; }); });
  // the first thing you see: what the address asks for, or your own character where it asks for nothing. "Start a new build" leaves the page empty for as long as this tab is open
  function arrive() {
    let empty = false; try { empty = sessionStorage.getItem('wiw-at') === ''; } catch (e) { /* then it is a first visit */ }
    const none = !location.hash || location.hash === '#kept', x = none && !(empty && !location.hash) && memory.last(); if (location.hash === '#kept') history.replaceState(null, '', location.pathname + location.search);
    if (x) return memory.open(x); if (!none) memory.arrive(location.hash); return route();
  }
  // what the address asks for: a skill worked out, a build with no skill yet, or the opening screen
  async function route(moved) {
    const w = where(); home = null; if (skills[w.slug]) return moved ? later(w.slug, w.code) : choose(w.slug, w.code); if (busy) return;
    if (w.slug === 'own') { let s = null; try { if (w.code.length < 8000) s = own.unpack(JSON.parse(new TextDecoder().decode(await turnOver(Uint8Array.from(atob(w.code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate'))))); } catch (e) { /* said below */ } if (s) { memory.turn(); if (at) gone(); setDraft(s); return; } leave(); state(C.own.badLink); return; }
    if (moved) leave(); state(w.slug ? C.noSkill : '');
  }
  own = Q.own = window.WIW_OWN(Q); look = Q.look = window.WIW_LOOK(Q); memory = window.WIW_KEPT(Q); mode(); memory.draw(); const got = r => { if (!r.ok) throw Error(r.status); return r.json(); };
  Promise.all([fetch('assets/calc/skills.json').then(got), fetch('assets/calc/tree.json').then(got)]).then(([s, t]) => { skills = s; own.ready(t); picture.fresh(own.webOf('', '')); arrive(); }, () => { $('calc').classList.add('is-off'); state(location.protocol === 'file:' ? C.folder : C.failed); });
})();
