/* New Lessons: Draw a Person (the third lesson). Its own small hub with two cards, Follow along and Build your own.
   Follow along: Stage 1 the teacher's stick person in 11 steps and 3 chapters (Face: head, eyes, nose, smile, ears; Upper
   body: body, arms, hands, fingers; Legs and feet), with a Skip button that goes to Build your own keeping his lines;
   Stage 2 Decorate, on the stick person he drew (shirt, skin, hair, hat, glasses and dress stickers, and a Draw tab for
   drawing anything on top); Finish with a star (1 per run, 3 a day, whichever way he built the person).
   Build your own: a blank page and a small template card to copy (never on the drawing; on a phone a Template button that
   shows it over everything until a tap); he draws freely, then "I'm done!"
   finds which parts he drew (detect, every number in DETECT) and asks for each missing part one at a time, on a card with
   the template and only that part highlighted: "Add it!" runs that part's guided step, "No thanks" skips it for good.
   Loaded as its own file (never inline), after draw-person-art.js: it adds its card to the New Lessons hub with
   WWLessons.register and talks to the app only through window.WW (say, stop, prompt, pop). Stars go through the hub's
   shared helper (WWLessons.stars: ww_p_<id>_stars_draw-person, on this device only). The drawing is never saved or sent.

   How it works: everything is in drawing units, tied to the person, not to the screen. REF (100 units) is the reference
   length: the height of FRAME, the box the teacher's stick person is laid out in (head top to feet, about 82 units, with room
   round it). The template person always has the same place and size in these units; the drawing area (square on a tablet,
   upright on a phone held upright, wider on a phone on its side) shows FRAME centred and scaled to fit, never stretched, and
   any extra room its shape gives. So every check is exactly as strict at every screen size and shape.
   Each step shows the part to draw as a gray dotted guide with a green start dot and arrows (the look of the letter guides),
   and he can draw at once: nothing makes him wait. The step's line is said, and his first touch stops it.
   A line that passes stays, with a quick sparkle, and the next guide appears straight away.
   The checks are forgiving on purpose (letter grading is NOT used here): every number is in TUNE below. */
