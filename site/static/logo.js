/*
  logo.js: the mark, our own drawing: an amber A and a violet K that share a five-pointed chart. Used by the page maker, for the bar, the tab icon and the opening screen.
*/
'use strict';
const A = '#ffb020', K = '#a98bff';
const PARTS = `<path d="M50 2 95.7 35.2 78.2 88.8H21.8L4.3 35.2z" stroke="#5b6274" stroke-width="4"/><path d="M50 50 95.7 35.2M56 49 78.2 88.8" stroke="${K}" stroke-width="10"/><path d="M50 2 21.8 88.8M32 58H50" stroke="${A}" stroke-width="10"/><path d="M50 4V88.8" stroke="${K}" stroke-width="10"/><circle cx="50" cy="3" r="5.1" fill="${A}" stroke="none"/>`;
const logo = (cls, size) => `<svg class="${cls}" viewBox="-4 -5 108 100" width="${size}" height="${Math.round(size * 100 / 108)}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PARTS}</svg>`;
module.exports = { logo, PARTS };
