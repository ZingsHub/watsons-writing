/* New Lessons: Draw a Person, the pictures. Loaded as its own file (never inline), before draw-person.js.
   window.WWDrawArt:
     personSVG(label): the hub card, the teacher's stick person (oval head with ears and a nose, egg-shaped body, arms up with five fingers on each hand).
     SHIRTS, SKINS, HAIR_COLORS: [name, color] lists for Decorate (8 each).
     HAIR, HATS: the stickers, as SVG path data in "head units": the head is a circle of radius 1 at 0,0 (y down), so the
       same shapes fit any head he drew (stretched to his head's box) and also draw the buttons. Each sticker is a list of
       [path, fill] layers; fill 'hair' takes the hair color. HAIR[id] = { back: [...], front: [...] } (back goes behind his head).
     drawSticker(ctx, layers, hairColor, frame, lineWidth): paints layers on a canvas onto a head frame { cx, cy, rx, ry },
       outlines the same width however the head is stretched. Layers marked merge get one outline round all of them
       (outlines first, then the fills on top), like a cut-out sticker.
     headSVG(opts): a small head for the buttons, with { skin, hair, hairColor, hat }.
     tabSVG(name): the tab pictures (shirt, skin, hair, hat).
   Same style as the other lesson art: dark outline #2a2118, round joins. */