(function () {
  'use strict';
  var A = window.WWDrawArt, HOST = window.WWLessons;
  if (!A || !HOST || !HOST.register) return;

  /* ---------- TUNE: every number for the checks and the pacing, in one place. Sizes are fractions of REF, the reference length
     (the height of the person's frame, see FRAME), whatever the drawing area's shape ---------- */
  var TUNE = {
    lineStart: 0.12,       /* a line must start this near the guide's start dot OR its end dot (either direction is fine) */
    lineCover: 0.60,       /* ... and cover at least this much of the guide's length */
    lineNear: 0.10,        /* ... and stay this near the guide line, on average */
    loopOverlap: 0.60,     /* a circle or oval: its box overlaps the guide's box by this much (of the smaller box) */
    loopSize: [0.4, 2.6],  /* ... and is between these times the guide's size (not a dot, not the whole page) */
    circleRatio: [0.6, 1.6],   /* circle (head, hands): width / height */
    ovalRatio: [0.4, 2.5],     /* oval (body, feet): width / height */
    loopClose: 0.20,       /* closed: the end comes back this near the start (of the loop's own size) ... */
    loopCloseMin: 0.03,    /* ... but never less than this (of REF), so a small hand circle is not too strict */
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
    endMs: 900,            /* the celebration at the end of a stage and at the Finish (a tap skips it) */
    clearMs: 3000          /* Build your own: Clear asks "Tap again to clear" for this long, then goes back to normal */
  };

  /* ---------- DETECT: Build your own, which parts of the stick person did he draw? Sizes and distances are fractions of REF
     (the reference length, see FRAME) unless they say "of the head" (or of the body). Generous on purpose: a part he plausibly drew counts as
     there; when unsure, it counts as there (asking him to redo something he drew is much worse than missing a part) ---------- */
  var DETECT = {
    dot: 0.04,             /* a stroke smaller than this (its box) is a dot */
    close: 0.25,           /* a closed loop: somewhere in its last third it comes back this near its start (of its own size) ... */
    closeMin: 0.04,        /* ... or this near, whichever is more ... */
    round: 1.8,            /* ... it goes round (its length at least this times its size) ... */
    flat: 0.25,            /* ... and is not a line drawn there and back (its narrow side at least this of its wide side) */
    join: true,            /* two lines whose ends meet make one loop (a head drawn in two halves) */
    headMin: 0.05,         /* head: a loop at least this big, centred in the top headUpper of everything he drew; the largest one ... */
    headUpper: 0.6,
    onTop: 0.35,           /* ... but a loop sitting on top of it, at least this size of it, is the head instead */
    bodyMin: 0.06,         /* body: the largest other loop below the head, at least this big ... */
    bodyVsHead: 0.5,       /* ... at least this size of the head (so not a hand), ... */
    bodyGap: 0.15,         /* ... its top at most this far below the head (so not a foot). A loop with nothing inside and two
                              lines hanging from it (legs) is his body, not his head */
    faceMax: 0.9,          /* the face: lines whose middle is inside the head, at most this size of the head */
    mark: 0.45,            /* eyes and nose: marks (a dot, a little line or circle) at most this size of the head */
    eyeZone: 0.7,          /* eyes: 2 marks in the top 70% of the head (the 2 nearest where eyes go). The face is looked at first */
    noseMid: 0.35,         /* nose: another mark within this of the head's width from its middle (about level with the eyes or lower) ... */
    noseLow: 0.8,          /* ... in the top 80% of the head */
    mouthWide: 0.25,       /* mouth: a line near the middle at least this wide (of the head's width), centred below the top mouthZone; */
    mouthZone: 0.4,
    mouthLow: 0.55,        /* ... else any other line in the head below this */
    earNear: 0.06,         /* ears: a line outside the head that comes this near its outline, ... */
    earSize: 0.9,          /* ... at most this size of the head, ... */
    earSide: 0.25,         /* ... beside it (its middle at least this of the head's width from the middle); one each side.
                              An open line touching the head at both ends is an ear: never an arm or a finger */
    limbMin: 0.05,         /* arms and legs: a line at least this long, with one end this near the body (or inside it), going away */
    limbNear: 0.08,
    armZone: 0.7,          /* arms start in the top 70% of the body (going out, up, or hanging down from its upper part) */
    legZone: 0.4,          /* legs start below the top 40% of the body and go down past it ... */
    legDown: 0.25,         /* ... the far end lower by at least this of the leg's length. One arm and one leg each side.
                              One line through the body with both ends out (both arms in one go, or both legs) counts as two */
    handNear: 0.1,         /* hands: a small loop (or a tap, or a scribble) this near the far end of an arm ... */
    handMax: 0.25,         /* ... at most this big */
    fingerLen: [0.015, 0.2],   /* fingers: short lines this long, ... */
    fingerNear: 0.08,      /* ... one end this near the hand, ... */
    fingerMin: 3,          /* ... at least this many on each hand */
    footNear: 0.12,        /* feet: a small loop or short line this near the end of a leg, ... */
    footMax: 0.3           /* ... at most this big */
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
    allDone: 'All done!', great: 'What a great drawing!', star: 'You earned a star!',
    own: 'Now draw your own stick person!', almost: "Almost done! Let's add one more thing."
  };
  var STARS = 'draw-person';
  var STAR_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50,6 L62,36 L94,38 L69,58 L78,90 L50,72 L22,90 L31,58 L6,38 L38,36 Z" fill="#ffc533" stroke="#2a2118" stroke-width="5" stroke-linejoin="round"/></svg>';

  /* ---------- the person, in drawing units ----------
     REF: the reference length every number in TUNE and DETECT is a fraction of: the height of FRAME, in drawing units.
     FRAME: the box the template person is laid out in (it spans about x 12..88, y 5..87), with room round it. The drawing area
     shows FRAME centred and as big as fits; VIEW is the part of the drawing units on screen (FRAME, plus the extra room the area's
     shape gives: above and below it when upright, beside it when wide). A square area shows exactly 0..100 both ways */
  var REF = 100, FRAME = { x0: 8, y0: 0, x1: 92, y1: 100 };
  var VIEW = { x0: 0, y0: 0, x1: 100, y1: 100, w: 100, h: 100 };
  function inX(v, m) { return clamp(v, VIEW.x0 + m, VIEW.x1 - m); }   /* inside the drawing area, m units from its sides */
  function inY(v, m) { return clamp(v, VIEW.y0 + m, VIEW.y1 - m); }
  var HEAD1 = { cx: 50, cy: 17, rx: 10, ry: 12 };   /* a big oval head, a little taller than wide */
  var BODY = { rx: 11, ry: 14 };   /* the egg-shaped body under his head */
  var HAND_R = 4.5, EAR_OUT = 4.5, EAR_SPAN = 0.4, ARM_LEN = 17, ARM_UP = 35, LEG_LEN = 24, FING = [1, 7.5], FING_SPREAD = 30;
  var INK = '#2a2118', LINE = '#2f74d0', GREEN = '#2f9a43', GUIDE = '#9a958c', GUIDE_HI = '#5f5a52', SPARK = '#ffc533';
  var LW = 2.8;            /* his marker line, in units */

  /* where his own lines are, for the guides (and the stickers) that follow them */
  function kept(id) {   /* all his lines for that part, joined (a head drawn in two halves is one outline) */
    var out = null;
    for (var i = 0; i < D.kept.length; i++) if (D.kept[i].part === id) out = out ? out.concat(D.kept[i].pts) : D.kept[i].pts;
    return out;
  }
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
    return { type: 'loop', oval: true, cx: inX(h.cx, 16), cy: clamp(h.cy + h.ry + 1 + BODY.ry, VIEW.y0 + 22, VIEW.y1 - 34), rx: BODY.rx, ry: BODY.ry };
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
    return { type: 'line', a: s, b: [inX(s[0] + side * ARM_LEN * Math.cos(t), 4), inY(s[1] - ARM_LEN * Math.sin(t), 4)] };
  }
  function leg(side) {
    var b = myBody(), s = onLine(outline('body', b), [b.cx + side * 0.4 * b.rx, b.cy + 0.92 * b.ry]);
    return { type: 'line', a: s, b: [inX(s[0] + side * 7, 4), clamp(s[1] + LEG_LEN, VIEW.y0 + 10, VIEW.y1 - 15)] };
  }
  function armEnds(id, side) {   /* his arm: [the end at his body, the far end] */
    var b = myBody(), c = [b.cx, b.cy], g = arm(side);
    return [nearEnd(id, c, g.a), farEnd(id, c, g.b)];
  }
  function hand(id, side) {
    var e = armEnds(id, side), u = unit(e[0], e[1]), r = HAND_R;
    return { type: 'loop', cx: inX(e[1][0] + u[0] * r * 0.9, 6), cy: inY(e[1][1] + u[1] * r * 0.9, 6), rx: r, ry: r };
  }
  /* five fingers, spread out from his hand on the side away from his arm */
  function fingers(handId, armId, side) {
    var p = kept(handId), hb = p && box(p), g = hand(armId, side);
    var c = hb ? [(hb.x0 + hb.x1) / 2, (hb.y0 + hb.y1) / 2] : [g.cx, g.cy], r = hb ? clamp((hb.w + hb.h) / 4, 2.5, 9) : HAND_R;
    var u = unit(armEnds(armId, side)[0], c), base = Math.atan2(u[1], u[0]), f = [];
    for (var i = -2; i <= 2; i++) {
      var t = base + i * FING_SPREAD * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t);
      f.push({ a: [c[0] + ct * (r + FING[0]), c[1] + st * (r + FING[0])], b: [inX(c[0] + ct * (r + FING[1]), 1), inY(c[1] + st * (r + FING[1]), 1)], done: false });
    }
    return { type: 'fingers', hand: { cx: c[0], cy: c[1], r: r }, f: f };
  }
  function foot(id, side) {
    var b = myBody(), e = farEnd(id, [b.cx, b.cy], leg(side).b);
    return { type: 'loop', oval: true, cx: inX(e[0] + side * 3.5, 8), cy: inY(e[1] + 2.5, 6), rx: 6, ry: 3.5 };
  }

  /* a stage: its first line, its steps (each: the line said at its start, and its parts [id, guide]), the finish lines and move,
     and the glowing button to the next stage. decorate: dress-up on his stick person. chapters: its three parts (Face, Upper body,
     Legs and feet), kept only as data-chapter: nothing on screen counts the steps */
  function both(f, idL, idR) { return [[idL, function () { return f(-1); }], [idR, function () { return f(1); }]]; }
  var STAGES = [
    { intro: L.intro1, end: [L.done1, L.hooray], move: 'wavehop', next: 'Decorate!', chapters: ['Face', 'Upper body', 'Legs and feet'], steps: [
      { id: 'head', name: 'Head', ch: 0, say: L.head, parts: [['head', function () { return { type: 'loop', cx: HEAD1.cx, cy: HEAD1.cy, rx: HEAD1.rx, ry: HEAD1.ry }; }]] },
      { id: 'eyes', name: 'Eyes', ch: 0, say: L.eyes, parts: both(eye, 'eyeL', 'eyeR') },
      { id: 'nose', name: 'Nose', ch: 0, say: L.nose, parts: [['nose', nose]] },
      { id: 'smile', name: 'Mouth', ch: 0, say: L.smile, parts: [['smile', smile]] },
      { id: 'ears', name: 'Ears', ch: 0, say: L.ears, parts: both(ear, 'earL', 'earR') },
      { id: 'body', name: 'Body', ch: 1, say: L.body, parts: [['body', bodyGuide]] },
      { id: 'arms', name: 'Arms', ch: 1, say: L.arms, parts: both(arm, 'armL', 'armR') },
      { id: 'hands', name: 'Hands', ch: 1, say: L.hands, parts: [['handL', function () { return hand('armL', -1); }], ['handR', function () { return hand('armR', 1); }]] },
      { id: 'fingers', name: 'Fingers', ch: 1, say: L.fingers, parts: [['fingL', function () { return fingers('handL', 'armL', -1); }], ['fingR', function () { return fingers('handR', 'armR', 1); }]] },
      { id: 'legs', name: 'Legs', ch: 2, say: L.legs, parts: both(leg, 'legL', 'legR') },
      { id: 'feet', name: 'Feet', ch: 2, say: L.feet, parts: [['footL', function () { return foot('legL', -1); }], ['footR', function () { return foot('legR', 1); }]] }
    ] },
    { decorate: true, intro: L.deco }
  ];
  var STEPS = STAGES[0].steps;
  /* a part is only looked for (and asked about) once the part it sits on is there */
  var NEEDS = { eyes: 'head', nose: 'head', smile: 'head', ears: 'head', arms: 'body', legs: 'body', hands: 'arms', fingers: 'hands', feet: 'legs' };
  function stepOf(id) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i].id === id) return i; return -1; }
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

  /* ---------- the checks: forgiving on purpose. Every threshold is in TUNE, as a fraction of REF ---------- */
  function checkLine(g, s) {
    if (s.length < 2 || plen(s) < 2) return false;
    if (Math.min(dist(s[0], g.a), dist(s[0], g.b)) > TUNE.lineStart * REF) return false;   /* from either end */
    var path = guidePts(g), t0 = 1, t1 = 0, sum = 0;
    s.forEach(function (q) { var n = nearest(path, q); t0 = Math.min(t0, n.t); t1 = Math.max(t1, n.t); sum += n.d; });
    return t1 - t0 >= TUNE.lineCover && sum / s.length <= TUNE.lineNear * REF;
  }
  /* closed, or nearly: somewhere in its last third the line comes back near where it started (going past the start is fine) */
  function closed(s, size) {
    var close = Math.max(TUNE.loopClose * size, TUNE.loopCloseMin * REF);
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
    if (Math.min(dist(e0, g.a), dist(e0, g.b), dist(e1, g.a), dist(e1, g.b)) > TUNE.smileEnd * REF) return false;
    var chord = dist(e0, e1); if (Math.abs(e1[0] - e0[0]) < TUNE.smileSpan * Math.abs(g.b[0] - g.a[0])) return false;
    /* how far it bows below the line from end to end (down the screen), and above it */
    var nx = -(e1[1] - e0[1]) / chord, ny = (e1[0] - e0[0]) / chord; if (ny < 0) { nx = -nx; ny = -ny; }
    var down = 0, up = 0;
    s.forEach(function (q) { var d = (q[0] - e0[0]) * nx + (q[1] - e0[1]) * ny; down = Math.max(down, d); up = Math.max(up, -d); });
    if (down < TUNE.smileBow * chord || up > down) return false;
    var mid = quad(g.a, g.c, g.b, 0.5), m = s[Math.floor(s.length / 2)], sb = box(s);
    return Math.min(dist(m, mid), dist([(sb.x0 + sb.x1) / 2, sb.y1], mid)) <= TUNE.smileNear * REF;
  }
  function dotHit(g, s) {
    var b = box(s); if (Math.max(b.w, b.h) > TUNE.dotScribble * REF) return false;
    return dist([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], g.at) <= TUNE.dotNear * REF;
  }
  /* an ear: a short curve with both ends near the head he drew, on the guide's side, bulging OUT of his head at its middle.
     Either direction is fine */
  function checkEar(g, s) {
    if (s.length < 3 || plen(s) < 3) return false;
    var h = myHead(), o = outline('head', h), m = midway(s);
    if (nearest(o, s[0]).d > TUNE.earEnd * REF || nearest(o, s[s.length - 1]).d > TUNE.earEnd * REF) return false;
    if ((m[0] - h.cx) * g.side <= 0 || inside(o, m)) return false;
    return nearest(o, m).d >= TUNE.earBulge * REF;
  }
  /* a finger: a short line from near his hand, pointing away from it within fingerAngle of a finger not drawn yet; it takes the
     nearest such finger (any order). lenient (after fingerMissLenient misses on this hand): any short line from near the hand.
     Gives the finger's index, or -1 */
  function claimFinger(g, s, lenient) {
    var len = plen(s), h = g.hand, c = [h.cx, h.cy];
    if (s.length < 2 || len < TUNE.fingerLen[0] * REF || len > TUNE.fingerLen[1] * REF) return -1;
    var e0 = s[0], e1 = s[s.length - 1], d0 = dist(e0, c) - h.r, d1 = dist(e1, c) - h.r;
    var nr = d0 <= d1 ? e0 : e1, fr = d0 <= d1 ? e1 : e0, mid = midway(s);
    if (Math.min(d0, d1) > TUNE.fingerNear * REF) return -1;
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

  /* ---------- Build your own: which parts did he draw? strokes: [{ pts, part }] (part: '' to look for, or a part he drew in a
     guided step, which is trusted). Gives labels (a part id or '' for each stroke), split (a stroke that is two arms or two legs
     in one go: { m: the point where it touches the body, a: the label of pts[0..m], b: of pts[m..] }), rev (strokes to turn round
     so two halves make one outline), present (part ids), fingers (how many on each hand) and missing: the steps not there, in
     the teacher's order, leaving out a step whose base part (NEEDS) is not there yet. Pure: it changes nothing ---------- */
  function detect(strokes) {
    var X = DETECT, lab = strokes.map(function (s) { return s.part || ''; }), split = {}, rev = {}, got = {}, fing = { fingL: 0, fingR: 0 };
    function isLoop(p, b, size, len) {
      if (p.length < 4 || len < X.round * size || Math.min(b.w, b.h) < X.flat * size) return false;
      var close = Math.max(X.close * size, X.closeMin * REF);
      for (var i = Math.floor(p.length * 2 / 3); i < p.length; i++) if (dist(p[i], p[0]) <= close) return true;
      return false;
    }
    function shapeOf(idx, pts) { var b = box(pts); return { idx: idx, pts: pts, b: b, size: Math.max(b.w, b.h), c: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], area: Math.max(1, b.w * b.h) }; }
    var info = strokes.map(function (s, i) {
      var p = s.pts, sh = shapeOf([i], p); sh.i = i; sh.len = plen(p); sh.dot = sh.size < X.dot * REF;
      sh.loop = !sh.dot && isLoop(p, sh.b, sh.size, sh.len); return sh;
    });
    function free(i) { return !lab[i] && !split[i]; }
    function avail(sh) { return sh.idx.every(free); }
    function take(sh, id) { sh.idx.forEach(function (i, k) { lab[i] = id; if (sh.rev && sh.rev[k]) rev[i] = true; }); got[id] = sh; }
    function biggest(list) { var best = null; list.forEach(function (sh) { if (!best || sh.area > best.area) best = sh; }); return best; }
    /* the parts he drew in guided steps */
    lab.forEach(function (l, i) {
      if (!l) return;
      if (l === 'fingL' || l === 'fingR') { fing[l]++; return; }
      got[l] = got[l] ? shapeOf(got[l].idx.concat([i]), got[l].pts.concat(strokes[i].pts)) : shapeOf([i], strokes[i].pts);
    });
    if (!info.length) return result();
    /* the loops: closed lines, and two lines whose ends meet */
    var loops = info.filter(function (f) { return f.loop && free(f.i); });
    if (X.join) {
      var open = info.filter(function (f) { return free(f.i) && !f.dot && !f.loop && f.size >= X.headMin * REF / 2; });
      open.forEach(function (a, ia) {
        open.forEach(function (b, ib) {
          if (ib <= ia) return;
          [false, true].forEach(function (r) {
            var bp = r ? b.pts.slice().reverse() : b.pts, pts = a.pts.concat(bp), sh = shapeOf([a.i, b.i], pts);
            var close = Math.max(X.close * sh.size, X.closeMin * REF);
            if (dist(a.pts[a.pts.length - 1], bp[0]) > close || !isLoop(pts, sh.b, sh.size, plen(pts))) return;
            sh.rev = [false, r]; loops.push(sh);
          });
        });
      });
    }
    var ext = box([].concat.apply([], info.map(function (f) { return [[f.b.x0, f.b.y0], [f.b.x1, f.b.y1]]; })));
    /* the head: the largest loop high up; a loop sitting on top of it is the head instead (his body is bigger than his head) */
    if (!got.head) {
      var h = biggest(loops.filter(function (L) { return L.size >= X.headMin * REF && L.c[1] <= ext.y0 + X.headUpper * ext.h; }));
      for (var k = 0; h && k < 4; k++) {
        var hh = h, up = biggest(loops.filter(function (L) {
          return L !== hh && L.size >= Math.max(X.headMin * REF, X.onTop * hh.size) && L.b.y1 <= hh.c[1] && L.b.x0 < hh.b.x1 && L.b.x1 > hh.b.x0 &&
            !L.idx.some(function (i) { return hh.idx.indexOf(i) >= 0; });
        }));
        if (!up) break; h = up;
      }
      /* nothing drawn inside it, and two lines hanging down from its lower half: that is his body (no head yet) */
      if (h && !got.body && !hasFace(h) && hanging(h) >= 2) take(h, 'body');
      else if (h) take(h, 'head');
    }
    function hasFace(L) {
      return info.some(function (g) { return free(g.i) && L.idx.indexOf(g.i) < 0 && g.size <= X.mark * L.size && inside(L.pts, g.c); });
    }
    function hanging(L) {   /* lines that touch its lower half and reach below it (one line down from it and back counts as two) */
      var n = 0;
      info.forEach(function (g) {
        if (!free(g.i) || g.dot || g.loop || g.len < X.limbMin * REF || L.idx.indexOf(g.i) >= 0) return;
        var p = g.pts, a = p[0], z = p[p.length - 1], touch = p.some(function (q) { return q[1] >= L.c[1] && (inside(L.pts, q) || nearest(L.pts, q).d <= X.limbNear * REF); });
        if (touch) n += (a[1] > L.b.y1 ? 1 : 0) + (z[1] > L.b.y1 ? 1 : 0) > 1 ? 2 : (a[1] > L.b.y1 || z[1] > L.b.y1 ? 1 : 0);
      });
      return n;
    }
    var H = got.head, hp = H && H.pts;
    /* the body: the largest other loop below the head and near it (not inside it, not as small as a hand, not a foot far below) */
    if (!got.body) {
      take2(biggest(loops.filter(function (L) {
        return avail(L) && L.size >= X.bodyMin * REF && (!H || (L.c[1] > H.c[1] && !inside(hp, L.c) && L.size >= X.bodyVsHead * H.size &&
          L.b.y0 <= H.b.y1 + X.bodyGap * REF && Math.abs(L.c[0] - H.c[0]) <= 0.6 * Math.max(H.b.w, L.b.w)));
      })), 'body');
    }
    function take2(sh, id) { if (sh) take(sh, id); }
    /* the face: marks and lines inside his head (looked at first, so a hand or a finger close to his face is never his mouth) */
    if (H) {
      var hw = H.b.w || 1, hgt = H.b.h || 1, mid = function (g) { return Math.abs(g.c[0] - H.c[0]) <= X.noseMid * hw; };
      var face = info.filter(function (g) { return free(g.i) && g.size <= X.faceMax * H.size && (inside(hp, g.c) || (g.pts.length > 2 && inside(hp, midway(g.pts)))); });
      var used = function (g) { return !free(g.i); };
      if (!got.smile) {
        var mo = null;
        face.forEach(function (g) { if (!g.dot && mid(g) && g.b.w >= X.mouthWide * hw && g.c[1] >= H.b.y0 + X.mouthZone * hgt && (!mo || g.b.w > mo.b.w)) mo = g; });
        take2(mo, 'smile');
      }
      var marks = face.filter(function (g) { return !used(g) && g.size <= X.mark * H.size; });
      /* the eyes: the 2 marks in the top of his head nearest where eyes go */
      if (!got.eyeL && !got.eyeR) {
        var eL = [H.c[0] - 0.19 * hw, H.b.y0 + 0.42 * hgt], eR = [H.c[0] + 0.19 * hw, eL[1]], pair = null, ps = 1e9;
        var ec = marks.filter(function (g) { return g.c[1] <= H.b.y0 + X.eyeZone * hgt; });
        ec.forEach(function (a, i) {
          ec.forEach(function (b, j) {
            if (j <= i) return;
            var l = a.c[0] <= b.c[0] ? a : b, r = l === a ? b : a, sc = dist(l.c, eL) + dist(r.c, eR);
            if (sc < ps) { ps = sc; pair = [l, r]; }
          });
        });
        if (pair) { take(pair[0], 'eyeL'); take(pair[1], 'eyeR'); }
      }
      /* the nose: a mark near the middle, lower than the eyes */
      if (!got.nose) {
        var top = got.eyeL && got.eyeR ? Math.min(got.eyeL.c[1], got.eyeR.c[1]) : H.b.y0 + 0.4 * hgt, nAt = [H.c[0], H.b.y0 + 0.58 * hgt], no = null;
        marks.forEach(function (g) {
          if (used(g) || !mid(g) || g.c[1] < top - 0.1 * hgt || g.c[1] > H.b.y0 + X.noseLow * hgt) return;
          if (!no || dist(g.c, nAt) < dist(no.c, nAt)) no = g;
        });
        take2(no, 'nose');
      }
      if (!got.smile) {
        var mf = null;
        face.forEach(function (g) { if (!used(g) && !g.dot && g.c[1] >= H.b.y0 + X.mouthLow * hgt && (!mf || g.b.w > mf.b.w)) mf = g; });
        take2(mf, 'smile');
      }
    }
    var B = got.body;
    /* arms and legs: lines from the body, going away from it */
    if (B) {
      var bp = B.pts, bcx = B.c[0];
      var near = function (q) { return inside(bp, q) ? 0 : nearest(bp, q).d; };
      var judge = function (pts) {   /* pts[0]: the end at his body */
        var n = pts[0], f = pts[pts.length - 1], len = plen(pts);
        if (len < X.limbMin * REF || near(n) > X.limbNear * REF || dist(f, B.c) <= dist(n, B.c)) return null;
        var t = (n[1] - B.b.y0) / (B.b.h || 1), dx = Math.abs(f[0] - n[0]), dy = f[1] - n[1];
        var out = Math.abs(f[0] - bcx) > Math.abs(n[0] - bcx), legOk = t >= X.legZone && dy >= X.legDown * len && f[1] >= B.b.y1;
        var armOk = t < X.armZone && (t < X.legZone || out || dy < 0);
        var kind = legOk && armOk ? (dx < dy ? 'leg' : 'arm') : legOk ? 'leg' : armOk ? 'arm' : null;
        if (!kind) return null;
        return { kind: kind, side: (kind === 'arm' ? f[0] : (n[0] + f[0]) / 2) < bcx ? 'L' : 'R', len: len };
      };
      var cands = [];
      info.forEach(function (g) {
        if (!free(g.i) || g.dot || g.loop || g.len < X.limbMin * REF || earLike(g)) return;   /* not an ear (his face is already found) */
        var p = g.pts, n0 = near(p[0]), n1 = near(p[p.length - 1]), fw = n0 <= n1, one = judge(fw ? p : p.slice().reverse());
        if (one) { one.i = g.i; one.fw = fw; cands.push(one); return; }
        /* one line through the body with both ends out: both arms (or both legs) in one go */
        var m = 0, md = 1e9; p.forEach(function (q, j) { var d = near(q); if (d < md) { md = d; m = j; } });
        if (md > X.limbNear * REF || m === 0 || m === p.length - 1) return;
        var a = judge(p.slice(0, m + 1).reverse()), b = judge(p.slice(m));
        if (a && b && a.kind === b.kind && a.side !== b.side) cands.push({ i: g.i, m: m, kind: a.kind, two: [a, b], len: a.len + b.len });
      });
      cands.sort(function (x, y) { return y.len - x.len; });
      cands.forEach(function (c) {
        var p = info[c.i].pts;
        if (c.two) {
          var ia = c.kind + c.two[0].side, ib = c.kind + c.two[1].side;
          if (got[ia] || got[ib] || !free(c.i)) return;
          split[c.i] = { m: c.m, a: ia, b: ib };
          got[ia] = shapeOf([c.i], p.slice(0, c.m + 1).reverse()); got[ib] = shapeOf([c.i], p.slice(c.m));
          return;
        }
        var id = c.kind + c.side;
        if (got[id] || !free(c.i)) return;
        take(shapeOf([c.i], c.fw ? p : p.slice().reverse()), id);
      });
    }
    /* an open line that touches his head at both ends (each end nearer his head than his body) is an ear: never an arm or a
       finger, even with his body or a hand close to his head */
    function earLike(g) {
      if (!H || g.loop || g.pts.length < 2) return false;
      var e0 = g.pts[0], e1 = g.pts[g.pts.length - 1], d = function (q, P) { return inside(P, q) ? 0 : nearest(P, q).d; };
      var ok = function (q) { var dh = d(q, hp); return dh <= X.earNear * REF && (!got.body || dh <= d(q, got.body.pts)); };
      return ok(e0) && ok(e1) && !(inside(hp, g.c) && inside(hp, midway(g.pts)));
    }
    /* the far end of an arm or a leg (away from the body; the template body when he has none) */
    function farOf(sh) { var c = B ? B.c : [50, 45], a = sh.pts[0], z = sh.pts[sh.pts.length - 1]; return dist(a, c) > dist(z, c) ? a : z; }
    ['L', 'R'].forEach(function (s) {
      /* a hand: a small loop, a tap or a scribble near the end of the arm */
      var arm = got['arm' + s];
      if (arm && !got['hand' + s]) {
        var f = farOf(arm), best = null, bd = 1e9;
        info.forEach(function (g) {
          if (!free(g.i) || g.size > X.handMax * REF || earLike(g) || !(g.loop || (g.dot && g.len < 1.5) || g.len >= 3 * g.size)) return;
          if (H && inside(hp, g.c) && !g.loop) return;   /* over his face, only a loop can be a hand */
          var d = dist(g.c, f) - g.size / 2; if (d <= X.handNear * REF && d < bd) { bd = d; best = g; }
        });
        take2(best, 'hand' + s);
      }
      /* fingers: short lines from near the hand */
      var hd = got['hand' + s];
      if (hd) {
        var hr = hd.size / 2;
        info.forEach(function (g) {
          if (!free(g.i) || g.loop || g.len < X.fingerLen[0] * REF || g.len > X.fingerLen[1] * REF || earLike(g)) return;
          if (Math.min(dist(g.pts[0], hd.c), dist(g.pts[g.pts.length - 1], hd.c)) - hr <= X.fingerNear * REF) { lab[g.i] = 'fing' + s; fing['fing' + s]++; }
        });
      }
    });
    ['L', 'R'].forEach(function (s) {
      /* a foot: a small loop or a short line near the end of the leg */
      var leg = got['leg' + s];
      if (!leg || got['foot' + s]) return;
      var f = farOf(leg), best = null, bd = 1e9;
      info.forEach(function (g) {
        if (!free(g.i) || g.size > X.footMax * REF) return;
        var d = g.pts.length > 1 ? nearest(g.pts, f).d : dist(g.pts[0], f); if (d <= X.footNear * REF && d < bd) { bd = d; best = g; }
      });
      take2(best, 'foot' + s);
    });
    if (H) {
      /* the ears: a line outside his head that touches it, beside it */
      info.forEach(function (g) {
        if (!free(g.i) || g.dot || g.size > X.earSize * H.size) return;
        var m = g.pts.length > 2 ? midway(g.pts) : g.c;
        if (inside(hp, m) && inside(hp, g.c)) return;
        if (Math.abs(g.c[0] - H.c[0]) < X.earSide * hw || g.c[1] < H.b.y0 || g.c[1] > H.b.y1 + 0.1 * hgt) return;
        var d = 1e9; g.pts.forEach(function (q) { d = Math.min(d, inside(hp, q) ? 0 : nearest(hp, q).d); });
        var id = g.c[0] < H.c[0] ? 'earL' : 'earR';
        if (d <= X.earNear * REF && !got[id]) take(g, id);
      });
    }
    return result();
    function result() {
      var present = {};
      Object.keys(got).forEach(function (k) { present[k] = true; });
      present.fingL = fing.fingL >= X.fingerMin; present.fingR = fing.fingR >= X.fingerMin;
      var there = {}, missing = [], sub = {};
      STEPS.forEach(function (st) {
        var ids = st.parts.map(function (p) { return p[0]; }), miss = ids.filter(function (id) { return !present[id]; });
        there[st.id] = !miss.length;
        if (!miss.length || (NEEDS[st.id] && !there[NEEDS[st.id]])) return;
        missing.push(st.id); sub[st.id] = miss;
      });
      return { labels: lab, split: split, rev: rev, present: present, there: there, fingers: fing, missing: missing, sub: sub };
    }
  }

  /* ---------- state ---------- */
  var view = null, dhub, play, stage, card, cv, ctx, sayEl, row, replay, erase, doneBtn, nextBtn, nextBox, tabs, pick, fin, finStar, finMsg;
  var topEl, skipBtn, anotherBtn, addNo, bbox, refBtn, tplBtn, tplOver, bUndo, bClear, iDoneBtn, askEl, askPic, askName, askLine;
  var run = 0, timers = [], raf = 0, cssW = 0, dpr = 1;
  /* a phone: held upright and narrow, or on its side and short (the same rules as lessons.css). The drawing area is then as big
     as fits and upright or wide; the controls are one compact bar; the Template is a button, not a card */
  var PHONE = window.matchMedia ? window.matchMedia('(orientation: portrait) and (max-width: 600px), (orientation: landscape) and (max-height: 560px)') : { matches: false };
  var UPRIGHT = window.matchMedia ? window.matchMedia('(orientation: portrait) and (max-width: 600px)') : { matches: false };
  function decoNew() {
    return { shirt: '', skin: '', hair: 'none', hairColor: A.HAIR_COLORS[1][1], hat: 'none', glasses: 'none', glassesColor: A.FRAME_COLORS[0][1],
      dress: 'none', dressColor: A.DRESS_COLORS[7][1], drawColor: A.DRAW_COLORS[0][1], drawWidth: 1, tab: 'shirt' };
  }
  /* D: the drawing and where we are. kept: his lines that passed ({ pts, part, stage }); fades: lines that missed; sparks: little
     bursts; free: his own drawing in Decorate's Draw tab ({ pts, color, w }); deco: what he chose in Decorate; flash, pulse: the
     guide shown stronger after misses, the start dot pulsing when idle; talking: the step's line is playing */
  /* flow: 'follow' or 'build'. Build your own: kept lines have src 'free' (his own, labelled by detect) or 'guided' (passed a
     guided step, trusted); declined: the parts he said No thanks to; addParts: the parts the Add it! step still runs; addFrom:
     where its lines start in kept (Erase takes only those) */
  var D = { kept: [], fades: [], sparks: [], free: [], guideFade: null, ink: null, inkFree: null, pid: null, stage: 0, step: 0, part: 0, guide: null,
    busy: true, miss: 0, nudges: 0, idle: 0, move: null, flash: null, pulse: null, talking: false, state: '', deco: decoNew(),
    flow: 'follow', declined: {}, asked: false, addParts: [], addFrom: 0, clearArm: 0, found: null };

  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(cls, text, id) { var b = make('button', 'btn ' + cls, text); b.type = 'button'; if (id) b.id = id; return b; }
  function pop() { if (window.WW) window.WW.pop(); }
  function attr(k, v) { if (v == null) play.removeAttribute('data-' + k); else play.setAttribute('data-' + k, String(v)); }

  function build(v) {
    view = v;
    if (view.firstChild) return;
    /* the Draw a Person page: two cards */
    dhub = make('div', 'lhub dphub'); dhub.id = 'dpHub';
    [['draw', 'Follow along', followSVG(), function () { D.kept = []; stageStart(0); }], ['build', 'Build your own', buildSVG(), function () { buildStart(false); }]].forEach(function (x) {
      var c = make('button', 'lcard'); c.type = 'button'; c.setAttribute('data-activity', x[0]);
      var pic = make('span', 'lpic'); pic.innerHTML = x[2];
      c.appendChild(pic); c.appendChild(make('b', '', x[1]));
      c.addEventListener('click', function () { pop(); x[3](); });
      dhub.appendChild(c);
    });
    play = make('div', 'lplay dplay'); play.id = 'dpPlay'; play.hidden = true;
    /* Skip, at the top, while he follows the guided stick person */
    topEl = make('div', 'dtop');
    skipBtn = btn('dskip', 'Skip', 'dpSkip'); skipBtn.setAttribute('aria-label', 'Skip: draw it your own way');
    skipBtn.addEventListener('click', function () { if (D.flow !== 'follow' || D.stage !== 0 || D.state !== 'draw') return; pop(); buildStart(true); });
    topEl.appendChild(skipBtn);
    stage = make('div', 'lstage dstage'); stage.id = 'dpStage';
    card = make('div', 'dcard'); card.id = 'dpCard';
    cv = make('canvas', 'dcanvas'); cv.id = 'dpCanvas'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The drawing area');
    card.appendChild(cv); stage.appendChild(card);
    ctx = cv.getContext('2d');
    var side = make('div', 'lside');
    sayEl = make('p', 'lsay'); sayEl.id = 'dpSay'; sayEl.setAttribute('aria-live', 'polite');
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
    addNo = btn('lreplay dnothanks', 'No thanks', 'dpAddNo');
    replay.addEventListener('click', function () { pop(); stageStart(D.stage); });
    erase.addEventListener('click', function () { if (D.busy || D.state !== 'draw') return; pop(); eraseStep(); });
    doneBtn.addEventListener('click', function () { if (D.state !== 'decorate') return; pop(); finish(); });
    addNo.addEventListener('click', function () { if (D.flow !== 'build' || D.state !== 'draw') return; pop(); decline(STEPS[D.step].id); });
    row.appendChild(replay); row.appendChild(erase); row.appendChild(addNo); row.appendChild(doneBtn);
    nextBox = make('div', 'dnext');
    nextBtn = btn('ltry glow', '', 'dpNext');
    nextBtn.addEventListener('click', function () { if (!/^finish\d$/.test(D.state)) return; pop(); stageStart(D.stage + 1); });
    anotherBtn = btn('ltry glow danother', 'Draw another!', 'dpAnother');
    anotherBtn.addEventListener('click', function () { if (D.state !== 'finish1') return; pop(); buildStart(false); });
    nextBox.appendChild(nextBtn); nextBox.appendChild(anotherBtn);
    /* Build your own: the template card to copy (tap: bigger, tap again: smaller), Undo, Clear (two taps), I'm done! */
    bbox = make('div', 'dbuild'); bbox.id = 'dpBuild';
    refBtn = btn('dref', '', 'dpRef'); refBtn.setAttribute('aria-pressed', 'false');
    refBtn.innerHTML = templateSVG(null, 'The stick person to copy. Tap to make it bigger or smaller');
    refBtn.addEventListener('click', function () { pop(); refBig(!refBtn.classList.contains('big')); });
    var bb = make('div', 'dbtns dbacts');
    /* on a phone: a Template button instead of the card; it shows the template over everything, and any tap closes it */
    tplBtn = btn('lreplay dtplbtn', 'Template', 'dpTplBtn'); tplBtn.setAttribute('aria-label', 'Show the stick person to copy');
    tplBtn.addEventListener('click', function () { if (D.state !== 'build') return; pop(); tplShow(true); });
    tplOver = make('div', 'dtplover'); tplOver.id = 'dpTpl'; tplOver.hidden = true; tplOver.setAttribute('role', 'dialog'); tplOver.setAttribute('aria-label', 'The stick person to copy. Tap to close');
    tplOver.innerHTML = templateSVG(null, 'The stick person to copy') + '<p class="dtplhint">Tap to close</p>';
    tplOver.addEventListener('click', function () { pop(); tplShow(false); });
    bUndo = btn('lreplay', 'Undo', 'dpBUndo'); bClear = btn('lreplay derase', 'Clear', 'dpBClear');
    bUndo.addEventListener('click', function () { if (D.state !== 'build') return; pop(); clearReset(); D.kept.pop(); partsAttr(); });
    bClear.addEventListener('click', function () {
      if (D.state !== 'build') return;
      pop();
      if (!D.clearArm) { D.clearArm = later(clearReset, TUNE.clearMs); bClear.textContent = 'Tap again to clear'; bClear.classList.add('armed'); attr('clear', 'armed'); return; }
      clearReset(); D.kept = []; partsAttr();
    });
    iDoneBtn = btn('ltry ddone2', "I'm done!", 'dpIDone');
    iDoneBtn.addEventListener('click', function () { if (D.state !== 'build') return; pop(); iDone(); });
    bb.appendChild(tplBtn); bb.appendChild(bUndo); bb.appendChild(bClear);
    var bcol = make('div', 'dbcol'); bcol.appendChild(bb); bcol.appendChild(iDoneBtn);
    bbox.appendChild(refBtn); bbox.appendChild(bcol);
    /* the missing-part card, over the page */
    askEl = make('div', 'dask'); askEl.id = 'dpAsk'; askEl.hidden = true; askEl.setAttribute('role', 'dialog'); askEl.setAttribute('aria-labelledby', 'dpAskName');
    var ac = make('div', 'daskcard');
    askPic = make('div', 'daskpic'); askName = make('b', 'daskname'); askName.id = 'dpAskName'; askLine = make('p', 'daskline'); askLine.id = 'dpAskLine';
    var ab = make('div', 'daskbtns'), addIt = btn('ltry glow', 'Add it!', 'dpAddIt'), noThanks = btn('lreplay dnothanks', 'No thanks', 'dpNoThanks');
    addIt.addEventListener('click', function () { if (D.state !== 'ask') return; pop(); addStart(play.getAttribute('data-asking')); });
    noThanks.addEventListener('click', function () { if (D.state !== 'ask') return; pop(); decline(play.getAttribute('data-asking')); });
    ab.appendChild(addIt); ab.appendChild(noThanks);
    [askPic, askName, askLine, ab].forEach(function (e) { ac.appendChild(e); });
    askEl.appendChild(ac);
    fin = make('div', 'lfin'); fin.id = 'dpFin';
    finStar = make('span', 'lfstar'); finStar.id = 'dpFinStar'; finStar.innerHTML = STAR_SVG;
    finMsg = make('p', 'lfmsg'); finMsg.id = 'dpFinMsg';
    var again = btn('lagain', 'Play again', 'dpAgain'), toHub = btn('ltohub', 'Back to Draw a Person', 'dpToHub');
    again.addEventListener('click', function () { pop(); if (D.flow === 'build') buildStart(false); else { D.kept = []; stageStart(0); } });
    toHub.addEventListener('click', function () { pop(); hubShow(); });
    fin.appendChild(finStar); fin.appendChild(finMsg); fin.appendChild(again); fin.appendChild(toHub);
    [sayEl, bbox, tabs, pick, row, nextBox, fin].forEach(function (e) { side.appendChild(e); });
    play.appendChild(topEl); play.appendChild(stage); play.appendChild(side); play.appendChild(askEl); play.appendChild(tplOver);
    view.appendChild(dhub); view.appendChild(play);
    input();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
    window.addEventListener('resize', fit);
  }

  /* the drawing area: on a tablet the largest square that fits; on a phone as big as fits, upright when held upright (between
     9:16 and 4:3: about 3:4 on a small phone, taller on a tall one) or wider on its side (3:4 to 4:3), never stretched: VIEW shows FRAME centred and scaled to fit, plus the extra
     room. The canvas is sharp at the screen's pixel density, and everything is redrawn from the stored lines */
  function fit() {
    if (!play || play.hidden) return;
    var phone = PHONE.matches;
    placeSkip(phone);
    if (!phone) tplShow(false);
    sayFit();
    var cs = getComputedStyle(stage), w = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (!phone) h -= 6;   /* room for the card's shadow */
    if (w < 1 || h < 1) return;
    var a = phone ? clamp(w / h, UPRIGHT.matches ? 9 / 16 : 0.75, 4 / 3) : 1, W = Math.floor(Math.min(w, h * a)), H = Math.floor(Math.min(h, W / a));
    if (!phone) W = H = Math.min(W, H);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    card.style.width = W + 'px'; card.style.height = H + 'px';
    var iw = card.clientWidth, ih = card.clientHeight;   /* inside the border */
    if (iw < 1 || ih < 1) return;
    /* drawing units: FRAME fits; the rest of the area is extra room round it, centred */
    var fw = FRAME.x1 - FRAME.x0, fh = FRAME.y1 - FRAME.y0, k = Math.min(iw / fw, ih / fh), vw = iw / k, vh = ih / k;
    var cx = (FRAME.x0 + FRAME.x1) / 2, cy = (FRAME.y0 + FRAME.y1) / 2;
    if (!phone) { vw = vh = 100; cx = cy = 50; }   /* a square: exactly 0..100 both ways, as it always was */
    VIEW = { x0: cx - vw / 2, y0: cy - vh / 2, x1: cx + vw / 2, y1: cy + vh / 2, w: vw, h: vh };
    play.setAttribute('data-view', [VIEW.x0, VIEW.y0, VIEW.w, VIEW.h].map(function (v) { return Math.round(v * 1000) / 1000; }).join(' '));
    cssW = iw;
    cv.style.width = iw + 'px'; cv.style.height = ih + 'px';
    cv.width = Math.round(iw * dpr); cv.height = Math.round(ih * dpr);
    draw();
  }
  /* Skip: at the top on a tablet; in the one bar of controls on a phone */
  function placeSkip(phone) {
    if (phone && skipBtn.parentNode !== row) row.insertBefore(skipBtn, row.firstChild);
    else if (!phone && skipBtn.parentNode !== topEl) topEl.appendChild(skipBtn);
  }
  /* the line under the drawing's top edge, upright on a phone: one slim line, the words a little smaller until they fit */
  function sayFit() {
    sayEl.style.fontSize = ''; sayEl.classList.remove('wrap');
    if (!UPRIGHT.matches || !sayEl.textContent) return;
    var fs = parseFloat(getComputedStyle(sayEl).fontSize) || 17;
    while (sayEl.scrollWidth > sayEl.clientWidth + 1 && fs > 12) { fs -= 1; sayEl.style.fontSize = fs + 'px'; }
    if (sayEl.scrollWidth > sayEl.clientWidth + 1) sayEl.classList.add('wrap');
  }
  function setSay(t) { sayEl.textContent = t; sayFit(); }
  /* the template over everything (a phone's Template button); any tap closes it */
  function tplShow(on) { tplOver.hidden = !on; attr('tpl', on ? 'open' : null); }
  /* the play page is on screen: the page round it gives the drawing its room on a phone (lessons.css, html.dp-on) */
  function pageOn(on) { document.documentElement.classList.toggle('dp-on', !!on); }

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
    if (!ctx || !cssW) return;
    var c = ctx, now = performance.now(), k = cssW / VIEW.w * dpr, t = now / 1000, st = STAGES[D.stage];
    var dec = st && st.decorate ? D.deco : null, f = dec && headFrame();
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, -VIEW.x0 * k, -VIEW.y0 * k);
    c.fillStyle = '#fff'; c.fillRect(VIEW.x0, VIEW.y0, VIEW.w, VIEW.h);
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
  function pos(e) {
    var r = cv.getBoundingClientRect();
    return [clamp(VIEW.x0 + (e.clientX - r.left) / (r.width || 1) * VIEW.w, VIEW.x0, VIEW.x1), clamp(VIEW.y0 + (e.clientY - r.top) / (r.height || 1) * VIEW.h, VIEW.y0, VIEW.y1)];
  }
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
      if (D.state === 'build') {   /* Build your own: his marker, no guides */
        hush(); clearReset();
        D.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
        D.inkFree = null; D.ink = [pos(e)];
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
      if (D.state === 'build') {
        if (cancel) D.fades.push({ pts: ink, t0: performance.now() });
        else { var ib = box(ink); D.kept.push({ pts: ink, part: '', stage: 0, src: 'free', dot: Math.max(ib.w, ib.h) < 1.5 }); partsAttr(); }
        return;
      }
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
    if (play) { attr('talk', null); attr('pulse', null); attr('flash', null); clearReset(); tplShow(false); }
    if (window.WW) window.WW.stop();
  }
  function hubShow() {
    halt(); D.state = ''; D.guide = null;
    play.hidden = true; dhub.hidden = false; askEl.hidden = true; pageOn(false);
    if (window.WW) window.WW.prompt('Draw a Person');
  }
  /* say lines, never waiting for them: they show as words too; data-talk is on while they play (his first touch stops them) */
  function say(lines) {
    var r = run;
    setSay(lines.join(' '));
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
  /* which parts show: draw (Skip on top, or in the bar on a phone; Replay, Erase), next (the glowing Decorate! and Draw another!), build (the template
     card, Undo, Clear, I'm done!), ask (the same, under the missing-part card), add (an Add it! step: Erase and No thanks),
     decorate (tabs, choices, Replay, All done!), finish */
  function layout(mode) {
    attr('mode', mode);
    var skip = mode === 'draw' && D.flow === 'follow';
    topEl.hidden = skipBtn.hidden = !skip; attr('skip', skip ? '1' : null);
    row.hidden = !(mode === 'draw' || mode === 'decorate' || mode === 'add');
    replay.hidden = mode === 'add';
    erase.hidden = !(mode === 'draw' || mode === 'add');
    addNo.hidden = mode !== 'add';
    doneBtn.hidden = mode !== 'decorate';
    bbox.hidden = !(mode === 'build' || mode === 'ask');
    tabs.hidden = pick.hidden = mode !== 'decorate';
    nextBox.hidden = mode !== 'next';
    fin.hidden = mode !== 'finish';
    if (mode !== 'ask') { askEl.hidden = true; attr('asking', null); }
  }

  /* a stage from its start: the stick person on a blank page; Decorate keeps his stick person and starts with nothing on him */
  function stageStart(si) {
    halt();
    var st = STAGES[si];
    dhub.hidden = true; play.hidden = false; pageOn(true);
    if (window.WW) window.WW.prompt('Draw a Person');
    D.stage = si; D.kept = si === 0 ? [] : D.kept.filter(function (s) { return s.stage < si; });
    if (si === 0) { D.flow = 'follow'; attr('flow', 'follow'); attr('missing', null); attr('declined', null); }
    D.guide = null; play.removeAttribute('data-guide');
    attr('stage', si + 1); attr('step', 0); attr('part', 0); attr('miss', 0); attr('nudges', 0); attr('star', null); attr('chapter', null); attr('fingers', null); attr('done', null);
    partsAttr();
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
    partStart(0, r, (pre || []).concat([st.steps[i].say]));
  }
  /* a part: its guide appears and he can draw at once; the step's line plays (his first touch stops it) */
  function partStart(k, r, lines) {
    if (r !== run) return;
    var p = STAGES[D.stage].steps[D.step].parts[k];
    D.part = k; D.miss = 0; attr('part', k); attr('miss', 0); attr('fingers', null);
    D.flash = null; attr('flash', null);
    D.guide = p[1]();
    /* an Add it! fingers step: the fingers he already drew on that hand count (each takes the nearest finger) */
    if (D.flow === 'build' && D.guide.type === 'fingers') D.kept.forEach(function (s) { if (s.part === p[0]) { var i = claimFinger(D.guide, s.pts, true); if (i >= 0) D.guide.f[i].done = true; } });
    showGuide();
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
      D.kept.push({ pts: ink, part: id, stage: D.stage, dot: g.type === 'dot', src: 'guided' });
      partsAttr();
      pop();
      if (fi >= 0) {
        g.f[fi].done = true;
        var left = fingersLeft(g).length; attr('fingers', g.f.length - left);
        sparkle(g.f[fi].b[0], g.f[fi].b[1]);
        if (left) { showGuide(); idleArm(); return; }   /* stay: the next finger */
      } else sparkle((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
      D.guideFade = { g: g, t0: performance.now() };
      /* straight on: the next part, or the next step (Add it!: the next part it runs, else the next missing part) */
      if (D.flow === 'build') {
        var rest = D.addParts.filter(function (j) { return j > k; });
        if (rest.length) partStart(rest[0], r, null); else askNext(r);
        return;
      }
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
    if (D.flow === 'build') {   /* an Add it! step: only the lines drawn in this step go; his own drawing stays */
      D.kept.splice(D.addFrom); partsAttr();
      D.nudges = 0; attr('nudges', 0);
      partStart(D.addParts[0], r, [STEPS[D.step].say]);
      return;
    }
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
    clearTimeout(D.idle);
    celebrate(r, st.move);
    attr('done', D.stage + 1);
    nextBtn.textContent = st.next;
    layout('next'); setState('finish' + (D.stage + 1)); setBusy(false);
    say(st.end);
  }

  /* ---------- Build your own ---------- */
  /* a blank page (or, from Skip, the lines he drew so far), the template card small, and his marker */
  function buildStart(carry) {
    halt();
    D.flow = 'build'; attr('flow', 'build');
    dhub.hidden = true; play.hidden = false; pageOn(true);
    if (window.WW) window.WW.prompt('Draw a Person');
    D.stage = 0; D.kept = carry ? D.kept.filter(function (s) { return s.stage === 0; }) : [];
    D.kept.forEach(function (s) { if (!s.src) s.src = 'guided'; });
    D.declined = {}; D.asked = false; D.addParts = []; D.found = null;
    D.guide = null; play.removeAttribute('data-guide');
    ['step', 'part', 'miss', 'nudges', 'star', 'chapter', 'fingers', 'done', 'missing', 'declined', 'asking'].forEach(function (k) { attr(k, null); });
    attr('stage', 1); partsAttr(); refBig(false);
    layout('build'); setState('build'); setBusy(false);
    fit(); loopOn();
    say([L.own]);
  }
  function refBig(on) {
    refBtn.classList.toggle('big', on); refBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); attr('ref', on ? 'big' : null);
  }
  function clearReset() {
    if (!bClear) return;
    clearTimeout(D.clearArm); D.clearArm = 0;
    bClear.textContent = 'Clear'; bClear.classList.remove('armed'); attr('clear', null);
  }
  /* find the parts: his own lines get the part they look like (a line through his body that is both arms becomes two lines) */
  function relabel() {
    var res = detect(D.kept.map(function (s) { return { pts: s.pts, part: s.src === 'free' ? '' : s.part }; })), out = [];
    D.kept.forEach(function (s, i) {
      if (s.src !== 'free') { out.push(s); return; }
      var sp = res.split[i];
      if (sp) {
        out.push({ pts: s.pts.slice(0, sp.m + 1), part: sp.a, stage: 0, src: 'free' });
        out.push({ pts: s.pts.slice(sp.m), part: sp.b, stage: 0, src: 'free' });
        return;
      }
      if (res.rev[i]) s.pts.reverse();
      s.part = res.labels[i]; out.push(s);
    });
    D.kept = out; D.found = res; partsAttr();
    attr('missing', res.missing.join(' ') || null);
    return res;
  }
  /* I'm done!: everything there goes straight to Decorate; else the missing parts, one at a time */
  function iDone() {
    halt(); clearReset();
    D.declined = {}; D.asked = false;
    var res = relabel();
    attr('found', res.missing.join(' ') || 'all');
    askNext(run);
  }
  function askNext(r) {
    if (r !== run) return;
    var res = relabel(), next = res.missing.filter(function (id) { return !D.declined[id]; })[0];
    if (!next) { stageStart(1); return; }
    askShow(next);
  }
  /* the card: the template with only that part highlighted, its name, its line; Add it! and No thanks */
  function askShow(id) {
    var st = STEPS[stepOf(id)];
    halt();
    D.guide = null; play.removeAttribute('data-guide');
    layout('ask'); setState('ask'); setBusy(false);
    attr('asking', id);
    askPic.innerHTML = templateSVG(id, 'The stick person, with the ' + st.name.toLowerCase() + ' shown');
    askName.textContent = st.name; askLine.textContent = st.say;
    askEl.hidden = false;
    say(D.asked ? [st.say] : [L.almost, st.say]);
    D.asked = true;
  }
  /* Add it!: that part's guided step, only the sides still missing, placed from his own head, body and arms */
  function addStart(id) {
    var si = stepOf(id), st = STEPS[si], miss = (D.found && D.found.sub[id]) || st.parts.map(function (p) { return p[0]; });
    halt(); var r = run;
    D.step = si; D.nudges = 0; attr('step', si + 1); attr('nudges', 0); attr('chapter', null);
    D.addParts = []; st.parts.forEach(function (p, k) { if (miss.indexOf(p[0]) >= 0) D.addParts.push(k); });
    if (!D.addParts.length) D.addParts = [0];
    D.addFrom = D.kept.length;
    layout('add');
    setSay(st.say);
    partStart(D.addParts[0], r, null);
  }
  /* No thanks (on the card, or during its step): never asked again. Anything he drew stays */
  function decline(id) {
    halt();
    D.declined[id] = true; attr('declined', Object.keys(D.declined).join(' '));
    askNext(run);
  }

  /* ---------- the template: the teacher's stick person at the guides' own places (as if he had drawn nothing yet) ---------- */
  var TPL = null;
  function tplParts() {
    if (TPL) return TPL;
    var keep = D.kept; D.kept = [];
    try { TPL = STEPS.map(function (st) { return { id: st.id, gs: st.parts.map(function (p) { return p[1](); }) }; }); } finally { D.kept = keep; }
    return TPL;
  }
  function f1(v) { return (Math.round(v * 10) / 10).toString(); }
  function gPath(g) {
    if (g.type === 'fingers') return g.f.map(function (f) { return 'M' + f1(f.a[0]) + ' ' + f1(f.a[1]) + ' L' + f1(f.b[0]) + ' ' + f1(f.b[1]); }).join(' ');
    var p = guidePts(g); return 'M' + p.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L') + (g.type === 'loop' ? ' Z' : '');
  }
  function gPoints(g) { return g.type === 'fingers' ? [].concat.apply([], g.f.map(function (f) { return [f.a, f.b]; })) : guidePts(g); }
  /* how: 'all' every part in his marker; 'hi' the same with one step highlighted (a pulsing yellow outline under it, the part
     itself darker); 'follow': the face drawn, the body as a dotted guide with its start dot and arrow, the rest not yet */
  function personParts(how, hi, extra) {
    var under = '', lines = '', pts = [];
    tplParts().forEach(function (st) {
      var on = st.id === hi, d = '', dots = '', col = on ? INK : LINE, face = ['head', 'eyes', 'nose', 'smile', 'ears'].indexOf(st.id) >= 0;
      if (how === 'follow' && !face && st.id !== 'body') return;
      st.gs.forEach(function (g) {
        pts = pts.concat(gPoints(g));
        if (g.type === 'dot') dots += '<circle cx="' + f1(g.at[0]) + '" cy="' + f1(g.at[1]) + '" r="1.9" fill="' + col + '"/>';
        else d += gPath(g) + ' ';
      });
      if (how === 'follow' && st.id === 'body') {
        var g = st.gs[0], gp = guidePts(g), s0 = gp[0], s1 = gp[Math.floor(gp.length * 0.3)], s2 = gp[Math.floor(gp.length * 0.3) + 1];
        var ang = Math.atan2(s2[1] - s1[1], s2[0] - s1[0]) * 180 / Math.PI;
        lines += '<path d="' + d + '" fill="none" stroke="' + GUIDE + '" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="0.01 3.1"/>' +
          '<path d="M2.75 0 L-1.65 -2.5 L-1.65 2.5 Z" transform="translate(' + f1(s1[0]) + ' ' + f1(s1[1]) + ') rotate(' + f1(ang) + ')" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width="0.55"/>' +
          '<circle cx="' + f1(s0[0]) + '" cy="' + f1(s0[1]) + '" r="2.8" fill="' + GREEN + '" stroke="#fff" stroke-width="1"/>';
        return;
      }
      if (on) under = '<g class="dhi">' + (d ? '<path d="' + d + '" fill="none" stroke="#ffc533" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
        dots.replace(/r="1.9" fill="[^"]*"/g, 'r="5.2" fill="#ffd640" stroke="#e8413a" stroke-width="1.1"') + '</g>';
      lines += '<g data-part="' + st.id + '"' + (on ? ' class="on"' : '') + '>' + (d ? '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (on ? 2.3 : 1.9) + '" stroke-linecap="round" stroke-linejoin="round"/>' : '') + dots + '</g>';
    });
    if (extra) pts = pts.concat(extra);
    var b = box(pts), pad = 4;
    return { svg: under + lines, vb: f1(b.x0 - pad) + ' ' + f1(b.y0 - pad) + ' ' + f1(b.w + 2 * pad) + ' ' + f1(b.h + 2 * pad) };
  }
  function templateSVG(hi, label) {
    var p = personParts('hi', hi);
    return '<svg viewBox="' + p.vb + '" role="img" aria-label="' + label + '">' + p.svg + '</svg>';
  }
  /* the two cards: Follow along (a face drawn, the body as a dotted guide) and Build your own (the whole person, and a crayon) */
  function followSVG() {
    var p = personParts('follow', null, [[20, 2], [80, 92]]);
    return '<svg viewBox="' + p.vb + '" role="img" aria-label="A stick person with a dotted guide to follow">' + p.svg + '</svg>';
  }
  function buildSVG() {
    var p = personParts('all', null, [[86, 96]]);
    var crayon = '<g transform="translate(78 80) rotate(-35)"><rect x="-3.2" y="-16" width="6.4" height="16" rx="1" fill="' + LINE + '" stroke="' + INK + '" stroke-width="0.9"/>' +
      '<rect x="-3.2" y="-11" width="6.4" height="4" fill="#fff" opacity="0.55"/><path d="M-3.2 0 L0 6 L3.2 0 Z" fill="#f2d3a8" stroke="' + INK + '" stroke-width="0.9" stroke-linejoin="round"/>' +
      '<path d="M-1.1 4 L0 6 L1.1 4 Z" fill="' + LINE + '"/></g>';
    return '<svg viewBox="' + p.vb + '" role="img" aria-label="A stick person drawn with a crayon">' + p.svg + crayon + '</svg>';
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
    stop: function () { halt(); pageOn(false); if (D) { D.state = ''; D.guide = null; } if (askEl) askEl.hidden = true; },
    /* Back: a stage goes to the Draw a Person hub (true); from there, back to New Lessons (false) */
    back: function () { if (play && !play.hidden) { hubShow(); return true; } halt(); pageOn(false); return false; }
  });
})();
