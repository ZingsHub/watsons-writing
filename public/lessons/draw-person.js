/* New Lessons: Draw a Person (the third lesson). Its own small hub, then two stages and a finish:
   Stage 1 the teacher's stick person in 11 steps and 3 chapters (Face: head, eyes, nose, smile, ears; Upper body: body,
   arms, hands, fingers; Legs and feet); Stage 2 Decorate, on the stick person he drew (shirt, skin, hair, hat, glasses and
   dress stickers, and a Draw tab for drawing anything on top); Finish with a star (1 per run, 3 a day).
   Loaded as its own file (never inline), after draw-person-art.js: it adds its card to the New Lessons hub with
   WWLessons.register and talks to the app only through window.WW (say, stop, prompt, pop). Stars go through the hub's
   shared helper (WWLessons.stars: ww_p_<id>_stars_draw-person, on this device only). The drawing is never saved or sent.

   How it works: the drawing area is a square canvas in its own units, 100 x 100 (0,0 top left), so every check works at
   every screen size. Each step shows the part to draw as a gray dotted guide with a green start dot and arrows (the look of
   the letter guides), and he can draw at once: nothing makes him wait. The step's line is said, and his first touch stops it.
   A line that passes stays, with a quick sparkle, and the next guide appears straight away.
   The checks are forgiving on purpose (letter grading is NOT used here): every number is in TUNE below. */
