/* New Lessons: Draw a Person, the pictures. Loaded as its own file (never inline), before draw-person.js.
   window.WWDrawArt:
     personSVG(label): the hub card, the teacher's stick person (oval head with ears and a nose, egg-shaped body, arms up with five fingers on each hand).
     SHIRTS, SKINS, HAIR_COLORS, DRESS_COLORS: [name, color] lists for Decorate (8 each); FRAME_COLORS (6, glasses);
       DRAW_COLORS (10) and DRAW_WIDTHS (3, in drawing units) for the Draw tab.
     HAIR, HATS: the stickers, as SVG path data in "head units": the head is a circle of radius 1 at 0,0 (y down), so the
       same shapes fit any head he drew (stretched to his head's box) and also draw the buttons. Each sticker is a list of
       [path, fill] layers; a fill can be a color name token ('hair', 'frame', 'lens', 'dress') that takes the chosen color.
       HAIR[id] = { back: [...], front: [...] } (back goes behind his head).
     GLASSES: in "glasses units": the two lens centers at -1,0 and 1,0, so they fit any pair of eyes (scaled to half the
       distance between his eyes and turned with them). Frames are rings (a hole for the lens) so the eyes show through.
     dressLayers(style, body, knee, ankle): a dress in drawing units, built round the body he drew ({ cx, cy, rx, ry }),
       from the top of his body down to his knees (the long one to his ankles).
     drawSticker(ctx, layers, colors, frame, lineWidth): paints layers on a canvas onto a frame { cx, cy, rx, ry, rot },
       outlines the same width however the frame is stretched. colors: the hair color, or { hair, frame, lens, dress }.
       Layers marked merge get one outline round all of them (outlines first, then the fills on top), like a cut-out sticker.
     headSVG(opts): a small head for the buttons, with { skin, hair, hairColor, hat, glasses, glassesColor }.
     dressSVG(style, color): a small dress for the buttons.
     tabSVG(name): the tab pictures (shirt, skin, hair, hat, glasses, dress, draw).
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
  var FRAME_COLORS = [['black', '#26211d'], ['red', '#e8413a'], ['blue', '#2f74d0'], ['purple', '#8b5cf6'], ['pink', '#f27ab6'], ['gold', '#ffc533']];
  var DRESS_COLORS = [['red', '#e8413a'], ['orange', '#ff8a3d'], ['yellow', '#ffd23f'], ['green', '#3fb04a'], ['teal', '#2bb3b1'], ['blue', '#2f74d0'], ['purple', '#8b5cf6'], ['pink', '#f27ab6']];
  var DRAW_COLORS = [['red', '#e8413a'], ['orange', '#ff8a3d'], ['yellow', '#ffd23f'], ['lime', '#8fd14f'], ['green', '#2e9e46'], ['sky blue', '#4fc3f7'], ['blue', '#2f5fd0'], ['purple', '#8b5cf6'], ['pink', '#f25ca8'], ['brown', '#8b5a2b']];
  var DRAW_WIDTHS = [['thin', 1.4], ['medium', 2.8], ['thick', 5]];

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

  /* ---------- glasses, in glasses units (lens centers at -1,0 and 1,0) ---------- */
  function n3(v) { return +v.toFixed(3); }
  function elRev(cx, cy, rx, ry) { return 'M' + (cx + rx) + ' ' + cy + ' A' + rx + ' ' + ry + ' 0 1 1 ' + (cx - rx) + ' ' + cy + ' A' + rx + ' ' + ry + ' 0 1 1 ' + (cx + rx) + ' ' + cy + ' Z'; }
  function rrect(cx, cy, hw, hh, r, rev) {   /* a rounded rectangle as points round it; rev: the other way round (a hole) */
    var pts = [], cs = [[hw - r, -hh + r, -Math.PI / 2], [hw - r, hh - r, 0], [-hw + r, hh - r, Math.PI / 2], [-hw + r, -hh + r, Math.PI]];
    cs.forEach(function (k) { for (var i = 0; i <= 4; i++) { var a = k[2] + i * Math.PI / 8; pts.push([n3(cx + k[0] + r * Math.cos(a)), n3(cy + k[1] + r * Math.sin(a))]); } });
    if (rev) pts.reverse();
    return 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L') + ' Z';
  }
  function starPath(cx, cy, R, rev) {
    var pts = [], i;
    for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.5 : R; pts.push([n3(cx + r * Math.cos(a)), n3(cy + r * Math.sin(a))]); }
    if (rev) pts.reverse();
    return 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L') + ' Z';
  }
  var BRIDGE = ['M-0.34 -0.16 Q0 -0.36 0.34 -0.16 L0.34 0.04 Q0 -0.14 -0.34 0.04 Z', 'frame'];
  function pair(f) { return [f(-1), f(1)]; }
  function sunLens(s, k) {   /* a sunglasses lens on side s (-1 left, 1 right), k: 1 the frame, 0.82 the dark glass inside it */
    var x = function (v) { return n3(s * v); }, t = -0.5 + (1 - k) * 0.6, b = 0.66 - (1 - k) * 0.7, i0 = 0.14 + (1 - k) * 0.7, o = 1.88 - (1 - k) * 0.75;
    return 'M' + x(i0) + ' ' + n3(t) + ' L' + x(o) + ' ' + n3(t) + ' Q' + x(o + 0.04) + ' ' + n3(b) + ' ' + x(1) + ' ' + n3(b) + ' Q' + x(i0 - 0.04) + ' ' + n3(b) + ' ' + x(i0) + ' ' + n3(t) + ' Z';
  }
  var GLASSES = {
    none: [],
    round: [BRIDGE].concat(pair(function (s) { return [el(s, 0, 0.88, 0.88) + ' ' + elRev(s, 0, 0.52, 0.52), 'frame']; }), pair(function (s) { return [el(s, 0, 0.52, 0.52), 'lens']; })),
    square: [BRIDGE].concat(pair(function (s) { return [rrect(s, 0, 0.86, 0.68, 0.22) + ' ' + rrect(s, 0, 0.54, 0.38, 0.12, true), 'frame']; }), pair(function (s) { return [rrect(s, 0, 0.54, 0.38, 0.12), 'lens']; })),
    sunglasses: pair(function (s) { return [sunLens(s, 1), 'frame']; }).concat(pair(function (s) { return [sunLens(s, 0.66), '#26211d']; }),
      pair(function (s) { return [el(n3(s * 0.72), -0.06, 0.13, 0.09), '#ffffff']; }),
      [['M-1.96 -0.74 Q0 -0.86 1.96 -0.74 L1.94 -0.36 Q0 -0.48 -1.94 -0.36 Z', 'frame']]),   /* a thick brow bar in the frame color */
    star: [BRIDGE].concat(pair(function (s) { return [starPath(s, 0.06, 1.1) + ' ' + starPath(s, 0.06, 0.54, true), 'frame']; }), pair(function (s) { return [starPath(s, 0.06, 0.54), 'lens']; }))
  };
  var GLASSES_IDS = ['none', 'round', 'square', 'sunglasses', 'star'];
  var LENS = 'rgba(214,238,255,0.45)';

  /* ---------- dresses, built round the body he drew (drawing units) ---------- */
  var DRESS_IDS = ['none', 'aline', 'party', 'long', 'straps'];
  function dressLayers(style, b, knee, ankle) {
    if (!style || style === 'none') return [];
    var cx = b.cx, ry = b.ry, rx = b.rx * 1.12, cy = b.cy, top = cy - ry - 0.8, bot = cy + ry;
    var hem = Math.max(style === 'long' ? ankle : knee, bot + 3), hw = b.rx * { aline: 1.45, party: 1.75, long: 1.4, straps: 1.45 }[style];
    var ny = style === 'straps' ? cy - 0.45 * ry : top, tw = style === 'straps' ? 0.92 : 0.62;
    var P = function (x, y) { return n3(x) + ' ' + n3(y); };
    var d = 'M' + P(cx - tw * rx, ny) + ' Q' + P(cx, ny + (style === 'straps' ? 0.04 : 0.14) * ry) + ' ' + P(cx + tw * rx, ny) +
      ' C' + P(cx + 1.0 * rx, ny) + ' ' + P(cx + 1.03 * rx, cy - 0.45 * ry) + ' ' + P(cx + rx, cy) + ' L' + P(cx + hw, hem);
    if (style === 'party') { var n = 5, w = 2 * hw / n; for (var i = 0; i < n; i++) d += ' Q' + P(cx + hw - (i + 0.5) * w, hem + 2.6) + ' ' + P(cx + hw - (i + 1) * w, hem); }
    else d += ' Q' + P(cx, hem + 0.08 * (hem - cy)) + ' ' + P(cx - hw, hem);
    d += ' L' + P(cx - rx, cy) + ' C' + P(cx - 1.03 * rx, cy - 0.45 * ry) + ' ' + P(cx - 1.0 * rx, ny) + ' ' + P(cx - tw * rx, ny) + ' Z';
    var out = [];
    if (style === 'straps') [-1, 1].forEach(function (s) {
      var x0 = cx + s * 0.55 * rx, x1 = cx + s * 0.4 * b.rx;
      out.push(['M' + P(x0 - 0.55, ny + 1) + ' L' + P(x1 - 0.55, top + 0.6) + ' L' + P(x1 + 0.55, top + 0.6) + ' L' + P(x0 + 0.55, ny + 1) + ' Z', 'dress']);
    });
    out.push([d, 'dress']);
    if (style === 'party') {   /* a white sash with a bow */
      out.push(['M' + P(cx - 0.97 * rx, cy - 0.1 * ry) + ' Q' + P(cx, cy - 0.02 * ry) + ' ' + P(cx + 0.97 * rx, cy - 0.1 * ry) + ' L' + P(cx + 0.99 * rx, cy + 0.12 * ry) + ' Q' + P(cx, cy + 0.2 * ry) + ' ' + P(cx - 0.99 * rx, cy + 0.12 * ry) + ' Z', '#ffffff']);
      var k = Math.max(1.6, 0.16 * b.rx * 2), by = cy + 0.04 * ry;
      out.push(['M' + P(cx, by) + ' L' + P(cx - 2.2 * k, by - 1.2 * k) + ' L' + P(cx - 2.2 * k, by + 1.2 * k) + ' Z M' + P(cx, by) + ' L' + P(cx + 2.2 * k, by - 1.2 * k) + ' L' + P(cx + 2.2 * k, by + 1.2 * k) + ' Z', '#ffffff']);
      out.push([el(n3(cx), n3(by), n3(0.6 * k), n3(0.6 * k)), '#ffffff']);
    }
    if (style === 'aline') {   /* three little buttons down the front */
      [0.25, 0.5, 0.75].forEach(function (t) { out.push([el(n3(cx), n3(top + t * (cy + 0.2 * ry - top)), 0.7, 0.7), '#ffffff']); });
    }
    if (style === 'long') {   /* a band near the hem */
      var hy = hem - 0.16 * (hem - cy);
      out.push(['M' + P(cx - hw * 0.93, hy) + ' Q' + P(cx, hy + 0.08 * (hem - cy)) + ' ' + P(cx + hw * 0.93, hy) + ' L' + P(cx + hw * 0.97, hy + 2.2) + ' Q' + P(cx, hy + 2.2 + 0.08 * (hem - cy)) + ' ' + P(cx - hw * 0.97, hy + 2.2) + ' Z', '#ffffff']);
    }
    return out;
  }

  var NAMES = { short: 'Short hair', long: 'Long hair', curly: 'Curly hair', pigtails: 'Pigtails', spiky: 'Spiky hair', none: 'None',
    beanie: 'Winter hat', cap: 'Baseball cap', crown: 'Crown', cowboy: 'Cowboy hat',
    round: 'Round glasses', square: 'Square glasses', sunglasses: 'Sunglasses', star: 'Star glasses',
    aline: 'A-line dress', party: 'Party dress', straps: 'Dress with straps', longdress: 'Long dress' };

  /* a layer's fill: a token takes the chosen color ('hair', 'frame', 'dress'; 'lens' is a light see-through glass) */
  function fillOf(tok, colors) {
    var k = typeof colors === 'string' ? { hair: colors } : (colors || {});
    if (tok === 'lens') return k.lens || LENS;
    return k[tok] || (tok === 'hair' || tok === 'frame' || tok === 'dress' ? INK : tok);
  }
  /* paint sticker layers on a canvas onto a frame (center, half sizes and a turn, in the canvas's current units) */
  function drawSticker(c, layers, colors, f, lw) {
    var co = Math.cos(f.rot || 0), si = Math.sin(f.rot || 0);
    var m = { a: f.rx * co, b: f.rx * si, c: -f.ry * si, d: f.ry * co, e: f.cx, f: f.cy };
    function one(ly, fill, line, w) {
      var p = new Path2D(), src = new Path2D(ly[0]);
      if (p.addPath) p.addPath(src, m);
      c.save();
      c.fillStyle = fillOf(ly[1], colors); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round';
      if (p.addPath) { if (fill) c.fill(p); if (line) c.stroke(p); }
      else { c.translate(f.cx, f.cy); c.scale(f.rx, f.ry); c.lineWidth = w * 2 / (f.rx + f.ry); if (fill) c.fill(src); if (line) c.stroke(src); }   /* older browsers */
      c.restore();
    }
    if (layers.merge) { layers.forEach(function (ly) { one(ly, false, true, lw * 2); }); layers.forEach(function (ly) { one(ly, true, false, 0); }); }
    else layers.forEach(function (ly) { one(ly, true, true, lw); });
  }

  function layersSVG(layers, colors, sw) {
    function fill(ly) { return fillOf(ly[1], colors); }
    if (layers.merge) return layers.map(function (ly) { return '<path d="' + ly[0] + '" fill="none" stroke="' + INK + '" stroke-width="' + sw * 2 + '" stroke-linejoin="round"/>'; }).join('') +
      layers.map(function (ly) { return '<path d="' + ly[0] + '" fill="' + fill(ly) + '"/>'; }).join('');
    return layers.map(function (ly) { return '<path d="' + ly[0] + '" fill="' + fill(ly) + '" stroke="' + INK + '" stroke-width="' + sw + '" stroke-linejoin="round"/>'; }).join('');
  }
  /* a small head for the buttons: { skin, hair, hairColor, hat, glasses, glassesColor } */
  function headSVG(o) {
    var sw = 0.1, h = HAIR[o.hair || 'none'], hc = o.hairColor || HAIR_COLORS[1][1], gl = GLASSES[o.glasses || 'none'] || [];
    return '<svg viewBox="-1.85 -1.8 3.7 3.7" aria-hidden="true">' +
      layersSVG(h.back, hc, sw) +
      '<circle cx="0" cy="0" r="1" fill="' + (o.skin || '#f3cfb0') + '" stroke="' + INK + '" stroke-width="' + sw + '"/>' +
      '<circle cx="-0.36" cy="-0.12" r="0.11" fill="' + INK + '"/><circle cx="0.36" cy="-0.12" r="0.11" fill="' + INK + '"/>' +
      '<path d="M-0.38 0.32 Q0 0.66 0.38 0.32" fill="none" stroke="' + INK + '" stroke-width="' + sw + '" stroke-linecap="round"/>' +
      layersSVG(h.front, hc, sw) + layersSVG(HATS[o.hat || 'none'], hc, sw) +
      (gl.length ? '<g transform="translate(0 -0.12) scale(0.38)">' + layersSVG(gl, { frame: o.glassesColor || FRAME_COLORS[0][1] }, sw / 0.38) + '</g>' : '') + '</svg>';
  }
  /* a small dress for the buttons (on a faint body), or the plain body for none */
  function dressSVG(style, color) {
    var b = { cx: 50, cy: 40, rx: 15, ry: 19 }, L = dressLayers(style, b, 76, 90);
    return '<svg viewBox="12 14 76 84" aria-hidden="true">' +
      '<path d="M44 58 L40 92 M56 58 L60 92" stroke="' + LINE + '" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="50" cy="40" rx="15" ry="19" fill="none" stroke="' + LINE + '" stroke-width="3"/>' + layersSVG(L, { dress: color }, 2) + '</svg>';
  }
  function tabSVG(name) {
    if (name === 'shirt') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 6 L5 11 L8 19 L12 17 L12 35 L28 35 L28 17 L32 19 L35 11 L27 6 Q20 11 13 6 Z" fill="#e8413a" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    if (name === 'skin') return '<svg viewBox="0 0 40 40" aria-hidden="true">' + [[11, 13, SKINS[0][1]], [27, 11, SKINS[2][1]], [12, 28, SKINS[5][1]], [28, 28, SKINS[7][1]]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="8" fill="' + s[2] + '" stroke="' + INK + '" stroke-width="2.5"/>'; }).join('') + '</svg>';
    if (name === 'hair') return headSVG({ hair: 'curly', hairColor: HAIR_COLORS[4][1] });
    if (name === 'glasses') return '<svg viewBox="-2.1 -1.3 4.2 2.6" aria-hidden="true">' + layersSVG(GLASSES.round, { frame: '#2f74d0' }, 0.16) + '</svg>';
    if (name === 'dress') return dressSVG('aline', '#f27ab6').replace('viewBox="12 14 76 84"', 'viewBox="22 16 56 66"');
    if (name === 'draw') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 33 Q10 22 16 30 T28 28" fill="none" stroke="#e8413a" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M23 23 L33 7 L38 10 L28 26 L22 29 Z" fill="#ffd23f" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/><path d="M33 7 L38 10 L39.5 7.6 Q37 4 34.6 4.6 Z" fill="#f27ab6" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    return headSVG({ hat: 'beanie' });
  }

  window.WWDrawArt = Object.freeze({
    personSVG: personSVG, SHIRTS: SHIRTS, SKINS: SKINS, HAIR_COLORS: HAIR_COLORS, HAIR: HAIR, HAIR_IDS: HAIR_IDS, HATS: HATS, HAT_IDS: HAT_IDS, NAMES: NAMES,
    GLASSES: GLASSES, GLASSES_IDS: GLASSES_IDS, FRAME_COLORS: FRAME_COLORS, DRESS_IDS: DRESS_IDS, DRESS_COLORS: DRESS_COLORS, dressLayers: dressLayers,
    DRAW_COLORS: DRAW_COLORS, DRAW_WIDTHS: DRAW_WIDTHS,
    drawSticker: drawSticker, headSVG: headSVG, dressSVG: dressSVG, tabSVG: tabSVG
  });
})();