(function () {
  'use strict';
  var INK = '#2a2118', LINE = '#2f74d0';

  function personSVG(label) {
    var aria = label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"';
    /* the marker lines: a dark edge under a bright stroke, like a crayon line on paper */
    function stick(d) {
      return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + LINE + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    /* the teacher's stick person: arms up, a small hand at the end of each with five fingers spread away from the arm */
    function hand(cx, cy, dx, dy) {
      var base = Math.atan2(dy, dx), d = '', s = '';
      for (var i = -2; i <= 2; i++) {
        var t = base + i * 0.56, c = Math.cos(t), n = Math.sin(t);
        d += 'M' + (cx + c * 10).toFixed(1) + ',' + (cy + n * 10).toFixed(1) + ' L' + (cx + c * 21).toFixed(1) + ',' + (cy + n * 21).toFixed(1) + ' ';
      }
      s = '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="7.5" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + LINE + '" stroke-width="3.5" stroke-linecap="round"/>';
      return s + '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="#ffd9b8" stroke="' + INK + '" stroke-width="3"/>';
    }
    return '<svg viewBox="0 0 200 240"' + aria + '>' +
      /* a little sparkle on each side */
      '<path d="M22,140 l4,10 10,4 -10,4 -4,10 -4,-10 -10,-4 10,-4 Z" fill="#ffc533" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M176,128 l3,7 7,3 -7,3 -3,7 -3,-7 -7,-3 7,-3 Z" fill="#ffc533" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      stick('M88,160 L76,204') + stick('M112,160 L124,204') +   /* legs */
      '<ellipse cx="70" cy="210" rx="15" ry="8" fill="#e8413a" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="130" cy="210" rx="15" ry="8" fill="#e8413a" stroke="' + INK + '" stroke-width="3"/>' +
      stick('M78,108 L50,88') + stick('M122,108 L150,88') +      /* arms, raised */
      hand(43, 83, -28, -20) + hand(157, 83, 28, -20) +
      stick('M100,92 C121,92 128,116 128,132 C128,152 116,162 100,162 C84,162 72,152 72,132 C72,116 79,92 100,92 Z') +   /* the egg-shaped body */
      /* the head: a big oval, ears at eye level, and a smiling face with a nose */
      '<ellipse cx="73" cy="51" rx="7" ry="10" fill="#ffd9b8" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="127" cy="51" rx="7" ry="10" fill="#ffd9b8" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="100" cy="52" rx="27" ry="32" fill="#ffd9b8" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="90" cy="46" rx="4.2" ry="5.4" fill="' + INK + '"/><ellipse cx="110" cy="46" rx="4.2" ry="5.4" fill="' + INK + '"/>' +
      '<circle cx="91.4" cy="44" r="1.5" fill="#fff"/><circle cx="111.4" cy="44" r="1.5" fill="#fff"/>' +
      '<ellipse cx="100" cy="57" rx="3.6" ry="3" fill="#e89a7a" stroke="' + INK + '" stroke-width="2"/>' +
      '<ellipse cx="82" cy="62" rx="5.5" ry="3.4" fill="#ff9e9e" opacity="0.7"/><ellipse cx="118" cy="62" rx="5.5" ry="3.4" fill="#ff9e9e" opacity="0.7"/>' +
      '<path d="M88,66 Q100,78 112,66" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>';
  }

  /* ---------- Decorate: colors ---------- */
  var SHIRTS = [['red', '#e8413a'], ['orange', '#ff8a3d'], ['yellow', '#ffd23f'], ['green', '#3fb04a'], ['teal', '#2bb3b1'], ['blue', '#2f74d0'], ['purple', '#8b5cf6'], ['pink', '#f27ab6']];
  /* skin: very light to very deep, natural shades */
  var SKINS = [['skin 1', '#fbe3d0'], ['skin 2', '#f3cfb0'], ['skin 3', '#e6b48c'], ['skin 4', '#cf9a6c'], ['skin 5', '#b47a4e'], ['skin 6', '#8e5a36'], ['skin 7', '#6a4127'], ['skin 8', '#432a1b']];
  var HAIR_COLORS = [['black', '#26211d'], ['dark brown', '#4a2e1c'], ['brown', '#7b4a26'], ['blond', '#f0c75a'], ['red', '#c8502a'], ['gray', '#a19d97'], ['blue', '#3f7ee8'], ['pink', '#f27ab6']];

  /* ---------- the stickers, in head units (head = circle of radius 1 at 0,0) ---------- */
  function el(cx, cy, rx, ry) { return 'M' + (cx + rx) + ' ' + cy + ' A' + rx + ' ' + ry + ' 0 1 0 ' + (cx - rx) + ' ' + cy + ' A' + rx + ' ' + ry + ' 0 1 0 ' + (cx + rx) + ' ' + cy + ' Z'; }
  /* the top of the head, a little bigger than the head, so it covers a wobbly line */
  var TOP = 'M-1.14 0.02 C-1.14 -0.64 -0.64 -1.16 0 -1.16 C0.64 -1.16 1.14 -0.64 1.14 0.02';
  function curls() {
    var out = [[TOP + ' Q0.96 -0.5 0 -0.56 Q-0.96 -0.5 -1.14 0.02 Z', 'hair']], i;
    for (i = 0; i < 9; i++) {
      var a = Math.PI * (1.06 + 0.88 * i / 8), r = 0.3;
      out.push([el(+(1.02 * Math.cos(a)).toFixed(3), +(1.02 * Math.sin(a)).toFixed(3), r, r), 'hair']);
    }
    out.merge = true;   /* one outline round all the curls together, no lines inside */
    return out;
  }
  var HAIR = {
    none: { back: [], front: [] },
    short: { back: [], front: [[TOP + ' Q1.06 -0.32 0.82 -0.46 Q0.5 -0.64 0.2 -0.46 Q-0.1 -0.68 -0.42 -0.48 Q-0.8 -0.54 -0.98 -0.28 Q-1.1 -0.14 -1.14 0.02 Z', 'hair']] },
    long: {
      back: [['M-1.16 -0.1 C-1.24 0.6 -1.34 1.2 -1.22 1.6 Q-0.6 1.76 0 1.64 Q0.6 1.76 1.22 1.6 C1.34 1.2 1.24 0.6 1.16 -0.1 Z', 'hair']],
      front: [[TOP + ' L1.16 0.56 Q1.02 0.64 0.92 0.36 Q0.84 -0.28 0.4 -0.52 Q0 -0.4 -0.4 -0.52 Q-0.84 -0.28 -0.92 0.36 Q-1.02 0.64 -1.16 0.56 Z', 'hair']]
    },
    curly: { back: [], front: curls() },
    pigtails: {
      back: [[el(-1.38, 0.2, 0.36, 0.56), 'hair'], [el(1.38, 0.2, 0.36, 0.56), 'hair']],
      front: [[TOP + ' Q1.02 -0.36 0.62 -0.56 Q0.3 -0.72 0 -0.5 Q-0.3 -0.72 -0.62 -0.56 Q-1.02 -0.36 -1.14 0.02 Z', 'hair'],
        [el(-1.12, -0.06, 0.15, 0.15), '#e8413a'], [el(1.12, -0.06, 0.15, 0.15), '#e8413a']]
    },
    spiky: { back: [], front: [['M-1.14 0.02 L-1.24 -0.6 L-0.88 -0.64 L-0.88 -1.12 L-0.46 -0.96 L-0.2 -1.42 L0.1 -1.02 L0.46 -1.34 L0.62 -0.88 L1.02 -1.02 L0.94 -0.6 L1.24 -0.6 L1.14 0.02 Q1.0 -0.36 0.6 -0.5 Q0 -0.38 -0.6 -0.5 Q-1.0 -0.36 -1.14 0.02 Z', 'hair']] }
  };
  var HAIR_IDS = ['short', 'long', 'curly', 'pigtails', 'spiky', 'none'];
  var HATS = {
    none: [],
    beanie: [['M-1.12 -0.44 C-1.12 -1.0 -0.62 -1.34 0 -1.34 C0.62 -1.34 1.12 -1.0 1.12 -0.44 Z', '#e8413a'],
      ['M-1.2 -0.66 Q0 -0.78 1.2 -0.66 L1.2 -0.34 Q0 -0.46 -1.2 -0.34 Z', '#fff1c9'],
      [el(0, -1.4, 0.24, 0.24), '#ffffff']],
    cap: [['M-1.08 -0.4 C-1.08 -0.98 -0.6 -1.26 0 -1.26 C0.6 -1.26 1.08 -0.98 1.08 -0.4 Q0 -0.52 -1.08 -0.4 Z', '#2f74d0'],
      ['M0.3 -0.48 Q1.02 -0.6 1.66 -0.4 Q1.62 -0.26 1.04 -0.28 Q0.64 -0.3 0.3 -0.36 Z', '#1f5aa8'],
      [el(0, -1.26, 0.11, 0.08), '#1f5aa8']],
    crown: [['M-0.88 -0.5 L-0.98 -1.42 L-0.5 -1.02 L0 -1.6 L0.5 -1.02 L0.98 -1.42 L0.88 -0.5 Q0 -0.64 -0.88 -0.5 Z', '#ffc533'],
      [el(0, -0.82, 0.13, 0.13), '#e8413a'], [el(-0.52, -0.78, 0.1, 0.1), '#2f74d0'], [el(0.52, -0.78, 0.1, 0.1), '#2f74d0']],
    cowboy: [['M-0.7 -0.5 C-0.78 -1.1 -0.62 -1.4 -0.28 -1.3 Q0 -1.14 0.28 -1.3 C0.62 -1.4 0.78 -1.1 0.7 -0.5 Z', '#b27a45'],
      ['M-0.72 -0.74 L0.72 -0.74 L0.71 -0.56 L-0.71 -0.56 Z', '#5a3a22'],
      ['M-1.7 -0.78 Q-1.5 -0.36 0 -0.4 Q1.5 -0.36 1.7 -0.78 Q1.3 -0.52 0.7 -0.6 Q0 -0.66 -0.7 -0.6 Q-1.3 -0.52 -1.7 -0.78 Z', '#b27a45']]
  };
  var HAT_IDS = ['none', 'beanie', 'cap', 'crown', 'cowboy'];
  var NAMES = { short: 'Short hair', long: 'Long hair', curly: 'Curly hair', pigtails: 'Pigtails', spiky: 'Spiky hair', none: 'None',
    beanie: 'Winter hat', cap: 'Baseball cap', crown: 'Crown', cowboy: 'Cowboy hat' };

  /* paint sticker layers on a canvas onto his head (frame: center and half sizes, in the canvas's current units) */
  function drawSticker(c, layers, hairColor, f, lw) {
    var m = { a: f.rx, b: 0, c: 0, d: f.ry, e: f.cx, f: f.cy };
    function one(ly, fill, line, w) {
      var p = new Path2D(), src = new Path2D(ly[0]);
      if (p.addPath) p.addPath(src, m);
      c.save();
      c.fillStyle = ly[1] === 'hair' ? hairColor : ly[1]; c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round';
      if (p.addPath) { if (fill) c.fill(p); if (line) c.stroke(p); }
      else { c.translate(f.cx, f.cy); c.scale(f.rx, f.ry); c.lineWidth = w * 2 / (f.rx + f.ry); if (fill) c.fill(src); if (line) c.stroke(src); }   /* older browsers */
      c.restore();
    }
    if (layers.merge) { layers.forEach(function (ly) { one(ly, false, true, lw * 2); }); layers.forEach(function (ly) { one(ly, true, false, 0); }); }
    else layers.forEach(function (ly) { one(ly, true, true, lw); });
  }

  function layersSVG(layers, hairColor, sw) {
    function fill(ly) { return ly[1] === 'hair' ? hairColor : ly[1]; }
    if (layers.merge) return layers.map(function (ly) { return '<path d="' + ly[0] + '" fill="none" stroke="' + INK + '" stroke-width="' + sw * 2 + '" stroke-linejoin="round"/>'; }).join('') +
      layers.map(function (ly) { return '<path d="' + ly[0] + '" fill="' + fill(ly) + '"/>'; }).join('');
    return layers.map(function (ly) { return '<path d="' + ly[0] + '" fill="' + fill(ly) + '" stroke="' + INK + '" stroke-width="' + sw + '" stroke-linejoin="round"/>'; }).join('');
  }
  /* a small head for the buttons: { skin, hair, hairColor, hat } */
  function headSVG(o) {
    var sw = 0.1, h = HAIR[o.hair || 'none'], hc = o.hairColor || HAIR_COLORS[1][1];
    return '<svg viewBox="-1.85 -1.8 3.7 3.7" aria-hidden="true">' +
      layersSVG(h.back, hc, sw) +
      '<circle cx="0" cy="0" r="1" fill="' + (o.skin || '#f3cfb0') + '" stroke="' + INK + '" stroke-width="' + sw + '"/>' +
      '<circle cx="-0.36" cy="-0.12" r="0.11" fill="' + INK + '"/><circle cx="0.36" cy="-0.12" r="0.11" fill="' + INK + '"/>' +
      '<path d="M-0.38 0.32 Q0 0.66 0.38 0.32" fill="none" stroke="' + INK + '" stroke-width="' + sw + '" stroke-linecap="round"/>' +
      layersSVG(h.front, hc, sw) + layersSVG(HATS[o.hat || 'none'], hc, sw) + '</svg>';
  }
  function tabSVG(name) {
    if (name === 'shirt') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 6 L5 11 L8 19 L12 17 L12 35 L28 35 L28 17 L32 19 L35 11 L27 6 Q20 11 13 6 Z" fill="#e8413a" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    if (name === 'skin') return '<svg viewBox="0 0 40 40" aria-hidden="true">' + [[11, 13, SKINS[0][1]], [27, 11, SKINS[2][1]], [12, 28, SKINS[5][1]], [28, 28, SKINS[7][1]]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="8" fill="' + s[2] + '" stroke="' + INK + '" stroke-width="2.5"/>'; }).join('') + '</svg>';
    if (name === 'hair') return headSVG({ hair: 'curly', hairColor: HAIR_COLORS[4][1] });
    return headSVG({ hat: 'beanie' });
  }

  window.WWDrawArt = Object.freeze({
    personSVG: personSVG, SHIRTS: SHIRTS, SKINS: SKINS, HAIR_COLORS: HAIR_COLORS, HAIR: HAIR, HAIR_IDS: HAIR_IDS, HATS: HATS, HAT_IDS: HAT_IDS, NAMES: NAMES,
    drawSticker: drawSticker, headSVG: headSVG, tabSVG: tabSVG
  });
})();