(function () {
  'use strict';
  var A = window.WWDrawArt, HOST = window.WWLessons;
  if (!A || !HOST || !HOST.register) return;

  /* ---------- TUNE: every number for the checks and the pacing, in one place. Sizes are fractions of the drawing area's side ---------- */
  var TUNE = {
    lineStart: 0.12,       /* a line must start this near the guide's start dot OR its end dot (either direction is fine) */
    lineCover: 0.60,       /* ... and cover at least this much of the guide's length */
    lineNear: 0.10,        /* ... and stay this near the guide line, on average */
    loopOverlap: 0.60,     /* a circle or oval: its box overlaps the guide's box by this much (of the smaller box) */
    loopSize: [0.4, 2.6],  /* ... and is between these times the guide's size (not a dot, not the whole page) */
    circleRatio: [0.6, 1.6],   /* circle (head, hands): width / height */
    ovalRatio: [0.4, 2.5],     /* oval (body, feet): width / height */
    loopClose: 0.20,       /* closed: the end comes back this near the start (of the loop's own size) ... */
    loopCloseMin: 0.03,    /* ... but never less than this (of the area), so a small hand circle is not too strict */
    smileEnd: 0.12,        /* a smile starts or ends this near one of the guide's ends */
    smileSpan: 0.50,       /* ... is at least this wide (of the guide's width) */
    smileBow: 0.10,        /* ... and bows down in the middle at least this much (of its own width) */
    smileNear: 0.15,       /* ... with its middle this near the guide's middle */
    dotNear: 0.10,         /* an eye or the nose: a tap this near the dot */
    dotScribble: 0.08,     /* a short scribble up to this size also counts as a tap */
    earEnd: 0.12,          /* an ear: both ends this near the head he drew ... */
    earBulge: 0.03,        /* ... its middle outside his head by at least this much (bulging out, not in), on the right side */
    fingerLen: [0.03, 0.15],   /* a finger: a short line, this long */
    fingerNear: 0.08,      /* ... one end this near his hand circle ... */
    fingerAngle: 45,       /* ... pointing away from the hand within this many degrees of a finger not drawn yet (it takes the nearest) */
    fingerMissLenient: 3,  /* after this many misses on one hand, any short line from near the hand is a finger (never stuck) */
    idleMs: 8000,          /* nothing drawn for this long: the start dot pulses bigger and "Start at the dot." */
    idleMax: 3,            /* ... at most this many times per step */
    pulseMs: 1600,         /* ... the pulse lasts this long */
    missFlash: 2,          /* after this many misses on one part, the dotted guide shows brighter and thicker for a moment */
    flashMs: 1200,
    sparkMs: 300,          /* the little sparkle when a line passes */
    endMs: 900             /* the celebration at the end of a stage and at the Finish (a tap skips it) */
  };

  /* ---------- the lines, exactly as recorded (each its own clip). A pass is silent ---------- */
  var L = {
    intro1: "Let's draw a stick person!", head: 'First, the head. Draw a circle.', eyes: 'Tap two dots for the eyes.',
    nose: 'Now the nose. Tap one dot.', smile: 'Draw a smile.', ears: 'Now the ears. Draw a little curve on each side.',
    body: 'Next, the body. Draw a big oval.', arms: 'Now the arms. Draw a line for each arm.',
    hands: 'Now the hands. Draw a little circle for each hand.', fingers: 'Now the fingers. Draw five little lines on each hand.',
    legs: 'Last, the legs. Draw a line for each leg.', feet: 'Now the feet. Draw a little oval for each foot.',
    done1: 'You drew a stick person!', hooray: 'Hooray! You did it!', miss: "Nice try! Let's try again.", dot: 'Start at the dot.',
    deco: 'Time to decorate!', shirt: 'Pick a color for the shirt.', skin: 'Pick a skin color.', hair: 'Pick some hair.', hat: 'Pick a hat.',
    glasses: 'Pick some glasses.', dress: 'Pick a dress.', draw: 'Draw anything you like!',
    allDone: 'All done!', great: 'What a great drawing!', star: 'You earned a star!'
  };
  var STARS = 'draw-person';
  var STAR_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50,6 L62,36 L94,38 L69,58 L78,90 L50,72 L22,90 L31,58 L6,38 L38,36 Z" fill="#ffc533" stroke="#2a2118" stroke-width="5" stroke-linejoin="round"/></svg>';

  /* ---------- the person, in drawing units ---------- */
  var HEAD1 = { cx: 50, cy: 17, rx: 10, ry: 12 };   /* a big oval head, a little taller than wide */
  var BODY = { rx: 11, ry: 14 };   /* the egg-shaped body under his head */
  var HAND_R = 4.5, EAR_OUT = 4.5, EAR_SPAN = 0.4, ARM_LEN = 17, ARM_UP = 35, LEG_LEN = 24, FING = [1, 7.5], FING_SPREAD = 30;
  var INK = '#2a2118', LINE = '#2f74d0', GREEN = '#2f9a43', GUIDE = '#9a958c', GUIDE_HI = '#5f5a52', SPARK = '#ffc533';
  var LW = 2.8;            /* his marker line, in units */

  /* where his own lines are, for the guides (and the stickers) that follow them */
  function kept(id) { for (var i = 0; i < D.kept.length; i++) if (D.kept[i].part === id) return D.kept[i].pts; return null; }
  function box(pts) { var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; pts.forEach(function (p) { b.x0 = Math.min(b.x0, p[0]); b.y0 = Math.min(b.y0, p[1]); b.x1 = Math.max(b.x1, p[0]); b.y1 = Math.max(b.y1, p[1]); }); b.w = b.x1 - b.x0; b.h = b.y1 - b.y0; return b; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ell(e) { return guidePts({ type: 'loop', cx: e.cx, cy: e.cy, rx: e.rx, ry: e.ry }); }
  /* his head and body as an oval (the box round what he drew), and their outlines (his own line, else the template's) */
  function myHead() {
    var p = kept('head'); if (!p) return HEAD1;
    var b = box(p); return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, rx: clamp(b.w / 2, 5, 22), ry: clamp(b.h / 2, 5, 22) };
  }
  function bodyGuide() {
    var h = myHead();
    return { type: 'loop', oval: true, cx: clamp(h.cx, 16, 84), cy: clamp(h.cy + h.ry + 1 + BODY.ry, 22, 66), rx: BODY.rx, ry: BODY.ry };
  }
  function myBody() {
    var p = kept('body'); if (!p) return bodyGuide();
    var b = box(p); return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, rx: Math.max(3, b.w / 2), ry: Math.max(3, b.h / 2) };
  }
  function outline(id, e) { var p = kept(id); return p && p.length > 4 ? p : ell(e); }
  function onLine(path, q) { return nearest(path, q).p; }
  function farEnd(id, from, fallback) {
    var p = kept(id); if (!p) return fallback;
    var a = p[0], b = p[p.length - 1]; return dist(a, from) > dist(b, from) ? a : b;
  }
  function nearEnd(id, from, fallback) {
    var p = kept(id); if (!p) return fallback;
    var a = p[0], b = p[p.length - 1]; return dist(a, from) > dist(b, from) ? b : a;
  }
  function unit(a, b) { var d = dist(a, b) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }
  /* every guide follows what he drew: the ears on his head, the arms on his body, the fingers on his hands */
  function eye(side) { var h = myHead(); return { type: 'dot', at: [h.cx + side * 0.38 * h.rx, h.cy - 0.15 * h.ry] }; }
  function nose() { var h = myHead(); return { type: 'dot', at: [h.cx, h.cy + 0.15 * h.ry] }; }
  function smile() { var h = myHead(); return { type: 'smile', a: [h.cx - 0.45 * h.rx, h.cy + 0.35 * h.ry], c: [h.cx, h.cy + 0.8 * h.ry], b: [h.cx + 0.45 * h.rx, h.cy + 0.35 * h.ry] }; }
  /* an ear: a little curve on his head at eye level, from above to below, bulging out by EAR_OUT */
  function ear(side) {
    var h = myHead(), o = outline('head', h), th = side < 0 ? Math.PI + 0.15 : -0.15;
    var P = function (t) { return onLine(o, [h.cx + h.rx * Math.cos(t), h.cy + h.ry * Math.sin(t)]); };
    var a = P(th - side * EAR_SPAN), b = P(th + side * EAR_SPAN), m = P(th), n = unit([h.cx, h.cy], m);
    var apex = [m[0] + n[0] * EAR_OUT, m[1] + n[1] * EAR_OUT];
    return { type: 'ear', side: side, a: a, b: b, c: [(4 * apex[0] - a[0] - b[0]) / 2, (4 * apex[1] - a[1] - b[1]) / 2] };
  }
  function arm(side) {
    var b = myBody(), y = b.cy - 0.6 * b.ry, s = onLine(outline('body', b), [b.cx + side * 0.8 * b.rx, y]), t = ARM_UP * Math.PI / 180;
    return { type: 'line', a: s, b: [clamp(s[0] + side * ARM_LEN * Math.cos(t), 4, 96), clamp(s[1] - ARM_LEN * Math.sin(t), 4, 96)] };
  }
  function leg(side) {
    var b = myBody(), s = onLine(outline('body', b), [b.cx + side * 0.4 * b.rx, b.cy + 0.92 * b.ry]);
    return { type: 'line', a: s, b: [clamp(s[0] + side * 7, 4, 96), clamp(s[1] + LEG_LEN, 10, 85)] };
  }
  function armEnds(id, side) {   /* his arm: [the end at his body, the far end] */
    var b = myBody(), c = [b.cx, b.cy], g = arm(side);
    return [nearEnd(id, c, g.a), farEnd(id, c, g.b)];
  }
  function hand(id, side) {
    var e = armEnds(id, side), u = unit(e[0], e[1]), r = HAND_R;
    return { type: 'loop', cx: clamp(e[1][0] + u[0] * r * 0.9, 6, 94), cy: clamp(e[1][1] + u[1] * r * 0.9, 6, 94), rx: r, ry: r };
  }
  /* five fingers, spread out from his hand on the side away from his arm */
  function fingers(handId, armId, side) {
    var p = kept(handId), hb = p && box(p), g = hand(armId, side);
    var c = hb ? [(hb.x0 + hb.x1) / 2, (hb.y0 + hb.y1) / 2] : [g.cx, g.cy], r = hb ? clamp((hb.w + hb.h) / 4, 2.5, 9) : HAND_R;
    var u = unit(armEnds(armId, side)[0], c), base = Math.atan2(u[1], u[0]), f = [];
    for (var i = -2; i <= 2; i++) {
      var t = base + i * FING_SPREAD * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t);
      f.push({ a: [c[0] + ct * (r + FING[0]), c[1] + st * (r + FING[0])], b: [clamp(c[0] + ct * (r + FING[1]), 1, 99), clamp(c[1] + st * (r + FING[1]), 1, 99)], done: false });
    }
    return { type: 'fingers', hand: { cx: c[0], cy: c[1], r: r }, f: f };
  }
  function foot(id, side) {
    var b = myBody(), e = farEnd(id, [b.cx, b.cy], leg(side).b);
    return { type: 'loop', oval: true, cx: clamp(e[0] + side * 3.5, 8, 92), cy: clamp(e[1] + 2.5, 6, 94), rx: 6, ry: 3.5 };
  }

  /* a stage: its first line, its steps (each: the line said at its start, and its parts [id, guide]), the finish lines and move,
     and the glowing button to the next stage. decorate: dress-up on his stick person. chapters: the colored groups of the step dots */
  function both(f, idL, idR) { return [[idL, function () { return f(-1); }], [idR, function () { return f(1); }]]; }
  var STAGES = [
    { intro: L.intro1, end: [L.done1, L.hooray], move: 'wavehop', next: 'Decorate!', chapters: ['Face', 'Upper body', 'Legs and feet'], steps: [
      { ch: 0, say: L.head, parts: [['head', function () { return { type: 'loop', cx: HEAD1.cx, cy: HEAD1.cy, rx: HEAD1.rx, ry: HEAD1.ry }; }]] },
      { ch: 0, say: L.eyes, parts: both(eye, 'eyeL', 'eyeR') },
      { ch: 0, say: L.nose, parts: [['nose', nose]] },
      { ch: 0, say: L.smile, parts: [['smile', smile]] },
      { ch: 0, say: L.ears, parts: both(ear, 'earL', 'earR') },
      { ch: 1, say: L.body, parts: [['body', bodyGuide]] },
      { ch: 1, say: L.arms, parts: both(arm, 'armL', 'armR') },
      { ch: 1, say: L.hands, parts: [['handL', function () { return hand('armL', -1); }], ['handR', function () { return hand('armR', 1); }]] },
      { ch: 1, say: L.fingers, parts: [['fingL', function () { return fingers('handL', 'armL', -1); }], ['fingR', function () { return fingers('handR', 'armR', 1); }]] },
      { ch: 2, say: L.legs, parts: both(leg, 'legL', 'legR') },
      { ch: 2, say: L.feet, parts: [['footL', function () { return foot('legL', -1); }], ['footR', function () { return foot('legR', 1); }]] }
    ] },
    { decorate: true, intro: L.deco }
  ];
  var TABS = [['shirt', 'Shirt', L.shirt], ['skin', 'Skin', L.skin], ['hair', 'Hair', L.hair], ['hat', 'Hat', L.hat],
    ['glasses', 'Glasses', L.glasses], ['dress', 'Dress', L.dress], ['draw', 'Draw', L.draw]];

  /* a guide's path, as points (lines, smiles and ears from start to end; loops start at the top and go round to the left) */
  function quad(a, c, b, t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }
  function guidePts(g) {
    var out = [], i, n;
    if (g.type === 'line') { n = 24; for (i = 0; i <= n; i++) out.push([g.a[0] + (g.b[0] - g.a[0]) * i / n, g.a[1] + (g.b[1] - g.a[1]) * i / n]); }
    else if (g.type === 'smile' || g.type === 'ear') { n = 24; for (i = 0; i <= n; i++) out.push(quad(g.a, g.c, g.b, i / n)); }
    else if (g.type === 'loop') { n = 48; for (i = 0; i <= n; i++) { var t = -Math.PI / 2 - 2 * Math.PI * i / n; out.push([g.cx + g.rx * Math.cos(t), g.cy + g.ry * Math.sin(t)]); } }
    else out.push(g.at.slice());
    return out;
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function plen(p) { var s = 0; for (var i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; }
  /* the nearest point on a path: how far, how far along (0..1), and the point */
  function nearest(path, q) {
    var best = { d: 1e9, t: 0, p: path[0] }, total = plen(path) || 1, run = 0;
    for (var i = 1; i < path.length; i++) {
      var a = path[i - 1], b = path[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, seg = Math.sqrt(l2);
      var u = l2 ? clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2, 0, 1) : 0, p = [a[0] + u * dx, a[1] + u * dy], d = dist(p, q);
      if (d < best.d) best = { d: d, t: (run + u * seg) / total, p: p };
      run += seg;
    }
    return best;
  }
  /* the point halfway along a line he drew; and whether a point is inside a loop he drew (closed from its end back to its start) */
  function midway(s) {
    var half = plen(s) / 2, run = 0;
    for (var i = 1; i < s.length; i++) {
      var d = dist(s[i - 1], s[i]);
      if (run + d >= half && d) { var t = (half - run) / d; return [s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t]; }
      run += d;
    }
    return s[s.length - 1];
  }
  function inside(poly, q) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  /* the fingers still to draw on a fingers guide */
  function fingersLeft(g) { return g.f.filter(function (f) { return !f.done; }); }

  /* ---------- the checks: forgiving on purpose. Every threshold is in TUNE, as a fraction of the area (100 units) ---------- */
  var U = 100;
  function checkLine(g, s) {
    if (s.length < 2 || plen(s) < 2) return false;
    if (Math.min(dist(s[0], g.a), dist(s[0], g.b)) > TUNE.lineStart * U) return false;   /* from either end */
    var path = guidePts(g), t0 = 1, t1 = 0, sum = 0;
    s.forEach(function (q) { var n = nearest(path, q); t0 = Math.min(t0, n.t); t1 = Math.max(t1, n.t); sum += n.d; });
    return t1 - t0 >= TUNE.lineCover && sum / s.length <= TUNE.lineNear * U;
  }
  /* closed, or nearly: somewhere in its last third the line comes back near where it started (going past the start is fine) */
  function closed(s, size) {
    var close = Math.max(TUNE.loopClose * size, TUNE.loopCloseMin * U);
    for (var i = Math.floor(s.length * 2 / 3); i < s.length; i++) if (dist(s[i], s[0]) <= close) return true;
    return false;
  }
  function overlaps(b, gx0, gy0, gx1, gy1) {
    var ix = Math.max(0, Math.min(b.x1, gx1) - Math.max(b.x0, gx0)), iy = Math.max(0, Math.min(b.y1, gy1) - Math.max(b.y0, gy0));
    return ix * iy >= TUNE.loopOverlap * Math.min(b.w * b.h || 1, (gx1 - gx0) * (gy1 - gy0));
  }
  function checkLoop(g, s) {
    if (s.length < 4) return false;
    var b = box(s), size = Math.max(b.w, b.h), gs = 2 * Math.max(g.rx, g.ry);
    if (size < 2 || b.h <= 0) return false;
    var ratio = b.w / b.h, rr = g.oval ? TUNE.ovalRatio : TUNE.circleRatio;
    if (ratio < rr[0] || ratio > rr[1]) return false;
    if (size < TUNE.loopSize[0] * gs || size > TUNE.loopSize[1] * gs) return false;
    if (plen(s) < 1.8 * size) return false;   /* it goes round, not just across */
    return closed(s, size) && overlaps(b, g.cx - g.rx, g.cy - g.ry, g.cx + g.rx, g.cy + g.ry);
  }
  function checkSmile(g, s) {
    if (s.length < 3) return false;
    var e0 = s[0], e1 = s[s.length - 1];
    if (Math.min(dist(e0, g.a), dist(e0, g.b), dist(e1, g.a), dist(e1, g.b)) > TUNE.smileEnd * U) return false;
    var chord = dist(e0, e1); if (Math.abs(e1[0] - e0[0]) < TUNE.smileSpan * Math.abs(g.b[0] - g.a[0])) return false;
    /* how far it bows below the line from end to end (down the screen), and above it */
    var nx = -(e1[1] - e0[1]) / chord, ny = (e1[0] - e0[0]) / chord; if (ny < 0) { nx = -nx; ny = -ny; }
    var down = 0, up = 0;
    s.forEach(function (q) { var d = (q[0] - e0[0]) * nx + (q[1] - e0[1]) * ny; down = Math.max(down, d); up = Math.max(up, -d); });
    if (down < TUNE.smileBow * chord || up > down) return false;
    var mid = quad(g.a, g.c, g.b, 0.5), m = s[Math.floor(s.length / 2)], sb = box(s);
    return Math.min(dist(m, mid), dist([(sb.x0 + sb.x1) / 2, sb.y1], mid)) <= TUNE.smileNear * U;
  }
  function dotHit(g, s) {
    var b = box(s); if (Math.max(b.w, b.h) > TUNE.dotScribble * U) return false;
    return dist([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], g.at) <= TUNE.dotNear * U;
  }
  /* an ear: a short curve with both ends near the head he drew, on the guide's side, bulging OUT of his head at its middle.
     Either direction is fine */
  function checkEar(g, s) {
    if (s.length < 3 || plen(s) < 3) return false;
    var h = myHead(), o = outline('head', h), m = midway(s);
    if (nearest(o, s[0]).d > TUNE.earEnd * U || nearest(o, s[s.length - 1]).d > TUNE.earEnd * U) return false;
    if ((m[0] - h.cx) * g.side <= 0 || inside(o, m)) return false;
    return nearest(o, m).d >= TUNE.earBulge * U;
  }
  /* a finger: a short line from near his hand, pointing away from it within fingerAngle of a finger not drawn yet; it takes the
     nearest such finger (any order). lenient (after fingerMissLenient misses on this hand): any short line from near the hand.
     Gives the finger's index, or -1 */
  function claimFinger(g, s, lenient) {
    var len = plen(s), h = g.hand, c = [h.cx, h.cy];
    if (s.length < 2 || len < TUNE.fingerLen[0] * U || len > TUNE.fingerLen[1] * U) return -1;
    var e0 = s[0], e1 = s[s.length - 1], d0 = dist(e0, c) - h.r, d1 = dist(e1, c) - h.r;
    var nr = d0 <= d1 ? e0 : e1, fr = d0 <= d1 ? e1 : e0, mid = midway(s);
    if (Math.min(d0, d1) > TUNE.fingerNear * U) return -1;
    var dir = Math.atan2(fr[1] - nr[1], fr[0] - nr[0]), best = -1, bd = 1e9;
    g.f.forEach(function (f, i) {
      if (f.done) return;
      var fa = Math.atan2(f.b[1] - f.a[1], f.b[0] - f.a[0]), diff = Math.abs(((dir - fa) * 180 / Math.PI + 540) % 360 - 180);
      if (!lenient && (diff > TUNE.fingerAngle || dist(fr, c) <= dist(nr, c))) return;
      var d = dist(mid, [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2]);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function check(g, s) {
    return g.type === 'line' ? checkLine(g, s) : g.type === 'loop' ? checkLoop(g, s) : g.type === 'smile' ? checkSmile(g, s) : g.type === 'ear' ? checkEar(g, s) : dotHit(g, s);
  }

  /* ---------- state ---------- */
  var view = null, dhub, play, stage, card, cv, ctx, sayEl, dots, row, replay, erase, doneBtn, nextBtn, tabs, pick, fin, finStar, finMsg;
  var run = 0, timers = [], raf = 0, cssSize = 0, dpr = 1, dotEls = [];
  function decoNew() {
    return { shirt: '', skin: '', hair: 'none', hairColor: A.HAIR_COLORS[1][1], hat: 'none', glasses: 'none', glassesColor: A.FRAME_COLORS[0][1],
      dress: 'none', dressColor: A.DRESS_COLORS[7][1], drawColor: A.DRAW_COLORS[0][1], drawWidth: 1, tab: 'shirt' };
  }
  /* D: the drawing and where we are. kept: his lines that passed ({ pts, part, stage }); fades: lines that missed; sparks: little
     bursts; free: his own drawing in Decorate's Draw tab ({ pts, color, w }); deco: what he chose in Decorate; flash, pulse: the
     guide shown stronger after misses, the start dot pulsing when idle; talking: the step's line is playing */
  var D = { kept: [], fades: [], sparks: [], free: [], guideFade: null, ink: null, inkFree: null, pid: null, stage: 0, step: 0, part: 0, guide: null,
    busy: true, miss: 0, nudges: 0, idle: 0, move: null, flash: null, pulse: null, talking: false, state: '', deco: decoNew() };

  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(cls, text, id) { var b = make('button', 'btn ' + cls, text); b.type = 'button'; if (id) b.id = id; return b; }
  function pop() { if (window.WW) window.WW.pop(); }
  function attr(k, v) { if (v == null) play.removeAttribute('data-' + k); else play.setAttribute('data-' + k, String(v)); }

  function build(v) {
    view = v;
    if (view.firstChild) return;
    dhub = make('div', 'lhub'); dhub.id = 'dpHub';
    var c = make('button', 'lcard'); c.type = 'button'; c.setAttribute('data-activity', 'draw');
    var pic = make('span', 'lpic'); pic.innerHTML = A.personSVG('A stick person waving');
    c.appendChild(pic); c.appendChild(make('b', '', 'Draw a Person'));
    c.addEventListener('click', function () { pop(); D.kept = []; stageStart(0); });
    dhub.appendChild(c);
    play = make('div', 'lplay dplay'); play.id = 'dpPlay'; play.hidden = true;
    stage = make('div', 'lstage dstage'); stage.id = 'dpStage';
    card = make('div', 'dcard'); card.id = 'dpCard';
    cv = make('canvas', 'dcanvas'); cv.id = 'dpCanvas'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The drawing area');
    card.appendChild(cv); stage.appendChild(card);
    ctx = cv.getContext('2d');
    var side = make('div', 'lside');
    sayEl = make('p', 'lsay'); sayEl.id = 'dpSay'; sayEl.setAttribute('aria-live', 'polite');
    dots = make('ol', 'ldots'); dots.id = 'dpDots';
    /* Decorate: the tabs and the choices of the open tab */
    tabs = make('div', 'dtabs'); tabs.id = 'dpTabs'; tabs.setAttribute('role', 'tablist');
    TABS.forEach(function (t) {
      var b = btn('dtab'); b.setAttribute('data-tab', t[0]); b.setAttribute('role', 'tab');
      var ic = make('span', 'dtico'); ic.innerHTML = A.tabSVG(t[0]); b.appendChild(ic); b.appendChild(make('b', '', t[1]));
      b.addEventListener('click', function () { pop(); tabOpen(t[0], true); });
      tabs.appendChild(b);
    });
    pick = make('div', 'dpick'); pick.id = 'dpPick';
    pick.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && pick.contains(b)) choose(b); });
    row = make('div', 'dbtns');
    replay = btn('lreplay', 'Replay', 'dpReplay'); erase = btn('lreplay derase', 'Erase', 'dpErase'); doneBtn = btn('ddone', 'All done!', 'dpDone');
    replay.addEventListener('click', function () { pop(); stageStart(D.stage); });
    erase.addEventListener('click', function () { if (D.busy || D.state !== 'draw') return; pop(); eraseStep(); });
    doneBtn.addEventListener('click', function () { if (D.state !== 'decorate') return; pop(); finish(); });
    row.appendChild(replay); row.appendChild(erase); row.appendChild(doneBtn);
    nextBtn = btn('ltry glow', '', 'dpNext');
    nextBtn.addEventListener('click', function () { if (!/^finish\d$/.test(D.state)) return; pop(); stageStart(D.stage + 1); });
    fin = make('div', 'lfin'); fin.id = 'dpFin';
    finStar = make('span', 'lfstar'); finStar.id = 'dpFinStar'; finStar.innerHTML = STAR_SVG;
    finMsg = make('p', 'lfmsg'); finMsg.id = 'dpFinMsg';
    var again = btn('lagain', 'Play again', 'dpAgain'), toHub = btn('ltohub', 'Back to Draw a Person', 'dpToHub');
    again.addEventListener('click', function () { pop(); D.kept = []; stageStart(0); });
    toHub.addEventListener('click', function () { pop(); hubShow(); });
    fin.appendChild(finStar); fin.appendChild(finMsg); fin.appendChild(again); fin.appendChild(toHub);
    [sayEl, dots, tabs, pick, row, nextBtn, fin].forEach(function (e) { side.appendChild(e); });
    play.appendChild(stage); play.appendChild(side);
    view.appendChild(dhub); view.appendChild(play);
    input();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
    window.addEventListener('resize', fit);
  }

  /* the largest square that fits; the canvas is sharp at the screen's pixel density, and everything is redrawn from the stored lines */
  function fit() {
    if (!play || play.hidden) return;
    var cs = getComputedStyle(stage), w = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var s = Math.max(0, Math.floor(Math.min(w, h - 6)));   /* room for the card's shadow */
    if (!s) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    card.style.width = s + 'px'; card.style.height = s + 'px';
    var inner = card.clientWidth;   /* inside the border */
    cssSize = inner;
    cv.style.width = inner + 'px'; cv.style.height = inner + 'px';
    cv.width = Math.round(inner * dpr); cv.height = Math.round(inner * dpr);
    draw();
  }

  /* ---------- drawing it all, every frame while the lesson is on screen ---------- */
  function trace(c, p, close) {   /* lightly smoothed: curves through the midpoints */
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (var i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    c.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    if (close) c.closePath();
  }
  function poly(c, p) {
    if (p.length === 1) { c.beginPath(); c.arc(p[0][0], p[0][1], c.lineWidth / 2, 0, 7); c.fill(); return; }
    trace(c, p, false); c.stroke();
  }
  function arrow(c, p, frac) {   /* the letter guides' arrow: a small white triangle with a soft outline */
    var i = Math.min(p.length - 2, Math.max(1, Math.floor(p.length * frac))), a = p[i - 1], b = p[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    c.save(); c.translate(p[i][0], p[i][1]); c.rotate(ang); c.scale(0.55, 0.55); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, -4.5); c.lineTo(-3, 4.5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  /* the dotted guide; strong: brighter and thicker (after misses) */
  function guideDraw(c, g, alpha, strong) {
    c.save(); c.globalAlpha = alpha; c.strokeStyle = strong ? GUIDE_HI : GUIDE; c.fillStyle = c.strokeStyle; c.lineWidth = strong ? 2.8 : 1.7; c.setLineDash(strong ? [0.01, 3.6] : [0.01, 3.1]);
    if (g.type === 'dot') { c.beginPath(); c.arc(g.at[0], g.at[1], 3.4, 0, 7); c.stroke(); }
    else if (g.type === 'fingers') { c.setLineDash(strong ? [0.01, 2.6] : [0.01, 2.2]); fingersLeft(g).forEach(function (f) { c.beginPath(); c.moveTo(f.a[0], f.a[1]); c.lineTo(f.b[0], f.b[1]); c.stroke(); }); }
    else { var p = guidePts(g); c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.stroke(); }
    c.restore();
  }
  /* the moves: a little hop (all of him) and a wave (his right arm, hand and fingers, round where the arm meets him) */
  var WAVES = { armR: 1, handR: 1, fingR: 1 };
  function moveOf(now) {
    var m = D.move; if (!m || reduced()) return null;
    var p = (now - m.t0) / m.ms; if (p >= 1) { D.move = null; return null; }
    var o = { pivot: m.pivot, dy: -4 * Math.abs(Math.sin(2 * Math.PI * p)) * (1 - 0.4 * p) };
    if (m.kind === 'wavehop') o.rot = -Math.sin(Math.PI * p) * (0.5 + 0.2 * Math.sin(4 * Math.PI * p));
    return o;
  }
  /* the frames the stickers sit on: his head (hair, hats), his eyes (glasses), his body and legs (shirt, dress) */
  function headFrame() { var h = myHead(), p = kept('head'), b = p && box(p); return b ? { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, rx: Math.max(3, b.w / 2), ry: Math.max(3, b.h / 2) } : { cx: h.cx, cy: h.cy, rx: h.rx, ry: h.ry }; }
  function dotAt(id) { var p = kept(id); if (!p) return null; var b = box(p); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; }
  function glassesFrame() {
    var h = headFrame(), l = dotAt('eyeL'), r = dotAt('eyeR'), d, rot = 0, c;
    if (l && r && dist(l, r) > 1) {
      c = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2]; d = dist(l, r) / 2;
      rot = clamp(Math.atan2(r[1] - l[1], r[0] - l[0]), -0.5, 0.5); if (l[0] > r[0]) rot = 0;
    } else { c = [h.cx, h.cy - 0.15 * h.ry]; d = 0.38 * h.rx; }
    d = clamp(d, 0.25 * h.rx, 0.6 * h.rx);
    return { cx: c[0], cy: c[1], rx: d, ry: d, rot: rot };
  }
  function legLine() {   /* how far down his legs go: [knee, ankle] */
    var b = myBody(), bot = b.cy + b.ry, end = bot + LEG_LEN;
    ['legL', 'legR'].forEach(function (id) { var e = farEnd(id, [b.cx, b.cy], null); if (e) end = Math.max(e[1], bot + 6); });
    return [bot + 0.45 * (end - bot), bot + 0.85 * (end - bot)];
  }
  function draw() {
    if (!ctx || !cssSize) return;
    var c = ctx, now = performance.now(), k = cssSize / U * dpr, t = now / 1000, st = STAGES[D.stage];
    var dec = st && st.decorate ? D.deco : null, f = dec && headFrame();
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.fillStyle = '#fff'; c.fillRect(0, 0, U, U);
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* the guide: dotted gray (stronger for a moment after misses); it fades away when the part is done */
    var strong = !!(D.flash && now - D.flash < TUNE.flashMs);
    if (D.guide && D.state === 'draw') guideDraw(c, D.guide, 1, strong);
    if (D.guideFade) { var gf = 1 - (now - D.guideFade.t0) / 250; if (gf > 0) guideDraw(c, D.guideFade.g, gf); else D.guideFade = null; }
    var mv = moveOf(now); c.save(); if (mv && mv.dy) c.translate(0, mv.dy);
    /* Decorate: hair that hangs behind, then the shirt and skin fill his own loops, behind his lines */
    if (dec) {
      var hair = A.HAIR[dec.hair] || A.HAIR.none;
      A.drawSticker(c, hair.back, dec.hairColor, f, 0.9);
      var bp = kept('body') || ell(myBody()), hp = kept('head') || ell(myHead());
      if (dec.shirt) { c.fillStyle = dec.shirt; trace(c, bp, true); c.fill(); }
      if (dec.skin) { c.fillStyle = dec.skin; trace(c, hp, true); c.fill(); }
    }
    /* his lines */
    D.kept.forEach(function (s) {
      c.save();
      if (mv && mv.rot && WAVES[s.part]) { var pv = mv.pivot; c.translate(pv[0], pv[1]); c.rotate(mv.rot); c.translate(-pv[0], -pv[1]); }
      c.strokeStyle = LINE; c.fillStyle = LINE; c.lineWidth = s.dot ? 3.6 : LW; poly(c, s.pts);
      c.restore();
    });
    /* Decorate: the dress over his body and the top of his legs, the hair on top of his head, the hat, the glasses, then his own drawing */
    if (dec) {
      var kn = legLine();
      A.drawSticker(c, A.dressLayers(dec.dress, myBody(), kn[0], kn[1]), { dress: dec.dressColor }, { cx: 0, cy: 0, rx: 1, ry: 1 }, 0.9);
      A.drawSticker(c, (A.HAIR[dec.hair] || A.HAIR.none).front, dec.hairColor, f, 0.9);
      A.drawSticker(c, A.HATS[dec.hat] || [], dec.hairColor, f, 0.9);
      var gfr = glassesFrame(); A.drawSticker(c, A.GLASSES[dec.glasses] || [], { frame: dec.glassesColor }, gfr, clamp(0.13 * gfr.rx, 0.28, 0.5));
      D.free.forEach(function (s) { c.strokeStyle = s.color; c.fillStyle = s.color; c.lineWidth = s.w; poly(c, s.pts); });
    }
    c.restore();
    /* a line that missed fades softly */
    D.fades = D.fades.filter(function (fd) {
      var a = 1 - (now - fd.t0) / 500; if (a <= 0) return false;
      c.save(); c.globalAlpha = a * 0.8; c.strokeStyle = LINE; c.fillStyle = LINE; c.lineWidth = LW; poly(c, fd.pts); c.restore(); return true;
    });
    /* the start dot and arrows, while he can draw (the letter guides' look: a green dot with a white ring); bigger and pulsing when
       he has not started for a while. Fingers: a small green dot where each finger still to draw starts */
    if (D.guide && D.state === 'draw') {
      var g = D.guide, pulsing = D.pulse && now - D.pulse < TUNE.pulseMs, pu = pulsing ? (reduced() ? 1.7 : 1.55 + 0.35 * Math.sin((now - D.pulse) / 1000 * 9)) : 1;
      c.fillStyle = GREEN; c.strokeStyle = '#fff'; c.lineWidth = 0.8;
      if (g.type === 'fingers') fingersLeft(g).forEach(function (fg) { c.beginPath(); c.arc(fg.a[0], fg.a[1], 1.35 * pu, 0, 7); c.fill(); c.stroke(); });
      else {
        var p0 = g.type === 'dot' ? g.at : guidePts(g)[0];
        c.lineWidth = 1; c.beginPath(); c.arc(p0[0], p0[1], (g.type === 'ear' ? 2.2 : 2.8) * pu, 0, 7); c.fill(); c.stroke();
        if (g.type !== 'dot') { var gp2 = guidePts(g); arrow(c, gp2, 0.3); arrow(c, gp2, 0.65); }
      }
    }
    /* what he is drawing right now */
    if (D.ink) { var fi = D.inkFree; c.strokeStyle = fi ? fi.color : LINE; c.fillStyle = c.strokeStyle; c.lineWidth = fi ? fi.w : LW; poly(c, D.ink); }
    /* sparkles */
    D.sparks = D.sparks.filter(function (s) {
      var p = (now - s.t0) / s.ms; if (p >= 1) return false;
      c.save(); c.translate(s.x, s.y); c.globalAlpha = 1 - p; c.fillStyle = SPARK; c.strokeStyle = INK; c.lineWidth = 0.35;
      for (var i = 0; i < 5; i++) {
        var a = i * 2 * Math.PI / 5 + s.r, d = 2 + 7 * p, sz = 1.6 * (1 - p * 0.5);
        c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a);
        c.beginPath(); c.moveTo(0, -sz); c.lineTo(sz * 0.3, -sz * 0.3); c.lineTo(sz, 0); c.lineTo(sz * 0.3, sz * 0.3); c.lineTo(0, sz); c.lineTo(-sz * 0.3, sz * 0.3); c.lineTo(-sz, 0); c.lineTo(-sz * 0.3, -sz * 0.3); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
      c.restore(); return true;
    });
    void t;
  }
  function loop() { raf = 0; if (!play || play.hidden || view.hidden) return; draw(); raf = requestAnimationFrame(loop); }
  function loopOn() { if (!raf) raf = requestAnimationFrame(loop); }
  function sparkle(x, y, ms) { D.sparks.push({ x: x, y: y, t0: performance.now(), ms: ms || TUNE.sparkMs, r: Math.random() * 2 }); }

  /* ---------- his finger: one pointer at a time; a second finger or a palm while drawing is ignored ---------- */
  function pos(e) { var r = cv.getBoundingClientRect(), w = r.width || 1; return [clamp((e.clientX - r.left) / w * U, 0, U), clamp((e.clientY - r.top) / w * U, 0, U)]; }
  function hush() { if (!D.talking) return; D.talking = false; attr('talk', null); if (window.WW) window.WW.stop(); }   /* his first touch stops the line */
  function input() {
    /* a tap on the celebration skips it */
    card.addEventListener('pointerdown', function () { if (/^finish/.test(D.state) && (D.move || D.sparks.length)) { D.move = null; D.sparks = []; } });
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (D.pid !== null) return;   /* already drawing: ignore any other finger */
      if (D.state === 'decorate') {   /* Decorate: only the Draw tab draws; any other tab, a touch does nothing */
        if (D.deco.tab !== 'draw') return;
        hush();
        D.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
        D.inkFree = { color: D.deco.drawColor, w: A.DRAW_WIDTHS[D.deco.drawWidth][1] }; D.ink = [pos(e)];
        return;
      }
      clearTimeout(D.idle);
      if (D.busy || D.state !== 'draw') return;
      hush(); D.pulse = null; attr('pulse', null);
      D.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      D.inkFree = null; D.ink = [pos(e)];
    });
    cv.addEventListener('pointermove', function (e) {
      if (D.pid === null || e.pointerId !== D.pid || !D.ink) return;
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (!list || !list.length) list = [e];
      list.forEach(function (ev) { var q = pos(ev), b = D.ink[D.ink.length - 1]; if (dist(q, b) >= 0.35) D.ink.push(q); });
    });
    function end(e, cancel) {
      if (D.pid === null || e.pointerId !== D.pid) return;
      D.pid = null;
      var ink = D.ink, free = D.inkFree; D.ink = null; D.inkFree = null;
      if (!ink) return;
      if (free) { if (!cancel && D.state === 'decorate') { D.free.push({ pts: ink, color: free.color, w: free.w }); attr('free', D.free.length); } return; }
      if (cancel) { D.fades.push({ pts: ink, t0: performance.now() }); idleArm(); return; }   /* the browser took the touch: let it go quietly */
      stroke(ink);
    }
    cv.addEventListener('pointerup', function (e) { end(e, false); });
    cv.addEventListener('pointercancel', function (e) { end(e, true); });
  }

  /* ---------- the lesson ---------- */
  function halt() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    D.ink = null; D.inkFree = null; D.pid = null; D.move = null; D.guideFade = null; D.fades = []; D.sparks = []; D.flash = null; D.pulse = null; D.talking = false;
    if (play) { attr('talk', null); attr('pulse', null); attr('flash', null); }
    if (window.WW) window.WW.stop();
  }
  function hubShow() {
    halt(); D.state = ''; D.guide = null;
    play.hidden = true; dhub.hidden = false;
    if (window.WW) window.WW.prompt('Draw a Person');
  }
  /* say lines, never waiting for them: they show as words too; data-talk is on while they play (his first touch stops them) */
  function say(lines) {
    var r = run;
    sayEl.textContent = lines.join(' ');
    D.talking = true; attr('talk', '1');
    var end = function () { if (r !== run) return; D.talking = false; attr('talk', null); };
    if (window.WW) window.WW.say(lines, end); else later(end, 300);
  }
  function setState(s) { D.state = s; attr('state', s); }
  function setBusy(b) { D.busy = b; attr('busy', b ? '1' : null); }
  function showGuide() {
    play.setAttribute('data-guide', JSON.stringify(D.guide, function (k, v) { return typeof v === 'number' ? Math.round(v * 100) / 100 : v; }));
  }
  function partsAttr() { attr('kept', D.kept.length); attr('parts', D.kept.map(function (s) { return s.part; }).join(' ')); }
  /* which parts show: draw (dots, Replay, Erase), next (the glowing button to Decorate), decorate (tabs, choices, Replay, All done!), finish */
  function layout(mode) {
    attr('mode', mode);
    dots.hidden = mode !== 'draw';
    row.hidden = !(mode === 'draw' || mode === 'decorate');
    erase.hidden = mode !== 'draw';
    doneBtn.hidden = mode !== 'decorate';
    tabs.hidden = pick.hidden = mode !== 'decorate';
    nextBtn.hidden = mode !== 'next';
    fin.hidden = mode !== 'finish';
  }

  /* the step dots, one numbered dot a step, in a colored group for each chapter */
  function dotsBuild(st) {
    dots.textContent = ''; dotEls = [];
    var groups = (st.chapters || ['']).map(function (name, ci) {
      var g = make('li', 'dchap'); if (name) { g.setAttribute('data-ch', ci + 1); g.setAttribute('aria-label', name); }
      dots.appendChild(g); return g;
    });
    (st.steps || []).forEach(function (x, i) { var d = make('i', '', String(i + 1)); (groups[x.ch || 0] || groups[0]).appendChild(d); dotEls.push(d); });
  }
  function dotsShow(i) { dotEls.forEach(function (d, j) { d.className = j < i ? 'done' : j === i ? 'on' : ''; }); }
  /* a stage from its start: the stick person on a blank page; Decorate keeps his stick person and starts with nothing on him */
  function stageStart(si) {
    halt();
    var st = STAGES[si];
    dhub.hidden = true; play.hidden = false;
    if (window.WW) window.WW.prompt('Draw a Person');
    D.stage = si; D.kept = si === 0 ? [] : D.kept.filter(function (s) { return s.stage < si; });
    D.guide = null; play.removeAttribute('data-guide');
    attr('stage', si + 1); attr('step', 0); attr('part', 0); attr('miss', 0); attr('nudges', 0); attr('star', null); attr('chapter', null); attr('fingers', null); attr('done', null);
    partsAttr();
    dotsBuild(st);
    fit(); loopOn();
    if (st.decorate) {
      D.deco = decoNew(); D.free = []; decoAttrs();
      layout('decorate'); setState('decorate'); setBusy(false);
      tabOpen('shirt', false);
      say([st.intro, L.shirt]);
      return;
    }
    layout('draw');
    stepStart(0, run, [st.intro]);
  }
  function stepStart(i, r, pre) {
    if (r !== run) return;
    var st = STAGES[D.stage];
    if (i >= st.steps.length) { stageEnd(r); return; }
    D.step = i; D.nudges = 0; attr('step', i + 1); attr('nudges', 0);
    attr('chapter', st.chapters ? st.steps[i].ch + 1 : null);
    dotsShow(i);
    partStart(0, r, (pre || []).concat([st.steps[i].say]));
  }
  /* a part: its guide appears and he can draw at once; the step's line plays (his first touch stops it) */
  function partStart(k, r, lines) {
    if (r !== run) return;
    var p = STAGES[D.stage].steps[D.step].parts[k];
    D.part = k; D.miss = 0; attr('part', k); attr('miss', 0); attr('fingers', null);
    D.flash = null; attr('flash', null);
    D.guide = p[1](); showGuide();
    setState('draw'); setBusy(false);
    if (lines) say(lines);
    idleArm();
  }

  /* nothing drawn for a while: the start dot pulses bigger and "Start at the dot." (TUNE.idleMax times per step) */
  function idleArm() {
    clearTimeout(D.idle);
    if (D.nudges >= TUNE.idleMax || D.state !== 'draw') return;
    var r = run;
    D.idle = later(function () {
      if (r !== run || D.busy || D.state !== 'draw' || D.pid !== null) return;
      D.nudges++; attr('nudges', D.nudges);
      D.pulse = performance.now(); attr('pulse', '1');
      later(function () { if (r === run) attr('pulse', null); }, TUNE.pulseMs);
      say([L.dot]);
      idleArm();
    }, TUNE.idleMs);
  }

  function stroke(ink) {
    var r = run, g = D.guide, st = STAGES[D.stage].steps[D.step], k = D.part, fi = -1, ok;
    if (!g) return;
    /* fingers: each line takes one finger; the hand is done when all five are drawn */
    if (g.type === 'fingers') { fi = claimFinger(g, ink, D.miss >= TUNE.fingerMissLenient); ok = fi >= 0; }
    else ok = check(g, ink);
    if (ok) {
      var id = st.parts[k][0], b = box(ink);
      D.kept.push({ pts: ink, part: id, stage: D.stage, dot: g.type === 'dot' });
      partsAttr();
      pop();
      if (fi >= 0) {
        g.f[fi].done = true;
        var left = fingersLeft(g).length; attr('fingers', g.f.length - left);
        sparkle(g.f[fi].b[0], g.f[fi].b[1]);
        if (left) { showGuide(); idleArm(); return; }   /* stay: the next finger */
      } else sparkle((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
      D.guideFade = { g: g, t0: performance.now() };
      /* straight on: the next part, or the next step */
      if (k + 1 < st.parts.length) partStart(k + 1, r, null); else stepStart(D.step + 1, r);
      return;
    }
    /* a miss: it fades softly, never a red X; after missFlash misses the guide shows stronger for a moment */
    D.fades.push({ pts: ink, t0: performance.now() });
    D.miss++; attr('miss', D.miss);
    say([L.miss]);
    if (D.miss % TUNE.missFlash === 0) {
      D.flash = performance.now(); attr('flash', '1');
      later(function () { if (r === run) attr('flash', null); }, TUNE.flashMs);
    }
    idleArm();
  }
  /* Erase: this step's lines go, and the step starts over */
  function eraseStep() {
    var ids = STAGES[D.stage].steps[D.step].parts.map(function (p) { return p[0]; });
    halt(); var r = run;
    D.kept = D.kept.filter(function (s) { return s.stage !== D.stage || ids.indexOf(s.part) < 0; });
    partsAttr();
    D.nudges = 0; attr('nudges', 0);
    partStart(0, r, [STAGES[D.stage].steps[D.step].say]);
  }

  /* a short celebration (under a second): a hop (and a wave), a few sparkles round him; a tap skips it */
  function celebrate(r, kind) {
    var b = myBody();
    D.move = { kind: kind, t0: performance.now(), ms: TUNE.endMs, pivot: nearEnd('armR', [b.cx, b.cy], [b.cx + 0.8 * b.rx, b.cy - 0.6 * b.ry]) };
    [[22, 14], [78, 18], [14, 60], [86, 62], [50, 96]].forEach(function (p, i) { later(function () { if (r === run) sparkle(p[0], p[1], 450); }, i * 90); });
  }
  /* the end of the stick person: the celebration, and the glowing Decorate! button right away */
  function stageEnd(r) {
    if (r !== run) return;
    var st = STAGES[D.stage];
    D.guide = null; play.removeAttribute('data-guide');
    dotsShow(dotEls.length);
    clearTimeout(D.idle);
    celebrate(r, st.move);
    attr('done', D.stage + 1);
    nextBtn.textContent = st.next;
    layout('next'); setState('finish' + (D.stage + 1)); setBusy(false);
    say(st.end);
  }

  /* ---------- Decorate: tap to dress him, or draw on him in the Draw tab ---------- */
  function decoAttrs() {
    var d = D.deco;
    attr('shirt', d.shirt || null); attr('skin', d.skin || null); attr('hair', d.hair); attr('hair-color', d.hairColor); attr('hat', d.hat);
    attr('glasses', d.glasses); attr('glasses-color', d.glassesColor); attr('dress', d.dress); attr('dress-color', d.dressColor);
    attr('draw-color', d.drawColor); attr('draw-width', d.drawWidth); attr('tab', d.tab); attr('free', D.free.length);
  }
  function swatch(kind, c, on) {
    var b = btn('dsw' + (on ? ' on' : '')); b.setAttribute('data-' + kind, c[1]); b.setAttribute('aria-label', c[0]); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.style.setProperty('--c', c[1]); return b;
  }
  function tile(kind, id, svg, on, name) {
    var b = btn('dsw dtile' + (on ? ' on' : '')); b.setAttribute('data-' + kind, id); b.setAttribute('aria-label', name || A.NAMES[id]); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.innerHTML = svg; return b;
  }
  function group(cls) { var g = make('div', 'dgrid ' + cls); pick.appendChild(g); return g; }
  function pickDraw() {
    var d = D.deco, t = d.tab, g;
    pick.textContent = ''; pick.setAttribute('data-tab', t);
    if (t === 'shirt') { g = group('dcolors'); A.SHIRTS.forEach(function (c) { g.appendChild(swatch('shirt', c, d.shirt === c[1])); }); }
    else if (t === 'skin') { g = group('dcolors'); A.SKINS.forEach(function (c) { g.appendChild(swatch('skin', c, d.skin === c[1])); }); }
    else if (t === 'hair') {
      g = group('dstyles');
      A.HAIR_IDS.forEach(function (id) { g.appendChild(tile('hair', id, A.headSVG({ skin: d.skin, hair: id, hairColor: d.hairColor }), d.hair === id)); });
      g = group('dcolors');
      A.HAIR_COLORS.forEach(function (c) { g.appendChild(swatch('hair-color', c, d.hairColor === c[1])); });
    } else if (t === 'hat') {
      g = group('dstyles');
      A.HAT_IDS.forEach(function (id) { g.appendChild(tile('hat', id, A.headSVG({ skin: d.skin, hair: d.hair, hairColor: d.hairColor, hat: id }), d.hat === id)); });
    } else if (t === 'glasses') {
      g = group('dstyles');
      A.GLASSES_IDS.forEach(function (id) { g.appendChild(tile('glasses', id, A.headSVG({ skin: d.skin, glasses: id, glassesColor: d.glassesColor }), d.glasses === id)); });
      g = group('dcolors');
      A.FRAME_COLORS.forEach(function (c) { g.appendChild(swatch('glasses-color', c, d.glassesColor === c[1])); });
    } else if (t === 'dress') {
      g = group('dstyles');
      A.DRESS_IDS.forEach(function (id) { g.appendChild(tile('dress', id, A.dressSVG(id, d.dressColor), d.dress === id, id === 'long' ? A.NAMES.longdress : A.NAMES[id])); });
      g = group('dcolors');
      A.DRESS_COLORS.forEach(function (c) { g.appendChild(swatch('dress-color', c, d.dressColor === c[1])); });
    } else {   /* draw: colors, line widths, Undo and Clear drawing */
      g = group('dcolors ddraw');
      A.DRAW_COLORS.forEach(function (c) { g.appendChild(swatch('draw-color', c, d.drawColor === c[1])); });
      g = group('dwidths');
      A.DRAW_WIDTHS.forEach(function (w, i) {
        var b = tile('draw-width', String(i), '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 26 Q20 8 32 22" fill="none" stroke="' + d.drawColor + '" stroke-width="' + (w[1] * 1.6).toFixed(1) + '" stroke-linecap="round"/></svg>', d.drawWidth === i, w[0] + ' line');
        g.appendChild(b);
      });
      g = group('dacts');
      var u = btn('lreplay dact', 'Undo'); u.setAttribute('data-act', 'undo'); u.id = 'dpUndo';
      var cl = btn('lreplay dact', 'Clear drawing'); cl.setAttribute('data-act', 'clear'); cl.id = 'dpClear';
      g.appendChild(u); g.appendChild(cl);
    }
    Array.prototype.forEach.call(tabs.children, function (b) { var on = b.getAttribute('data-tab') === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  function tabOpen(t, speak) {
    D.deco.tab = t; decoAttrs(); pickDraw();
    if (speak) { var tl = TABS.filter(function (x) { return x[0] === t; })[0]; say([tl[2]]); }
  }
  function choose(b) {
    if (D.state !== 'decorate') return;
    var d = D.deco, act = b.getAttribute('data-act');
    if (act === 'undo') { pop(); D.free.pop(); decoAttrs(); return; }
    if (act === 'clear') { pop(); D.free = []; decoAttrs(); return; }
    var map = { shirt: 'shirt', skin: 'skin', hair: 'hair', 'hair-color': 'hairColor', hat: 'hat', glasses: 'glasses', 'glasses-color': 'glassesColor',
      dress: 'dress', 'dress-color': 'dressColor', 'draw-color': 'drawColor', 'draw-width': 'drawWidth' };
    Object.keys(map).forEach(function (k) {
      var v = b.getAttribute('data-' + k); if (v == null) return;
      d[map[k]] = k === 'draw-width' ? +v : v;
    });
    pop(); decoAttrs(); pickDraw();
    if (reduced() || d.tab === 'draw') return;   /* a little burst where it changed; with reduced motion the change itself is enough */
    var hf = headFrame(), bb = myBody();
    if (b.hasAttribute('data-shirt') || b.hasAttribute('data-dress') || b.hasAttribute('data-dress-color')) sparkle(bb.cx, bb.cy, 500);
    else sparkle(hf.cx, hf.cy - hf.ry, 500);
  }

  /* ---------- Finish: the decorated person, sparkles, the star (1 per run, 3 a day) ---------- */
  function finish() {
    halt();
    var r = run, star = !!(HOST.stars && HOST.stars.award(STARS));
    layout('finish'); setState('finish'); setBusy(false);
    attr('star', star ? '1' : '0');
    celebrate(r, 'hop');
    finStar.hidden = !star; finMsg.hidden = !star;
    finMsg.textContent = star ? L.star : '';
    finStar.classList.remove('pop'); void finStar.offsetWidth; if (star) finStar.classList.add('pop');
    say(star ? [L.allDone, L.great, L.star] : [L.allDone, L.great]);
  }

  HOST.register({
    id: 'draw-person', title: 'Draw a Person', stars: STARS,
    pic: function () { return A.personSVG('A stick person waving'); },
    start: function (v) { build(v); hubShow(); },
    stop: function () { halt(); if (D) { D.state = ''; D.guide = null; } },
    /* Back: a stage goes to the Draw a Person hub (true); from there, back to New Lessons (false) */
    back: function () { if (play && !play.hidden) { hubShow(); return true; } halt(); return false; }
  });
})();
