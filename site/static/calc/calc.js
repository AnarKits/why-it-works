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

  // ---------- one build ----------
  const family = n => n.replace(/ (I|II|III|IV|V)$/, '');
  const setOf = b => b.x.sets[b.tree];
  const mods = b => b.lines.map(l => l.text);
  const rateOf = (b, f) => RATE.rate(Object.assign({ kept: null, plans: [RATE.plan(b.x, f)] }, b.x.rate));

  // busy work: one at a time, with the controls off
  async function work(job) {
    if (busy) return; busy = true; halt = false; box.classList.add('is-busy');
    try { await job(); } catch (e) { if (worker) { state(C.broke); throw e; } } finally { busy = false; box.classList.remove('is-busy'); }
  }

  function choose(slug) {
    if (!skills || !skills[slug]) return;
    $('c-skill').value = slug; if (location.hash.slice(1) !== slug) history.replaceState(null, '', '#' + slug);
    boot();
    return work(async () => {
      const x = skills[slug], page = x.job.steps.filter(s => s.kind === 'support').map(s => s.name), L = x.job.levels['65'];
      if (at) state(say(C.working, { name: x.name }));
      const hello = await send({ job: x.job, level: 65 });
      if (x.far) await ask({ cmd: 'distance', tenths: FAR });
      const b = { slug, x, tree: 'hard', gems: page.slice(0, SLOTS), items: {}, lines: (L.mods || []).concat(RESIST).map(text => ({ text })) };
      b.own = Object.assign({}, L.start, L.items); Object.keys(hello.worn || {}).forEach(k => { b.own[k] = 'Rarity: NORMAL\n' + hello.worn[k]; });
      b.fits = await ask({ cmd: 'supports' }); if (!Array.isArray(b.fits)) b.fits = [];
      b.now = (await ask({ cmd: 'eval', sets: [setOf(b)] }))[0]; b.start = b.now; b.last = null; b.touched = false;
      at = b; $('c-in').hidden = false; clear(); draw(); state(say(C.ready, { name: x.name }));
    });
  }
  function clear() { ['c-found', 'c-gem-found', 'c-item-say', 'c-line-say'].forEach(i => { $(i).hidden = true; $(i).textContent = ''; }); $('c-item').value = ''; $('c-line').value = ''; }

  // asks for the whole build as it now stands. extra: an item to put on
  async function settle(b, extra) {
    const was = b.now, r = await ask(Object.assign({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), set: setOf(b) }, extra));
    if (r.now.err) throw Error(r.now.err);
    b.now = r.now; b.last = was; b.touched = true; b.off = r.gems || []; draw(); return r;
  }
  // a change that can't be worked out is taken back
  const change = (make, extra) => work(async () => {
    const b = at, kept = { tree: b.tree, gems: b.gems.slice(), lines: b.lines.slice(), items: Object.assign({}, b.items) };
    make(b); $('c-gem-found').hidden = true; $('c-found').hidden = true;
    try { await settle(b, extra); state(say(C.ready, { name: b.x.name })); } catch (e) { Object.assign(b, kept); await ask({ cmd: 'change', supports: b.gems.filter(Boolean), mods: mods(b), set: setOf(b) }); draw(); state(C.broke); }
  });

  // ---------- what it comes to ----------
  const alive = f => RATE.plan(at.x, f).alive;
  function percent(a, b) { const p = (b / a - 1) * 100; if (!isFinite(p) || Math.abs(p) < 0.05) return C.same; return (p > 0 ? '+' : '\u2212') + (Math.abs(p) < 10 ? Math.abs(p).toFixed(1) : num(Math.abs(p))) + '%'; }
  const way = (a, b) => (b > a * 1.0005 ? 'is-gain' : b < a * 0.9995 ? 'is-cost' : '');
  function draw() {
    const b = at, now = rateOf(b, b.now), first = rateOf(b, b.start), p = RATE.plan(b.x, b.now), q = RATE.plan(b.x, b.start);
    const tier = $('c-tier'), pic = $('c-star'); tier.textContent = ''; pic.textContent = '';
    if (now.skip) pic.appendChild(el('p', 'panel-line', say(C.noTier, { why: now.skip })));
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
    const l = $('c-last'); $('c-dashed').hidden = !b.touched; l.hidden = !b.last; if (b.last) l.textContent = say(C.last, { d: percent(b.last.d, b.now.d), a: percent(alive(b.last), alive(b.now)) });
    const need = [['str', 'rs'], ['dex', 'rd'], ['int', 'ri']].filter(k => b.now[k[1]] > b.now[k[0]]).map(k => `${num(b.now[k[1]] - b.now[k[0]])} ${C.attributes[k[0]]}`);
    $('c-lack').hidden = !need.length; $('c-lack').textContent = need.length ? say(C.lack, { list: need.join(', ') }) : '';
    $('c-reset').hidden = !b.touched;
    $('c-basis').textContent = now.skip ? '' : `${now.tier === first.tier ? '' : `${first.tier} \u2192 ${now.tier}. `}`;
    const bar = $('c-bar'); bar.hidden = false; bar.textContent = '';
    if (!now.skip) bar.appendChild(el('b', null, now.tier)); bar.appendChild(el('span', null, `${R.d} ${num(b.now.d)}`)); if (b.touched) bar.appendChild(el('span', way(b.start.d, b.now.d), percent(b.start.d, b.now.d)));
    drawTree(); drawGems(); drawGear(); drawLines();
  }
  function drawTree() {
    const g = $('c-trees'); g.textContent = '';
    Object.keys(C.trees).forEach(k => { const x = button(C.trees[k], () => { if (at.tree !== k) change(b => { b.tree = k; }); }, 'btn'); x.setAttribute('aria-pressed', at.tree === k ? 'true' : 'false'); g.appendChild(x); });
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
      const b = at, box2 = $('c-gem-found'), tell = progress(box2), taken = b.gems.filter((x, k) => x && k !== i).map(family), list = b.fits.filter(x => taken.indexOf(family(x[0])) < 0 && x[0] !== b.gems[i]), got = [];
      $('c-found').hidden = true;
      for (let k = 0; k < list.length && !halt; k++) {
        tell(say(C.trying, { n: k + 1, all: list.length }));
        const gems = b.gems.slice(); gems[i] = list[k][0];
        const r = await ask({ cmd: 'change', supports: gems.filter(Boolean), set: setOf(b) }).catch(() => null);
        if (r && !r.now.err && !(r.gems || []).length) got.push({ gem: list[k], d: r.now.d, a: alive(r.now) });
      }
      await ask({ cmd: 'change', supports: b.gems.filter(Boolean), set: setOf(b) });
      const better = got.filter(x => x.d > b.now.d * 1.005).sort((x, y) => y.d - x.d), plain = better.filter(x => !ASKS.test(x.gem[1])).slice(0, 6); // the gems that simply work come first
      const top = plain.concat(better.filter(x => ASKS.test(x.gem[1])).slice(0, 4));
      box2.textContent = ''; box2.appendChild(el('h3', null, say(C.gemTop, { n: i + 1 })));
      if (!top.length) return box2.appendChild(el('p', 'calc-say', C.gemNone));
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
    mine.forEach(s => { const li = el('li'); const t = el('span', null, b.items[s]); li.appendChild(t); li.appendChild(el('span', 'calc-where', slotName(s))); li.appendChild(button(C.off, () => { const put = {}; put[s] = b.own[s] || ''; change(z => { delete z.items[s]; }, { items: put }); })); u.appendChild(li); });
  }
  function putOn() {
    const raw = $('c-item').value.trim(), out = $('c-item-say'); if (!raw || !at || busy) return;
    const note = (t, bad) => { out.hidden = false; out.textContent = t; out.className = 'calc-say' + (bad ? ' is-cost' : ''); };
    return work(async () => {
      const b = at; let r;
      try { r = await ask({ cmd: 'change', items: { any: raw }, set: setOf(b) }); } catch (e) { return note(C.unread, true); }
      const slot = Object.keys(r.items || {})[0];
      if (r.bad || !slot) return note(r.bad === 'slot' ? C.noSlot : C.unread, true);
      if (r.now.err || !(r.now.d > 0)) { const back = {}; back[slot] = b.own[slot] || ''; await ask({ cmd: 'change', items: back, set: setOf(b) }); return note(C.noSlot, true); }
      b.last = b.now; b.now = r.now; b.touched = true; b.items[slot] = r.items[slot]; $('c-item').value = ''; $('c-found').hidden = true; $('c-gem-found').hidden = true;
      note(say(C.putOn, { name: r.items[slot], slot: slotName(slot) })); draw();
    });
  }

  // ---------- other lines ----------
  function drawLines() {
    const u = $('c-added'), b = at; u.textContent = '';
    b.lines.forEach((l, i) => { const li = el('li'); li.appendChild(el('span', null, l.text)); li.appendChild(button(C.off, () => change(z => { z.lines.splice(i, 1); }))); u.appendChild(li); });
  }
  function addLine() {
    const text = $('c-line').value.trim(), out = $('c-line-say'); if (!text || !at || busy) return;
    return work(async () => {
      const b = at, r = await ask({ cmd: 'change', mods: mods(b).concat(text), set: setOf(b) }), ok = r.lines[r.lines.length - 1];
      out.hidden = ok; out.textContent = ok ? '' : C.lineBad; out.className = 'calc-say is-cost'; if (!ok) return;
      b.lines.push({ text }); b.last = b.now; b.now = r.now; b.touched = true; $('c-line').value = ''; $('c-found').hidden = true; draw();
    });
  }

  // ---------- the best lines to look for ----------
  const shape = t => t.replace(/[\d.]+/g, '#').trim().toLowerCase();
  const either = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1]);
  function find() {
    return work(async () => {
      const b = at, box2 = $('c-found'), tell = progress(box2), got = []; $('c-gem-found').hidden = true;
      const pieces = await ask({ cmd: 'lines' });
      for (const slot of Object.keys(pieces)) {
        if (halt) break; tell(say(C.finding, { slot: slotName(slot) }));
        const p = pieces[slot], has = new Set(p.raw.split('\n').map(shape)), lines = (Array.isArray(p.lines) ? p.lines : []).filter(l => !l.text.every(t => has.has(shape(t)))); // a piece holds each kind of line once
        for (let i = 0; i < lines.length && !halt; i += 20) { // twenty at a time, so that Stop is heard
          const some = lines.slice(i, i + 20), r = await ask({ cmd: 'wear', set: setOf(b), slot, raws: [p.raw].concat(some.map(l => p.raw + '\n' + l.text.join('\n'))) }).catch(() => []);
          some.forEach((l, k) => { if (r[k + 1] && !r[k + 1].err) got.push({ slot, text: l.text.join('. '), d: r[k + 1].d / r[0].d, a: alive(r[k + 1]) / alive(r[0]) }); });
        }
      }
      box2.textContent = '';
      [['d', C.forDamage], ['a', C.forAlive]].forEach(([k, head]) => {
        const by = {}; got.filter(x => x[k] > 1.003).forEach(x => { const id = x.text + Math.round(x[k] * 500); (by[id] = by[id] || { text: x.text, slots: [], v: x[k] }).slots.push(slotName(x.slot)); });
        const top = Object.values(by).sort((x, y) => y.v - x.v).slice(0, 8); box2.appendChild(el('h3', null, head));
        if (!top.length) return box2.appendChild(el('p', 'calc-say', C.noLines));
        const ol = el('ol', 'calc-list'); top.forEach(x => { const li = el('li'), t = el('div'); t.appendChild(el('span', null, x.text)); t.appendChild(el('p', 'calc-words', say(C.on, { slot: either(x.slots) }))); li.appendChild(t); li.appendChild(el('span', 'calc-ch is-gain', percent(1, x.v))); ol.appendChild(li); }); box2.appendChild(ol);
      });
      box2.appendChild(el('p', 'calc-say', C.rolls));
    });
  }

  $('c-skill').addEventListener('change', e => { if (busy) { e.target.value = at ? at.slug : ''; return; } if (e.target.value) choose(e.target.value); });
  $('c-reset').addEventListener('click', () => { if (!busy) choose(at.slug); });
  $('c-put').addEventListener('click', putOn); $('c-add').addEventListener('click', addLine); $('c-find').addEventListener('click', find);
  $('c-line').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLine(); } });
  window.addEventListener('hashchange', () => { if (!busy) choose(location.hash.slice(1)); });
  fetch('assets/calc/skills.json').then(r => r.json()).then(s => { skills = s; const want = location.hash.slice(1) || $('c-skill').value; if (want) choose(want); }, () => state(C.failed));
})();
