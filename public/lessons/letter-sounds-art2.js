/* New Lessons: Letter Sounds art, part 2: the word pictures for u r h b f l j v w x y z q (umbrella, unicorn, robot, rug, house, hen,
   ball, bee, fish, fan, leaf, lamp, jump rope, jam, volcano, van, watermelon, web, box, fox, yo-yo, yarn, zipper, zebra, queen,
   quilt), added to window.WWLetterArt (letter-sounds-art.js, loaded
   first) with its drawing helpers. Loaded as its own file (never inline). It only draws: it stores and sends nothing. All original
   drawings, made here in code, in the same look as part 1.
   Animals that face the viewer have two eyes; animals drawn from the side have one. */
(function () {
  'use strict';
  var A = window.WWLetterArt;
  if (!A || !A.add) return;
  A.add(function (K) {
    var INK = K.INK, line = K.line, band = K.band, dot = K.dot, flat = K.flat, shine = K.shine, shadow = K.shadow, box = K.box, dk = K.dk, lt = K.lt, f = K.f, turn = K.turn;
    return {
      /* u */
      umbrella: function (P) {
        return band('M50,48 L50,82 Q50,92 41,92 Q34,92 34,84', '#8a5530', 4) + band('M50,14 L50,8', INK, 1) +
          P.s('M8,50 Q12,14 50,12 Q88,14 92,50 Q82,42 71,50 Q61,42 50,50 Q39,42 29,50 Q18,42 8,50 Z', '#e8413a', 3.5) +
          line('M29,50 Q34,24 50,12 M71,50 Q66,24 50,12', dk('#e8413a', 0.3), 2.5) + shine(28, 30, 6, 3);
      },
      /* a unicorn's head from the side, so one eye */
      unicorn: function (P) {
        return band('M36,20 Q20,30 22,52', '#f27ab6', 7) + band('M38,28 Q26,44 30,64', '#9b6bd6', 7) + band('M42,38 Q32,56 38,78', '#7cc6ee', 7) +
          P.s('M48,24 L44,8 L56,20 Z', '#ffffff', 3) +
          P.s('M30,92 Q30,60 40,34 Q48,16 64,20 L86,44 Q92,52 86,58 Q80,62 72,56 L62,52 Q58,70 66,92 Z', '#ffffff', 3.5) +
          P.s('M57,22 L68,2 L65,25 Z', '#ffc533', 3) + line('M59,18 L66,15 M61,12 L67,9', dk('#ffc533', 0.35), 1.8) +
          dot(64, 34, 2.8) + dot(84, 50, 1.6) + '<ellipse cx="70" cy="44" rx="4" ry="2.5" fill="#f6a5c0" opacity="0.8"/>';
      },
      /* r: a robot facing us, so two eyes */
      robot: function (P) {
        var c = '#9aa7b4', eye = function (x) { return '<circle cx="' + x + '" cy="32" r="5.5" fill="#7cc6ee" stroke="' + INK + '" stroke-width="2.5"/>' + dot(x, 32, 2.4); };
        return shadow(50, 95, 30) + band('M32,60 L16,74', c, 5) + band('M68,60 L84,74', c, 5) + P.e(15, 76, 5, 5, dk(c, 0.15), 2.5) + P.e(85, 76, 5, 5, dk(c, 0.15), 2.5) +
          P.s(box(34, 80, 11, 12, 2), dk(c, 0.15), 3) + P.s(box(55, 80, 11, 12, 2), dk(c, 0.15), 3) +
          line('M50,18 L50,9', INK, 3) + P.e(50, 7, 4.5, 4.5, '#e8413a', 2.5) +
          P.e(26, 33, 3.5, 6, '#e8413a', 2.5) + P.e(74, 33, 3.5, 6, '#e8413a', 2.5) +
          P.s(box(44, 46, 12, 6, 1), dk(c, 0.2), 2.5) + P.s(box(30, 50, 40, 32, 6), c, 3.5) +
          P.s(box(38, 57, 24, 15, 3), '#2f74d0', 2.5) + P.e(44, 64, 2.5, 2.5, '#ffd23f', 1.5) + P.e(50, 64, 2.5, 2.5, '#2e9e44', 1.5) + P.e(56, 64, 2.5, 2.5, '#e8413a', 1.5) +
          P.s(box(28, 18, 44, 30, 7), c, 3.5) + eye(40) + eye(60) + line('M42,42 H58', INK, 3) + shine(36, 24, 4, 2);
      },
      /* rug (second word) */
      rug: function (P) {
        var fringe = '', i;
        for (i = 0; i < 7; i++) fringe += line('M12,' + (30 + i * 7) + ' H4 M88,' + (30 + i * 7) + ' H96', INK, 2);
        return fringe + P.s(box(12, 24, 76, 52, 3), '#c0392b', 3.5) + flat(box(20, 32, 60, 36, 2), 'none', 2.5) +
          '<path d="' + box(20, 32, 60, 36, 2) + '" fill="none" stroke="#ffd23f" stroke-width="3"/>' + P.s('M50,38 L64,50 L50,62 L36,50 Z', '#2f74d0', 2.5) + P.e(50, 50, 4, 4, '#ffd23f', 2);
      },
      /* h */
      house: function (P) {
        return shadow(50, 92, 40) + P.s(box(64, 18, 11, 22, 1), '#a0673a', 3) +
          P.s(box(22, 46, 56, 44, 2), '#ffd23f', 3.5) +
          P.s('M10,50 L50,14 L90,50 Z', '#e8413a', 3.5) + shine(36, 36, 5, 2.5) +
          P.s('M44,90 V70 Q44,63 50,63 Q56,63 56,70 V90 Z', '#2f74d0', 3) + dot(53, 78, 1.6) +
          flat(box(28, 58, 12, 12, 2), '#cfeaf8', 2.5) + flat(box(60, 58, 12, 12, 2), '#cfeaf8', 2.5) +
          line('M34,58 V70 M28,64 H40 M66,58 V70 M60,64 H72', INK, 1.8);
      },
      /* a hen from the side, so one eye */
      hen: function (P) {
        return shadow(48, 92, 30) + line('M40,80 L40,90 M56,80 L56,90', '#ff9f1c', 4) +
          P.s('M22,58 Q8,40 14,30 Q22,40 30,46 Z', '#ffffff', 3) + P.e(46, 62, 28, 21, '#ffffff', 3.5) +
          P.s('M62,28 Q64,18 70,24 Q74,14 78,24 Q84,18 82,30 Z', '#e8413a', 2.5) + P.e(72, 38, 12, 12, '#ffffff', 3.5) +
          P.s('M83,36 L94,40 L83,44 Z', '#ffc533', 2.5) + P.e(80, 49, 3.5, 5, '#e8413a', 2) + dot(75, 35, 2.4) + line('M36,60 Q48,54 60,64', '#c9ced4', 2.5);
      },
      /* b */
      ball: function (P) {
        return shadow(50, 92, 28) + P.e(50, 54, 33, 33, '#e8413a', 3.5) +
          '<path d="M24,34 Q50,48 76,34 M18,62 Q50,78 82,62" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><path d="M24,34 Q50,48 76,34 M18,62 Q50,78 82,62" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>' + shine(36, 32, 7, 4);
      },
      /* a bee from the side, so one eye */
      bee: function (P) {
        return P.e(40, 34, 11, 16, '#e3f3fb', 2.5) + P.e(56, 32, 10, 15, '#e3f3fb', 2.5) +
          P.s('M18,60 L6,58 L16,52 Z', INK, 2) + P.e(46, 58, 28, 19, '#ffd23f', 3.5) +
          '<path d="M36,41 Q32,58 36,75 M50,39 Q46,58 50,77 M62,42 Q59,58 62,74" fill="none" stroke="' + INK + '" stroke-width="6"/>' +
          P.e(78, 54, 11, 11, '#ffd23f', 3) + dot(81, 51, 2.4) + line('M80,59 Q83,61 86,58', INK, 2) + line('M76,44 Q76,34 70,30 M81,44 Q84,34 90,32', INK, 2.2);
      },
      /* f: a fish from the side, so one eye */
      fish: function (P) {
        var c = '#ff8a3d';
        return P.s('M18,52 L4,36 L4,68 Z', c, 3) + P.s('M40,36 Q50,20 62,34 Z', c, 3) + P.e(48, 52, 32, 21, c, 3.5) +
          line('M36,44 Q42,52 36,60 M46,42 Q52,52 46,62', dk(c, 0.25), 2.2) + '<circle cx="66" cy="46" r="5" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + dot(67, 46, 2.6) +
          line('M72,58 Q76,60 79,57', INK, 2.2) + shine(52, 40, 7, 3);
      },
      /* fan (second word) */
      fan: function (P) {
        var blades = '', i;
        for (i = 0; i < 3; i++) blades += turn(i * 120, 50, 38, P.e(50, 24, 8, 13, '#7cc6ee', 2.5));
        return shadow(50, 92, 26) + P.e(50, 88, 22, 6, '#5a5a66', 3) + band('M50,64 L50,86', '#8d949c', 5) +
          '<circle cx="50" cy="38" r="30" fill="#f4f7fa" stroke="' + INK + '" stroke-width="3.5"/>' + blades + P.e(50, 38, 6, 6, '#e8413a', 2.5) +
          '<circle cx="50" cy="38" r="30" fill="none" stroke="' + INK + '" stroke-width="3.5"/>' + line('M50,8 V68 M20,38 H80', '#9aa7b4', 1.4);
      },
      /* l */
      leaf: function (P) {
        return P.s('M16,86 Q10,30 68,14 Q92,8 88,32 Q80,84 16,86 Z', '#2e9e44', 3.5) + band('M16,86 L8,94', '#8a5530', 3) +
          line('M16,86 Q46,54 84,18 M34,66 Q36,50 30,40 M46,54 Q56,54 66,62 M56,42 Q56,30 52,24 M66,32 Q74,34 80,40', dk('#2e9e44', 0.35), 2.2) + shine(40, 36, 7, 3);
      },
      /* lamp (second word) */
      lamp: function (P) {
        return shadow(50, 92, 28) + P.e(50, 86, 24, 7, '#8a5530', 3) + band('M50,56 L50,82', '#8a5530', 5) +
          P.s('M30,56 L38,12 H62 L70,56 Z', '#ffd23f', 3.5) + line('M34,48 H66', dk('#ffd23f', 0.25), 2) + shine(44, 26, 3, 8);
      },
      /* j: a jump rope, its two handles up */
      jumprope: function (P) {
        var handle = function (x) { return P.s(box(x, 8, 14, 32, 7), '#2f74d0', 3) + P.e(x + 7, 40, 4, 2.5, dk('#2f74d0', 0.3), 2) + shine(x + 4, 18, 1.8, 5); };
        return shadow(50, 94, 32) + band('M22,42 Q16,96 50,90 Q84,96 78,42', '#e8413a', 3) + handle(15) + handle(71);
      },
      /* jam (second word) */
      jam: function (P) {
        return shadow(50, 92, 30) + P.s(box(22, 30, 56, 60, 10), '#9b2d5a', 3.5) + P.s(box(20, 18, 60, 16, 4), '#e8413a', 3) +
          line('M28,22 H34 M40,22 H46 M52,22 H58 M64,22 H70 M34,30 H40 M46,30 H52 M58,30 H64', '#ffffff', 2.5) +
          flat(box(30, 48, 40, 26, 4), '#fff8e1', 2.5) + P.s('M50,70 Q40,62 42,56 Q46,52 50,56 Q54,52 58,56 Q60,62 50,70 Z', '#e8413a', 2) + shine(30, 44, 3, 8);
      },
      /* v */
      volcano: function (P) {
        var brown = '#a0673a', smoke = '#d8dde2';
        return shadow(50, 92, 46) + P.e(42, 12, 8, 6, smoke, 2.5) + P.e(60, 8, 9, 6, smoke, 2.5) + P.e(52, 20, 10, 7, smoke, 2.5) +
          P.s('M6,90 L38,32 L62,32 L94,90 Z', brown, 3.5) + line('M22,76 L28,68 M70,64 L76,72 M58,80 L64,84', dk(brown, 0.3), 2.5) +
          P.s('M38,32 L62,32 L66,40 Q62,52 58,42 Q54,56 50,42 Q46,52 42,42 Q38,48 35,38 Z', '#e8413a', 3) +
          P.e(50, 32, 12, 3.5, '#ff8a3d', 2.5);
      },
      /* van (second word) */
      van: function (P) {
        var wheel = function (x) { return P.e(x, 74, 10, 10, '#3d3d3d', 3) + P.e(x, 74, 4, 4, '#c9ced4', 2); };
        return shadow(50, 86, 44) + P.s('M6,72 L6,36 Q6,26 16,26 L60,26 Q68,26 74,34 L88,48 Q94,52 94,60 L94,72 Z', '#2f74d0', 3.5) +
          flat('M64,34 L74,34 L84,50 L64,50 Z', '#cfeaf8', 2.5) + flat(box(14, 34, 18, 16, 3), '#cfeaf8', 2.5) + flat(box(38, 34, 18, 16, 3), '#cfeaf8', 2.5) +
          line('M60,56 H66', INK, 2.5) + flat(box(88, 58, 6, 6, 2), '#ffd23f', 2) + wheel(26) + wheel(74);
      },
      /* w: a slice of watermelon */
      watermelon: function (P) {
        var seed = function (x, y, a) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="2" ry="3.4" fill="' + INK + '" transform="rotate(' + a + ' ' + x + ' ' + y + ')"/>'; };
        return shadow(50, 86, 40) + P.s('M6,34 A44,44 0 0 0 94,34 Z', '#2e9e44', 3.5) + '<path d="M12,34 A38,38 0 0 0 88,34 Z" fill="#f4f1d0"/>' +
          P.s('M16,34 A34,34 0 0 0 84,34 Z', '#ff5a6e', 2.5) + line('M24,70 L20,74 M50,80 L50,85 M76,70 L80,74', dk('#2e9e44', 0.3), 2) +
          seed(34, 44, -20) + seed(50, 42, 0) + seed(66, 44, 20) + seed(42, 56, -10) + seed(58, 56, 10) + seed(50, 66, 0) + shine(30, 40, 4, 2);
      },
      /* web (second word) */
      web: function (P) {
        var spokes = '', rings = '', i, j, r, pts;
        for (i = 0; i < 8; i++) spokes += line('M50,50 L' + f(50 + Math.cos(i * Math.PI / 4) * 44) + ',' + f(50 + Math.sin(i * Math.PI / 4) * 44), INK, 2);
        for (j = 1; j <= 3; j++) {
          r = j * 13; pts = [];
          for (i = 0; i <= 8; i++) pts.push(f(50 + Math.cos(i * Math.PI / 4) * r) + ',' + f(50 + Math.sin(i * Math.PI / 4) * r));
          rings += line('M' + pts.join(' L'), INK, 2);
        }
        return spokes + rings + line('M72,6 L72,22', INK, 1.5) + P.e(72, 26, 5, 5, '#2a2118', 2) + '<circle cx="70.5" cy="25" r="1.2" fill="#fff"/><circle cx="73.5" cy="25" r="1.2" fill="#fff"/>';
      },
      /* x: box (its sound comes at the end) */
      box: function (P) {
        var c = '#c8955a';
        return shadow(50, 92, 40) + P.s('M14,40 L58,40 L58,88 L14,88 Z', c, 3) + P.s('M58,40 L86,28 L86,76 L58,88 Z', dk(c, 0.15), 3) +
          P.s('M14,40 L42,28 L86,28 L58,40 Z', lt(c, 0.2), 3) + line('M28,34 L72,34', dk(c, 0.3), 3) + line('M36,40 L36,58', dk(c, 0.3), 3);
      },
      /* fox (the second X word: x at the end), facing us, so two eyes */
      fox: function (P) {
        var c = '#ff8a3d';
        return P.s('M20,34 L22,8 L42,28 Z', c, 3) + P.s('M80,34 L78,8 L58,28 Z', c, 3) +
          flat('M25,28 L26,16 L35,26 Z', INK, 0) + flat('M75,28 L74,16 L65,26 Z', INK, 0) +
          P.s('M16,30 Q50,40 84,30 Q80,64 50,88 Q20,64 16,30 Z', c, 3.5) + P.s('M28,56 Q50,64 72,56 Q64,76 50,88 Q36,76 28,56 Z', '#ffffff', 2.5) +
          '<ellipse cx="50" cy="83" rx="5.5" ry="4" fill="' + INK + '"/>' + dot(38, 46, 3.2) + dot(62, 46, 3.2);
      },
      /* y */
      yoyo: function (P) {
        return line('M50,50 Q54,24 48,4', INK, 2) + P.e(50, 56, 32, 32, '#e8413a', 3.5) + P.e(50, 56, 20, 20, dk('#e8413a', 0.15), 2.5) +
          P.e(50, 56, 7, 7, '#ffd23f', 2.5) + shine(36, 42, 6, 3);
      },
      /* yarn (second word) */
      yarn: function (P) {
        var c = '#f27ab6', s = dk(c, 0.2);
        return shadow(46, 92, 30) + line('M74,74 Q88,84 96,72', c, 3) + P.e(48, 56, 31, 31, c, 3.5) +
          line('M24,40 Q48,30 70,50 M20,56 Q46,44 76,66 M26,72 Q48,62 70,80 M38,28 Q30,56 46,86 M56,26 Q50,56 66,84', s, 2.2) + shine(36, 40, 6, 3);
      },
      /* z */
      zipper: function (P) {
        var teeth = '', i;
        for (i = 0; i < 7; i++) teeth += flat(box(i % 2 ? 50 : 44, 48 + i * 6, 6, 4, 1), '#c9ced4', 1.4);
        return P.s(box(22, 8, 22, 88, 4), '#2f74d0', 3) + P.s(box(56, 8, 22, 88, 4), '#2f74d0', 3) +
          flat('M44,8 L50,40 L56,8 Z', '#ffffff', 0) + line('M44,8 L50,40 L56,8', INK, 2.5) + teeth +
          P.s(box(40, 36, 20, 14, 4), '#9aa7b4', 3) + P.s(box(45, 48, 10, 20, 4), '#9aa7b4', 3) + P.e(50, 62, 2.5, 3, '#ffffff', 2);
      },
      /* z: a zebra facing us, so two eyes */
      zebra: function (P) {
        return P.e(30, 24, 7, 12, '#ffffff', 3) + P.e(70, 24, 7, 12, '#ffffff', 3) +
          flat('M42,18 Q50,4 58,18 L56,28 L44,28 Z', INK, 2) +
          P.s('M34,24 Q50,16 66,24 Q72,54 66,72 L34,72 Q28,54 34,24 Z', '#ffffff', 3.5) +
          '<path d="M36,34 Q44,36 46,30 M64,34 Q56,36 54,30 M34,48 Q42,50 44,44 M66,48 Q58,50 56,44 M46,24 L50,38 L54,24" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
          P.e(50, 78, 18, 13, '#6b6b6b', 3.5) + dot(43, 78, 2.4) + dot(57, 78, 2.4) +
          '<circle cx="40" cy="58" r="5.5" fill="#fff" stroke="' + INK + '" stroke-width="2"/><circle cx="60" cy="58" r="5.5" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + dot(40, 58, 3) + dot(60, 58, 3);
      },
      /* q: a queen facing us, so two eyes */
      queen: function (P) {
        return P.s('M24,52 Q22,92 34,92 L66,92 Q78,92 76,52 Q76,28 50,28 Q24,28 24,52 Z', '#8a5530', 3) +
          P.e(50, 58, 20, 23, '#f2c9a0', 3.5) + P.s('M28,40 L30,12 L40,26 L50,8 L60,26 L70,12 L72,40 Z', '#ffc533', 3.5) +
          P.e(50, 26, 3.5, 3.5, '#e8413a', 1.8) + P.e(36, 30, 2.6, 2.6, '#2f74d0', 1.6) + P.e(64, 30, 2.6, 2.6, '#2f74d0', 1.6) +
          dot(43, 55, 2.8) + dot(57, 55, 2.8) + line('M43,67 Q50,73 57,67', INK, 2.5) +
          '<ellipse cx="38" cy="64" rx="4" ry="2.5" fill="#f6a5c0" opacity="0.8"/><ellipse cx="62" cy="64" rx="4" ry="2.5" fill="#f6a5c0" opacity="0.8"/>';
      },
      /* quilt (second word) */
      quilt: function (P) {
        var cols = ['#e8413a', '#ffd23f', '#2f74d0', '#2e9e44', '#f27ab6', '#ff8a3d', '#7cc6ee', '#9b6bd6', '#ffd23f'], sq = '', i;
        for (i = 0; i < 9; i++) sq += flat('M' + (16 + (i % 3) * 23) + ',' + (16 + Math.floor(i / 3) * 23) + ' h23 v23 h-23 Z', cols[i], 2);
        return shadow(50, 92, 38) + turn(-6, 50, 50, sq + '<path d="M16,16 h69 v69 h-69 Z" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
          '<path d="M20,20 h61 v61 h-61 Z" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="3 3"/>');
      }
    };
  });
})();
