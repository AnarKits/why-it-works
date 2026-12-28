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
  const SLOTS = 5, FAR = 61; // tenths of a metre: where the site puts the boss for what is thrown or shot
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
  function fail() { state(C.failed); $('c-in').hidden = true; if (worker) worker.terminate(); worker = null; waiting.forEach(w => w[1](Error('stopped'))); waiting.clear(); }
  const send = m => new Promise((yes, no) => { m.id = next++; waiting.set(m.id, [yes, no]); worker.postMessage(m); });
  const ask = q => send({ ask: q });
  const state = t => { $('c-state').textContent = t; };

  // ---------- a build in the address: what was changed, packed small. It never leaves the browser unless you share it ----------
  const turnOver = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
  async function code(b) {
    if (!b.touched) return b.level === 65 ? '' : b.level + '.'; const s = { t: b.tree, p: b.taken.map(t => [t.name, t.ids]), g: b.gems, i: {}, l: mods(b) }; Object.keys(b.items).forEach(k => { s.i[k] = b.items[k].raw; });
    const z = await turnOver(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('deflate'));
    return b.level + '.' + btoa(Array.from(z, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function decode(text) {
    if (!text || text.length > 20000) return null;
    try {
      const z = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), s = JSON.parse(new TextDecoder().decode(await turnOver(z, new DecompressionStream('deflate'))));
      const str = (x, n) => typeof x === 'string' && x.length <= n, ids = l => Array.isArray(l) && l.length > 0 && l.length < 40 && l.every(i => /^\d{1,6}(:[123])?$/.test(String(i)));
      if (!C.trees[s.t] || !Array.isArray(s.g) || s.g.length > SLOTS || !s.g.every(g => str(g, 60)) || !Array.isArray(s.l) || s.l.length > 60 || !s.l.every(l => str(l, 160))) return null;
      if (!Array.isArray(s.p) || s.p.length > 60 || !s.p.every(p => Array.isArray(p) && str(p[0], 60) && ids(p[1])) || !s.i || !Object.keys(s.i).every(k => C.slots[k] && k !== 'Ring 3' && str(s.i[k], 6000))) return null;
      const fam = s.g.filter(Boolean).map(family), all = s.p.flatMap(p => p[1]).map(i => String(i).split(':')[0]);
      return new Set(fam).size === fam.length && new Set(all).size === all.length ? s : null;
    } catch (e) { return null; }
  }
  const where = () => { const m = /^#?([a-z0-9-]*)(?:~(.*))?$/.exec(location.hash) || []; return { slug: m[1] || '', code: m[2] || '' }; };
  let shown = '';
  async function address(b) { const c = await code(b); shown = '#' + b.slug + (c ? '~' + c : ''); if (location.hash !== shown) history.replaceState(null, '', shown); }

  // ---------- one build ----------
  const family = n => n.replace(/ (I|II|III|IV|V)$/, '');
  const setOf = b => b.x.sets[b.tree].concat(...b.taken.map(t => t.ids));
  const mods = b => b.lines.map(l => l.text);
  const rateOf = (b, f) => RATE.rate(Object.assign({ kept: null, plans: [RATE.plan(b.x, f)] }, b.x.rate));

  // busy work: one at a time, with the controls off
  const controls = () => box.querySelectorAll('.calc-ctl button:not(.calc-stop), .calc-ctl select, .calc-ctl input, .calc-ctl textarea, #c-reset, #c-link');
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
      busy = false; box.classList.remove('is-busy'); lock(); back();
      if (waitingFor) { const w = waitingFor; waitingFor = null; choose(w.slug, w.code, w.note); }
    }
  }
  const later = (slug, code) => { if (!skills || !skills[slug]) return; if (busy) { waitingFor = { slug, code }; halt = true; } else choose(slug, code); };

  function choose(slug, packed, note) {
    if (!skills || !skills[slug]) return; const lv = /^(41|52|65)\.(.*)$/.exec(packed || ''); if (lv) { $('c-level').value = lv[1]; packed = lv[2]; }
    $('c-skill').value = slug;
    boot();
    return work(async () => {
      const x = skills[slug], page = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), level = +$('c-level').value || 65, top = level === 65, L = x.job.levels[level];
      if (at) state(say(C.working, { name: x.name }));
      web = null; const hello = await send({ job: x.job, level });
      if (x.far) await ask({ cmd: 'distance', tenths: FAR });
      const b = { slug, x, level, tree: top ? 'hard' : 'steps', taken: [], gems: page.slice(0, SLOTS), items: {}, lines: (L.mods || []).concat(RESIST).map(text => ({ text })) };
      b.own = Object.assign({}, L.start, L.items); Object.keys(hello.worn || {}).forEach(k => { b.own[k] = 'Rarity: NORMAL\n' + hello.worn[k]; });
      b.fits = await ask({ cmd: 'supports' }); if (!Array.isArray(b.fits)) b.fits = [];
      b.now = (await ask({ cmd: 'eval', sets: [setOf(b)] }))[0]; b.start = b.now; b.last = null; b.touched = false;
      at = b; $('c-in').hidden = false; clear(); let bad = false;
      if (packed) { const s = await decode(packed); bad = !s || !top && s.t !== 'none' && s.t !== 'steps'; if (!bad) {
        try {
          Object.assign(b, { tree: s.t, taken: s.p.map(p => ({ name: p[0], ids: p[1] })), gems: s.g.slice(), lines: s.l.map(text => ({ text })) });
          const r = await settle(b, Object.keys(s.i).length ? { items: s.i } : null); Object.keys(r.items || {}).forEach(k => { b.items[k] = { name: r.items[k], raw: s.i[k] }; });
          if (b.taken.length) { await needWeb(); const n = b.taken.reduce((k, t) => k + t.ids.length, 0), own = new Set(b.x.sets[b.tree].map(plain)); bad = joined(b).length !== b.taken.length || b.taken.some(t => t.ids.some(i => own.has(plain(i)))) || n > 200; }
          bad = bad || !!r.bad; b.last = null;
        } catch (e) { bad = true; }
      } }
      if (bad) { waitingFor = { slug, code: top ? '' : level + '.', note: C.badLink }; return; } // never half a build: the skill from the start instead
      draw(); await address(b); state((note ? note + ' ' : '') + say(C.ready, { name: x.name, n: level }));
    });
  }
  // the lists of finds are for the build as it was: any change puts them away
  function shut(but) { ['c-found', 'c-tree-found', 'c-gem-found'].forEach(i => { if (i !== but) $(i).hidden = true; }); }
  function clear() { ['c-found', 'c-tree-found', 'c-gem-found', 'c-item-say', 'c-line-say'].forEach(i => { $(i).hidden = true; $(i).textContent = ''; }); $('c-item').value = ''; $('c-line').value = ''; }

  // asks for the whole build as it now stands. extra: an item to put on
  async function settle(b, extra) {
    const was = b.now, r = await ask(Object.assign({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), set: setOf(b) }, extra));
    if (r.now.err) throw Error(r.now.err);
    const gone = cleared(b, r); $('c-item-say').hidden = !gone.length; if (gone.length) { $('c-item-say').textContent = say(C.cleared, { name: gone[0] }); $('c-item-say').className = 'calc-say'; }
    b.now = r.now; b.last = was; b.touched = true; b.off = r.gems || []; draw(); await address(b); return r;
  }
  // every piece as it was before: your own where you have one on, ours elsewhere
  const pieces = b => { const all = {}; Object.keys(C.slots).forEach(s => { all[s] = b.items[s] ? b.items[s].raw : b.own[s] || ''; }); return all; };
  // a two-handed weapon takes the off hand's piece off
  const cleared = (b, r) => (r.cleared || []).map(s => { const x = b.items[s]; delete b.items[s]; return x && x.name; }).filter(Boolean);
  // a change that can't be worked out is taken back
  const change = (make, extra) => work(async () => {
    const b = at, kept = { tree: b.tree, taken: b.taken.slice(), gems: b.gems.slice(), lines: b.lines.slice(), items: Object.assign({}, b.items) };
    shut();
    try { await make(b); await settle(b, extra); state(say(C.ready, { name: b.x.name, n: b.level })); } catch (e) { Object.assign(b, kept); await ask({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), items: pieces(b), set: setOf(b) }); draw(); state(C.broke); }
  });

  // ---------- what it comes to ----------
  const alive = f => RATE.plan(at.x, f).alive;
  function percent(a, b) { const p = (b / a - 1) * 100; if (!isFinite(p) || Math.abs(p) < 0.05) return C.same; return (p > 0 ? '+' : '\u2212') + (Math.abs(p) < 10 ? Math.abs(p).toFixed(1) : num(Math.abs(p))) + '%'; }
  const way = (a, b) => (b > a * 1.0005 ? 'is-gain' : b < a * 0.9995 ? 'is-cost' : '');
  function draw() {
    $('c-link-say').textContent = '';
    const b = at, now = rateOf(b, b.now), first = rateOf(b, b.start), p = RATE.plan(b.x, b.now), q = RATE.plan(b.x, b.start);
    const tier = $('c-tier'), pic = $('c-star'); tier.textContent = ''; pic.textContent = '';
    if (b.level !== 65) pic.appendChild(el('p', 'panel-line', C.tierAt));
    else if (now.skip) pic.appendChild(el('p', 'panel-line', say(C.noTier, { why: now.skip })));
    else {
      const t = el('span', 'tier'); t.appendChild(el('b', null, now.tier)); tier.appendChild(t);
      if (now.floor) t.appendChild(el('span', null, 'at least'));
      pic.appendChild(doc.importNode(new DOMParser().parseFromString(star(b.x.name, now, { size: 280, names: true, white: b.touched ? first : null }), 'text/html').body.firstChild, true));
    }
    const R = C.rows, dry = v => (v.dry === null || v.dry > 600 ? C.noEnd : say(C.seconds, { n: num(v.dry) })), body = $('c-table'); body.textContent = '';
    const row = (name, a, c, sa, sc) => { const r = el('tr'); const th = el('th', null, name); th.scope = 'row'; r.appendChild(th); r.appendChild(el('td', null, sa || num(a))); r.appendChild(el('td', 'calc-now', sc || num(c)));
      r.appendChild(el('td', 'calc-ch ' + way(a, c), Math.abs(c / a - 1) < 0.0005 || !a ? '' : percent(a, c))); body.appendChild(r); };
    row(R.d, b.start.d, b.now.d); row(R.phys, q.phys, p.phys); row(R.elem, q.elem, p.elem); row(R.life, b.start.life, b.now.life);
    if (b.start.es || b.now.es) row(R.es, b.start.es, b.now.es);
    if (b.x.rate.kind !== 'army') row(R.dry, q.dry === null ? 601 : Math.min(q.dry, 601), p.dry === null ? 601 : Math.min(p.dry, 601), dry(q), dry(p));
    const l = $('c-last'); $('c-dashed').hidden = !b.touched || b.level !== 65 || !!now.skip; l.hidden = !b.last; if (b.last) l.textContent = say(C.last, { d: percent(b.last.d, b.now.d), a: percent(alive(b.last), alive(b.now)) });
    const need = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].filter(k => b.now[k[1]] > b.now[k[0]]).map(k => `${num(b.now[k[1]] - b.now[k[0]])} ${C.attributes[k[0]]}`);
    $('c-lack').hidden = !need.length; $('c-lack').textContent = need.length ? say(C.lack, { list: need.join(', ') }) : '';
    $('c-reset').hidden = !b.touched;
    $('c-basis').textContent = b.level !== 65 || now.skip || now.tier === first.tier ? '' : say(C.moved, { a: first.tier, b: now.tier });
    const bar = $('c-bar'); bar.hidden = false; bar.textContent = '';
    if (!now.skip && b.level === 65) bar.appendChild(el('b', null, now.tier)); bar.appendChild(el('span', null, `${R.d} ${num(b.now.d)}`)); if (b.touched) bar.appendChild(el('span', way(b.start.d, b.now.d), percent(b.start.d, b.now.d)));
    drawTree(); drawGems(); drawGear(); drawLines(); lock();
  }
  function drawTree() {
    const g = $('c-trees'); g.textContent = '';
    Object.keys(C.trees).filter(k => at.level === 65 || k === 'none' || k === 'steps').forEach(k => { const x = button(C.trees[k], () => { if (at.tree !== k) change(b => { b.tree = k; b.taken = []; }); }, 'btn'); x.setAttribute('aria-pressed', at.tree === k ? 'true' : 'false'); g.appendChild(x); });
    const n = setOf(at).length, over = n - POINTS; $('c-points').textContent = say(at.level !== 65 ? C.pointsOnly : over > 0 ? C.pointsOver : C.points, { n, all: POINTS, over }) + (at.tree === 'steps' && at.x.picks ? ' ' + say(C.picks, { n: at.x.picks }) : '');
    const u = $('c-taken'); u.textContent = '';
    at.taken.forEach((t, i) => { const li = el('li'); li.appendChild(el('span', null, t.name)); li.appendChild(el('span', 'calc-where', say(t.ids.length === 1 ? C.point : C.cost, { n: t.ids.length })));
      li.appendChild(button(C.off, () => change(async b => { await needWeb(); b.taken.splice(i, 1); b.taken = joined(b); }))); u.appendChild(li); });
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
  function nextPassive() {
    return work(async () => {
      const b = at, box2 = $('c-tree-found'), tell = progress(box2), set = setOf(b); shut('c-tree-found'); tell(C.nodesFirst);
      await needWeb();
      const w = ways(set), ends = []; web.forEach(n => { if ((n.t === 'Notable' || n.t === 'Keystone') && w.far.get(n.id) > 0) ends.push(n); });
      ends.sort((x, y) => w.far.get(x.id) - w.far.get(y.id)); const near = ends.filter((n, i) => w.far.get(n.id) <= 6 || i < 20);
      const turn = (set.map(i => String(i).split(':')[1]).filter(Boolean)[0]) || (b.now.ri > b.now.rs && b.now.ri > b.now.rd ? 3 : b.now.rd > b.now.rs ? 2 : 1), got = [];
      const path = id => { const p = []; for (let k = id; w.far.get(k) > 0; k = w.from.get(k)) p.unshift(web.get(k).attr ? k + ':' + turn : k); return p; };
      for (let i = 0; i < near.length && !halt; i += 20) { // twenty at a time, so that Stop is heard
        tell(say(C.nodes, { n: i + 1, all: near.length })); const some = near.slice(i, i + 20).map(n => ({ n, ids: path(n.id) }));
        const r = await ask({ cmd: 'eval', sets: some.map(s => set.concat(s.ids)) });
        some.forEach((s, k) => { if (!r[k].err) got.push(Object.assign(s, { d: r[k].d / b.now.d, a: alive(r[k]) / alive(b.now) })); });
      }
      box2.textContent = ''; if (halt) box2.appendChild(el('p', 'calc-say', say(C.stopped, { n: got.length, all: near.length })));
      if (b.level === 65 && set.length >= POINTS) box2.appendChild(el('p', 'calc-say', say(C.pointsGone, { all: POINTS })));
      [['d', C.forDamage], ['a', C.forAlive]].forEach(([k, head]) => {
        const each = x => (x[k] - 1) / x.ids.length, top = got.filter(x => x[k] > 1.005).sort((x, y) => each(y) - each(x)).slice(0, 5); box2.appendChild(el('h3', null, head));
        if (!top.length) return halt || box2.appendChild(el('p', 'calc-say', C.noNodes));
        const ol = el('ol', 'calc-list');
        top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('b', null, x.n.n)); t.appendChild(el('span', 'calc-tag', say(x.ids.length === 1 ? C.point : C.cost, { n: x.ids.length }))); if ((x.n.sd || []).some(l => ASKS.test(l))) t.appendChild(el('span', 'calc-tag', C.asks));
          (x.n.sd || []).forEach(l => t.appendChild(el('p', 'calc-words', l))); li.appendChild(t); li.appendChild(el('span', 'calc-ch is-gain', percent(1, x[k]))); li.appendChild(button(C.take, () => change(z => { z.taken.push({ name: x.n.n, ids: x.ids }); }))); ol.appendChild(li); });
        box2.appendChild(ol);
      });
      box2.appendChild(el('p', 'calc-say', C.nodesNote));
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
  const ASKS = /can only be used|requirement|long Cooldown|every few seconds|sufficient distance|if you |while you |you have moved|when you |periodically|chance to|spend|consum/i;
  function tryAll(i) {
    return work(async () => {
      const b = at, box2 = $('c-gem-found'), tell = progress(box2), taken = b.gems.filter((x, k) => x && k !== i).map(family), list = b.fits.filter(x => taken.indexOf(family(x[0])) < 0 && x[0] !== b.gems[i]), got = []; let k = 0;
      shut('c-gem-found');
      for (; k < list.length && !halt; k++) {
        tell(say(C.trying, { n: k + 1, all: list.length }));
        const gems = b.gems.slice(); gems[i] = list[k][0];
        const r = await ask({ cmd: 'change', supports: gems.filter(Boolean), set: setOf(b) }).catch(() => null);
        if (r && !r.now.err && !(r.gems || []).length) got.push({ gem: list[k], d: r.now.d, a: alive(r.now) });
      }
      await ask({ cmd: 'change', supports: b.gems.filter(Boolean), set: setOf(b) });
      const better = got.filter(x => x.d > b.now.d * 1.005).sort((x, y) => y.d - x.d), easy = x => !ASKS.test(x.gem[1]) && !x.gem[2], first = better.filter(easy).slice(0, 6); // the gems that simply work come first
      const top = first.concat(better.filter(x => !easy(x)).slice(0, 4));
      box2.textContent = ''; box2.appendChild(el('h3', null, say(C.gemTop, { n: i + 1 })));
      if (halt) box2.appendChild(el('p', 'calc-say', say(C.stopped, { n: k, all: list.length })));
      if (!top.length) return halt || box2.appendChild(el('p', 'calc-say', C.gemNone));
      const ol = el('ol', 'calc-list');
      top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('b', null, x.gem[0])); if (x.gem[2]) t.appendChild(el('span', 'calc-tag', C.lineage)); if (ASKS.test(x.gem[1])) t.appendChild(el('span', 'calc-tag', C.asks)); t.appendChild(el('p', 'calc-words', x.gem[1] || ''));
        li.appendChild(t); li.appendChild(el('span', 'calc-ch ' + way(b.now.d, x.d), percent(b.now.d, x.d))); li.appendChild(button(C.use, () => change(z => { z.gems[i] = x.gem[0]; }))); ol.appendChild(li); });
      box2.appendChild(ol); box2.appendChild(el('p', 'calc-say', C.gemWarn));
    });
  }

  // ---------- gear ----------
  const slotName = s => C.slots[s] || s.toLowerCase();
  function drawGear() {
    const u = $('c-worn'), b = at, mine = Object.keys(b.items); u.textContent = '';
    if (!mine.length) return u.appendChild(el('li', 'calc-none', C.noItems));
    mine.forEach(s => { const li = el('li'); const t = el('span', null, b.items[s].name); li.appendChild(t); li.appendChild(el('span', 'calc-where', slotName(s))); li.appendChild(button(C.off, () => { const put = {}; put[s] = b.own[s] || ''; change(z => { delete z.items[s]; }, { items: put }); })); u.appendChild(li); });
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
      if (r.now.err || !(r.now.d > 0)) { await undo(); return note(say(C.noUse, { skill: b.x.name }), true); }
      b.last = b.now; b.now = r.now; b.touched = true; const was = b.items[slot], gone = cleared(b, r); b.items[slot] = { name: r.items[slot], raw }; $('c-item').value = ''; shut();
      note([say(C.putOn, { name: r.items[slot], slot: slotName(slot) }), was && say(C.instead, was), gone.length && say(C.cleared, { name: gone[0] }), r.req > b.level && say(C.tooHigh, { n: r.req, lv: b.level })].filter(Boolean).join(' ')); draw(); await address(b);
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
      b.lines = lines; b.last = b.now; b.now = r.now; b.touched = true; $('c-line').value = ''; shut(); draw(); await address(b);
    });
  }

  // ---------- the best lines to look for ----------
  const shape = t => t.replace(/[\d.]+/g, '#').trim().toLowerCase();
  const either = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1]);
  function find() {
    return work(async () => {
      const b = at, box2 = $('c-found'), tell = progress(box2), got = []; shut('c-found');
      const found = await ask({ cmd: 'lines' }), slots = Object.keys(found); let done = 0;
      for (const slot of slots) {
        if (halt) break; done++; tell(say(C.finding, { slot: slotName(slot) }));
        const p = found[slot], has = new Set(p.raw.split('\n').map(shape)), lines = (Array.isArray(p.lines) ? p.lines : []).filter(l => !l.text.every(t => has.has(shape(t)))); // a piece holds each kind of line once
        for (let i = 0; i < lines.length && !halt; i += 20) { // twenty at a time, so that Stop is heard
          const some = lines.slice(i, i + 20), r = await ask({ cmd: 'wear', set: setOf(b), slot, raws: [p.raw].concat(some.map(l => p.raw + '\n' + l.text.join('\n'))) }).catch(() => []);
          some.forEach((l, k) => { if (r[k + 1] && !r[k + 1].err) got.push({ slot, text: l.text.join('. '), d: r[k + 1].d / r[0].d, a: alive(r[k + 1]) / alive(r[0]) }); });
        }
      }
      box2.textContent = ''; if (halt) box2.appendChild(el('p', 'calc-say', say(C.stopped, { n: done, all: slots.length })));
      [['d', C.forDamage], ['a', C.forAlive]].forEach(([k, head]) => {
        const by = {}; got.filter(x => x[k] > 1.003).forEach(x => { const id = x.text + Math.round(x[k] * 500); (by[id] = by[id] || { text: x.text, slots: [], v: x[k] }).slots.push(slotName(x.slot)); });
        const top = Object.values(by).sort((x, y) => y.v - x.v).slice(0, 8); box2.appendChild(el('h3', null, head));
        if (!top.length) return halt || box2.appendChild(el('p', 'calc-say', C.noLines));
        const ol = el('ol', 'calc-list'); top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('span', null, x.text)); t.appendChild(el('p', 'calc-words', say(C.on, { slot: either(x.slots) }))); li.appendChild(t); li.appendChild(el('span', 'calc-ch is-gain', percent(1, x.v))); ol.appendChild(li); }); box2.appendChild(ol);
      });
      box2.appendChild(el('p', 'calc-say', C.rolls));
    });
  }

  $('c-skill').addEventListener('change', e => later(e.target.value));
  $('c-level').addEventListener('change', () => { if (at || waitingFor) later((waitingFor || at).slug); });
  $('c-reset').addEventListener('click', () => { if (!busy) choose(at.slug); });
  $('c-put').addEventListener('click', putOn); $('c-add').addEventListener('click', addLine); $('c-find').addEventListener('click', find); $('c-which').addEventListener('click', nextPassive);
  $('c-line').addEventListener('input', e => { if (!e.target.value && editing) { editing = null; $('c-add').textContent = C.add; } }); // an emptied box edits nothing
  $('c-line').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLine(); } });
  window.addEventListener('hashchange', () => { if (location.hash !== shown) { const w = where(); later(w.slug, w.code); } });
  $('c-link').addEventListener('click', () => { const say2 = $('c-link-say'); if (busy || !at) return; Promise.resolve().then(() => navigator.clipboard.writeText(location.href)).then(() => { say2.textContent = C.linked; }, () => { say2.textContent = C.linkBar; }); });
  fetch('assets/calc/skills.json').then(r => r.json()).then(s => { skills = s; const w = where(), want = w.slug || $('c-skill').value; if (want) choose(want, w.code); }, () => state(C.failed));
})();
