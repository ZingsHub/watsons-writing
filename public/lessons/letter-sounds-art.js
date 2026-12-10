/* New Lessons: Letter Sounds art (the six key-word pictures and the hub card), used by letter-sounds.js.
   Loaded as its own file (never inline). It only draws: it stores and sends nothing. All original drawings, made here in code.
   Same look as lessons-art.js and recycling-art.js: the dark outline, a gentle left-to-right gradient per colour, rounded friendly shapes.
   window.WWLetterArt: LETTERS (the lesson's letters in order: letter, word, picture id), picSVG(id, label), cardSVG(). */
(function () {
  'use strict';
  var INK = '#2a2118';
  var FONT = "Fredoka, 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";

  /* the first six letters, in teaching order, each with its key word */
  var LETTERS = [
    { letter: 's', word: 'Sun', pic: 'sun' },
    { letter: 'a', word: 'Apple', pic: 'apple' },
    { letter: 't', word: 'Tent', pic: 'tent' },
    { letter: 'p', word: 'Pig', pic: 'pig' },
    { letter: 'i', word: 'Igloo', pic: 'igloo' },
    { letter: 'n', word: 'Nest', pic: 'nest' }
  ];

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
  function shine(x, y, rx, ry) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" opacity="0.55"/>'; }
  function shadow(cx, cy, rx) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + (rx * 0.12).toFixed(1) + '" fill="#000" opacity="0.13"/>'; }
  function f(n) { return Math.round(n * 10) / 10; }

  /* --- the pictures, each in a 100 x 100 box --- */
  var DRAW = {
    sun: function (P) {
      var rays = '', i, a;
      for (i = 0; i < 8; i++) {
        a = i * Math.PI / 4;
        rays += band('M' + f(50 + Math.cos(a) * 32) + ',' + f(50 + Math.sin(a) * 32) + ' L' + f(50 + Math.cos(a) * 44) + ',' + f(50 + Math.sin(a) * 44), '#ff9f1c', 6);
      }
      return rays + P.e(50, 50, 25, 25, '#ffd23f', 3.5) + shine(42, 40, 7, 4) +
        dot(42, 47, 2.8) + dot(58, 47, 2.8) + line('M41,56 Q50,64 59,56', INK, 3);
    },
    apple: function (P) {
      return shadow(50, 92, 28) +
        band('M50,30 Q50,20 55,12', '#8a5530', 4) +
        P.s('M53,22 Q66,8 80,16 Q68,30 53,22 Z', '#2e9e44') + line('M56,21 Q67,17 75,17', dk('#2e9e44', 0.35), 1.8) +
        P.s('M50,30 C40,20 16,24 16,50 C16,74 36,92 50,86 C64,92 84,74 84,50 C84,24 60,20 50,30 Z', '#e8413a', 3.5) +
        shine(32, 46, 6, 10);
    },
    tent: function (P) {
      return shadow(50, 86, 42) +
        band('M50,18 L50,6', '#8a5530', 3) + P.s('M50,6 L64,10 L50,14 Z', '#2e9e44', 2.5) +
        P.s('M50,18 L88,84 L12,84 Z', '#ff8a3d', 3.5) +
        P.s('M50,40 L66,84 L34,84 Z', dk('#ff8a3d', 0.45), 3) +
        P.s('M50,40 L66,84 L56,84 Q50,62 50,40 Z', '#ffc533', 2.5) +
        line('M30,52 L24,62', lt('#ff8a3d', 0.5), 2.5) + line('M70,52 L76,62', dk('#ff8a3d', 0.25), 2.5);
    },
    /* a pig from the side, so one eye (like the farm animals) */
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
    igloo: function (P) {
      var hw = function (y) { return Math.sqrt(38 * 38 - (80 - y) * (80 - y)); }, rows = '', joints = '';
      [66, 53].forEach(function (y) { rows += line('M' + f(50 - hw(y)) + ',' + y + ' L' + f(50 + hw(y)) + ',' + y, '#7ea9c8', 2.2); });
      [[30, 80, 66], [52, 80, 66], [74, 80, 66], [40, 66, 53], [62, 66, 53], [50, 53, 44]].forEach(function (j) { joints += line('M' + j[0] + ',' + j[1] + ' L' + j[0] + ',' + j[2], '#7ea9c8', 2.2); });
      return P.e(50, 82, 46, 7, '#ffffff', 2.5) +
        P.s('M12,80 A38,38 0 0 1 88,80 Z', '#e8f4fb', 3.5) + rows + joints + shine(34, 56, 8, 4) +
        P.s('M36,81 L36,70 A14,14 0 0 1 64,70 L64,81 Z', '#dceef9', 3) +
        P.s('M41,81 L41,72 A9,9 0 0 1 59,72 L59,81 Z', '#3b5b7d', 2.5);
    },
    nest: function (P) {
      var brown = '#a0673a', twig = dk(brown, 0.4);
      return shadow(50, 90, 38) +
        P.e(36, 52, 9, 12, '#7cc6ee', 3) + P.e(64, 52, 9, 12, '#7cc6ee', 3) + P.e(50, 47, 9.5, 12.5, '#9fd6f2', 3) +
        shine(47, 42, 2.5, 4) +
        P.s('M12,52 Q14,86 50,88 Q86,86 88,52 Q50,64 12,52 Z', brown, 3.5) +
        line('M18,62 Q50,76 82,62', twig, 2.5) + line('M24,72 Q50,84 76,72', twig, 2.5) +
        line('M14,54 L6,48', twig, 2.5) + line('M86,54 L94,47', twig, 2.5) + line('M30,59 L24,66', twig, 2) + line('M66,60 L74,68', twig, 2);
    }
  };

  function picSVG(id, label) {
    var P = new Pic(), draw = DRAW[id];
    if (!draw) return '';
    var name = ''; LETTERS.forEach(function (L) { if (L.pic === id) name = L.word; });
    return P.svg('0 0 100 100', draw(P), label || ('A picture of ' + (name === 'Apple' || name === 'Igloo' ? 'an ' : 'a ') + name.toLowerCase()));
  }

  /* the hub card: a letter tile with "Aa" and an apple beside it */
  function cardSVG() {
    var P = new Pic();
    return P.svg('0 0 170 100',
      '<path d="M8,10 H88 Q96,10 96,18 V82 Q96,90 88,90 H8 Q0,90 0,82 V18 Q0,10 8,10 Z" fill="#fff8e1" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<text x="48" y="71" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="54" fill="' + INK + '">Aa</text>' +
      '<g transform="translate(98,18) scale(0.68)">' + DRAW.apple(P) + '</g>',
      'The letter A and an apple');
  }

  /* a letter tile: lowercase big, uppercase small underneath (the Find the Letter tiles and the menu picture) */
  function tile(x, y, w, h, l, fill) {
    return '<path d="M' + (x + 8) + ',' + y + ' H' + (x + w - 8) + ' Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + 8) + ' V' + (y + h - 8) + ' Q' + (x + w) + ',' + (y + h) + ' ' + (x + w - 8) + ',' + (y + h) +
      ' H' + (x + 8) + ' Q' + x + ',' + (y + h) + ' ' + x + ',' + (y + h - 8) + ' V' + (y + 8) + ' Q' + x + ',' + y + ' ' + (x + 8) + ',' + y + ' Z" fill="' + fill + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + h * 0.6) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + (h * 0.56) + '" fill="' + INK + '">' + l + '</text>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + h * 0.88) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + (h * 0.22) + '" fill="' + INK + '">' + l.toUpperCase() + '</text>';
  }
  /* the Letter Sounds menu pictures: Meet the Letters (the "Aa" tile and an apple), Starts With (three pictures), Find the Letter (three tiles) */
  function menuSVG(kind) {
    if (kind === 'meet') return cardSVG();
    var P = new Pic();
    if (kind === 'starts') {
      var frame = function (x, id) { return '<path d="M' + (x + 6) + ',22 H' + (x + 46) + ' Q' + (x + 52) + ',22 ' + (x + 52) + ',28 V72 Q' + (x + 52) + ',78 ' + (x + 46) + ',78 H' + (x + 6) + ' Q' + x + ',78 ' + x + ',72 V28 Q' + x + ',22 ' + (x + 6) + ',22 Z" fill="#fff" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<g transform="translate(' + (x + 4) + ',26) scale(0.44)">' + DRAW[id](P) + '</g>'; };
      return P.svg('0 0 170 100', frame(4, 'sun') + frame(59, 'apple') + frame(114, 'pig'), 'Three pictures to choose from');
    }
    return P.svg('0 0 170 100', tile(4, 18, 50, 64, 's', '#fff8e1') + tile(60, 12, 50, 76, 'a', '#e3f6da') + tile(116, 18, 50, 64, 't', '#fff8e1'), 'Three letter tiles to choose from');
  }

  window.WWLetterArt = Object.freeze({ LETTERS: LETTERS, picSVG: picSVG, cardSVG: cardSVG, menuSVG: menuSVG });
})();
