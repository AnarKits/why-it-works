/*
  star-draw.js: draws the star, as SVG text. One file for both sides: the page maker uses it, and so does the calculator page.
*/
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./rate')); else root.WIW_STAR = make(root.WIW_RATE); })(this, function (RATE) {
  'use strict';
  return function (T, esc, axes) {
    const AXES = axes || RATE.AXES;
    const num = n => (Math.round(n * 10) / 10).toString();

    const at = (i, r, c) => { const a = -Math.PI / 2 + i * 2 * Math.PI / AXES.length; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
    const path = (scores, R, c) => AXES.map((k, i) => at(i, R * (0.06 + 0.94 * scores[k] / 10), c).map(v => v.toFixed(1)).join(',')).join(' ');
    const ring = (share, R, c) => AXES.map((k, i) => at(i, R * share, c).map(v => v.toFixed(1)).join(',')).join(' ');

    // the lowest point of a star with five points sits at 0.81 of its reach, so the drawing can end sooner
    // o.size: the drawing's width. o.names: the points are named, with their score. o.white: a second outline. o.tags: the points are named, and nothing more, for a card
    function star(name, r, o) {
      const pad = o.names ? 58 : o.tags ? 47 : 3, R = o.size / 2 - pad, c = o.size / 2;
      const label = T.alt(name, r.tier || '', AXES.map(k => [T.axes[k], num(r.scores[k])]), o.white && AXES.map(k => [T.axes[k], num(o.white.scores[k])]));
      const spokes = AXES.map((k, i) => { const [x, y] = at(i, R, c); return `<line x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('');
      const names = o.names ? AXES.map((k, i) => {
        const [x, y] = at(i, R + 12, c), side = Math.abs(x - c) < 4 ? 'middle' : x > c ? 'start' : 'end';
        const up = i === 0 ? -16 : y > c + R * 0.5 ? 6 : -4;
        return `<text x="${x.toFixed(1)}" y="${(y + up).toFixed(1)}" text-anchor="${side}"><tspan class="star-n">${num(r.scores[k])}</tspan><tspan x="${x.toFixed(1)}" dy="15">${esc(T.axes[k])}</tspan></text>`;
      }).join('') : '';
      const tags = o.tags ? AXES.map((k, i) => { const [x, y] = at(i, R + 6, c), side = Math.abs(x - c) < 4 ? 'middle' : x > c ? 'start' : 'end'; return `<text class="star-tag" x="${x.toFixed(1)}" y="${(y + (i === 0 ? 0 : y > c + R * 0.5 ? 9 : 3)).toFixed(1)}" text-anchor="${side}">${esc(T.axes[k])}</text>`; }).join('') : '';
      const dots = o.names ? AXES.map((k, i) => { const [x, y] = at(i, R * (0.06 + 0.94 * r.scores[k] / 10), c); return `<circle class="star-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; }).join('') : '';
      const high = Math.round(c + R * 0.81 + (o.names ? 40 : o.tags ? 20 : 3)), top = o.tags ? Math.round(c - R - 20) : 0; // the room over a card's star is cut away
      return `<svg class="star" viewBox="${o.tags ? 3 : 0} ${top} ${o.size} ${high - top}" width="${o.size}" height="${high - top}" role="img" aria-label="${esc(label)}">` +
        `<g class="star-grid">${(o.names ? [0.25, 0.5, 0.75, 1] : [0.5, 1]).map(s => `<polygon points="${ring(s, R, c)}"/>`).join('')}${spokes}</g>` +
        (o.white ? `<polygon class="star-white" points="${path(o.white.scores, R, c)}"/>` : '') +
        `<polygon class="star-fill" points="${path(r.scores, R, c)}"/>${dots}${names}${tags}</svg>`;
    }
    return star;
  };
});
