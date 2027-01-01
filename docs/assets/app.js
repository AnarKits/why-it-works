/*
  app.js: the one script of AnarKit’s RespeKit.

  It makes the pages easier to use; it never works anything out. Every number, price and
  address on a page was printed there when the site was made. This script only shows and
  hides what is printed: the search, the floating wording card and the report "I played this".

  It asks no other site for anything. The names come from assets/names.js, a file loaded with the
  page. The game's own terms (assets/terms.js) come the first time the game's words are shown. Without this script every
  page still reads from top to bottom with everything open.
*/
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var WORDS = {};
  try { WORDS = JSON.parse(doc.getElementById('site-words').textContent); } catch (e) { WORDS = {}; }
  var NAMES = (window.WIW_NAMES && window.WIW_NAMES.names) || [];
  // Unique items that share a name with another unique item (the three Grand Spectrums): in the
  // search list their base follows the name, so the rows can be told apart. Matching stays on the name.
  var SHARED = {};
  (function () {
    var times = {};
    NAMES.forEach(function (n) { if (n.kind === 'Unique item') times[n.name] = (times[n.name] || 0) + 1; });
    NAMES.forEach(function (n) { if (n.kind === 'Unique item' && times[n.name] > 1 && n.sub) SHARED[n.slug] = true; });
  })();
  var phone = window.matchMedia('(max-width: 719px)');

  // the way back to the build you had open in this tab
  function openTarget() { // a link to a folded part opens it, and a part inside a folded one opens that
    var id = ''; try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (e) { return; }
    var at = id && doc.getElementById(id), box = at && at.closest('details'); if (!box) return;
    while (box) { box.open = true; box = box.parentNode.closest('details'); } at.scrollIntoView();
  }
  function backToBuild() {
    var at = '';
    try { at = window.sessionStorage.getItem('wiw-at') || ''; } catch (e) { at = ''; }
    if (!/^#[a-z0-9-]+(~[A-Za-z0-9_.-]*)?$/.test(at)) return;
    $$('.bar-nav a[href$="index.html"]:not([aria-current="page"])').forEach(function (a) { a.href = a.getAttribute('href') + at; });
  }

  function $(sel, from) { return (from || doc).querySelector(sel); }
  function $$(sel, from) { return Array.prototype.slice.call((from || doc).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function fill(template, key, value) { return String(template || '').split('{' + key + '}').join(value); }
  function onChange(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn); }
  // The address is only changed in place. A browser that refuses (some do for a page opened
  // from a folder) loses nothing but the address.
  function setAddress(url) { try { history.replaceState(null, '', url); } catch (e) { /* the page still works */ } }

  /* ---------- our own marks, drawn the same as the page maker draws them ---------- */

  var SVG = 'http://www.w3.org/2000/svg';
  var TYPES = ['fire', 'cold', 'lightning', 'chaos', 'physical'];
  function markFor(n, size) {
    var item = n.kind === WORDS.kindItem;
    var svg = doc.createElementNS(SVG, 'svg');
    var cls = 'mk';
    if (item) cls += ' mk-unique'; else if (TYPES.indexOf(n.type) !== -1) cls += ' t-' + n.type;
    svg.setAttribute('class', cls);
    svg.setAttribute('width', size || 10);
    svg.setAttribute('height', size || 10);
    svg.setAttribute('viewBox', '0 0 10 10');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var shape;
    if (n.kind === 'Support gem') {
      shape = doc.createElementNS(SVG, 'path');
      shape.setAttribute('d', 'M5 1.4 8.6 5 5 8.6 1.4 5z'); shape.setAttribute('fill', 'none'); shape.setAttribute('stroke', 'currentColor'); shape.setAttribute('stroke-width', '1.5');
    } else if (/passive|keystone/i.test(n.kind || '')) {
      shape = doc.createElementNS(SVG, 'circle');
      shape.setAttribute('cx', '5'); shape.setAttribute('cy', '5'); shape.setAttribute('r', '3.5'); shape.setAttribute('fill', 'none'); shape.setAttribute('stroke', 'currentColor'); shape.setAttribute('stroke-width', '1.5');
    } else if (item) {
      shape = doc.createElementNS(SVG, 'rect');
      shape.setAttribute('x', '1.5'); shape.setAttribute('y', '1.5'); shape.setAttribute('width', '7'); shape.setAttribute('height', '7');
      shape.setAttribute('fill', 'none'); shape.setAttribute('stroke', 'currentColor'); shape.setAttribute('stroke-width', '1.5');
    } else {
      shape = doc.createElementNS(SVG, 'path');
      shape.setAttribute('d', 'M5 .8 9.2 5 5 9.2.8 5z'); shape.setAttribute('fill', 'currentColor');
    }
    svg.appendChild(shape);
    return svg;
  }

  /* ---------- search ---------- */

  // Capitals, accents, spaces, hyphens and apostrophes are ignored on both sides: "fire ball" finds
  // Fireball and "doedres" finds Doedre's Tenure.
  function lower(s) {
    s = String(s || '');
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.toLowerCase();
  }
  function norm(s) { return lower(s).replace(/[^a-z0-9]+/g, ''); }
  // A name squeezed that way, and where each of its words starts in the squeezed form.
  function prep(n) {
    n._n = norm(n.name);
    n._w = {};
    var at = 0;
    lower(n.name).split(/[\s\-\u2010-\u2015_]+/).forEach(function (word) {
      var k = word.replace(/[^a-z0-9]+/g, '');
      if (k) { n._w[at] = true; at += k.length; }
    });
  }
  // How well a name answers what was typed. -1: not at all; 0: it is the name; 1: the name starts with
  // it; 2: a word of the name starts with it; 3: it is inside a word.
  function rankOf(n, q) {
    var at = n._n.indexOf(q);
    if (at === -1) return -1;
    if (n._n === q) return 0;
    if (at === 0) return 1;
    while (at !== -1) { if (n._w[at]) return 2; at = n._n.indexOf(q, at + 1); }
    return 3;
  }
  // A worked skill answers to its own tags too: "minions" or "grenade" finds every one of the kind.
  function tagged(n, q) { return !!n.worked && q.length > 3 && lower(n.sub).split(/[^a-z]+/).some(function (t) { return t === q || t + 's' === q; }); }
  // The names of a list that answer what was typed, best first: by how well they answer, then
  // worked-out names before the rest, then A to Z. So "arc" finds Arc before The Hallowed Monarch.
  function ranked(list, typed) {
    var q = norm(typed);
    if (!q) return [];
    var out = [];
    list.forEach(function (n) {
      var r = rankOf(n, q);
      if (r === -1 && tagged(n, q)) r = 4;
      if (r === -1 && n.kind === 'Keystone' && q.length > 3 && 'keystones'.indexOf(q) === 0) r = 4; // the word itself finds all of them: they have no list of their own
      if (r !== -1) out.push({ n: n, rank: r });
    });
    out.sort(function (a, b) {
      return a.rank - b.rank || (b.n.worked ? 1 : 0) - (a.n.worked ? 1 : 0) || (a.n._n < b.n._n ? -1 : a.n._n > b.n._n ? 1 : 0);
    });
    return out.map(function (m) { return m.n; });
  }
  NAMES.forEach(prep);
  // Support gems and named passives that are a step on a worked page. They are not names of their own.
  var ALSO = (window.WIW_NAMES && window.WIW_NAMES.also) || [];
  ALSO.forEach(prep);
  var PLACES = (window.WIW_NAMES && window.WIW_NAMES.places) || [];
  PLACES.forEach(prep);
  function alsoKind(a) { return a.href ? a.kind : a.kind === 'Support gem' ? WORDS.kindSupport : WORDS.kindPassive; }
  // One result for each page such a name is a step on, so that a result always says where its press goes.
  function findAlso(typed) {
    var q = norm(typed), out = [];
    if (!q) return out;
    ALSO.forEach(function (a) {
      var r = rankOf(a, q);
      if (r === -1) return;
      (a.usedOn || []).forEach(function (u) { if (u.step !== null && u.step !== undefined) out.push({ a: a, u: u, rank: r }); });
    });
    // the kind counts here too, so "minions" finds all of them
    PLACES.forEach(function (a) { var r = rankOf(a, q); if (r === -1 && q.length > 3 && norm(a.kind).indexOf(q) === 0) r = 3; if (r !== -1) out.push({ a: a, u: a, rank: r }); });
    out.sort(function (x, y) { return x.rank - y.rank || (x.a._n < y.a._n ? -1 : x.a._n > y.a._n ? 1 : 0); });
    return out;
  }
  // How many slips of the finger lie between two words: a letter too many, one missing, one wrong, or two swapped
  function slips(a, b, most) {
    if (Math.abs(a.length - b.length) > most) return most + 1;
    var old = null, was = [], now, i, j;
    for (j = 0; j <= b.length; j++) was.push(j);
    for (i = 1; i <= a.length; i++) {
      now = [i];
      for (j = 1; j <= b.length; j++) {
        now[j] = Math.min(was[j] + 1, now[j - 1] + 1, was[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], old[j - 2] + 1);
      }
      old = was; was = now;
    }
    return was[b.length];
  }
  // The name that was probably meant when nothing answers. It is offered, never opened by itself
  function near(typed, list) {
    var q = norm(lower(typed).replace(/^\s*the /, '')), most = q.length < 4 ? 0 : q.length < 8 ? 1 : 2, best = null, least = most + 1;
    if (!most) return null;
    list.forEach(function (n) {
      var k = norm(lower(n.name || n).replace(/^the /, '')), d = Math.min(slips(q, k, most), q.length > 4 && k.length > q.length ? slips(q, k.slice(0, q.length), most) : most + 1);
      if (d < least || (d === least && best && n.worked && !best.worked)) { least = d; best = n; }
    });
    return best;
  }
  window.WIW_NEAR = near;

  function whereOf(x) { return x.a.href ? '' : fill(fill(WORDS.stepOnPage, 'n', x.u.step), 'page', x.u.name); }

  function find(typed) { return ranked(NAMES, typed); }
  // On the page shown for a missing address every link is written in full, so the search's are too.
  var BASE = WORDS.base || '';
  function pageOf(n) { return BASE + (n.worked ? n.slug + '.html' : n.to ? n.to : 'name.html#' + n.slug); }

  function setUpSearch() {
    var form = $('form.search');
    var input = $('#q');
    if (!form || !input) return;
    var clear = $('.search-clear', form);
    var home = form.hasAttribute('data-home');
    function showClear() { if (clear) clear.hidden = !input.value; }

    if (home) {
      setUpHome(form, input, clear, showClear);
      return;
    }

    var list = $('#q-list');
    var rows = [];
    var on = -1;
    var guessed = false;
    function close() {
      list.hidden = true;
      list.textContent = '';
      rows = [];
      on = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function mark(i) {
      rows.forEach(function (li, k) { li.classList.toggle('is-on', k === i); li.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      on = i;
      if (i >= 0) input.setAttribute('aria-activedescendant', rows[i].id); else input.removeAttribute('aria-activedescendant');
    }
    function render() {
      showClear();
      var typed = input.value;
      if (!norm(typed)) { close(); return; }
      var found = find(typed);
      var extra = findAlso(typed);
      list.textContent = '';
      rows = [];
      on = -1;
      input.removeAttribute('aria-activedescendant');
      guessed = false;
      if (!found.length && !extra.length) {
        var meant = near(typed, NAMES);
        list.appendChild(el('li', 'search-none', meant ? WORDS.meant : fill(WORDS.empty, 'q', typed.trim())));
        if (meant) { found = [meant]; guessed = true; }
      }
      {
        found.slice(0, 8).forEach(function (n, i) {
          var li = el('li');
          li.id = 'q-opt-' + i;
          li.setAttribute('role', 'option');
          li.setAttribute('aria-selected', 'false');
          var a = el('a');
          a.href = pageOf(n);
          a.tabIndex = -1;
          var m = el('span', 'sr-mark');
          m.appendChild(markFor(n));
          a.appendChild(m);
          var nm = el('span', 'sr-name', n.name);
          if (SHARED[n.slug]) nm.appendChild(el('span', 'nm-base', ', ' + n.sub));
          a.appendChild(nm);
          a.appendChild(el('span', 'sr-kind', n.kind));
          a.appendChild(el('span', 'sr-state', n.worked ? WORDS.worked : n.best ? fill(WORDS.tried.best, 'n', n.best) : n.tried ? WORDS.tried.small : (n.kind === 'Keystone' || n.kind === WORDS.kindSupport || n.to || n.see) ? '' : WORDS.notWorked)); // a keystone or a support gem is not something to be worked out
          li.appendChild(a);
          list.appendChild(li);
          rows.push(li);
        });
        // after the skills and unique items: steps on worked pages, each leading straight to its step
        extra.slice(0, Math.max(0, 8 - Math.min(found.length, 8))).forEach(function (x, i) {
          var li = el('li');
          li.id = 'q-opt-s' + i;
          li.setAttribute('role', 'option');
          li.setAttribute('aria-selected', 'false');
          var a = el('a');
          a.href = BASE + x.u.href;
          a.tabIndex = -1;
          var m = el('span', 'sr-mark');
          m.appendChild(markFor(x.a));
          a.appendChild(m);
          a.appendChild(el('span', 'sr-name', x.a.name));
          a.appendChild(el('span', 'sr-kind', alsoKind(x.a)));
          a.appendChild(el('span', 'sr-where', whereOf(x)));
          li.appendChild(a);
          list.appendChild(li);
          rows.push(li);
        });
        if (found.length + extra.length > 8) {
          var more = el('li', 'sr-all');
          more.id = 'q-opt-all';
          more.setAttribute('role', 'option');
          more.setAttribute('aria-selected', 'false');
          var all = el('a', null, fill(WORDS.allOnHome, 'n', found.length + extra.length));
          all.href = BASE + 'skills.html?q=' + encodeURIComponent(typed.trim());
          all.tabIndex = -1;
          more.appendChild(all);
          list.appendChild(more);
          rows.push(more);
        }
      }
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    function go(li) {
      var a = li && $('a', li);
      if (!a) return;
      var href = a.getAttribute('href');
      input.value = '';
      showClear();
      close();
      window.location.href = href;
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value) render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (list.hidden) { render(); }
        if (!rows.length) return;
        e.preventDefault();
        var step = e.key === 'ArrowDown' ? 1 : -1;
        mark(on === -1 ? (step === 1 ? 0 : rows.length - 1) : (on + step + rows.length) % rows.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (list.hidden) render();
        if (rows.length && !(guessed && on === -1)) go(rows[on === -1 ? 0 : on]);
      } else if (e.key === 'Escape') {
        input.value = '';
        showClear();
        close();
      }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('li') : null;
      if (li && rows.indexOf(li) !== -1) { e.preventDefault(); go(li); }
    });
    doc.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
    if (clear) clear.addEventListener('click', function () { input.value = ''; showClear(); close(); input.focus(); });
    showClear();
  }

  /* ---------- the home page: its lists narrow as you type ---------- */

  // on a phone the bar's links run off the side: the one you are on is brought into view
  (function () { var nav = $('.bar-nav'), on = nav && nav.querySelector('[aria-current]'); if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - nav.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2; })();

  function setUpHome(form, input, clear, showClear) {
    var match = $('#match');
    var say = $('#match-say');
    var matchClear = $('#match-clear');
    var lists = $$('.tl').map(function (panel) {
      return {
        panel: panel,
        key: panel.id === 'all-items' ? 'items' : panel.id === 'all-supports' ? 'supports' : 'skills',
        count: $('.tl-count', panel),
        box: $('.tags', panel),
        chips: $$('.tag', panel),
        say: $('.tl-say', panel),
        n: $('.tl-n', panel),
        ul: $('.tl-rows', panel),
        rows: $$('.tl-rows li', panel).map(function (li) { return { li: li, tags: li.getAttribute('data-tags').split('|'), worked: li.hasAttribute('data-worked') }; }),
        on: [],
      };
    });
    var bySlug = {};
    NAMES.forEach(function (n) { bySlug[n.slug] = n; });
    var alsoPanel = $('#also'), alsoRows = $('#also-rows'), alsoCount = $('#also-n');
    function alsoRow(x) {
      var li = el('li'), a = el('a', 'wrow');
      a.href = x.u.href;
      var m = el('span', 'wrow-mark');
      m.appendChild(markFor(x.a));
      a.appendChild(m);
      a.appendChild(el('span', 'wrow-name', x.a.name));
      a.appendChild(el('span', 'wrow-kind', x.name ? x.a.kind : alsoKind(x.a)));
      a.appendChild(el('span', 'wrow-status', x.name ? '' : whereOf(x)));
      li.appendChild(a);
      return li;
    }

    // names that answer the search and have no row on this page: unique items on the skills page, skills on the page of items
    var here = {};
    $$('.tl-rows li').forEach(function (li) { here[li.getAttribute('data-slug')] = true; });
    function elsewhere(typed) { return find(typed).filter(function (n) { return !here[n.slug]; }).map(function (n) { return { a: n, u: { href: pageOf(n) }, name: true }; }); }

    function has(row, tags) { return tags.every(function (t) { return row.tags.indexOf(t) !== -1; }); }
    // Some tags are one or the other (a slot, a class, a weapon): pressing a second takes the first one's place.
    function withTag(l, chip) {
      var t = chip.getAttribute('data-tag');
      if (l.on.indexOf(t) !== -1) return l.on;
      var keep = l.on;
      if (chip.hasAttribute('data-one')) {
        var kin = chip.getAttribute('data-one'), ones = l.chips.filter(function (c) { return c.getAttribute('data-one') === kin; }).map(function (c) { return c.getAttribute('data-tag'); });
        keep = l.on.filter(function (o) { return ones.indexOf(o) === -1; });
      }
      return keep.concat(t);
    }
    // The names that carry every pressed tag; and on each tag, how many names pressing it would show.
    function byTag(l) {
      var k = 0;
      l.rows.forEach(function (r) { r.li.hidden = !has(r, l.on); if (!r.li.hidden) k++; });
      l.chips.forEach(function (c) {
        var on = l.on.indexOf(c.getAttribute('data-tag')) !== -1;
        var would = withTag(l, c);
        var n = l.rows.filter(function (r) { return has(r, would); }).length;
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
        c.disabled = !on && n === 0;
        c.hidden = c.disabled && c.getAttribute('data-one') === 'holds'; // a weapon your class has no skill for is no choice
        $('.tag-n', c).textContent = String(n);
      });
      l.panel.hidden = false;
      l.box.hidden = false;
      l.ul.hidden = !l.on.length;
      l.say.hidden = !l.on.length;
      l.n.textContent = l.on.length ? (k === 1 ? WORDS.matchOne : fill(WORDS.matchMany, 'n', k)) : '';
      if (l.count) l.count.textContent = String(l.rows.length);
    }
    function address() {
      var parts = lists.filter(function (l) { return l.on.length; }).map(function (l) { return l.key + '=' + l.on.map(encodeURIComponent).join(','); });
      return window.location.pathname + (parts.length ? '?' + parts.join('&') : '') + window.location.hash;
    }

    function apply() {
      showClear();
      var q = norm(input.value);
      var shown = 0;
      function keep(li) {
        var n = bySlug[li.getAttribute('data-slug')];
        var yes = !q || (n && (n._n.indexOf(q) !== -1 || tagged(n, q)));
        li.hidden = !yes;
        return yes;
      }
      lists.forEach(function (l) {
        if (!q) { byTag(l); return; }
        // a search looks past the tags
        var inList = 0;
        l.rows.forEach(function (r) { if (keep(r.li)) inList++; });
        l.panel.hidden = inList === 0;
        l.box.hidden = true;
        l.say.hidden = true;
        l.ul.hidden = false;
        if (l.count) l.count.textContent = String(inList);
        shown += inList;
      });
      if (alsoPanel) {
        var extra = q ? elsewhere(input.value).concat(findAlso(input.value)) : [];
        alsoRows.textContent = '';
        extra.forEach(function (x) { alsoRows.appendChild(alsoRow(x)); });
        alsoPanel.hidden = !extra.length;
        if (alsoCount) alsoCount.textContent = String(extra.length);
        shown += extra.length;
      }
      if (!q) {
        match.hidden = true;
        say.textContent = '';
        setAddress(address());
      } else {
        match.hidden = false;
        say.textContent = shown === 0 ? fill(WORDS.empty, 'q', input.value.trim()) : shown === 1 ? WORDS.matchOne : fill(WORDS.matchMany, 'n', shown);
        var meant = shown === 0 ? near(input.value, NAMES) : null;
        if (meant) {
          say.textContent = WORDS.meant + ' ';
          var fix = el('button', 'btn-text', meant.name);
          fix.type = 'button';
          fix.addEventListener('click', function () { input.value = meant.name; apply(); input.focus(); });
          say.appendChild(fix);
        }
        setAddress(window.location.pathname + '?q=' + encodeURIComponent(input.value.trim()));
      }
    }
    function wipe() { input.value = ''; apply(); input.focus(); }

    form.addEventListener('submit', function (e) { e.preventDefault(); });
    input.addEventListener('input', apply);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { input.value = ''; apply(); return; }
      if (e.key !== 'Enter') return;
      // Enter opens the best match: the name itself before a name that only holds what was typed
      e.preventDefault();
      var best = find(input.value)[0], step = best ? null : findAlso(input.value)[0];
      if (best) window.location.href = pageOf(best);
      else if (step) window.location.href = step.u.href;
    });
    if (clear) clear.addEventListener('click', wipe);
    if (matchClear) matchClear.addEventListener('click', wipe);
    lists.forEach(function (l) {
      l.chips.forEach(function (c) {
        c.addEventListener('click', function () {
          var t = c.getAttribute('data-tag');
          l.on = l.on.indexOf(t) !== -1 ? l.on.filter(function (o) { return o !== t; }) : withTag(l, c);
          apply();
        });
      });
      $('.tl-clear', l.panel).addEventListener('click', function () { l.on = []; apply(); l.chips[0].focus(); });
      // tags in the address: the way back from a name, or a link someone shared
      var got = new RegExp('[?&]' + l.key + '=([^&#]*)').exec(window.location.search);
      if (got) got[1].split(',').forEach(function (part) {
        var t = part;
        try { t = decodeURIComponent(part); } catch (e) { return; }
        var c = l.chips.filter(function (x) { return x.getAttribute('data-tag') === t; })[0];
        // an older link to "Mentions": those words have a page of their own now
        if (!c && /^says /.test(t)) { var go = $$('.tag-go', l.panel).filter(function (a) { return a.textContent === t.slice(5); })[0]; if (go) window.location.replace(go.href); }
        if (!c) return;
        l.on = withTag(l, c);
        var more = c.closest('details');
        if (more) more.open = true;
      });
    });

    var asked = /[?&]q=([^&#]*)/.exec(window.location.search);
    if (asked) { try { input.value = decodeURIComponent(asked[1].replace(/\+/g, ' ')).slice(0, 60); } catch (e) { input.value = ''; } }
    apply();
  }

  /* ---------- the game's own terms, underlined in its own words ---------- */

  var TERMS = null, readLine = null, termsWait = null;
  // runs once the terms are here. If they never come, the words simply stay as they are
  function withTerms(go) {
    if (TERMS) { go(); return; }
    if (termsWait) { termsWait.push(go); return; }
    termsWait = [go];
    var s = doc.createElement('script');
    s.src = BASE + 'assets/terms.js';
    s.onload = function () {
      TERMS = window.WIW_TERMS; readLine = window.WIW_TERM_READ.reader(TERMS.words, TERMS.skills);
      termsWait.forEach(function (f) { f(); });
    };
    s.onerror = function () { termsWait = null; };
    doc.head.appendChild(s);
  }
  function termButton(text, term) {
    var b = el('button', 'gt', text);
    b.type = 'button';
    b.setAttribute('data-term', term);
    b.setAttribute('aria-haspopup', 'dialog');
    return b;
  }
  // own: the term a card explains, which it does not underline
  function markTerms(box, own) {
    withTerms(function () {
      $$('.gl', box).forEach(function (line) {
        if (line.children.length) return;
        var parts = readLine(line.textContent);
        if (!parts.some(function (p) { return p[1] && p[1] !== own; })) return;
        line.textContent = '';
        parts.forEach(function (p) { line.appendChild(p[1] && p[1] !== own ? termButton(p[0], p[1]) : doc.createTextNode(p[0])); });
      });
      // a gem's tags
      $$('.gcard-gem .gcard-kind', box).forEach(function (line) {
        var tags = line.textContent.split(', ');
        if (line.children.length || !tags.every(function (t) { return TERMS.tags[t]; })) return;
        line.textContent = '';
        tags.forEach(function (t, i) { if (i) line.appendChild(doc.createTextNode(', ')); line.appendChild(termButton(t, TERMS.tags[t])); });
      });
    });
  }
  function termCard(term, linked) {
    var card = cardFor({ name: term, kind: WORDS.terms.kind, lines: TERMS.terms[term] || [WORDS.terms.none], prose: true });
    var foot = $('.gcard-foot', card), n = (TERMS.on[term] || []).length;
    if (!TERMS.terms[term]) foot.textContent = '';
    if (linked && n > 1) {
      if (TERMS.terms[term]) foot.appendChild(el('br'));
      var a = el('a', 'gt-all', fill(WORDS.terms.all, 'n', n));
      a.href = BASE + 'name.html#term-' + window.WIW_TERM_READ.slug(term);
      foot.appendChild(a);
    }
    if (!foot.firstChild) card.removeChild(foot);
    markTerms(card, term);
    return card;
  }
  // every name that carries a term, by kind. Items stand by slot, so that all the rings are together
  function termLists(term) {
    var box = doc.createDocumentFragment(), by = {}, T = WORDS.terms, seen = {};
    if ((TERMS.on[term] || []).length) box.appendChild(el('p', 'np-why', T.why));
    NAMES.concat(ALSO).forEach(function (n) { by[n.slug] = n; });
    var all = (TERMS.on[term] || []).map(function (s) { return by[s]; }).filter(Boolean);
    T.groups.forEach(function (g) {
      var list = all.filter(function (n) { return !seen[n.slug] && (!g[0] || n.kind === g[0]); });
      if (!list.length) return;
      var slot = function (n) { return TERMS.slots[n.slug] || ''; };
      list.forEach(function (n) { seen[n.slug] = true; });
      list.sort(function (a, b) { return slot(a).localeCompare(slot(b)) || a.name.localeCompare(b.name); });
      var panel = el('section', 'panel'), head = el('header', 'panel-head'), first = list.length > 30 ? 24 : list.length, ul = el('ul', 'tried-rows');
      head.appendChild(el('h2', null, g[1]));
      head.appendChild(el('span', 'panel-note', String(list.length)));
      panel.appendChild(head); panel.appendChild(ul);
      list.forEach(function (n, i) {
        if (i === first) {
          var more = el('details', 'q np-more');
          more.appendChild(el('summary', null, fill(fill(T.more, 'n', list.length - first), 'all', list.length)));
          ul = el('ul', 'tried-rows'); more.appendChild(ul); panel.appendChild(more);
        }
        var li = el('li'), a = el('a', null, n.name);
        a.href = pageOf(n);
        li.appendChild(a);
        if (slot(n)) li.appendChild(el('span', 'np-slot', slot(n)));
        ul.appendChild(li);
      });
      box.appendChild(panel);
    });
    return box;
  }

  /* ---------- the one page for a name that is not worked out yet ---------- */

  function isPropLine(card, line, index) {
    if (card.prose || card.kind === 'Skill') return true;
    if (card.kind === 'Support gem' && index === 0 && /^Supports /.test(line)) return true;
    return /:/.test(line) || /^Requires\b/.test(line);
  }
  // The game's own words, letter for letter: every line goes in as text, never as markup.
  function cardFor(card) {
    var band = card.kind === 'Unique item' ? 'unique' : (card.kind === 'Skill' || card.kind === 'Support gem') ? 'gem' : /passive|keystone|jewel socket/i.test(card.kind || '') ? 'passive' : 'plain';
    var box = el('div', 'gcard gcard-' + band);
    var head = el('div', 'gcard-band');
    head.appendChild(el('div', 'gcard-name', card.name));
    if (card.sub || card.kind) head.appendChild(el('div', 'gcard-kind', card.sub || card.kind));
    box.appendChild(head);
    var body = el('div', 'gcard-lines');
    var lines = (card.lines || []).filter(function (l) { return l !== null && l !== undefined && String(l) !== ''; });
    if (!lines.length && !card.req) {
      body.appendChild(el('p', 'gcard-none', WORDS.noWording));
    } else {
      if (card.req) {
        [].concat(card.req).forEach(function (r) { body.appendChild(el('p', 'gl gl-prop', r)); }); // an item has one such line, a support gem up to three
        if (lines.length) body.appendChild(el('div', 'gcard-rule'));
      }
      lines.forEach(function (l, i) { body.appendChild(el('p', 'gl' + (isPropLine(card, l, i) ? ' gl-prop' : ''), l)); });
    }
    box.appendChild(body);
    box.appendChild(el('div', 'gcard-foot', card.foot || WORDS.gamesWords));
    return box;
  }

  // the tabs inside the skill's own tooltip, each one opening on its lines
  function partsFor(card) {
    var many = card.tabs.length > 1 ? 1 : 0;
    var box = el('div', 'panel parts-panel');
    box.appendChild(el('h2', 'parts-h', WORDS.partsHead[many]));
    box.appendChild(el('p', 'parts-note', WORDS.partsNote[many]));
    card.tabs.forEach(function (t) {
      var d = el('details', 'q part'), s = el('summary'), lines = el('div', 'q-a part-lines');
      s.appendChild(el('span', null, t[0]));
      d.appendChild(s);
      t[1].forEach(function (l) { lines.appendChild(el('p', null, l)); });
      d.appendChild(lines);
      box.appendChild(d);
    });
    return box;
  }

  function setUpNamePage() {
    var page = $('#namepage');
    if (!page) return;
    var cards = window.WIW_WORDS || {}, gemsAsked = false;
    var ask = $('#np-ask'), askGo = $('#np-ask-go'), askState = $('#np-ask-state');
    if (askGo) askGo.addEventListener('click', function () { askState.textContent = WORDS.askOpened; });
    var head = $('#np-head'), top = $('#np-top'), back = $('#np-back'), mark = $('#np-mark'), name = $('#np-name'),
      kind = $('#np-kind'), say = $('#np-say'), what = $('#np-what'), words = $('#np-words'), cardBox = $('#np-card'), checked = $('#np-checked');

    var used = $('#np-used');
    // "[Name] is step 1 on Comet's page.", each page's step a link to that step
    function usedLine(n) {
      if (!used) return;
      used.textContent = '';
      var list = n.usedOn || [];
      var steps = list.filter(function (u) { return u.step !== null && u.step !== undefined; });
      var wear = list.filter(function (u) { return u.step === null || u.step === undefined; });
      function say(text) { used.appendChild(doc.createTextNode(text)); }
      function link(text, href) { var a = el('a', null, text); a.href = href; used.appendChild(a); }
      if (steps.length === 1) {
        say(fill(WORDS.usedOnePre, 'name', n.name));
        link(fill(fill(WORDS.usedOneLink, 'n', steps[0].step), 'page', steps[0].name), steps[0].href);
        say('.');
      } else if (steps.length > 1) {
        say(fill(fill(WORDS.usedManyPre, 'name', n.name), 'n', steps.length));
        // a short list reads as a sentence; a long one shows its first few and folds the rest
        var few = steps.length > 8 ? 6 : steps.length, into = used;
        var each = function (u, i, all) {
          if (i) into.appendChild(doc.createTextNode(i === all.length - 1 && all.length === steps.length ? WORDS.usedAnd : ', '));
          var a = el('a', null, fill(fill(WORDS.usedEach, 'page', u.name), 'n', u.step)); a.href = u.href; into.appendChild(a);
        };
        steps.slice(0, few).forEach(each);
        say('.');
        if (few < steps.length) {
          var more = el('details', 'q np-more');
          more.appendChild(el('summary', null, fill(WORDS.usedRest, 'n', steps.length - few)));
          into = el('span', 'q-a'); steps.slice(few).forEach(each); more.appendChild(into); used.appendChild(more);
        }
      }
      wear.forEach(function (u) {
        if (used.firstChild) say(' ');
        say(fill(WORDS.usedWearPre, 'name', n.name));
        link(fill(WORDS.usedWearLink, 'page', u.name), u.href);
        say('.');
      });
      used.hidden = !used.firstChild;
    }

    // what a unique item did for the skills that are worked out, or why it was not tried
    var tried = $('#np-tried');
    function triedPanel(n) {
      if (!tried) return false;
      tried.textContent = '';
      tried.hidden = true;
      var t = n && window.WIW_TRIED && window.WIW_TRIED[n.slug], T = WORDS.tried;
      if (!t) return false;
      function p(cls, text) { tried.appendChild(el('p', cls, text)); }
      if (t.why) {
        p('np-tried-say', fill(T.why[t.why], 'level', t.level));
        if (t.why === 'jewelsPage') { var to = el('a', 'btn np-tried-go', T.toCalc); to.href = 'index.html'; tried.appendChild(to); }
      }
      else {
        var unread = t.unread || [];
        p('np-tried-say', fill(fill(t.on.length > 1 ? (t.on.length === t.n ? T.upAll : T.up) : t.on.length ? T.upOne : t.low ? T.noLow : unread.length ? T.noUnread : T.no, 'n', t.on.length), 'all', t.n));
        if (t.on.length) {
          if (t.mind) p('np-tried-line', t.mind); // what it does, before the list of what it does it for
          var ul = el('ul', 'tried-rows'), first = t.on.length > 10 ? 8 : t.on.length;
          tried.appendChild(ul);
          t.on.forEach(function (u, i) {
            if (i === first) {
              var more = el('details', 'q np-more');
              more.appendChild(el('summary', null, fill(T.rest, 'n', t.on.length - first)));
              ul = el('ul', 'tried-rows'); more.appendChild(ul); tried.appendChild(more);
            }
            var li = el('li'), a = el('a', null, u.name);
            a.href = u.slug + '.html';
            li.appendChild(a);
            li.appendChild(el('span', 'gain', '+' + u.gain + '%'));
            ul.appendChild(li);
          });
          // the calculator, on the skill it does most for, with the item held up
          var go = el('a', 'btn np-tried-go', fill(T.calc, 'skill', t.on[0].name));
          go.href = 'index.html#' + t.on[0].slug + '~wear.' + n.slug;
          tried.appendChild(go);
        }
        // what it does earlier on the way: one line for each of the two lower levels
        ['41', '52'].forEach(function (level) {
          var w = t.low && t.low[level];
          if (w) p('np-tried-line', fill(fill(fill(fill(w.n > 1 ? T.low : T.lowOne, 'level', level), 'n', w.n), 'skill', w.top.name), 'gain', w.top.gain));
        });
        if (t.mind && !t.on.length) p('np-tried-line', t.mind);
        if (t.on.length || t.low) p('np-tried-line', t.skill ? T.basisSkill : t.weapon ? T.basisWeapon : T.basis);
        if (t.early) p('np-tried-line', fill(T.early, 'level', t.early));
        if (unread.length) p('np-tried-line', T.unread + ' ' + unread.join('; ') + '.');
      }
      if (t.grants) p('np-tried-line', fill(t.grants.length > 1 ? T.grantsMore : T.grants, 'skill', t.grants.join(' and ')));
      tried.hidden = false;
      return true;
    }

    // the page of one of the game's terms: what it means, and every name that carries it
    var on = $('#np-on');
    function showTerm(slug) {
      withTerms(function () {
        if (decodeURIComponent(window.location.hash) !== '#' + slug) return; // you have gone on since
        var term = Object.keys(TERMS.terms).concat(Object.keys(TERMS.on)).filter(function (t) { return 'term-' + window.WIW_TERM_READ.slug(t) === slug; })[0];
        if (!term) { show(true); return; }
        mark.textContent = cardBox.textContent = on.textContent = '';
        head.hidden = top.hidden = words.hidden = on.hidden = false; mark.hidden = true;
        top.classList.add('is-term'); // on a phone what it means comes before the list
        $('#np-hatch').hidden = $('#np-have').hidden = checked.hidden = $('#np-all').hidden = true;
        if (ask) ask.hidden = true;
        triedPanel(null);
        back.textContent = $('.bar-nav [aria-current]').textContent; back.setAttribute('href', 'skills.html');
        name.textContent = term; name.className = '';
        kind.textContent = '';
        cardBox.appendChild(termCard(term));
        on.appendChild(termLists(term));
        doc.title = fill(WORDS.terms.title, 'name', term);
        window.scrollTo(0, 0);
      });
    }

    function show(unknown) {
      var slug = '';
      try { slug = decodeURIComponent(window.location.hash.replace(/^#/, '')); } catch (e) { slug = ''; }
      if (/^term-/.test(slug) && unknown !== true) { showTerm(slug); return; }
      on.hidden = true; on.textContent = ''; mark.hidden = false; top.classList.remove('is-term'); top.classList.remove('is-alone');
      $('#np-hatch').hidden = false;
      var n = null, step = false;
      NAMES.forEach(function (x) { if (x.slug === slug) n = x; });
      // a support gem or a named passive that is a step on a worked page: its card, its kind, where it is used
      if (!n) ALSO.forEach(function (x) { if (x.slug === slug) { n = x; step = true; } });
      // a support gem is not something to be worked out: its card, and where it is used. Its words are fetched the first time one is opened
      var gem = !!n && !step && n.kind === WORDS.kindSupport;
      // nor is a keystone: its card stands alone, like a gem's
      var stone = !!n && !step && n.kind === 'Keystone', lib = gem || stone;
      if (lib) step = true;
      if (gem && !cards[n.slug] && !gemsAsked) { gemsAsked = true; var more = doc.createElement('script'); more.src = BASE + 'assets/names-words-support.js'; more.onload = function () { show(); }; doc.head.appendChild(more); }
      if (used) { used.textContent = ''; used.hidden = true; }
      say.hidden = false;
      if (n && n.worked) { window.location.replace(n.slug + '.html'); return; }
      if (n && n.to) { window.location.replace(n.to); return; } // a Spectre guides name: its row on the Spectres page
      mark.textContent = '';
      cardBox.textContent = '';
      top.hidden = false;
      // the list of every worked page is there for a wrong address only: a name's own page speaks of that name
      $('#np-all').hidden = !!n;
      if (!n) {
        head.hidden = true;
        say.textContent = WORDS.noAddress;
        what.hidden = true;
        words.hidden = true;
        triedPanel(null);
        if (ask) ask.hidden = true;
        if ($('#np-see')) $('#np-see').hidden = true;
        doc.title = WORDS.titleNoName || WORDS.site;
      } else {
        var item = n.kind === WORDS.kindItem;
        head.hidden = false;
        back.textContent = gem ? WORDS.allSupports : step ? WORDS.site : item ? WORDS.allItems : WORDS.allSkills;
        back.setAttribute('href', gem ? 'supports.html#all-supports' : step ? 'index.html' : item ? 'items.html#all-items' : 'skills.html#all-skills');
        mark.appendChild(markFor(n, 14));
        name.textContent = n.name;
        name.className = item ? 'is-unique' : '';
        kind.textContent = gem ? n.kind + (n.sub ? '. ' + n.sub : '') : stone ? n.kind : step ? alsoKind(n) : n.kind + (n.sub ? '. ' + n.sub : '');
        var sofar = page.getAttribute('data-sofar');
        say.textContent = fill(WORDS.isNotWorked, 'name', n.name) + (sofar ? ' ' + sofar : '');
        what.hidden = step || !!n.see;
        // no page, but the calculator can start from it
        var tryIt = $('#np-calc'); if (tryIt) { tryIt.hidden = !n.calc; $('#np-calc-go').setAttribute('href', 'index.html#' + n.slug); }
        var see = $('#np-see'); if (see) { see.hidden = !n.see; if (n.see) { $('#np-see-go').setAttribute('href', n.see.file); $('#np-see-go').textContent = n.see.text; } } // a page of ours about this gem
        say.hidden = step || !!n.see; // a step has no page of its own to be worked out: only where it is used is said
        usedLine(n);
        // an item that was tried has its answer, so the notice that it has no page gives way to it
        var answered = triedPanel(step ? null : n) && (!window.WIW_TRIED[n.slug].why || window.WIW_TRIED[n.slug].why === 'jewelsPage');
        $('#np-hatch').hidden = answered || (lib && !(n.usedOn || []).length); // a gem no worked page uses has nothing to say there
        top.classList.toggle('is-alone', lib && !(n.usedOn || []).length); // so its card stands where the eye starts
        if (answered) { say.hidden = true; what.hidden = true; }
        $('#np-have').hidden = checked.hidden = !!answered || step;
        // the game's wording, when we hold it; with none, the card and its two lines are left out
        words.hidden = !cards[n.slug];
        if (cards[n.slug]) {
          cardBox.appendChild(cardFor(cards[n.slug]));
          if (cards[n.slug].tabs) cardBox.appendChild(partsFor(cards[n.slug]));
          checked.textContent = fill(WORDS.notChecked, 'name', n.name);
          markTerms(cardBox);
        }
        // the request: a plain link to GitHub's form with the name filled in. Nothing is sent from here.
        if (ask && (step || n.see)) ask.hidden = true;
        if (ask && !step && !n.see) {
          ask.hidden = false;
          askState.textContent = '';
          askGo.setAttribute('href', ask.getAttribute('data-issues') + '?template=ask.yml&title=' + encodeURIComponent(fill(WORDS.askTitle, 'name', n.name)) +
            '&asked=' + encodeURIComponent(n.name + ' (' + n.kind + ')'));
        }
        doc.title = fill(WORDS.title, 'name', n.name);
      }
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', function () { show(); });
    show();
  }

  /* ---------- the floating wording card ---------- */

  var float = null, floatBody = null, floatFrom = null, floatName = null, floatBack = null, floatWas = [];
  function closeFloat(giveBack) {
    if (!float || !floatFrom) return;
    var from = floatFrom;
    floatFrom = null;
    from.setAttribute('aria-expanded', 'false');
    if (float.open) float.close();
    float.classList.remove('is-sheet');
    if (giveBack) { try { from.focus(); } catch (e) { /* it may be gone */ } }
  }
  // what the open card shows. A term pressed inside it takes its place, and "Back" returns to what was there
  function showIn(copy) {
    var called = copy.getAttribute('data-name') || $('.gcard-name', copy).textContent || WORDS.gamesWords;
    floatBody.textContent = '';
    floatBody.appendChild(copy);
    floatName.textContent = called;
    float.setAttribute('aria-label', called + '. ' + WORDS.gamesWords);
    floatBack.hidden = !floatWas.length;
    float.scrollTop = floatBody.scrollTop = 0;
  }
  function focusIn() { try { floatBody.focus({ preventScroll: true }); } catch (e) { floatBody.focus(); } }
  function openTerm(btn) {
    var card = termCard(btn.getAttribute('data-term'), true);
    if (floatFrom && float.contains(btn)) { floatWas.push(floatBody.firstChild); showIn(card); focusIn(); } else openFloat(btn, card);
  }
  function openFloat(btn, made) {
    var card = made || doc.getElementById(btn.getAttribute('data-card'));
    if (!card) return;
    if (!float) {
      float = el('dialog', 'float');
      float.setAttribute('aria-label', WORDS.gamesWords);
      var bar = el('div', 'float-bar');
      floatBack = el('button', 'float-back', WORDS.terms.back);
      floatBack.type = 'button';
      floatBack.addEventListener('click', function () { showIn(floatWas.pop()); focusIn(); });
      bar.appendChild(floatBack);
      floatName = el('span');
      bar.appendChild(floatName);
      var x = el('button', 'float-close', WORDS.close);
      x.type = 'button';
      x.addEventListener('click', function () { closeFloat(true); });
      bar.appendChild(x);
      float.appendChild(bar);
      floatBody = el('div', 'float-body');
      floatBody.tabIndex = -1;
      float.appendChild(floatBody);
      doc.body.appendChild(float);
      // Escape on a sheet, and a press on the dimmed page behind it
      float.addEventListener('cancel', function (e) { e.preventDefault(); closeFloat(true); });
      float.addEventListener('click', function (e) { if (e.target === float && float.classList.contains('is-sheet')) closeFloat(true); });
    }
    if (floatFrom) closeFloat(false);
    var copy = made || card.cloneNode(true);
    copy.removeAttribute('id');
    floatWas = [];
    showIn(copy);
    if (!made) markTerms(copy);
    floatFrom = btn;
    btn.setAttribute('aria-expanded', 'true');
    float.style.left = '';
    float.style.top = '';
    var x = window.pageXOffset, y = window.pageYOffset;
    if (phone.matches && float.showModal) {
      float.classList.add('is-sheet');
      float.showModal();
    } else {
      // under the name, kept inside the window; above it when there is no room below
      float.classList.remove('is-sheet');
      var r = btn.getBoundingClientRect();
      float.style.left = (Math.max(12, Math.min(r.left, root.clientWidth - 320 - 12)) + x) + 'px';
      float.style.top = (r.bottom + 6 + y) + 'px';
      if (float.show) float.show(); else float.setAttribute('open', '');
      var h = float.offsetHeight;
      if (r.bottom + 6 + h > window.innerHeight && r.top - 6 - h > 0) float.style.top = (r.top - 6 - h + y) + 'px';
    }
    focusIn();
    window.scrollTo(x, y); // opening a card never moves the page
  }
  function setUpCards() {
    window.addEventListener('hashchange', function () { closeFloat(false); }); // the page under an open card has become another
    if ($$('.gl').some(function (l) { return !l.closest('.cards'); })) $$('main > *').forEach(function (b) { if (!b.classList.contains('cards')) markTerms(b); });
    doc.addEventListener('click', function (e) {
      var term = e.target.closest ? e.target.closest('.gt[data-term]') : null;
      if (term) { e.preventDefault(); if (floatFrom === term) closeFloat(true); else openTerm(term); return; }
      var btn = e.target.closest ? e.target.closest('.wn[data-card]') : null;
      // a passive's name in the tree's picture is a second place to press for the button on its dot
      var lab = !btn && e.target.closest ? e.target.closest('.t-label[data-hit]') : null;
      if (lab) btn = doc.getElementById(lab.getAttribute('data-hit'));
      if (btn) {
        e.preventDefault();
        if (floatFrom === btn) closeFloat(true); else openFloat(btn);
        return;
      }
      if (floatFrom && float && !float.contains(e.target)) closeFloat(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (!floatFrom || !float) return;
      if (e.key === 'Escape') { e.preventDefault(); closeFloat(true); return; }
      if (e.key !== 'Tab') return;
      // Tab stays inside the open card: from its lines through what can be pressed to the last, and round again
      var stops = $$('button, a[href], summary', float).filter(function (x) { return x.offsetParent !== null; });
      if (!stops.length) return;
      var at = stops.indexOf(doc.activeElement), to = e.shiftKey ? at - 1 : at + 1;
      e.preventDefault();
      if (at === -1 && e.shiftKey) to = stops.length - 1;
      if (to < 0 || to >= stops.length) focusIn(); else stops[to].focus();
    });
    onChange(phone, function () { closeFloat(false); });
  }

  /* ---------- rows that open: the tapes under Staying alive ---------- */

  function setUpOpeners() {
    $$('.opens').forEach(function (box) {
      var row = $('.opens-row', box);
      if (!row) return;
      row.setAttribute('aria-expanded', 'false');
      row.addEventListener('click', function () {
        var open = !box.classList.contains('is-open');
        box.classList.toggle('is-open', open);
        row.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ---------- "I played this" ---------- */

  // Each step (and an item page) is printed with one plain link to GitHub's form. Here that link
  // becomes the button "I played this", which opens a small panel: the report, one question with
  // two answers and no answer picked, a link that opens GitHub with the report filled in, and a
  // button that copies it. The page sends nothing itself, so it only ever says "Opened" or "Copied".
  var playedCount = 0;
  function setUpPlayed() {
    var tpl = doc.getElementById('played-tpl');
    if (!tpl || !tpl.content) return;
    var PW;
    try { PW = JSON.parse(doc.getElementById('played-words').textContent); } catch (e) { return; }
    var issues = tpl.getAttribute('data-issues');

    function build(holder, slot) {
      var d = { played: holder.getAttribute('data-played') || '', version: holder.getAttribute('data-version') || '' };
      slot.appendChild(tpl.content.cloneNode(true));
      var panel = slot.lastElementChild;
      var id = 'played-' + (++playedCount);
      var q = function (k) { return $('[data-p="' + k + '"]', panel); };
      var line = PW.line;
      ['played', 'version'].forEach(function (k) { line = fill(line, k, d[k]); });
      q('line').textContent = line;
      var radios = $$('input[type="radio"]', panel);
      radios.forEach(function (r) { r.name = id; });

      function result() {
        var v = null;
        radios.forEach(function (r) { if (r.checked) v = r.value; });
        return v === 'worked' ? PW.report.worked : v === 'didnt' ? PW.report.didnt : null;
      }
      function title() { return d.played + ': ' + (result() || PW.report.notSaid); }
      function text() {
        var R = PW.report, out = [R.head, R.played + ': ' + d.played];
        out.push(R.version + ': ' + d.version);
        out.push(R.result + ': ' + (result() || R.notSaid));
        // the page's address, left out when the site is opened from a folder
        if (/^https?:$/.test(window.location.protocol)) {
          out.push(R.page + ': ' + window.location.origin + window.location.pathname);
        }
        out.push(R.note + ':');
        return out.join('\n');
      }
      function link() {
        var e = encodeURIComponent;
        var url = issues + '?template=played.yml&title=' + e(title()) + '&played=' + e(d.played);
        url += '&version=' + e(d.version);
        if (result()) url += '&result=' + e(result());
        // GitHub turns away a very long address: then the form opens with its title only
        if (url.length > 1900) url = issues + '?template=played.yml&title=' + e(title().slice(0, 200));
        q('github').setAttribute('href', url);
      }
      radios.forEach(function (r) {
        r.addEventListener('change', function () { link(); var box = q('box'); if (!box.hidden) $('textarea', box).value = text(); });
      });
      link();
      q('github').addEventListener('click', function () { link(); q('opened').textContent = PW.opened; });
      q('copy').addEventListener('click', function () {
        var t = text();
        function refused() {
          var box = q('box'), area = $('textarea', box);
          box.hidden = false;
          area.value = t;
          try { area.focus(); area.select(); } catch (e) { /* the text is still there to select by hand */ }
        }
        function done() { q('box').hidden = true; q('copied').textContent = PW.copied; }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, refused);
          else refused();
        } catch (e) { refused(); }
      });
      return panel;
    }

    $$('[data-played]').forEach(function (holder) {
      var scope = holder.closest('.step-body') || holder.closest('.item-played');
      var slot = scope && $('.played-slot', scope);
      if (!slot) return;
      var btn = el('button', 'btn', PW.open);
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      holder.textContent = '';
      holder.appendChild(btn);
      var panel = null;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        if (open && !panel) panel = build(holder, slot);
        if (panel) panel.hidden = !open;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  // The list of builds or skills, sorted by one of the five scores instead of by tier, and narrowed to a class.
  function setUpTiers() {
    var by = $('.tl-by:not(.tl-cls)'), cls = $('.tl-cls'), flat = doc.getElementById('tl-flat'), tiers = doc.getElementById('tl-tiers');
    if (!by || !flat || !tiers) return;
    var cards = $$('.tcard', tiers).map(function (c) { return { el: c, home: c.parentNode, score: $('.tcard-s', c), tier: $('.tcard-s', c).textContent }; });
    function press(group, b) { $$('button', group).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }
    by.hidden = false;
    by.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-by'), all = k === 'all'; press(by, b);
      var list = all ? cards : cards.slice().sort(function (x, y) { return y.el.getAttribute('data-' + k) - x.el.getAttribute('data-' + k); });
      list.forEach(function (c) {
        (all ? c.home : $('.tcards', flat)).appendChild(c.el);
        c.score.textContent = '';
        c.score.appendChild(el(all ? 'span' : 'b', null, all ? c.tier : String(c.el.getAttribute('data-' + k))));
      });
      flat.hidden = all; tiers.hidden = !all;
    });
    if (!cls) return;
    cls.hidden = false;
    cls.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var c = b.getAttribute('data-cls'); press(cls, b);
      $$('.tcard').forEach(function (x) { x.hidden = !!c && x.getAttribute('data-cls') !== c; });
      $$('.tl-tier').forEach(function (s) { if (s !== flat) s.hidden = !$('.tcard:not([hidden])', s) && !!$('.tcard', s); });
    });
  }

  function start() {
    setUpTiers();
    onChange(phone, function () { root.classList.toggle('narrow', phone.matches); });
    setUpPlayed();
    setUpSearch();
    setUpOpeners();
    setUpCards();
    setUpNamePage();
    backToBuild();
    openTarget(); window.addEventListener('hashchange', openTarget);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();
