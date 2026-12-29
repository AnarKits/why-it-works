/*
  search.js: given what each passive is worth right now, finds the best connected set for the points. It is tools/sums/treesearch.cpp again, for the browser.
  Once it is settled by which path each passive is reached, the best set for the points can be worked out exactly (a table over the passives in walking
  order). So: settle the paths at random, near and well-paid ones more often, always keeping the paths of the best set so far; work out the best set; repeat.
  It knows nothing about damage: the engine checks whatever it finds.
*/
(function (root) {
  'use strict';
  // the same rolls each time, so that the same build always gets the same answer
  const dice = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // n passives; next[i]: its neighbours; first[i]: can be the first one taken; w[i]: what it is worth; start[i]: in the set to begin from
  function search({ n, next, first, w, start, points, rounds, seed }) {
    const U = dice(seed || 1), P = points, W = P + 1; let best = Uint8Array.from(start), bv = -Infinity, top = 1e-12; for (let i = 0; i < n; i++) if (w[i] < 1) top = Math.max(top, w[i]);
    const par = new Int32Array(n), dist = new Float64Array(n), done = new Uint8Array(n), size = new Int32Array(n), head = new Int32Array(n + 1), nxt = new Int32Array(n), f = new Float64Array((n + 1) * W);
    let hd = new Float64Array(4 * n + 16), hi = new Int32Array(4 * n + 16), hn = 0;
    const put = (d, i) => { if (hn >= hd.length) { const a = new Float64Array(hn * 2), b = new Int32Array(hn * 2); a.set(hd); b.set(hi); hd = a; hi = b; } let k = hn++; while (k) { const p = (k - 1) >> 1; if (hd[p] <= d) break; hd[k] = hd[p]; hi[k] = hi[p]; k = p; } hd[k] = d; hi[k] = i; };
    const take = () => { const i = hi[0], d = hd[--hn], j = hi[hn]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hn) break; if (c + 1 < hn && hd[c + 1] < hd[c]) c++; if (hd[c] >= d) break; hd[k] = hd[c]; hi[k] = hi[c]; k = c; } hd[k] = d; hi[k] = j; return i; };
    // now and then (anew) the paths of the best so far count for nothing, or it could never leave them
    for (let t = 0; t < rounds; t++) {
      const noise = t % 4 === 0 ? 0 : 0.3 + 0.9 * U(), pay = 3 * U(), anew = t % 5 === 2; done.fill(0); dist.fill(1e18); par.fill(-2); hn = 0;
      const cost = i => { let c = 1 / (1 + pay * Math.min(4, Math.max(0, w[i]) / top * 4)); if (noise > 0) c *= Math.exp(noise * (2 * U() - 1) * 1.5); return c; }, push = (i, from, d) => { if (!done[i] && d < dist[i]) { dist[i] = d; par[i] = from; put(d, i); } };
      for (let i = 0; i < n; i++) if (first[i]) push(i, -1, best[i] && !anew ? 1e-6 * U() : cost(i));
      const grown = []; while (hn) { const i = take(); if (done[i]) continue; done[i] = 1; grown.push(i); const d = dist[i], l = next[i]; for (let e = 0; e < l.length; e++) { const j = l[e]; if (!done[j]) push(j, i, d + (best[j] && best[i] && !anew ? 1e-6 * (1 + U()) : cost(j))); } }
      head.fill(-1); for (let k = grown.length - 1; k >= 0; k--) { const i = grown[k], p = par[i] < 0 ? n : par[i]; nxt[i] = head[p]; head[p] = i; }
      const st = [], ord = []; for (let i = head[n]; i >= 0; i = nxt[i]) st.push(i); while (st.length) { const i = st.pop(); ord.push(i); for (let c = head[i]; c >= 0; c = nxt[c]) st.push(c); }
      const m = ord.length; for (let k = m - 1; k >= 0; k--) size[ord[k]] = 1; for (let k = m - 1; k >= 0; k--) if (par[ord[k]] >= 0) size[par[ord[k]]] += size[ord[k]];
      // f[k][p]: the best from place k on with p points: take this passive and go on, or skip it and all behind it
      f.fill(0, m * W, (m + 1) * W);
      for (let k = m - 1; k >= 0; k--) { const i = ord[k], a = k * W, b = a + W, c = (k + size[i]) * W, wi = w[i]; f[a] = 0; for (let p = 1; p < W; p++) { const x = f[b + p - 1] + wi, y = f[c + p]; f[a + p] = x > y ? x : y; } }
      const v = f[P]; if (v >= bv - 1e-12) { bv = v; best = new Uint8Array(n); let k = 0, p = P; while (k < m && p > 0) { const i = ord[k], b = f[(k + 1) * W + p - 1] + w[i], c = f[(k + size[i]) * W + p]; if (b > c + 1e-13) { best[i] = 1; p--; k++; } else k += size[i]; } }
    }
    return { set: best, value: bv };
  }
  if (typeof module === 'object' && module.exports) module.exports = { search }; else root.WIW_SEARCH = search;
})(typeof window === 'undefined' ? this : window);
