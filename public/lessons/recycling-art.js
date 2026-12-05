/* New Lessons: Recycling art (the two bins and the twelve things to sort), used by the Recycling lesson and the art preview page.
   Item list based on the City of Grand Rapids and Kent County DPW recycling guides: items must be empty, clean and loose;
   no plastic bags, no foam, no flexible plastic. Verify with the school before release.
   Loaded as its own file (never inline). It only draws: it stores and sends nothing.
   Same look as lessons-art.js: the dark outline, a gentle left-to-right gradient per colour, rounded friendly shapes.
   window.WWRecycleArt: ITEMS (the shared list: id, name, kind 'recycle' or 'trash'), itemSVG(id), binSVG('recycle' | 'trash'), ringSVG(). */
(function () {
  'use strict';
  var INK = '#2a2118';
  var FONT = "Fredoka, 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";

  /* --- colours and one picture (the same helpers as lessons-art.js) --- */
  function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function lt(c, t) { return mix(c, '#ffffff', t); }
  function dk(c, t) { return mix(c, '#000000', t); }
  var picN = 0;
  function Pic() { this.id = 'rc' + (++picN); this.defs = {}; }
  Pic.prototype.paint = function (c) {
    var k = this.id + c.slice(1);
    if (!this.defs[k]) this.defs[k] = '<linearGradient id="' + k + '" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="' + lt(c, 0.16) + '"/><stop offset="0.5" stop-color="' + c + '"/><stop offset="1" stop-color="' + dk(c, 0.2) + '"/></linearGradient>';
    return 'url(#' + k + ')';
  };
  /* a shape with the clean dark outline; eo: a shape with holes (even-odd) */
  Pic.prototype.s = function (d, c, w, eo) { return '<path d="' + d + '" fill="' + this.paint(c) + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"' + (eo ? ' fill-rule="evenodd"' : '') + '/>'; };
  Pic.prototype.e = function (cx, cy, rx, ry, c, w) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + this.paint(c) + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '"/>'; };
  Pic.prototype.svg = function (vb, body, label) {
    var d = ''; for (var k in this.defs) d += this.defs[k];
    return '<svg viewBox="' + vb + '" role="img" aria-label="' + label + '"><defs>' + d + '</defs>' + body + '</svg>';
  };
  function line(d, c, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>'; }
  function shadow(cx, cy, rx) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + (rx * 0.12).toFixed(1) + '" fill="#000" opacity="0.13"/>'; }
  function word(x, y, size, text) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + size + '" fill="' + INK + '">' + text + '</text>'; }
  function f(n) { return Math.round(n * 10) / 10; }

  /* --- the recycling symbol: three arrows chasing each other round a rounded triangle. R: size, w: band width --- */
  function recycleSym(cx, cy, R, col, w) {
    var V = [[0, -R], [R * 0.866, R * 0.5], [-R * 0.866, R * 0.5]];
    function at(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    function P(p) { return f(p[0]) + ',' + f(p[1]); }
    var A = V[2], B = V[0], C = V[1];   /* one arrow: in along A->B, round the corner at B, out along B->C */
    var u = [(C[0] - B[0]) / (R * 1.732), (C[1] - B[1]) / (R * 1.732)], n = [-u[1], u[0]], hw = w * 1.15;
    var band = 'M' + P(at(A, B, 0.6)) + ' L' + P(at(A, B, 0.82)) + ' Q' + P(B) + ' ' + P(at(B, C, 0.18)) + ' L' + P(at(B, C, 0.34));
    var b0 = at(B, C, 0.3), tip = at(B, C, 0.5);
    var head = 'M' + P([b0[0] + n[0] * hw, b0[1] + n[1] * hw]) + ' L' + P(tip) + ' L' + P([b0[0] - n[0] * hw, b0[1] - n[1] * hw]) + ' Z';
    var one = line(band, INK, w + 5) + line(band, col, w) + '<path d="' + head + '" fill="' + col + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>';
    return '<g transform="translate(' + cx + ' ' + cy + ')">' + [0, 120, 240].map(function (a) { return '<g transform="rotate(' + a + ')">' + one + '</g>'; }).join('') + '</g>';
  }
  /* the ring of three curved arrows that spins round the recycling bin (centred on 0,0, radius 88) */
  function ringSVG(label) {
    var r = 88, s = '', i;
    function pt(a) { return [f(r * Math.cos(a * Math.PI / 180)), f(r * Math.sin(a * Math.PI / 180))]; }
    for (i = 0; i < 3; i++) {
      var a0 = i * 120 - 80, a1 = a0 + 84, p0 = pt(a0), p1 = pt(a1);
      var arc = 'M' + p0.join(',') + ' A' + r + ',' + r + ' 0 0 1 ' + p1.join(',');
      var tipA = a1 + 17, tp = pt(tipA), rad = a1 * Math.PI / 180, bx = r * Math.cos(rad), by = r * Math.sin(rad), nx = Math.cos(rad), ny = Math.sin(rad);
      var head = 'M' + f(bx + nx * 16) + ',' + f(by + ny * 16) + ' L' + tp.join(',') + ' L' + f(bx - nx * 16) + ',' + f(by - ny * 16) + ' Z';
      s += line(arc, INK, 16) + line(arc, '#3fb08a', 10) + '<path d="' + head + '" fill="#3fb08a" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
    }
    return '<svg viewBox="-110 -110 220 220" role="img" aria-label="' + (label || 'Recycling arrows') + '">' + s + '</svg>';
  }

  /* --- the two bins (160 x 210). The word on each matters: the lesson never depends on colour alone --- */
  function recycleBin(p) {
    var c = '#2f7fd6', q = dk(c, 0.3), s = shadow(80, 202, 64);
    s += p.e(36, 194, 10, 10, '#4a4540') + p.e(124, 194, 10, 10, '#4a4540');
    s += p.s('M14,44 H146 L136,186 Q135,195 126,195 H34 Q25,195 24,186 Z', c);
    s += line('M40,54 L44,128', q, 2.5) + line('M120,54 L116,128', q, 2.5);
    s += p.s('M8,26 Q8,17 17,17 H143 Q152,17 152,26 V40 Q152,46 146,46 H14 Q8,46 8,40 Z', dk(c, 0.18));
    s += p.s('M62,17 V10 Q62,6 66,6 H94 Q98,6 98,10 V17', dk(c, 0.18), 3);
    s += recycleSym(80, 96, 27, '#ffffff', 8);
    s += p.s('M32,142 Q32,136 38,136 H122 Q128,136 128,142 V166 Q128,172 122,172 H38 Q32,172 32,166 Z', '#ffffff', 2.5) + word(80, 163, 25, 'Recycle');
    return s;
  }
  function trashBin(p) {
    var c = '#9aa3ad', q = dk(c, 0.25), s = shadow(80, 202, 60), x;
    s += p.s('M24,66 H136 L130,188 Q129,197 120,197 H40 Q31,197 30,188 Z', c);
    for (x = 0; x < 6; x++) { var xt = 40 + x * 16, xb = 44 + x * 14.4; s += line('M' + xt + ',80 L' + f(xb) + ',186', q, 2.5); }
    s += p.s('M20,64 H140 V78 H20 Z', dk(c, 0.12), 3);
    s += p.s('M12,64 Q12,52 26,50 Q80,30 134,50 Q148,52 148,64 Z', dk(c, 0.2));
    s += line('M62,42 Q62,24 80,24 Q98,24 98,42', INK, 10) + line('M62,42 Q62,24 80,24 Q98,24 98,42', dk(c, 0.1), 5);
    s += p.s('M32,112 Q32,106 38,106 H122 Q128,106 128,112 V140 Q128,146 122,146 H38 Q32,146 32,140 Z', '#ffffff', 2.5) + word(80, 135, 28, 'Trash');
    return s;
  }
  function binSVG(kind, label) {
    var p = new Pic();
    return kind === 'trash' ? p.svg('0 0 160 210', trashBin(p), label || 'The trash bin') : p.svg('0 0 160 210', recycleBin(p), label || 'The recycling bin');
  }

  /* --- the twelve things to sort, each in a 100 x 100 space --- */
  var DRAW = {
    'milk-jug': function (p) {
      var s = shadow(50, 94, 32);
      s += p.s('M38,24 H58 V30 Q72,32 80,44 V86 Q80,93 73,93 H27 Q20,93 20,86 V48 Q20,38 32,33 L38,30 Z M63,40 Q63,37 66,37 H69 Q73,37 73,42 V55 Q73,58 70,58 H66 Q63,58 63,55 Z', '#f3f6f9', 3, true);
      s += p.s('M37,13 Q37,10 40,10 H56 Q59,10 59,13 V24 H37 Z', '#2f74d0', 3) + line('M42,13 V22 M47,13 V22 M52,13 V22', '#1f4f96', 1.8);
      s += p.s('M20,60 H80 V80 H20 Z', '#4fb4e8', 2.5);
      /* black cow spots on the band: milk */
      s += '<path d="M23,63 Q31,60 40,63 Q45,67 41,72 Q36,78 28,76 Q22,74 22,69 Q21,65 23,63 Z M52,73 Q55,70 59,72 Q61,76 57,77 Q53,78 52,75 Z M63,62 Q70,61 75,64 Q77,69 72,70 Q68,72 66,69 Q62,67 63,62 Z" fill="#1f1a17"/>';
      return s + line('M26,46 V54', '#ffffff', 3);
    },
    'pop-can': function (p) {
      var c = '#ff8a3d', s = shadow(50, 94, 24);
      s += p.s('M30,24 Q30,17 37,15 H63 Q70,17 70,24 V84 Q70,91 63,93 H37 Q30,91 30,84 Z', c);
      s += line('M31,34 H69', dk(c, 0.25), 2.5) + line('M31,76 H69', dk(c, 0.25), 2.5);
      /* a plain white star */
      var st = '', i, a, r;
      for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; r = i % 2 ? 6 : 14; st += (i ? ' L' : 'M') + f(50 + r * Math.cos(a)) + ',' + f(55 + r * Math.sin(a)); }
      s += '<path d="' + st + ' Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>';
      s += p.s('M31,84 H69 Q69,91 62,93 H38 Q31,91 31,84 Z', '#d6dadf', 2.5);
      s += p.e(50, 18, 18, 5, '#d6dadf', 2.5);
      s += '<ellipse cx="54" cy="17.5" rx="5" ry="2" fill="' + INK + '"/>' + p.s('M43,16 Q43,13.5 46,13.5 H51 Q53.5,13.5 53.5,16 Q53.5,18.5 51,18.5 H46 Q43,18.5 43,16 Z', '#aeb4bb', 1.8);
      return s + line('M36,28 V78', '#ffffff', 3, ' opacity="0.6"');
    },
    'glass-jar': function (p) {
      var s = shadow(50, 94, 30);
      s += p.s('M28,30 H72 Q80,34 80,46 V84 Q80,92 72,92 H28 Q20,92 20,84 V46 Q20,34 28,30 Z', '#bfe6e2');
      s += line('M28,50 V80', '#ffffff', 5) + line('M36,46 V56', '#ffffff', 3.5) + line('M71,60 V82', '#ffffff', 3, ' opacity="0.7"');
      s += p.s('M24,15 Q24,12 27,12 H73 Q76,12 76,15 V28 Q76,31 73,31 H27 Q24,31 24,28 Z', '#e5b23a');
      return s + line('M31,16 V27 M38,16 V27 M45,16 V27 M52,16 V27 M59,16 V27 M66,16 V27', dk('#e5b23a', 0.3), 1.8);
    },
    'cardboard-box': function (p) {
      var c = '#d09a5f', s = shadow(50, 93, 40);
      s += p.s('M64,46 L88,32 V76 L64,91 Z', dk(c, 0.18));
      s += p.s('M10,46 L34,32 H88 L64,46 Z', lt(c, 0.18));
      s += p.s('M10,46 H64 V91 H10 Z', c);
      s += p.s('M33,46 H43 L67,32 H57 Z', '#efd9a4', 2) + p.s('M33,46 H43 V60 H33 Z', '#efd9a4', 2);
      return s + line('M16,82 H30', dk(c, 0.3), 2) + line('M70,70 L82,63', dk(c, 0.35), 2);
    },
    'newspaper': function (p) {
      var s = shadow(50, 94, 36);
      s += p.s('M26,10 H88 V82 H26 Z', '#e4ded0');
      s += p.s('M14,18 H78 V90 H14 Z', '#f6f3ea');
      s += '<rect x="20" y="24" width="52" height="8" rx="2" fill="#4a4540"/>';
      s += p.s('M20,38 H42 V60 H20 Z', '#9fd0ec', 2) + p.s('M21,59 L28,48 L33,54 L36,50 L41,59 Z', '#3fb08a', 1.6) + '<circle cx="36" cy="44" r="3" fill="#ffd640"/>';
      [40, 46, 52, 58].forEach(function (y) { s += line('M47,' + y + ' H72', '#8a857c', 2.2); });
      [66, 72, 78, 84].forEach(function (y, i) { s += line('M20,' + y + ' H' + (i === 3 ? 52 : 72), '#8a857c', 2.2); });
      return s;
    },
    'cereal-box': function (p) {
      var c = '#ffc533', s = shadow(50, 95, 32);
      s += p.s('M70,12 L82,5 V86 L70,93 Z', '#e8862a');
      s += p.s('M24,12 L36,5 H82 L70,12 Z', lt(c, 0.25));
      s += p.s('M24,12 H70 V93 H24 Z', c);
      s += p.s('M29,19 H65 V35 H29 Z', '#e8413a', 2.5);
      [[38, 56], [47, 52], [56, 56], [42, 63], [52, 62]].forEach(function (o) { s += '<circle cx="' + o[0] + '" cy="' + o[1] + '" r="4.2" fill="none" stroke="#b5651d" stroke-width="3"/>'; });
      return s + p.s('M29,62 H65 Q63,82 47,83 Q31,82 29,62 Z', '#4fb4e8', 2.5);
    },
    'plastic-bag': function (p) {
      var s = shadow(50, 95, 34);
      s += p.s('M24,32 V14 Q24,8 30,8 Q37,8 37,14 V32 H63 V14 Q63,8 70,8 Q76,8 76,14 V32 Q85,36 85,52 V85 Q85,92 77,92 H23 Q15,92 15,85 V52 Q15,36 24,32 Z M28.5,15 Q28.5,12.5 30.5,12.5 Q32.5,12.5 32.5,15 V30 H28.5 Z M67.5,15 Q67.5,12.5 69.5,12.5 Q71.5,12.5 71.5,15 V30 H67.5 Z', '#f1f4f7', 3, true);
      s += line('M26,48 L36,60 M64,44 L74,52 M40,74 L54,82 M58,64 L68,76 M24,70 L30,80', '#b9c2cc', 2);
      return s + line('M21,50 V74', '#ffffff', 4);
    },
    'foam-cup': function (p) {
      var c = '#f4ebd3', s = shadow(50, 95, 24), i, x, y, t;
      function rnd(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
      /* soft, slightly bulging sides, an empty cup (the inside shows at the top) */
      s += p.s('M18,20 Q16,58 31,89 Q32,93 37,93 H63 Q68,93 69,89 Q84,58 82,20 Z', c);
      /* the bumpy foam: lots of tiny speckles spread evenly over the cup */
      for (i = 0; i < 170; i++) {
        y = 26 + rnd(i) * 64; t = (y - 20) / 73; var half = 32 - t * 15; x = 50 + (rnd(i + 500) * 2 - 1) * (half - 3.5);
        s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + (i % 3 ? 0.85 : 1.25) + '" fill="' + (i % 4 ? '#cfc19b' : '#fffaf0') + '"/>';
      }
      /* a thick, rounded rolled rim, and the inside of the cup */
      s += p.e(50, 19, 35, 9, lt(c, 0.3), 3);
      s += '<ellipse cx="50" cy="19" rx="27.5" ry="5" fill="#ddd0ab" stroke="' + INK + '" stroke-width="2"/>';
      return s + line('M26,30 Q25,58 35,84', '#fffaf0', 3.5, ' opacity="0.8"');
    },
    'banana-peel': function (p) {
      var c = '#ffd23f', in2 = '#fff3c2', s = shadow(50, 90, 40);
      function flap(d, inner) { return p.s(d, c) + line(inner, in2, 3.5); }
      s += flap('M43,52 Q24,58 10,78 Q8,85 16,84 Q30,72 46,62 Z', 'M40,58 Q26,66 16,79');
      s += flap('M57,52 Q76,58 90,78 Q92,85 84,84 Q70,72 54,62 Z', 'M60,58 Q74,66 84,79');
      s += flap('M44,58 Q34,74 30,90 Q35,95 39,90 Q45,76 50,62 Z', 'M42,66 Q37,78 34,88');
      s += flap('M56,58 Q66,74 70,90 Q65,95 61,90 Q55,76 50,62 Z', 'M58,66 Q63,78 66,88');
      s += p.s('M41,58 Q39,34 50,22 Q61,34 59,58 Q50,63 41,58 Z', c);
      s += line('M45,30 Q43,42 45,54', lt(c, 0.5), 2.5);
      s += p.e(50, 21, 4.5, 3.2, '#6b4a2a', 2) + '<circle cx="54" cy="44" r="1.6" fill="#8a6a2a"/><circle cx="22" cy="74" r="1.6" fill="#8a6a2a"/><circle cx="78" cy="72" r="1.6" fill="#8a6a2a"/>';
      return s;
    },
    'chip-bag': function (p) {
      var s = shadow(50, 96, 32), i, top = 'M20,20', bot = '';
      for (i = 0; i <= 15; i++) top += ' L' + (20 + i * 4) + ',' + (i % 2 ? 10 : 13);
      top += ' L80,20 Z';
      for (i = 15; i >= 0; i--) bot += ' L' + (20 + i * 4) + ',' + (i % 2 ? 93 : 90);
      s += p.s('M22,20 H78 Q86,52 78,84 H22 Q14,52 22,20 Z', '#2f74d0');
      s += p.s(top, '#1f5bb0', 2.5) + p.s('M20,83 H80' + bot + ' Z', '#1f5bb0', 2.5);
      s += p.s('M28,30 H72 V44 H28 Z', '#ffc533', 2.5) + line('M33,37 H67', '#e8413a', 4);
      s += '<g transform="rotate(-20 40 64)">' + p.e(40, 64, 10, 7, '#f5c542', 2.5) + '</g><g transform="rotate(15 60 66)">' + p.e(60, 66, 10, 7, '#f5c542', 2.5) + '</g>' + p.e(50, 57, 10, 7, '#f7d060', 2.5);
      return s + line('M25,30 Q22,52 25,76', '#ffffff', 3, ' opacity="0.6"');
    },
    'napkin': function (p) {
      var s = shadow(50, 92, 36);
      /* a soft square napkin, a little turned, folded once corner to corner (one half a touch darker), with a stitched border */
      s += '<g transform="rotate(-8 50 52)">';
      s += p.s('M20,20 Q50,17 80,20 Q83,50 80,80 Q50,83 20,80 Q17,50 20,20 Z', '#ffffff');
      s += '<path d="M80,20 Q83,50 80,80 Q50,83 20,80 Z" fill="#e6ebf0"/>';
      s += line('M20,20 Q50,17 80,20 Q83,50 80,80 Q50,83 20,80 Q17,50 20,20 Z', INK, 3);
      s += line('M27,27 Q50,25 73,27 Q75,50 73,73 Q50,75 27,73 Q25,50 27,27 Z', '#7fa3c4', 2, ' stroke-dasharray="3.2 2.8"');
      s += line('M80,20 L20,80', '#b9c4cf', 2.4);
      s += '<path d="M33,40 q4,-3 7,0 q2,4 -2,6 q-5,1 -6,-2 q0,-3 1,-4 Z" fill="#d9473a" opacity="0.85"/>';
      return s + '</g>';
    },
    'plastic-straw': function (p) {
      var main = 'M24,90 L58,34', top = 'M66,27 L86,17', bend = 'M58,34 Q60,29 66,27';
      var s = shadow(50, 94, 26);
      s += line(main + ' ' + bend + ' L86,17', INK, 15);
      s += line(main + ' ' + bend + ' L86,17', '#ffffff', 9.5);
      s += line(main, '#e8413a', 9.5, ' stroke-dasharray="7 7" stroke-linecap="butt"') + line(top, '#e8413a', 9.5, ' stroke-dasharray="7 7" stroke-linecap="butt"');
      return s + line('M55,33 L61,37 M57,30 L63,33 M60,27 L65,30', '#9aa3ad', 1.6);
    }
  };
  /* the shared list for every Recycling activity: 6 to recycle, 6 for the trash */
  var ITEMS = [
    ['milk-jug', 'A milk jug', 'recycle'], ['pop-can', 'A pop can', 'recycle'], ['glass-jar', 'A glass jar', 'recycle'],
    ['cardboard-box', 'A cardboard box', 'recycle'], ['newspaper', 'A newspaper', 'recycle'], ['cereal-box', 'A cereal box', 'recycle'],
    ['plastic-bag', 'A plastic bag', 'trash'], ['foam-cup', 'A foam cup', 'trash'], ['banana-peel', 'A banana peel', 'trash'],
    ['chip-bag', 'A chip bag', 'trash'], ['napkin', 'A napkin', 'trash'], ['plastic-straw', 'A plastic straw', 'trash']
  ].map(function (a) { return Object.freeze({ id: a[0], name: a[1], kind: a[2] }); });
  function itemSVG(id, label) {
    var it = ITEMS.filter(function (x) { return x.id === id; })[0], p = new Pic();
    if (!it) return '';
    return p.svg('0 0 100 100', DRAW[id](p), label || it.name);
  }
  window.WWRecycleArt = Object.freeze({ ITEMS: Object.freeze(ITEMS), itemSVG: itemSVG, binSVG: binSVG, ringSVG: ringSVG });
})();
