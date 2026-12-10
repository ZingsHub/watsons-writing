/* New Lessons: Letter Sounds art, part 1: the drawing helpers, the hub card and menu pictures, and the word pictures for
   s a t p i n m d g o c k e (part 2, letter-sounds-art2.js, adds the rest with WWLetterArt.add).
   Loaded as its own file (never inline). It only draws: it stores and sends nothing. All original drawings, made here in code.
   Same look as lessons-art.js and recycling-art.js: the dark outline, a gentle left-to-right gradient per colour, rounded friendly shapes.
   Animals that face the viewer have two eyes; animals drawn from the side have one.
   window.WWLetterArt: picSVG(id, label), has(id), cardSVG(), menuSVG(kind), add(fn): fn(kit) returns more pictures { id: function (P) }. */
(function () {
  'use strict';
  var INK = '#2a2118';
  var FONT = "Fredoka, 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";

  /* --- colours and one picture (the same helpers as the other lesson art) --- */
  function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function lt(c, t) { return mix(c, '#ffffff', t); }
  function dk(c, t) { return mix(c, '#000000', t); }
  var picN = 0;
  function Pic() { this.id = 'ls' + (++picN); this.defs = {}; }
  Pic.prototype.paint = function (c) {
    var k = this.id + c.slice(1);
    if (!this.defs[k]) this.defs[k] = '<linearGradient id="' + k + '" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="' + lt(c, 0.16) + '"/><stop offset="0.5" stop-color="' + c + '"/><stop offset="1" stop-color="' + dk(c, 0.2) + '"/></linearGradient>';
    return 'url(#' + k + ')';
  };
  Pic.prototype.s = function (d, c, w) { return '<path d="' + d + '" fill="' + this.paint(c) + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"/>'; };
  Pic.prototype.e = function (cx, cy, rx, ry, c, w) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + this.paint(c) + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '"/>'; };
  Pic.prototype.svg = function (vb, body, label) {
    var d = ''; for (var k in this.defs) d += this.defs[k];
    return '<svg viewBox="' + vb + '" role="img" aria-label="' + label + '"><defs>' + d + '</defs>' + body + '</svg>';
  };
  function line(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  /* a thick line with the dark outline round it */
  function band(d, c, w) { return line(d, INK, w + 5) + line(d, c, w); }
  function dot(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + INK + '"/>'; }
  function flat(d, c, w) { return '<path d="' + d + '" fill="' + c + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round"/>'; }
  function shine(x, y, rx, ry) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" opacity="0.55"/>'; }
  function shadow(cx, cy, rx) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + (rx * 0.12).toFixed(1) + '" fill="#000" opacity="0.13"/>'; }
  function f(n) { return Math.round(n * 10) / 10; }
  /* a rounded box as a path */
  function box(x, y, w, h, r) { return 'M' + (x + r) + ',' + y + ' H' + (x + w - r) + ' Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + ' V' + (y + h - r) + ' Q' + (x + w) + ',' + (y + h) + ' ' + (x + w - r) + ',' + (y + h) + ' H' + (x + r) + ' Q' + x + ',' + (y + h) + ' ' + x + ',' + (y + h - r) + ' V' + (y + r) + ' Q' + x + ',' + y + ' ' + (x + r) + ',' + y + ' Z'; }
  function mirror(s) { return '<g transform="translate(100,0) scale(-1,1)">' + s + '</g>'; }
  function turn(a, cx, cy, s) { return '<g transform="rotate(' + a + ' ' + cx + ' ' + cy + ')">' + s + '</g>'; }
  var KIT = { INK: INK, FONT: FONT, lt: lt, dk: dk, line: line, band: band, dot: dot, flat: flat, shine: shine, shadow: shadow, f: f, box: box, mirror: mirror, turn: turn };

  /* --- the pictures, each in a 100 x 100 box --- */
  var DRAW = {
    /* s */
    sun: function (P) {
      var rays = '', i, a;
      for (i = 0; i < 8; i++) {
        a = i * Math.PI / 4;
        rays += band('M' + f(50 + Math.cos(a) * 32) + ',' + f(50 + Math.sin(a) * 32) + ' L' + f(50 + Math.cos(a) * 44) + ',' + f(50 + Math.sin(a) * 44), '#ff9f1c', 6);
      }
      return rays + P.e(50, 50, 25, 25, '#ffd23f', 3.5) + shine(42, 40, 7, 4) +
        dot(42, 47, 2.8) + dot(58, 47, 2.8) + line('M41,56 Q50,64 59,56', INK, 3);
    },
    seesaw: function (P) {
      return shadow(50, 88, 40) +
        band('M22,47 L24,35', '#8a5530', 3) + band('M78,63 L80,51', '#8a5530', 3) +
        P.s('M10,44 L90,66 L88,74 L8,52 Z', '#2f74d0', 3) +
        P.s('M40,87 L50,60 L60,87 Z', '#ff8a3d', 3);
    },
    /* a */
    apple: function (P) {
      return shadow(50, 92, 28) +
        band('M50,30 Q50,20 55,12', '#8a5530', 4) +
        P.s('M53,22 Q66,8 80,16 Q68,30 53,22 Z', '#2e9e44') + line('M56,21 Q67,17 75,17', dk('#2e9e44', 0.35), 1.8) +
        P.s('M50,30 C40,20 16,24 16,50 C16,74 36,92 50,86 C64,92 84,74 84,50 C84,24 60,20 50,30 Z', '#e8413a', 3.5) +
        shine(32, 46, 6, 10);
    },
    /* an ant from the side, so one eye */
    ant: function (P) {
      var c = '#b5452f';
      return shadow(50, 84, 38) +
        line('M50,60 L38,80', INK, 3) + line('M55,62 L55,82', INK, 3) + line('M60,60 L72,80', INK, 3) +
        line('M80,44 Q84,30 92,26', INK, 2.5) + line('M75,43 Q74,28 80,22', INK, 2.5) +
        P.e(30, 56, 17, 13, c) + P.e(55, 57, 9, 7, c) + P.e(76, 52, 11, 10, c) +
        dot(80, 49, 2.4) + line('M80,57 Q83,58 85,56', INK, 2) + shine(26, 51, 6, 3);
    },
    /* t */
    tent: function (P) {
      return shadow(50, 86, 42) +
        band('M50,18 L50,6', '#8a5530', 3) + P.s('M50,6 L64,10 L50,14 Z', '#2e9e44', 2.5) +
        P.s('M50,18 L88,84 L12,84 Z', '#ff8a3d', 3.5) +
        P.s('M50,40 L66,84 L34,84 Z', dk('#ff8a3d', 0.45), 3) +
        P.s('M50,40 L66,84 L56,84 Q50,62 50,40 Z', '#ffc533', 2.5) +
        line('M30,52 L24,62', lt('#ff8a3d', 0.5), 2.5) + line('M70,52 L76,62', dk('#ff8a3d', 0.25), 2.5);
    },
    tire: function (P) {
      var tread = '', i, a;
      for (i = 0; i < 12; i++) { a = i * Math.PI / 6; tread += line('M' + f(50 + Math.cos(a) * 26) + ',' + f(50 + Math.sin(a) * 26) + ' L' + f(50 + Math.cos(a) * 33) + ',' + f(50 + Math.sin(a) * 33), '#6b6b6b', 3); }
      return shadow(50, 90, 32) + P.e(50, 50, 37, 37, '#3d3d3d', 3.5) + tread +
        P.e(50, 50, 18, 18, '#c9ced4', 3) + P.e(50, 50, 6, 6, '#8d949c', 2.5) + shine(42, 42, 5, 3);
    },
    /* p: a pig from the side, so one eye (like the farm animals) */
    pig: function (P) {
      var pink = '#f6a5c0', leg = function (x) { return P.s('M' + x + ',66 L' + x + ',84 Q' + (x + 4) + ',87 ' + (x + 8) + ',84 L' + (x + 8) + ',66 Z', dk(pink, 0.08), 3); };
      return shadow(46, 88, 34) +
        leg(22) + leg(34) + leg(52) + leg(62) +
        line('M17,54 Q6,52 9,44 Q14,40 15,47 Q16,52 10,52', INK, 3) +
        P.e(44, 56, 30, 20, pink, 3.5) +
        P.s('M70,34 L74,22 L83,33 Z', dk(pink, 0.1), 3) +
        P.e(76, 48, 16, 15, pink, 3.5) +
        P.e(90, 52, 6, 7.5, dk(pink, 0.12), 3) + dot(89, 50, 1.4) + dot(91.5, 54, 1.4) +
        dot(79, 43, 2.6) + line('M78,58 Q82,61 86,58', INK, 2.5) + shine(34, 46, 9, 4);
    },
    pan: function (P) {
      return shadow(46, 82, 36) + band('M72,50 L96,40', '#8a5530', 6) +
        P.s('M10,50 Q12,76 42,78 Q72,76 74,50 Z', '#5a5a66', 3.5) +
        P.e(42, 50, 32, 9, '#7a7a88', 3) + flat('M16,50 Q42,60 68,50 Q42,42 16,50 Z', '#3e3e48', 2) + shine(24, 62, 5, 3);
    },
    /* i */
    igloo: function (P) {
      var hw = function (y) { return Math.sqrt(38 * 38 - (80 - y) * (80 - y)); }, rows = '', joints = '';
      [66, 53].forEach(function (y) { rows += line('M' + f(50 - hw(y)) + ',' + y + ' L' + f(50 + hw(y)) + ',' + y, '#7ea9c8', 2.2); });
      [[30, 80, 66], [52, 80, 66], [74, 80, 66], [40, 66, 53], [62, 66, 53], [50, 53, 44]].forEach(function (j) { joints += line('M' + j[0] + ',' + j[1] + ' L' + j[0] + ',' + j[2], '#7ea9c8', 2.2); });
      return P.e(50, 82, 46, 7, '#ffffff', 2.5) +
        P.s('M12,80 A38,38 0 0 1 88,80 Z', '#e8f4fb', 3.5) + rows + joints + shine(34, 56, 8, 4) +
        P.s('M36,81 L36,70 A14,14 0 0 1 64,70 L64,81 Z', '#dceef9', 3) +
        P.s('M41,81 L41,72 A9,9 0 0 1 59,72 L59,81 Z', '#3b5b7d', 2.5);
    },
    /* a ladybird seen from above: six legs, two eyes on its head */
    insect: function (P) {
      var legs = '';
      [[34, 40, 18, 30], [30, 54, 12, 54], [34, 68, 18, 80]].forEach(function (l) { legs += line('M' + l[0] + ',' + l[1] + ' L' + l[2] + ',' + l[3], INK, 3) + line('M' + (100 - l[0]) + ',' + l[1] + ' L' + (100 - l[2]) + ',' + l[3], INK, 3); });
      return shadow(50, 92, 28) + legs + line('M44,22 Q40,12 34,10', INK, 2.5) + line('M56,22 Q60,12 66,10', INK, 2.5) +
        P.e(50, 58, 26, 30, '#e8413a', 3.5) + line('M50,30 L50,88', INK, 2.5) +
        dot(38, 50, 4.5) + dot(62, 50, 4.5) + dot(36, 70, 4) + dot(64, 70, 4) + dot(44, 82, 3) + dot(56, 82, 3) +
        P.e(50, 28, 14, 10, '#2a2118', 3) + '<circle cx="45" cy="26" r="2.6" fill="#fff"/><circle cx="55" cy="26" r="2.6" fill="#fff"/>' + shine(40, 44, 5, 3);
    },
    /* n */
    nest: function (P) {
      var brown = '#a0673a', twig = dk(brown, 0.4);
      return shadow(50, 90, 38) +
        P.e(36, 52, 9, 12, '#7cc6ee', 3) + P.e(64, 52, 9, 12, '#7cc6ee', 3) + P.e(50, 47, 9.5, 12.5, '#9fd6f2', 3) +
        shine(47, 42, 2.5, 4) +
        P.s('M12,52 Q14,86 50,88 Q86,86 88,52 Q50,64 12,52 Z', brown, 3.5) +
        line('M18,62 Q50,76 82,62', twig, 2.5) + line('M24,72 Q50,84 76,72', twig, 2.5) +
        line('M14,54 L6,48', twig, 2.5) + line('M86,54 L94,47', twig, 2.5) + line('M30,59 L24,66', twig, 2) + line('M66,60 L74,68', twig, 2);
    },
    /* a butterfly net */
    net: function (P) {
      var mesh = '', i;
      for (i = 0; i < 4; i++) mesh += line('M' + (50 + i * 9) + ',34 Q' + (54 + i * 7) + ',58 ' + (62 + i * 4) + ',76', '#b7c3cc', 1.6);
      mesh += line('M48,48 Q66,54 86,46', '#b7c3cc', 1.6) + line('M52,62 Q68,66 82,58', '#b7c3cc', 1.6);
      return band('M14,94 L46,50', '#8a5530', 5) +
        flat('M44,34 Q44,80 64,78 Q86,72 88,34 Z', '#ffffff', 3) + mesh +
        '<ellipse cx="66" cy="34" rx="23" ry="9" fill="none" stroke="' + INK + '" stroke-width="8"/><ellipse cx="66" cy="34" rx="23" ry="9" fill="none" stroke="#2e9e44" stroke-width="4"/>';
    },
    /* m */
    moon: function (P) {
      var star = function (x, y, r) { return flat('M' + x + ',' + (y - r) + ' L' + (x + r * 0.3) + ',' + (y - r * 0.3) + ' L' + (x + r) + ',' + y + ' L' + (x + r * 0.3) + ',' + (y + r * 0.3) + ' L' + x + ',' + (y + r) + ' L' + (x - r * 0.3) + ',' + (y + r * 0.3) + ' L' + (x - r) + ',' + y + ' L' + (x - r * 0.3) + ',' + (y - r * 0.3) + ' Z', '#ffd23f', 2); };
      return P.s('M62,10 A40,40 0 0 0 62,90 A46,46 0 0 1 62,10 Z', '#ffd23f', 3.5) + shine(32, 40, 4, 8) + star(76, 30, 9) + star(84, 66, 6);
    },
    mittens: function (P) {
      var one = function (c) { return P.s('M14,86 L14,44 Q14,24 30,24 Q46,24 46,44 L46,50 Q54,42 59,50 Q62,57 52,66 L46,72 L46,86 Z', c, 3) + flat(box(12, 76, 36, 12, 4), '#ffffff', 3) + line('M20,82 H40', '#e8413a', 2.5); };
      return shadow(50, 92, 42) + one('#e8413a') + mirror(one('#2f74d0'));
    },
    /* d: a dog facing us, so two eyes */
    dog: function (P) {
      var c = '#c8955a', ear = dk(c, 0.3);
      return P.s('M28,30 Q10,34 14,66 Q26,66 32,48 Z', ear, 3) + P.s('M72,30 Q90,34 86,66 Q74,66 68,48 Z', ear, 3) +
        P.e(50, 50, 25, 26, c, 3.5) + P.e(50, 64, 13, 10, '#f3dcc0', 3) +
        '<ellipse cx="50" cy="58" rx="5.5" ry="4" fill="' + INK + '"/>' + dot(40, 44, 3.2) + dot(60, 44, 3.2) +
        line('M50,62 L50,66 M44,68 Q50,73 56,68', INK, 2.5) + shine(38, 36, 6, 3);
    },
    /* a duck from the side, so one eye */
    duck: function (P) {
      var y = '#ffd23f';
      return shadow(48, 88, 34) + P.s('M20,62 L6,50 L22,54 Z', y, 3) +
        P.e(46, 66, 30, 19, y, 3.5) + P.e(72, 40, 14, 13, y, 3.5) + P.s('M84,38 L98,43 L84,48 Z', '#ff8a3d', 3) +
        dot(75, 36, 2.6) + line('M32,64 Q46,56 60,66', dk(y, 0.35), 2.5) + shine(36, 58, 8, 3);
    },
    /* g: a goat facing us, so two eyes */
    goat: function (P) {
      var c = '#efe6d8';
      return band('M38,24 Q30,8 20,12', '#a0673a', 4) + band('M62,24 Q70,8 80,12', '#a0673a', 4) +
        P.e(24, 34, 12, 6, dk(c, 0.1), 3) + P.e(76, 34, 12, 6, dk(c, 0.1), 3) +
        P.s('M34,26 Q50,18 66,26 Q72,56 58,78 Q50,84 42,78 Q28,56 34,26 Z', c, 3.5) +
        P.s('M44,80 Q50,96 56,80 Z', dk(c, 0.15), 2.5) + dot(41, 42, 3) + dot(59, 42, 3) +
        P.e(50, 68, 8, 6, '#f2c1b5', 2.5) + dot(47, 67, 1.3) + dot(53, 67, 1.3);
    },
    gift: function (P) {
      return shadow(50, 92, 38) +
        P.s('M30,26 Q18,10 34,10 Q46,12 50,26 Z', '#ffd23f', 3) + P.s('M70,26 Q82,10 66,10 Q54,12 50,26 Z', '#ffd23f', 3) +
        P.s(box(18, 42, 64, 46, 3), '#e8413a', 3.5) + P.s(box(12, 28, 76, 16, 4), '#e8413a', 3.5) +
        flat('M44,28 H56 V88 H44 Z', '#ffd23f', 3) + shine(28, 54, 4, 8);
    },
    /* o */
    octopus: function (P) {
      var c = '#9b6bd6', legs = '';
      [[30, 52, 14, 66, 18, 86], [38, 58, 28, 74, 32, 92], [46, 60, 42, 78, 46, 94], [54, 60, 58, 78, 54, 94], [62, 58, 72, 74, 68, 92], [70, 52, 86, 66, 82, 86]]
        .forEach(function (l) { legs += band('M' + l[0] + ',' + l[1] + ' Q' + l[2] + ',' + l[3] + ' ' + l[4] + ',' + l[5], c, 7); });
      return legs + P.e(50, 36, 27, 26, c, 3.5) + shine(40, 24, 7, 4) +
        '<circle cx="40" cy="40" r="6" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/><circle cx="60" cy="40" r="6" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>' +
        dot(41, 41, 3) + dot(61, 41, 3) + line('M43,52 Q50,57 57,52', INK, 2.5);
    },
    /* an otter sitting up, facing us, so two eyes */
    otter: function (P) {
      var c = '#8a5530', pale = '#e2bb8c';
      return shadow(50, 92, 26) + P.e(36, 20, 5, 5, c, 2.5) + P.e(64, 20, 5, 5, c, 2.5) +
        P.e(50, 66, 22, 26, c, 3.5) + P.e(50, 70, 13, 18, pale, 2.5) +
        P.e(50, 32, 18, 16, c, 3.5) + P.e(50, 40, 9, 6, pale, 2.5) +
        '<ellipse cx="50" cy="37" rx="3.5" ry="2.5" fill="' + INK + '"/>' + dot(43, 29, 2.6) + dot(57, 29, 2.6) +
        line('M36,40 L26,38 M36,43 L26,45 M64,40 L74,38 M64,43 L74,45', INK, 1.6) +
        P.e(40, 58, 5, 4, c, 2.5) + P.e(60, 58, 5, 4, c, 2.5);
    },
    /* c: a cat facing us, so two eyes */
    cat: function (P) {
      var c = '#ff9f43';
      return P.s('M24,44 L26,14 L48,32 Z', c, 3) + P.s('M76,44 L74,14 L52,32 Z', c, 3) +
        flat('M29,36 L30,22 L41,32 Z', '#f6a5c0', 2) + flat('M71,36 L70,22 L59,32 Z', '#f6a5c0', 2) +
        P.e(50, 56, 30, 26, c, 3.5) + dot(39, 52, 3.4) + dot(61, 52, 3.4) +
        flat('M46,60 L54,60 L50,65 Z', '#f27ab6', 2) + line('M50,65 Q46,71 42,68 M50,65 Q54,71 58,68', INK, 2.2) +
        line('M30,62 L16,60 M30,66 L16,70 M70,62 L84,60 M70,66 L84,70', INK, 1.8) + line('M44,38 L46,44 M50,36 L50,43 M56,38 L54,44', dk(c, 0.25), 2.5);
    },
    /* a cow facing us, so two eyes */
    cow: function (P) {
      return band('M32,24 Q24,12 30,6', '#f2e3c7', 3) + band('M68,24 Q76,12 70,6', '#f2e3c7', 3) +
        P.e(20, 34, 12, 6, '#ffffff', 3) + P.e(80, 34, 12, 6, '#ffffff', 3) +
        P.s('M30,26 Q50,16 70,26 Q76,50 70,66 L30,66 Q24,50 30,26 Z', '#ffffff', 3.5) +
        flat('M54,24 Q66,22 68,34 Q60,40 54,24 Z', INK, 0) + flat('M30,40 Q38,42 34,52 Q28,50 30,40 Z', INK, 0) +
        P.e(50, 72, 22, 15, '#f6b3c6', 3.5) + '<ellipse cx="42" cy="72" rx="3" ry="4" fill="' + INK + '"/><ellipse cx="58" cy="72" rx="3" ry="4" fill="' + INK + '"/>' +
        dot(40, 44, 3.2) + dot(60, 44, 3.2);
    },
    /* k */
    kite: function (P) {
      var bow = function (x, y) { return flat('M' + x + ',' + y + ' L' + (x - 6) + ',' + (y - 4) + ' L' + (x - 6) + ',' + (y + 4) + ' Z M' + x + ',' + y + ' L' + (x + 6) + ',' + (y - 4) + ' L' + (x + 6) + ',' + (y + 4) + ' Z', '#ffd23f', 1.8); };
      return line('M50,76 Q38,84 46,90 Q56,94 50,100', INK, 2.5) +
        P.s('M50,6 L78,38 L50,76 L22,38 Z', '#2f74d0', 3.5) + flat('M50,6 L78,38 L50,38 Z', '#e8413a', 0) + flat('M50,38 L22,38 L50,76 Z', '#e8413a', 0) +
        '<path d="M50,6 L78,38 L50,76 L22,38 Z" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
        line('M50,6 L50,76 M22,38 L78,38', INK, 2) + bow(44, 86) + bow(52, 95);
    },
    key: function (P) {
      return shadow(52, 84, 34) + P.s('M40,44 H90 V54 H40 Z', '#ffc533', 3) + P.s('M72,54 V66 H80 V54 Z', '#ffc533', 3) + P.s('M84,54 V62 H90 V54 Z', '#ffc533', 3) +
        P.e(28, 49, 18, 18, '#ffc533', 3.5) + P.e(28, 49, 7, 7, '#fff8e1', 3) + shine(22, 42, 4, 2.5);
    },
    /* e */
    egg: function (P) { return shadow(50, 90, 24) + P.e(50, 54, 25, 33, '#fff8e1', 3.5) + shine(40, 40, 5, 9); },
    /* an elephant from the side, so one eye */
    elephant: function (P) {
      var c = '#9aa7b4', leg = function (x) { return P.s(box(x, 64, 11, 22, 3), dk(c, 0.06), 3); };
      return shadow(50, 90, 40) + leg(22) + leg(36) + leg(52) + leg(64) + line('M16,56 Q8,62 10,70', INK, 3) +
        P.e(44, 58, 30, 22, c, 3.5) + band('M86,52 Q96,70 86,82', c, 8) + P.e(74, 44, 17, 16, c, 3.5) +
        P.e(64, 48, 10, 15, lt(c, 0.25), 3) + dot(80, 40, 2.6) + flat('M82,56 L90,58 L84,62 Z', '#fff8e1', 2) + shine(36, 48, 9, 4);
    }
  };

  function has(id) { return typeof DRAW[id] === 'function'; }
  function picSVG(id, label) { var P = new Pic(); return has(id) ? P.svg('0 0 100 100', DRAW[id](P, KIT), label || id) : ''; }
  /* more pictures from another file: fn(kit) returns { id: function (P) } */
  function add(fn) { var more = fn(KIT) || {}; for (var k in more) if (!DRAW[k] && typeof more[k] === 'function') DRAW[k] = more[k]; }

  /* the hub card: a letter tile with "Aa" and an apple beside it */
  function cardSVG() {
    var P = new Pic();
    return P.svg('0 0 170 100',
      '<path d="M8,10 H88 Q96,10 96,18 V82 Q96,90 88,90 H8 Q0,90 0,82 V18 Q0,10 8,10 Z" fill="#fff8e1" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<text x="48" y="71" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="54" fill="' + INK + '">Aa</text>' +
      '<g transform="translate(98,18) scale(0.68)">' + DRAW.apple(P) + '</g>',
      'The letter A and an apple');
  }
  /* a letter tile: lowercase big, uppercase small underneath (the menu picture) */
  function tile(x, y, w, h, l, fill) {
    return '<path d="' + box(x, y, w, h, 8) + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + h * 0.6) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + (h * 0.56) + '" fill="' + INK + '">' + l + '</text>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + h * 0.88) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + (h * 0.22) + '" fill="' + INK + '">' + l.toUpperCase() + '</text>';
  }
  /* the Letter Sounds menu pictures: Meet the Letters (the "Aa" tile and an apple), Starts With (three pictures), Find the Letter (three tiles) */
  function menuSVG(kind) {
    if (kind === 'meet') return cardSVG();
    var P = new Pic();
    if (kind === 'starts') {
      var frame = function (x, id) { return '<path d="' + box(x, 22, 52, 56, 6) + '" fill="#fff" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<g transform="translate(' + (x + 4) + ',26) scale(0.44)">' + DRAW[id](P, KIT) + '</g>'; };
      return P.svg('0 0 170 100', frame(4, 'sun') + frame(59, 'apple') + frame(114, 'pig'), 'Three pictures to choose from');
    }
    return P.svg('0 0 170 100', tile(4, 18, 50, 64, 's', '#fff8e1') + tile(60, 12, 50, 76, 'a', '#e3f6da') + tile(116, 18, 50, 64, 't', '#fff8e1'), 'Three letter tiles to choose from');
  }

  window.WWLetterArt = Object.freeze({ picSVG: picSVG, has: has, add: add, cardSVG: cardSVG, menuSVG: menuSVG });
})();
