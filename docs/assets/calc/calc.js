/*
  calc.js: the calculator page. It asks the engine (worker.mjs) one question at a time and shows the answers.
  What you paste is only ever put on the page as text.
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
  const SLOTS = 5, FAR = 61, NEAR = 20; // tenths of a metre: where the site puts the boss for what is thrown or shot, in the full trees and in the steps on a skill's page
  let editing = null; // the line being changed, if any
  const RESIST = '+135% to all Elemental Resistances';

  // ---------- the engine, off the page ----------
  let worker, waiting = new Map(), next = 1, skills, at = null, busy = false, halt = false;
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
  function fail() { state(C.failed); $('c-in').hidden = $('c-bar').hidden = true; if (worker) worker.terminate(); worker = null; waiting.forEach(w => w[1](Error('stopped'))); waiting.clear(); }
  const send = m => new Promise((yes, no) => { m.id = next++; waiting.set(m.id, [yes, no]); worker.postMessage(m); });
  const ask = q => send({ ask: q });
  const state = t => { $('c-state').textContent = t; };

  // ---------- a build in the address: what was changed, packed small. It never leaves the browser unless you share it ----------
  const turnOver = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
  const folded = async t => { const z = await turnOver(new TextEncoder().encode(t), new CompressionStream('deflate')); return btoa(Array.from(z, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_'); };
  async function code(b) {
    if (b.mine) return ''; if (!b.touched) return b.level === 65 ? '' : b.level + '.'; const s = { t: b.tree, p: b.taken.map(t => [t.name, t.ids]), a: b.asc !== 'None' ? [b.asc].concat(b.ascs) : undefined, g: b.gems, i: {}, l: mods(b) }; Object.keys(b.items).forEach(k => { s.i[k] = b.items[k].raw; });
    return b.level + '.' + (await folded(JSON.stringify(s))).replace(/=+$/, '');
  }
  async function decode(text) {
    if (!text || text.length > 20000) return null;
    try {
      const z = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), s = JSON.parse(new TextDecoder().decode(await turnOver(z, new DecompressionStream('deflate'))));
      const str = (x, n) => typeof x === 'string' && x.length <= n, ids = l => Array.isArray(l) && l.length > 0 && l.length < 40 && l.every(i => /^\d{1,6}(:[123])?$/.test(String(i)));
      if (!C.trees[s.t] || !Array.isArray(s.g) || s.g.length > SLOTS || !s.g.every(g => str(g, 60)) || !Array.isArray(s.l) || s.l.length > 60 || !s.l.every(l => str(l, 160))) return null;
      if (!Array.isArray(s.p) || s.p.length > 60 || !s.p.every(p => Array.isArray(p) && str(p[0], 60) && ids(p[1])) || !s.i || !Object.keys(s.i).every(k => C.slots[k] && k !== 'Ring 3' && str(s.i[k], 6000))) return null;
      if (s.a !== undefined && (!Array.isArray(s.a) || s.a.length > 9 || !str(s.a[0], 30) || !s.a.slice(1).every(i => /^\d{1,6}(:\d)?$/.test(String(i))))) return null;
      const fam = s.g.filter(Boolean).map(family), all = s.p.flatMap(p => p[1]).map(i => String(i).split(':')[0]);
      return new Set(fam).size === fam.length && new Set(all).size === all.length ? s : null;
    } catch (e) { return null; }
  }
  const where = () => { const m = /^#?([a-z0-9-]*)(?:~(.*))?$/.exec(location.hash) || []; return { slug: m[1] || '', code: m[2] || (m[1] ? '65.' : '') }; }; // a link that names no level means 65
  let shown = '', going = ''; // going: the skill being worked out, until it stands
  async function address(b) { const c = await code(b); shown = b.mine ? '' : '#' + b.slug + (c ? '~' + c : ''); if (location.hash !== shown) history.replaceState(null, '', shown || location.pathname + location.search); }

  // ---------- one build ----------
  const family = n => n.replace(/ (I|II|III|IV|V)$/, '');
  const setOf = b => b.x.sets[b.tree].concat(...b.taken.map(t => t.ids));
  const mods = b => b.lines.map(l => l.text);
  const rateOf = (b, f) => b.mine ? { skip: C.mineTier } : b.asc !== 'None' ? { skip: C.tierAsc, bare: true } : RATE.rate(Object.assign({ kept: null, plans: [RATE.plan(b.x, f)] }, b.x.rate));

  // busy work: one at a time, with the controls off
  const controls = () => box.querySelectorAll('.calc-ctl button:not(.calc-stop), .calc-ctl select, .calc-ctl input, .calc-ctl textarea, #c-reset, #c-link, #c-pob');
  const lock = () => controls().forEach(c => { c.disabled = busy; });
  // where the keyboard was: the control itself, or the same one in the list after it is drawn again
  function place() {
    const f = doc.activeElement; if (!f || !box.contains(f) || f.id === 'c-skill') return () => {};
    const home = f.closest('[id]:not(button):not(select):not(input):not(textarea)'), n = home ? Array.from(home.querySelectorAll('button, select')).indexOf(f) : -1, id = f.id;
    return () => { if (doc.activeElement && doc.activeElement !== doc.body) return; const seen = l => Array.from(l || []).filter(x => x.offsetParent), list = seen(home && home.querySelectorAll('button, select')), panel = home && home.closest('.panel'), to = (id && seen([$(id)].filter(Boolean))[0]) || list[Math.min(n, list.length - 1)] || seen(panel && panel.querySelectorAll('[data-back]'))[0] || seen(panel && panel.querySelectorAll('button, select, input'))[0]; if (to) to.focus({ preventScroll: true }); };
  }
  let waitingFor = null; // a skill chosen while something was still running
  async function work(job) {
    if (busy) return; const back = place(); busy = true; halt = false; box.classList.add('is-busy'); lock();
    try { await job(); } catch (e) { if (worker) { state(C.broke); throw e; } } finally {
      busy = false; going = ''; box.classList.remove('is-busy'); lock(); back();
      if (waitingFor) { const w = waitingFor; waitingFor = null; choose(w.slug, w.code, w.note, w.carry); }
    }
  }
  const later = (slug, code, carry) => { if (!skills || !skills[slug]) return; if (busy) { waitingFor = { slug, code, carry }; halt = true; } else choose(slug, code, '', carry); };

  let home = null; // the full tree you had at level 65, while you look at a lower level. Starting again or changing skill lets go of it
  function choose(slug, packed, note, carry) {
    if (!skills || !skills[slug]) return; const lv = /^(41|52|65)\.(.*)$/.exec(packed || ''); if (lv) { $('c-level').value = lv[1]; packed = lv[2]; }
    $('c-skill').value = slug;
    boot(); if (!busy) going = slug;
    return work(async () => {
      const x = skills[slug], page = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), level = +$('c-level').value || 65, top = level === 65, L = x.job.levels[level];
      if (at) state(say(C.working, { name: x.name }));
      web = null; const hello = await send({ job: x.job, level });
      const b = { slug, x, level, tree: top ? 'hard' : 'steps', taken: [], gems: page.slice(0, SLOTS), items: {}, lines: (L.mods || []).concat(RESIST).map(text => ({ text })) };
      b.bare = {}; b.own = Object.assign({}, L.start, L.items); Object.keys(hello.worn || {}).forEach(k => { b.own[k] = 'Rarity: NORMAL\n' + hello.worn[k]; });
      await stand(b); b.fits = await ask({ cmd: 'supports' }); if (!Array.isArray(b.fits)) b.fits = [];
      b.first = mods(b); b.now = (await ask({ cmd: 'eval', sets: [setOf(b)] }))[0]; b.start = b.now; b.last = null; b.touched = false;
      b.web = await ask({ cmd: 'ascendancy' }); b.asc = 'None'; b.ascs = []; at = b; $('c-in').hidden = false; clear(); let bad = false;
      if (carry) {
        const steps = carry.home || carry.tree === 'steps' || carry.tree === 'none', first = b.lines.map(l => l.text), had = carry.first;
        const extra = carry.lines.slice(); had.forEach(t => { const i = extra.indexOf(t); if (i >= 0) extra.splice(i, 1); });
        const now = first.filter((t, i) => i >= had.length || carry.lines.indexOf(had[i]) >= 0).concat(extra); // our own lines are for the new level, yours stay
        Object.assign(b, { tree: steps ? carry.tree : b.tree, taken: steps ? carry.taken : [], gems: carry.gems, lines: now.map(text => ({ text })) }); if (carry.asc !== 'None') await ascend(b, carry.asc, carry.ascs);
        const put = {}; Object.keys(carry.items).forEach(k => { put[k] = carry.items[k].raw; });
        const r = await settle(b, Object.keys(put).length ? { items: put } : null); Object.keys(r.items || {}).forEach(k => { b.items[k] = carry.items[k]; }); b.last = null;
        note = (carry.home ? carry.lost ? C.carriedLost : C.carriedBack : level === 65 && steps && b.tree === 'steps' ? C.carriedSteps : steps ? C.carried : C.carriedTree) + (r.req > level ? ' ' + say(C.tooHigh, { n: r.req, lv: level }) : '');
      }
      if (packed) { const s = await decode(packed); bad = !s || !top && s.t !== 'none' && s.t !== 'steps'; if (!bad) {
        try {
          Object.assign(b, { tree: s.t, taken: s.p.map(p => ({ name: p[0], ids: p[1] })), gems: s.g.slice(), lines: s.l.map(text => ({ text })) }); if (s.a) { const r = await ascend(b, s.a[0], s.a.slice(1)); if (r.spent > ASC || b.ascs.length < s.a.length - 1) throw Error('points'); }
          const r = await settle(b, Object.keys(s.i).length ? { items: s.i } : null); Object.keys(r.items || {}).forEach(k => { b.items[k] = { name: r.items[k], raw: s.i[k] }; });
          if (b.taken.length) { await needWeb(); const n = b.taken.reduce((k, t) => k + t.ids.length, 0), own = new Set(b.x.sets[b.tree].map(plain)); bad = joined(b).length !== b.taken.length || b.taken.some(t => t.ids.some(i => own.has(plain(i)))) || n > 200; }
          bad = bad || !!r.bad; b.last = null; if (r.req > level) note = say(C.tooHigh, { n: r.req, lv: level });
        } catch (e) { bad = true; }
      } }
      if (bad) { waitingFor = { slug, code: top ? '' : level + '.', note: C.badLink }; return; } // never half a build: the skill from the start instead
      draw(); await address(b); state(say(C.ready, { name: x.name, n: level }) + (note ? ' ' + note : ''));
    });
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
  // the skills to choose from, and the build as the engine has it with this one counted
  function begin(b, o, now) {
    Object.assign(b, { o, taken: [], gems: o.gems.slice(0, SLOTS), items: {}, lines: [], own: {}, bare: {}, asc: o.asc || 'None', ascs: (b.ascs0 || []).slice(), start: now, now, last: null, touched: false, off: [] });
    b.x.sets.own = o.ids; Object.keys(o.items).forEach(k => { b.own[k] = o.items[k].raw; });
    const s = mainOf(o) || o.skills[0]; b.x.name = s.name; $('c-own-skill').value = pick(s); b.bare = {};
  }
  const pick = s => [s.g, s.k, s.p].filter(Boolean).join('.'), mainOf = o => o.skills.find(k => k.g === o.main && k.k === (o.part || 1) && (!k.p || k.p === o.hit)); // one skill can hold several hits, and each is counted on its own
  const list = l => (Array.isArray(l) ? l : []);
  const mind = o => Object.assign(o, { skills: list(o.skills), gems: list(o.gems), ids: list(o.ids), items: Array.isArray(o.items) ? {} : o.items || {} });
  function load() {
    const text = $('c-code').value; if (busy) return; if (!text.trim()) return state(C.mineEmpty);
    return work(async () => {
      const r = await unfold(text); if (r.bad) return state(r.bad);
      boot();
      state(C.mineReading); let hello;
      try { hello = await send({ job: { xml: r.xml }, level: '00' }); } catch (e) {
        if (!worker) return; const old = /OLDTREE/.test(e.message); if (!old) { at = null; $('c-skill').value = ''; $('c-in').hidden = $('c-bar').hidden = true; worker.terminate(); worker = null; } return state(old ? C.mineOld : C.mineBad); // an old tree is found before anything is loaded, so what was open stays
      }
      const o = mind(hello.own); if (!o.skills.length) { at = null; $('c-in').hidden = $('c-bar').hidden = true; return state(C.mineNone); }
      web = null; const u = $('c-own-skill'); u.textContent = ''; o.skills.forEach(s => u.appendChild(new Option(s.name + (s.label && s.label !== s.name ? ': ' + s.label : ''), pick(s))));
      const b = { mine: true, slug: '', tree: 'own', level: o.level, x: { name: '', sets: {}, rate: { kind: 'hit' }, time: 1, speed: 1 } };
      const its = await ask({ cmd: 'mineasc' }); b.ascs0 = list(its.on); b.fixed = !!its.fixed; // its own ascendancy passives, each free to change if they could be told apart
      $('c-skill').value = ''; begin(b, o, (await ask({ cmd: 'eval', sets: [[]] }))[0]);
      if (!(b.now.d > 0) || !mainOf(o)) { // the code was saved with an aura or the like chosen: start from the skill that does the most
        let best = null; for (const s of o.skills.slice(0, 30)) { const m = await ask({ cmd: 'main', g: s.g, k: s.k, p: s.p }).catch(() => null); if (m && m.now.d > (best ? best.d : 0)) best = { d: m.now.d, s }; }
        const top = best ? best.s : o.skills[0], m = await ask({ cmd: 'main', g: top.g, k: top.k, p: top.p }), now = m.now; begin(b, mind(m), now);
      }
      b.fits = list(await ask({ cmd: 'supports' })); b.web = await ask({ cmd: 'ascendancy' }); at = b; $('c-in').hidden = false; clear(); $('c-code').value = ''; $('c-mine').open = false; $('c-mine').querySelector('summary').focus({ preventScroll: true }); draw(); await address(b); state(own(b));
    });
  }
  const own = b => say(C.mineReady, { asc: b.o.asc && b.o.asc !== 'None' ? b.o.asc : b.o.class, n: b.level }) + (b.now.d > 0 ? '' : ' ' + C.mineZero);
  const ready = b => (b.mine ? own(b) : say(C.ready, { name: b.x.name, n: b.level }));
  // another skill of the same character: what you changed for the first one is taken off
  const count = v => work(async () => {
    const b = at, [g, k, p] = v.split('.').map(Number); b.bare = {}; if (b.ascs.join() !== b.ascs0.join()) await ascend(b, b.asc, b.ascs0); await ask({ cmd: 'change', supports: b.o.gems, mods: [], items: pieces(Object.assign({}, b, { items: {} })), set: [] });
    const m = await ask({ cmd: 'main', g, k, p }); begin(b, mind(m), m.now); b.fits = list(await ask({ cmd: 'supports' })); web = null; clear(); shut(); draw(); state(own(b));
  });

  // the lists of finds are for the build as it was: any change puts them away
  function shut(but) { $('c-line-say').hidden = true; ['c-found', 'c-tree-found', 'c-asc-found', 'c-gem-found', 'c-most-found'].forEach(i => { if (i !== but) $(i).hidden = true; }); }
  function clear() { ['c-found', 'c-tree-found', 'c-asc-found', 'c-gem-found', 'c-most-found', 'c-item-say', 'c-line-say'].forEach(i => { $(i).hidden = true; $(i).textContent = ''; }); $('c-item').value = ''; $('c-line').value = ''; }

  // the boss stands where the site puts it for this tree
  const metres = b => (b.x.far ? (b.tree === 'hard' || b.tree === 'tough' ? FAR : NEAR) : 0);
  async function stand(b) { const n = metres(b); if (n && n !== b.dist) { await ask({ cmd: 'distance', tenths: n }); b.dist = n; } }

  // asks for the whole build as it now stands. extra: an item to put on
  async function settle(b, extra) {
    await stand(b); const was = b.now, r = await ask(Object.assign({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), set: setOf(b) }, extra));
    if (r.now.err) throw Error(r.now.err);
    const gone = cleared(b, r); $('c-item-say').hidden = !gone.length; if (gone.length) { $('c-item-say').textContent = say(C.cleared, { name: gone[0] }); $('c-item-say').className = 'calc-say'; }
    b.now = r.now; b.last = was; b.touched = true; b.off = r.gems || []; draw(); await address(b); return r;
  }
  // every piece as it was before: your own where you have one on, ours elsewhere
  const pieces = b => { const all = {}; Object.keys(C.slots).forEach(s => { all[s] = b.items[s] ? b.items[s].raw : (b.bare[s] ? '' : b.own[s]) || ''; }); return all; };
  // a two-handed weapon takes the off hand's piece off
  const cleared = (b, r) => list(r.cleared).map(s => { const x = b.items[s] || (b.mine && b.o.items[s]); delete b.items[s]; b.bare[s] = true; return x && x.name; }).filter(Boolean);
  // a change that can't be worked out is taken back
  const change = (make, extra) => work(async () => {
    const b = at, kept = { tree: b.tree, taken: b.taken.slice(), gems: b.gems.slice(), lines: b.lines.slice(), items: Object.assign({}, b.items), asc: b.asc, ascs: b.ascs, bare: Object.assign({}, b.bare) };
    shut();
    try { const more = await make(b); await settle(b, extra); state(ready(b) + (more ? ' ' + more : '')); } catch (e) { const moved = b.asc !== kept.asc || b.ascs !== kept.ascs; Object.assign(b, kept); if (moved) await ascend(b, b.asc, b.ascs); await stand(b); await ask({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), items: pieces(b), set: setOf(b) }); draw(); state(C.broke); }
  });

  // ---------- what it comes to ----------
  const alive = f => RATE.plan(at.x, f).alive;
  function percent(a, b) { const p = (b / a - 1) * 100; if (!isFinite(p) || Math.abs(p) < 0.05) return C.same; return (p > 0 ? '+' : '\u2212') + (Math.abs(p) < 10 ? Math.abs(p).toFixed(1) : num(Math.abs(p))) + '%'; }
  const way = (a, b) => (b > a * 1.0005 ? 'is-gain' : b < a * 0.9995 ? 'is-cost' : '');
  function draw() {
    $('c-link-say').textContent = ''; $('c-pob-code').hidden = true;
    const b = at, now = rateOf(b, b.now), first = rateOf(b, b.start), p = RATE.plan(b.x, b.now), q = RATE.plan(b.x, b.start);
    const tier = $('c-tier'), pic = $('c-star'); tier.textContent = ''; pic.textContent = '';
    if (b.level !== 65 && !b.mine) pic.appendChild(el('p', 'panel-line', C.tierAt));
    else if (now.skip) pic.appendChild(el('p', 'panel-line', b.mine ? now.skip : now.bare ? now.skip : say(C.noTier, { why: now.skip })));
    else {
      const t = el('span', 'tier'); t.appendChild(el('b', null, now.tier)); tier.appendChild(t);
      if (now.floor) t.appendChild(el('span', null, 'at least'));
      pic.appendChild(doc.importNode(new DOMParser().parseFromString(star(b.x.name, now, { size: 280, names: true, white: b.touched ? first : null }), 'text/html').body.firstChild, true));
    }
    const R = C.rows, near = p.dry !== null && q.dry !== null && p.dry < 100 && num(p.dry) === num(q.dry) && Math.abs(p.dry - q.dry) >= 0.05, dry = v => (v.dry === null || v.dry > 600 ? C.noEnd : say(C.seconds, { n: near ? v.dry.toFixed(1) : num(v.dry) })), body = $('c-table'); body.textContent = '';
    const row = (name, a, c, sa, sc, still) => { const r = el('tr'); const th = el('th', null, name); th.scope = 'row'; r.appendChild(th); r.appendChild(el('td', null, sa || num(a))); r.appendChild(el('td', 'calc-now', sc || num(c)));
      r.appendChild(el('td', 'calc-ch ' + way(a, c), still || Math.abs(c / a - 1) < 0.0005 || !a ? '' : percent(a, c))); body.appendChild(r); };
    row(R.d, b.start.d, b.now.d); if (b.x.rate.kind !== 'army' && !b.now.minion && b.now.hit > 0 && Math.min(b.now.hit, b.start.hit || 100) < 99.5) row(R.hit, b.start.hit || 0, b.now.hit, b.start.hit ? num(b.start.hit) + '%' : '–', num(b.now.hit) + '%'); row(R.alive, q.alive, p.alive); row(R.phys, q.phys, p.phys); row(R.elem, q.elem, p.elem); row(R.life, b.start.life, b.now.life);
    if (b.start.es || b.now.es) row(R.es, b.start.es, b.now.es);
    if (b.x.rate.kind !== 'army') row(R.dry, q.dry === null ? 601 : Math.min(q.dry, 601), p.dry === null ? 601 : Math.min(p.dry, 601), dry(q), dry(p), [p, q].some(v => v.dry === null || v.dry > 600)); // no share of a time that never ends

    const l = $('c-last'); $('c-dashed').hidden = !b.touched || b.level !== 65 || !!now.skip; l.hidden = !b.last; if (b.last) l.textContent = say(C.last, { d: percent(b.last.d, b.now.d), a: percent(alive(b.last), alive(b.now)) });
    const need = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].filter(k => b.now[k[1]] > b.now[k[0]]).map(k => `${num(b.now[k[1]] - b.now[k[0]])} ${C.attributes[k[0]]}`);
    $('c-lack').hidden = !need.length; const worse = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].some(k => Math.max(0, b.now[k[1]] - b.now[k[0]]) > Math.max(0, b.start[k[1]] - b.start[k[0]]) + 0.5); $('c-lack').textContent = need.length ? say(worse ? C.lack : C.lackFirst, { list: need.join(', ') }) : ''; $('c-lack').classList.toggle('is-cost', worse);
    $('c-reset').hidden = !b.touched;
    $('c-basis').textContent = b.mine ? [b.now.minion ? C.mineMinion : C.mineDamage, b.now.boost && say(C.mineBoost, { n: percent(1, b.now.boost) })].filter(Boolean).join(' ') : b.level !== 65 || now.skip || now.tier === first.tier ? '' : say(C.moved, { a: first.tier, b: now.tier }); if (!b.mine && !$('c-basis').textContent) $('c-basis').textContent = C.basis;
    const bar = $('c-bar'); bar.hidden = false; bar.textContent = '';
    if (!now.skip && b.level === 65) bar.appendChild(el('b', null, now.tier)); bar.appendChild(el('span', null, `${R.d} ${num(b.now.d)}`)); if (b.touched) bar.appendChild(el('span', way(b.start.d, b.now.d), percent(b.start.d, b.now.d))); if (b.touched && percent(q.alive, p.alive) !== C.same) { bar.appendChild(el('span', null, C.barAlive)); bar.appendChild(el('span', way(q.alive, p.alive), percent(q.alive, p.alive))); }
    $('c-own').hidden = !b.mine; $('c-level').disabled = $('c-level').hidden = $('c-level').previousElementSibling.hidden = !!b.mine; $('c-link').hidden = !!b.mine; $('c-gear-line').textContent = b.mine ? C.mineGear : C.gearLine; $('c-lines-line').textContent = b.mine ? C.mineLines : C.linesLine;
    drawTree(); drawAsc(); drawGems(); drawGear(); drawLines(); lock();
  }
  function drawTree() {
    const g = $('c-trees'); g.textContent = '';
    if (!at.mine) Object.keys(C.trees).filter(k => at.level === 65 || k === 'none' || k === 'steps').forEach(k => { const x = button(C.trees[k], () => { if (at.tree !== k) change(b => { b.tree = k; b.taken = []; }); }, 'btn'); x.setAttribute('aria-pressed', at.tree === k ? 'true' : 'false'); g.appendChild(x); });
    g.hidden = !!at.mine; const n = setOf(at).length, over = n - POINTS; $('c-points').textContent = at.mine ? say(C.minePoints, { n, a: at.o.ascs || 0 }) : say(at.level !== 65 && n < at.level - 1 ? C.pointsMore : at.level !== 65 ? C.pointsOnly : over > 0 ? C.pointsOver : C.points, { n, all: POINTS, over, lv: at.level, have: at.level - 1 }) + (at.tree === 'steps' && at.x.picks ? ' ' + say(C.picks, { n: at.x.picks }) : '') + (metres(at) ? ' ' + say(C.distance, { n: (metres(at) / 10).toString() }) : '');
    const u = $('c-taken'); u.textContent = '';
    at.taken.forEach((t, i) => { const li = el('li'); li.appendChild(el('span', null, t.name)); li.appendChild(el('span', 'calc-where', say(t.ids.length === 1 ? C.point : C.cost, { n: t.ids.length })));
      li.appendChild(button(C.off, () => change(async b => { await needWeb(); b.taken.splice(i, 1); const left = b.taken; b.taken = joined(b); const gone = left.filter(t => b.taken.indexOf(t) < 0).map(t => t.name); return gone.length ? say(C.hung, { list: gone.join(', ') }) : ''; }))); u.appendChild(li); });
  }

  // ---------- which passive next ----------
  const POINTS = 88, plain = id => Number(String(id).split(':')[0]); // what a level 65 character has to spend
  let web = null; // every passive this class can reach, by number
  // the ways out from what is taken: how many points each passive is away, and from where
  function ways(ids) {
    const far = new Map(), from = new Map(); let ring = [];
    const begin = id => { if (web.has(id) && !far.has(id)) { far.set(id, 0); ring.push(id); } };
    web.forEach(n => { if (n.start) begin(n.id); }); ids.map(plain).forEach(begin);
    while (ring.length) { const out = []; ring.forEach(a => web.get(a).l.forEach(k => { const n = web.get(k); if (!n || n.asc || n.lock || n.t === 'ClassStart' || far.has(k)) return; far.set(k, far.get(a) + 1); from.set(k, a); out.push(k); })); ring = out; }
    return { far, from };
  }
  const needWeb = async () => { if (!web) web = new Map((await ask({ cmd: 'tree' })).nodes.map(n => [n.id, n])); };
  // what was added stays only while a path still leads to it
  function joined(b) {
    const keep = []; let left = b.taken.slice(), more = true;
    const has = new Set(b.x.sets[b.tree].map(plain)); web.forEach(n => { if (n.start) has.add(n.id); });
    while (more) { more = false; left = left.filter(t => { if (!web.get(plain(t.ids[0])).l.some(k => has.has(k))) return true; t.ids.forEach(i => has.add(plain(i))); keep.push(t); more = true; return false; }); }
    return b.taken.filter(t => keep.indexOf(t) >= 0);
  }
  async function tryPassives(b, tell) {
      const set = setOf(b); tell(C.nodesFirst); await needWeb();
      const w = ways(set), ends = []; web.forEach(n => { if ((n.t === 'Notable' || n.t === 'Keystone') && w.far.get(n.id) > 0) ends.push(n); });
      ends.sort((x, y) => w.far.get(x.id) - w.far.get(y.id)); const near = ends.filter((n, i) => w.far.get(n.id) <= 6 || i < 20);
      const turn = (set.map(i => String(i).split(':')[1]).filter(Boolean)[0]) || (b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1), got = [];
      const path = id => { const p = []; for (let k = id; w.far.get(k) > 0; k = w.from.get(k)) p.unshift(web.get(k).attr ? k + ':' + turn : k); return p; };
      for (let i = 0; i < near.length && !halt; i += 20) { // twenty at a time, so that Stop is heard
        tell(say(C.nodes, { n: i + 1, all: near.length })); const some = near.slice(i, i + 20).map(n => ({ n, ids: path(n.id) }));
        const r = await ask({ cmd: 'eval', sets: some.map(s => set.concat(s.ids)).concat(some.map(s => set.concat(s.ids.slice(0, -1)))) }); // with the passive, and with the way there alone
        some.forEach((s, k) => { const w = r[k + some.length]; if (!r[k].err && !w.err) got.push(Object.assign(s, { f: r[k], d: r[k].d / b.now.d, a: alive(r[k]) / alive(b.now), way: { d: w.d / b.now.d, a: alive(w) / alive(b.now) } })); });
      }
      return { got, all: near.length };
  }
  const TAKE = { passive: x => () => change(z => { z.taken.push({ name: x.n.n, ids: x.ids }); }), gem: (i, name) => () => change(z => { z.gems[i] = name; }) };
  function nextPassive() {
    return work(async () => {
      const b = at, box2 = $('c-tree-found'), tell = progress(box2), set = setOf(b); shut('c-tree-found'); const { got, all } = await tryPassives(b, tell);
      box2.textContent = ''; if (halt) box2.appendChild(el('p', 'calc-say', say(C.stopped, { n: got.length, all })));
      if (!b.mine && b.level === 65 && set.length >= POINTS) box2.appendChild(el('p', 'calc-say', say(C.pointsGone, { all: POINTS })));
      [['d', C.forDamage], ['a', C.forAlive]].forEach(([k, head]) => {
        const each = x => (x[k] - 1) / x.ids.length, top = got.filter(x => x[k] > 1.005 && x[k] > x.way[k] * 1.002).sort((x, y) => each(y) - each(x)).slice(0, 5); box2.appendChild(el('h3', null, head));
        if (!top.length) return halt || box2.appendChild(el('p', 'calc-say', C.noNodes));
        const ol = el('ol', 'calc-list');
        top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('b', null, x.n.n)); t.appendChild(el('span', 'calc-tag', say(x.ids.length === 1 ? C.point : C.cost, { n: x.ids.length }))); if ((x.n.sd || []).some(l => ASKS.test(l))) t.appendChild(el('span', 'calc-tag', C.asks));
          (x.n.sd || []).forEach(l => t.appendChild(el('p', 'calc-words', l))); if (x.way[k] > 1.0005) t.appendChild(el('p', 'calc-say', say(C.way, { a: percent(1, x.way[k]) })));
          li.appendChild(t); li.appendChild(el('span', 'calc-ch is-gain', percent(1, x[k]))); li.appendChild(button(C.take, TAKE.passive(x))); ol.appendChild(li); });
        box2.appendChild(ol);
      });
      box2.appendChild(el('p', 'calc-say', C.nodesNote));
    });
  }

  // ---------- the ascendancy ----------
  const ASC = 8; // points a character can earn
  // takes these passives for good, with the way to each. The engine drops one that another shuts out
  async function ascend(b, name, ids) {
    const r = await ask({ cmd: 'ascend', name, take: ids }); if (r.error || r.now && r.now.err) throw Error(r.error || r.now.err);
    b.asc = name; b.ascs = list(r.on); b.web = await ask({ cmd: 'ascendancy' }); b.web.spent = r.spent; return r;
  }
  const ascOf = (b, t) => { const [id, c] = String(t).split(':'), n = list(b.web.nodes).find(x => String(x.id) === id); return c && n.o ? { name: n.o[c - 1].n || n.n, sd: n.o[c - 1].sd || n.sd, of: n.n } : { name: n.n, sd: n.sd, of: n.n }; };
  function drawAsc() {
    const b = at, u = $('c-asc-name'), on = $('c-asc-on'); u.textContent = ''; u.appendChild(new Option(C.ascNone, 'None')); list(b.web.names).forEach(n => u.appendChild(new Option(n, n))); u.value = b.asc;
    u.closest('div').hidden = !!b.mine; $('c-asc').hidden = !!b.mine && b.asc === 'None'; const none = b.asc === 'None'; $('c-asc-points').hidden = none; $('c-asc-which').closest('div').hidden = none;
    $('c-asc-points').textContent = say(b.mine ? b.asc + '. ' + C.ascPointsOwn : C.ascPoints, { n: b.web.spent, all: ASC }); on.textContent = '';
    b.ascs.forEach(t => { const x = ascOf(b, t), li = el('li'), d = el('div'); d.appendChild(el('span', null, x.name)); if (C.ascKept[x.of] && (b.ascs0 || []).indexOf(t) < 0) d.appendChild(el('p', 'calc-say', C.ascKept[x.of])); li.appendChild(d); li.appendChild(button(C.off, () => change(async z => { const id = String(t).split(':')[0], of = i => String(i).split(':')[0]; await ascend(z, z.asc, z.ascs.filter(k => k !== t));
      if (!list(z.web.nodes).some(n => String(n.id) === id && n.on)) return ''; if (!z.ascs.some(i => of(i) === id)) z.ascs = z.ascs.concat(t); return say(C.ascStays, { name: x.name }); }) /* the way to another one: it can't come off alone */)); on.appendChild(li); });
  }
  async function tryAsc(b, tell) {
      const got = [], dull = [];
      const have = b.ascs.map(t => String(t).split(':')[0]), all = []; list(b.web.nodes).filter(n => !n.on && have.indexOf(String(n.id)) < 0).forEach(n => { if (n.o) n.o.forEach((o, i) => all.push(n.id + ':' + (i + 1))); else all.push(String(n.id)); });
      let k = 0; for (; k < all.length && !halt; k++) {
        const x = ascOf(b, all[k]); tell(say(C.ascTry, { name: x.name })); const r = await ask({ cmd: 'ascend', take: b.ascs.concat(all[k]), way: true, set: setOf(b) }).catch(() => null);
        if (!r || r.error || r.now.err || r.spent > ASC) continue; const y = Object.assign(x, { t: all[k], n: r.spent - b.web.spent, f: r.now, d: r.now.d / b.now.d, a: alive(r.now) / alive(b.now), way: r.way && !r.way.err ? { d: r.way.d / b.now.d, a: alive(r.way) / alive(b.now) } : { d: 1, a: 1 } });
        got.push(y); if (Math.abs(y.d / y.way.d - 1) < 0.0005 && Math.abs(y.a / y.way.a - 1) < 0.0005) dull.push(y.name);
      }
      const back = await ask({ cmd: 'ascend', take: b.ascs, set: setOf(b) }); b.now = back.now; return { got, dull, n: k, all: all.length };
  }
  TAKE.asc = x => () => change(async z => { const was = z.ascs, r = await ascend(z, z.asc, was.concat(x.t)), gone = was.filter(i => list(r.on).indexOf(i) < 0).map(i => ascOf(z, i).name); return gone.length ? say(C.ascOff, { list: gone.join(', ') }) : ''; });
  function whichAsc() {
    return work(async () => {
      const b = at, box2 = $('c-asc-found'), tell = progress(box2); shut('c-asc-found');
      if (b.web.spent >= ASC) { box2.textContent = ''; return box2.appendChild(el('p', 'calc-say', say(b.fixed ? C.ascFixed : C.ascFull, { all: ASC }))); }
      const { got, dull, n, all } = await tryAsc(b, tell);
      box2.textContent = ''; if (halt) box2.appendChild(el('p', 'calc-say', say(C.stopped, { n, all })));
      [['d', C.forDamage], ['a', C.forAlive]].forEach(([q, head]) => {
        const top = got.filter(x => x[q] > 1.005 && x[q] > x.way[q] * 1.002).sort((x, y) => y[q] - x[q]).slice(0, 6); box2.appendChild(el('h3', null, head)); if (!top.length) return halt || box2.appendChild(el('p', 'calc-say', C.ascNoNodes));
        const ol = el('ol', 'calc-list'); top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('b', null, x.name)); t.appendChild(el('span', 'calc-tag', say(x.n === 1 ? C.point : C.cost, { n: x.n }))); if (x.sd.some(l => /^Grants Skill/.test(l))) t.appendChild(el('span', 'calc-tag', C.ascSkill)); else if (x.sd.some(l => ASKS.test(l))) t.appendChild(el('span', 'calc-tag', C.asks));
          x.sd.forEach(l => t.appendChild(el('p', 'calc-words', l))); if (x.way[q] > 1.0005) t.appendChild(el('p', 'calc-say', say(C.way, { a: percent(1, x.way[q]) }))); if (C.ascKept[x.of]) t.appendChild(el('p', 'calc-say', C.ascKept[x.of])); li.appendChild(t); li.appendChild(el('span', 'calc-ch is-gain', percent(1, x[q])));
          li.appendChild(button(C.take, TAKE.asc(x))); ol.appendChild(li); }); box2.appendChild(ol);
      });
      if (dull.length) box2.appendChild(el('p', 'calc-say', say(C.ascDull, { list: Array.from(new Set(dull)).join(', ') }))); box2.appendChild(el('p', 'calc-say', C.ascNote));
    });
  }

  // ---------- support gems ----------
  function drawGems() {
    const g = $('c-slots'), b = at; g.textContent = '';
    for (let i = 0; i < SLOTS; i++) {
      const line = el('div', 'calc-gem'), id = 'c-gem-' + i, l = el('label', null, say(C.socket, { n: i + 1 })), s = el('select'); l.htmlFor = id; s.id = id;
      const others = b.gems.filter((x, k) => x && k !== i).map(family), mine = b.gems[i] || '';
      s.appendChild(new Option(C.empty, ''));
      const names = b.fits.map(x => x[0]); if (mine && names.indexOf(mine) < 0) names.unshift(mine);
      names.forEach(n => { if (others.indexOf(family(n)) < 0) s.appendChild(new Option(n, n)); });
      s.value = mine; s.addEventListener('change', () => change(z => { z.gems[i] = s.value; }));
      line.appendChild(l); line.appendChild(s); line.appendChild(button(C.tryAll, () => tryAll(i)));
      if (mine && (b.off || []).indexOf(mine) >= 0) line.appendChild(el('p', 'calc-say is-cost', say(C.gemOff, { name: mine })));
      g.appendChild(line);
    }
  }
  function progress(into) {
    into.hidden = false; into.textContent = ''; const p = el('p', 'calc-say'); into.appendChild(p); into.appendChild(button(C.stop, () => { halt = true; })).classList.add('calc-stop'); return t => { p.textContent = t; };
  }
  // wording that means the gem asks for something first: our sums take it as done
  const ASKS = /can only be used|requirement|long Cooldown|every few seconds|sufficient distance|if you |while you |you have moved|when you |periodically|chance to|spend|consum|within \d/i;
  const easy = x => !ASKS.test(x.gem[1]) && !x.gem[2]; // a gem that simply works: nothing to do first, and no rare drop
  async function tryGems(b, i, tell, only) {
      const early = !b.mine && b.level < 65, taken = b.gems.filter((x, k) => x && k !== i).map(family), list = b.fits.filter(x => taken.indexOf(family(x[0])) < 0 && x[0] !== b.gems[i] && !(early && x[2]) && (!only || easy({ gem: x }))), got = []; let k = 0;
      for (; k < list.length && !halt; k++) {
        tell(say(C.trying, { n: k + 1, all: list.length }));
        const gems = b.gems.slice(); gems[i] = list[k][0];
        const r = await ask({ cmd: 'change', supports: gems.filter(Boolean), set: setOf(b) }).catch(() => null);
        if (r && !r.now.err && !(r.gems || []).length) got.push({ gem: list[k], f: r.now, d: r.now.d, a: alive(r.now) });
      }
      await ask({ cmd: 'change', supports: b.gems.filter(Boolean), set: setOf(b) });
      return { got, n: k, all: list.length };
  }
  function tryAll(i) {
    return work(async () => {
      const b = at, early = !b.mine && b.level < 65, box2 = $('c-gem-found'), tell = progress(box2); shut('c-gem-found'); const { got, n, all } = await tryGems(b, i, tell);
      const better = got.filter(x => x.d > b.now.d * 1.005).sort((x, y) => y.d - x.d), first = better.filter(easy).slice(0, 6); // the gems that simply work come first
      const top = first.concat(better.filter(x => !easy(x)).slice(0, 4));
      box2.textContent = ''; box2.appendChild(el('h3', null, say(C.gemTop, { n: i + 1 })));
      if (halt) box2.appendChild(el('p', 'calc-say', say(C.stopped, { n, all })));
      if (!top.length) return halt || box2.appendChild(el('p', 'calc-say', C.gemNone));
      const ol = el('ol', 'calc-list');
      top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('b', null, x.gem[0])); if (x.gem[2]) t.appendChild(el('span', 'calc-tag', C.lineage)); if (ASKS.test(x.gem[1])) t.appendChild(el('span', 'calc-tag', C.asks)); t.appendChild(el('p', 'calc-words', x.gem[1] || ''));
        li.appendChild(t); li.appendChild(el('span', 'calc-ch ' + way(b.now.d, x.d), percent(b.now.d, x.d))); li.appendChild(button(C.use, TAKE.gem(i, x.gem[0]))); ol.appendChild(li); });
      box2.appendChild(ol); box2.appendChild(el('p', 'calc-say', early ? C.gemEarly : C.gemWarn));
    });
  }

  // ---------- gear ----------
  const slotName = s => C.slots[s] || s.toLowerCase();
  function drawGear() {
    const u = $('c-worn'), b = at, mine = Object.keys(b.items); u.textContent = '';
    if (b.mine) Object.keys(b.o.items).filter(s => C.slots[s] && !b.items[s] && !b.bare[s]).sort().forEach(s => { const li = el('li'); li.appendChild(el('span', null, b.o.items[s].name)); li.appendChild(el('span', 'calc-where', slotName(s))); u.appendChild(li); });
    if (!mine.length && !b.mine) return u.appendChild(el('li', 'calc-none', C.noItems));
    mine.forEach(s => { const li = el('li'); const t = el('span', null, b.items[s].name); li.appendChild(t); li.appendChild(el('span', 'calc-where', slotName(s))); li.appendChild(button(C.off, () => { const put = {}; put[s] = b.own[s] || ''; const both = s === 'Weapon 1' && b.bare['Weapon 2'] && b.own['Weapon 2']; if (both) put['Weapon 2'] = both; change(z => { delete z.items[s]; if (both) z.bare = {}; }, { items: put }); })); u.appendChild(li); });
  }
  function putOn() {
    const raw = $('c-item').value.trim(), out = $('c-item-say'); if (!raw || !at || busy) return;
    const note = (t, bad) => { out.hidden = false; out.textContent = t; out.className = 'calc-say' + (bad ? ' is-cost' : ''); };
    return work(async () => {
      const b = at; let r; if (/^unidentified\s*$/im.test(raw)) return note(C.unknown, true);
      const undo = () => ask({ cmd: 'change', items: pieces(b), set: setOf(b) });
      try { r = await ask({ cmd: 'change', items: { any: raw }, set: setOf(b) }); } catch (e) { await undo(); return note(C.unread, true); }
      const slot = Object.keys(r.items || {})[0];
      if (r.bad || !slot) return note({ slot: C.noSlot, hands: C.hands, kind: C.noKind }[r.bad] || C.unread, true);
      if (r.now.err || b.now.d > 0 && !(r.now.d > 0)) { await undo(); return note(say(C.noUse, { skill: b.x.name }), true); }
      b.last = b.now; b.now = r.now; b.touched = true; const was = b.items[slot], gone = cleared(b, r); delete b.bare[slot]; b.items[slot] = { name: r.items[slot], raw }; $('c-item').value = ''; shut();
      note([say(C.putOn, { name: r.items[slot], slot: slotName(slot) }), was && say(C.instead, was), gone.length && say(C.cleared, { name: gone[0] }), r.req > b.level && say(C.tooHigh, { n: r.req, lv: b.level })].filter(Boolean).join(' ')); state(ready(b)); draw(); await address(b);
    });
  }

  // ---------- other lines ----------
  function drawLines() {
    const u = $('c-added'), b = at; u.textContent = '';
    b.lines.forEach((l, i) => { const li = el('li'); li.appendChild(el('span', null, l.text)); li.appendChild(button(C.edit, () => { editing = l; $('c-line').value = l.text; $('c-add').textContent = C.saveLine; $('c-line').focus(); })); li.appendChild(button(C.off, () => change(z => { z.lines.splice(i, 1); }))); u.appendChild(li); });
    if (b.lines.indexOf(editing) < 0) { editing = null; $('c-add').textContent = C.add; }
  }
  function addLine() {
    const text = $('c-line').value.trim(), out = $('c-line-say'); if (!text || !at || busy) return;
    return work(async () => {
      const b = at, spot = editing ? b.lines.indexOf(editing) : b.lines.length, lines = b.lines.slice(); lines[spot] = { text };
      const r = await ask({ cmd: 'change', mods: lines.map(l => l.text), set: setOf(b) }), ok = r.lines[spot];
      out.hidden = ok; out.textContent = ok ? '' : C.lineBad; out.className = 'calc-say is-cost'; if (!ok) return ask({ cmd: 'change', mods: mods(b), set: setOf(b) });
      b.lines = lines; b.last = b.now; b.now = r.now; b.touched = true; $('c-line').value = ''; shut(); state(ready(b)); draw(); await address(b);
    });
  }

  // ---------- what helps most ----------
  // one press tries everything the page can try, and names the best of each kind, side by side
  function helpMost() {
    return work(async () => {
      const b = at, box2 = $('c-most-found'), tell = progress(box2), rows = []; shut('c-most-found');
      const add = (x, k, name, tag, words, go) => { if (x) rows.push({ k, use: !!x.gem, v: x[k], name, tag, words, go, way: x.way ? x.way[k] : 1, f: x.f, d: x.d, a: x.a, asks: x.asks, kept: C.ascKept[x.of] }); };
      const best = (got, k, by) => got.filter(x => x[k] > 1.005 && !(x.way && x[k] <= x.way[k] * 1.002)).sort((x, y) => (by ? by(y, k) - by(x, k) : y[k] - x[k]))[0];
      const full = !b.mine && b.level === 65 && setOf(b).length >= POINTS;
      if (!full) { const { got } = await tryPassives(b, tell); ['d', 'a'].forEach(k => { const x = best(got, k, (y, q) => (y[q] - 1) / y.ids.length); if (x) { x.asks = (x.n.sd || []).some(l => ASKS.test(l)); add(x, k, x.n.n, say(x.ids.length === 1 ? C.point : C.cost, { n: x.ids.length }), x.n.sd, TAKE.passive(x)); } }); }
      if (!halt && b.asc !== 'None' && b.web.spent < ASC) { const { got } = await tryAsc(b, tell); ['d', 'a'].forEach(k => { const x = best(got, k); if (x) { x.asks = x.sd.some(l => ASKS.test(l)); add(x, k, x.name, say(x.n === 1 ? C.mostAsc1 : C.mostAsc, { n: x.n }), x.sd, TAKE.asc(x)); } }); }
      if (!halt) { const { got } = await tryLines(b, tell); ['d', 'a'].forEach(k => { const x = best(got, k); if (x) add(x, k, x.text, say(C.on, { slot: either(got.filter(y => y.text === x.text && Math.round(y[k] * 500) === Math.round(x[k] * 500)).map(y => wornOn(b, y.slot))) }), null, null); }); }
      if (!halt) { // the gem that does least is the one to replace, and an empty socket does nothing
        let at2 = -1, least = Infinity; tell(C.mostGems);
        for (let i = 0; i < SLOTS && !halt; i++) { let d = 1; if (b.gems[i]) { const r = await ask({ cmd: 'change', supports: b.gems.filter((x, k) => x && k !== i), set: setOf(b) }).catch(() => null); if (!r || r.now.err) continue; d = b.now.d / r.now.d; } if (d < least) { least = d; at2 = i; } }
        await ask({ cmd: 'change', supports: b.gems.filter(Boolean), set: setOf(b) });
        if (at2 >= 0 && !halt) { const { got } = await tryGems(b, at2, tell, true), rel = got.map(x => ({ gem: x.gem, f: x.f, d: x.d / b.now.d, a: x.a / alive(b.now) })), x = best(rel, 'd'); if (x) add(x, 'd', x.gem[0], b.gems[at2] ? say(C.mostSwap, { name: b.gems[at2] }) : say(C.mostEmpty, { n: at2 + 1 }), [x.gem[1] || ''], TAKE.gem(at2, x.gem[0])); }
      }
      box2.textContent = ''; if (halt) box2.appendChild(el('p', 'calc-say', C.mostStopped));
      const life = x => RATE.plan(b.x, x), was = life(b.now), price = r => { const other = r.k === 'd' ? r.a : r.d, p = life(r.f); return [r.way > 1.0005 && say(C.way, { a: percent(1, r.way) }), other < 0.995 && say(r.k === 'd' ? C.costsAlive : C.costsDamage, { a: percent(1, other).slice(1) }), p.dry !== null && p.dry < 30 && (was.dry === null || p.dry < was.dry * 0.9) && say(C.runsDry, { n: num(p.dry) }), r.kept].filter(Boolean).join(' '); };
      [['d', C.forDamage], ['a', C.forAlive]].forEach(([k, head]) => {
        const mine = rows.filter(r => r.k === k).sort((x, y) => y.v - x.v); box2.appendChild(el('h3', null, head)); const short = Object.keys(C.elements).filter(e => (b.now.miss || {})[e] >= 10);
        if (k === 'a' && short.length) box2.appendChild(el('p', 'calc-say is-cost', say(C.resists, { list: short.map(e => say(C.resistBy, { name: C.elements[e], n: num(b.now.miss[e]) })).join(', ') })));
        if (!mine.length) return halt || box2.appendChild(el('p', 'calc-say', C.mostNone));
        const ol = el('ol', 'calc-list'); mine.forEach(r => { const li = el('li'), t = el('div'); t.appendChild(el('b', null, r.name)); t.appendChild(el('span', 'calc-tag', r.tag)); if ((r.words || []).some(l => /^Grants Skill/.test(l))) t.appendChild(el('span', 'calc-tag', C.ascSkill)); else if (r.asks) t.appendChild(el('span', 'calc-tag', C.asks));
          (r.words || []).forEach(l => t.appendChild(el('p', 'calc-words', l))); const c = price(r); if (c) t.appendChild(el('p', 'calc-say', c)); li.appendChild(t); li.appendChild(el('span', 'calc-ch is-gain', percent(1, r.v))); if (r.go) li.appendChild(button(r.use ? C.use : C.take, r.go)); ol.appendChild(li); }); box2.appendChild(ol);
      });
      box2.appendChild(el('p', 'calc-say', C.mostNote + (full ? ' ' + say(C.mostFull, { all: POINTS }) : '') + (!b.mine && b.asc === 'None' ? ' ' + C.mostNoAsc : '')));
    });
  }

  // ---------- the best lines to look for ----------
  const shape = t => t.replace(/[\d.]+/g, '#').trim().toLowerCase();
  const either = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1]);
  const wornOn = (b, s) => slotName(s) + (b.mine && !b.o.items[s] && !b.items[s] ? ' ' + C.noneOn : '');
  async function tryLines(b, tell) {
      const got = [];
      const found = await ask({ cmd: 'lines' }), slots = Object.keys(found); let done = 0;
      for (const slot of slots) {
        if (halt) break; done++; if (/^Rarity: (UNIQUE|RELIC)/im.test(found[slot].raw)) continue; /* nothing can be added to a Unique */ tell(say(C.finding, { slot: slotName(slot) }));
        const p = found[slot], has = new Set(p.raw.split('\n').map(shape)), lines = (Array.isArray(p.lines) ? p.lines : []).filter(l => !l.text.every(t => has.has(shape(t)))); // a piece holds each kind of line once
        for (let i = 0; i < lines.length && !halt; i += 20) { // twenty at a time, so that Stop is heard
          const some = lines.slice(i, i + 20), r = await ask({ cmd: 'wear', set: setOf(b), slot, raws: [p.raw].concat(some.map(l => p.raw + '\n' + l.text.join('\n'))) }).catch(() => []);
          some.forEach((l, k) => { if (r[k + 1] && !r[k + 1].err) got.push({ slot, text: l.text.join('. '), f: r[k + 1], d: r[k + 1].d / r[0].d, a: alive(r[k + 1]) / alive(r[0]) }); });
        }
      }
      return { got, n: done, all: slots.length };
  }
  function find() {
    return work(async () => {
      const b = at, box2 = $('c-found'), tell = progress(box2); shut('c-found'); const { got, n, all } = await tryLines(b, tell);
      box2.textContent = ''; if (halt) box2.appendChild(el('p', 'calc-say', say(C.stopped, { n, all })));
      [['d', C.forDamage], ['a', C.forAlive]].forEach(([k, head]) => {
        const by = {}; got.filter(x => x[k] > 1.003).forEach(x => { const id = x.text + Math.round(x[k] * 500); (by[id] = by[id] || { text: x.text, slots: [], v: x[k] }).slots.push(wornOn(b, x.slot)); });
        const top = Object.values(by).sort((x, y) => y.v - x.v).slice(0, 8); box2.appendChild(el('h3', null, head));
        if (!top.length) return halt || box2.appendChild(el('p', 'calc-say', C.noLines));
        const ol = el('ol', 'calc-list'); top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('span', null, x.text)); t.appendChild(el('p', 'calc-words', say(C.on, { slot: either(x.slots) }))); li.appendChild(t); li.appendChild(el('span', 'calc-ch is-gain', percent(1, x.v))); ol.appendChild(li); }); box2.appendChild(ol);
      });
      box2.appendChild(el('p', 'calc-say', C.rolls)); if (b.mine && !halt) await idle(b, box2);
    });
  }

  // lines of your own that change neither damage nor what you survive
  const UNSURE = /movement speed|mana|spirit|rarity|gold|strength|dexterity|intelligence|attributes|requirement|stun|leech|regenerat|recover|recoup|flask|charm|duration|cooldown|level of|chance to|presence|allies|minion|light radius|gain|when |if you|while |projectile|arrow|pierc|chain|fork|area of|radius|range/i;
  async function idle(b, into) {
    const r = await ask({ cmd: 'mine', set: setOf(b) }), base = r.base, even = (x, y) => Math.abs(x / y - 1) < 0.001 || x === y;
    const alone = list(r.lines).filter(l => !UNSURE.test(l.line) && !l.without.err && even(l.without.d, base.d) && even(alive(l.without), alive(base)) && l.without.mh.every((v, i) => even(v, base.mh[i])));
    const all = alone.length ? list((await ask({ cmd: 'idle', set: setOf(b), lines: alone.map(l => ({ slot: l.slot, i: l.i })) })).idle) : [], none = all.map(k => alone[k - 1]); // all of these can go at once
    if (!none.length) return into.appendChild(el('p', 'calc-say', C.idleNone)); into.appendChild(el('h3', null, C.idle));
    const ol = el('ol', 'calc-list'); none.slice(0, 12).forEach(l => { const li = el('li'), t = el('div'); t.appendChild(el('span', null, l.line)); t.appendChild(el('p', 'calc-words', say(C.on, { slot: slotName(l.slot) }))); li.appendChild(t); ol.appendChild(li); }); into.appendChild(ol); into.appendChild(el('p', 'calc-say', C.idleLine));
  }

  $('c-load').addEventListener('click', load); $('c-own-skill').addEventListener('change', e => count(e.target.value));
  $('c-skill').addEventListener('change', e => { home = null; later(e.target.value); });
  $('c-level').addEventListener('change', () => {
    const s = (waitingFor || {}).slug || going || (at || {}).slug, b = at, up = $('c-level').value === '65', full = k => k === 'hard' || k === 'tough'; if (!s) return;
    if (b && b.slug === s && b.level === 65) home = full(b.tree) ? { slug: s, tree: b.tree, taken: b.taken, touched: b.touched } : null;
    const back = up && home && b && home.slug === s ? home : null, lost = back && b.level !== 65 && b.taken.length; // what was taken lower down belongs to the smaller tree
    later(s, '', b && b.slug === s && (b.touched || back && back.touched) ? back ? { tree: back.tree, taken: back.taken, home: true, lost, gems: b.gems, items: b.items, lines: mods(b), first: b.first, asc: b.asc, ascs: b.ascs } : { tree: b.tree, taken: b.taken, gems: b.gems, items: b.items, lines: mods(b), first: b.first, asc: b.asc, ascs: b.ascs } : undefined);
  });
  $('c-reset').addEventListener('click', () => { if (busy) return; home = null; if (at.mine) count($('c-own-skill').value); else choose(at.slug); });
  $('c-put').addEventListener('click', putOn); $('c-add').addEventListener('click', addLine); $('c-find').addEventListener('click', find); $('c-most-go').addEventListener('click', helpMost); $('c-which').addEventListener('click', nextPassive);
  $('c-asc-which').addEventListener('click', whichAsc); $('c-asc-name').addEventListener('change', e => { const n = e.target.value; change(b => ascend(b, n, []).then(() => '')); });
  $('c-line').addEventListener('input', e => { if (!e.target.value && editing) { editing = null; $('c-add').textContent = C.add; } }); // an emptied box edits nothing
  $('c-line').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLine(); } });
  window.addEventListener('hashchange', () => { if (location.hash !== shown) { const w = where(); home = null; later(w.slug, w.code); } });
  $('c-pob').addEventListener('click', () => { if (busy || !at) return; work(async () => {
    const b = at, turn = b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1, other = b.now.boost ? ' ' + C.pobBoost : b.x.pob ? ' ' + (b.x.pob === 'one' ? C.pobOne : C.pobOther) : '', picks = b.tree === 'steps' && b.x.picks ? ' ' + say(C.pobPicks, { n: b.x.picks, a: C.attributes[['str', 'dex', 'int'][turn - 1]] }) : '', text = await folded((await ask({ cmd: 'save', set: setOf(b), turn })).xml), out = $('c-link-say'), t = $('c-pob-code');
    await Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => { out.textContent = C.pobDone + picks + other; }, () => { out.textContent = C.pobBar + picks + other; t.value = text; t.hidden = false; });
  }); });
  $('c-link').addEventListener('click', () => { const say2 = $('c-link-say'); if (busy || !at) return; Promise.resolve().then(() => navigator.clipboard.writeText(location.href)).then(() => { say2.textContent = C.linked; }, () => { say2.textContent = C.linkBar; }); });
  fetch('assets/calc/skills.json').then(r => r.json()).then(s => { skills = s; const w = where(), want = w.slug || $('c-skill').value; if (skills[want]) choose(want, w.code); else if (w.slug) state(C.noSkill); }, () => state(C.failed));
})();
