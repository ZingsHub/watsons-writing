/* New Lessons: Draw a Person (the third lesson). Its own small hub, then Stage 1 (a stick person) and Stage 2 (face, hands
   and feet) on one drawing. Loaded as its own file (never inline), after draw-person-art.js: it adds its card to the New
   Lessons hub with WWLessons.register and talks to the app only through window.WW (say, stop, prompt, pop).
   Nothing is stored and nothing is sent: the drawing lives only on the screen.

   How it works: the drawing area is a square canvas in its own units, 100 x 100 (0,0 top left), so every check works at
   every screen size. Each step shows the part to draw as a gray dotted guide with a green start dot and arrows (the look of
   the letter guides). A "ghost" pen draws the guide once while the voice line plays; then he draws. His lines stay.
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
    ovalRatio: [0.4, 2.5],     /* oval (feet): width / height */
    loopClose: 0.20,       /* closed: the end comes back this near the start (of the loop's own size) ... */
    loopCloseMin: 0.03,    /* ... but never less than this (of the area), so a small hand circle is not too strict */
    smileEnd: 0.12,        /* a smile starts or ends this near one of the guide's ends */
    smileSpan: 0.50,       /* ... is at least this wide (of the guide's width) */
    smileBow: 0.10,        /* ... and bows down in the middle at least this much (of its own width) */
    smileNear: 0.15,       /* ... with its middle this near the guide's middle */
    dotNear: 0.10,         /* an eye: a tap this near the dot */
    dotScribble: 0.08,     /* a short scribble up to this size also counts as a tap */
    idleMs: 8000,          /* nothing drawn for this long: the ghost draws again and "Start at the dot." */
    idleMax: 3,            /* ... at most this many times per step */
    missGhost: 2,          /* after this many misses on one part, the ghost draws it again */
    ghostMs: 1000,         /* the ghost: this long, plus ghostMsPerUnit for each unit of length (slow on purpose) */
    ghostMsPerUnit: 30,
    ghostMsCalm: 600       /* with reduced motion: a quick ghost */
  };

  /* ---------- the lines, exactly as recorded (each its own clip). "Nice!" and "Good job!" are not recorded: a pass is silent ---------- */
  var L = {
    intro1: "Let's draw a stick person!", head: 'First, the head. Draw a circle.', body: 'Next, the body. Draw a line down.',
    arms: 'Now the arms. Draw a line for each arm.', legs: 'Last, the legs. Draw a line for each leg.',
    done1: 'You drew a stick person!', hooray: 'Hooray! You did it!',
    intro2: "Now let's add a face!", eyes: 'Tap two dots for the eyes.', smile: 'Draw a smile.',
    hands: 'Now the hands. Draw a little circle for each hand.', feet: 'Now the feet. Draw a little oval for each foot.',
    done2: 'You drew a friend!', miss: "Nice try! Let's try again.", dot: 'Start at the dot.'
  };

  /* ---------- the person, in drawing units ---------- */
  var HEAD = { cx: 50, cy: 21, r: 12 }, SHOULDER = [50, 41], HIP = [50, 64];
  var INK = '#2a2118', LINE = '#2f74d0', GREEN = '#2f9a43', GUIDE = '#9a958c', SPARK = '#ffc533';
  var LW = 2.8;            /* his marker line, in units */

  /* where his own lines are, for the guides that follow them (Stage 2) */
  function kept(id) { for (var i = 0; i < D.kept.length; i++) if (D.kept[i].part === id) return D.kept[i].pts; return null; }
  function box(pts) { var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; pts.forEach(function (p) { b.x0 = Math.min(b.x0, p[0]); b.y0 = Math.min(b.y0, p[1]); b.x1 = Math.max(b.x1, p[0]); b.y1 = Math.max(b.y1, p[1]); }); b.w = b.x1 - b.x0; b.h = b.y1 - b.y0; return b; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function myHead() {
    var p = kept('head'); if (!p) return HEAD;
    var b = box(p); return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, r: clamp((b.w + b.h) / 4, 7, 18) };
  }
  function farEnd(id, from, fallback) {
    var p = kept(id); if (!p) return fallback;
    var a = p[0], b = p[p.length - 1]; return dist(a, from) > dist(b, from) ? a : b;
  }
  function hand(id, side) {
    var e = farEnd(id, SHOULDER, [50 + side * 21, 55]), d = dist(e, SHOULDER) || 1, r = 4.5;
    return { type: 'loop', cx: clamp(e[0] + (e[0] - SHOULDER[0]) / d * r * 0.9, 7, 93), cy: clamp(e[1] + (e[1] - SHOULDER[1]) / d * r * 0.9, 7, 93), rx: r, ry: r };
  }
  function foot(id, side) {
    var e = farEnd(id, HIP, [50 + side * 14, 86]);
    return { type: 'loop', oval: true, cx: clamp(e[0] + side * 3.5, 8, 92), cy: clamp(e[1] + 2.5, 6, 94), rx: 6, ry: 3.5 };
  }
  function eye(side) { var h = myHead(); return { type: 'dot', at: [h.cx + side * 0.38 * h.r, h.cy - 0.15 * h.r] }; }
  function smile() { var h = myHead(); return { type: 'smile', a: [h.cx - 0.45 * h.r, h.cy + 0.3 * h.r], c: [h.cx, h.cy + 0.75 * h.r], b: [h.cx + 0.45 * h.r, h.cy + 0.3 * h.r] }; }
  function line(a, b) { return function () { return { type: 'line', a: a, b: b }; }; }

  var STAGES = [
    { intro: L.intro1, end: [L.done1, L.hooray], move: 'wave', steps: [
      { say: L.head, parts: [['head', function () { return { type: 'loop', cx: HEAD.cx, cy: HEAD.cy, rx: HEAD.r, ry: HEAD.r }; }]] },
      { say: L.body, parts: [['body', line([50, 34], HIP)]] },
      { say: L.arms, parts: [['armL', line(SHOULDER, [29, 55])], ['armR', line(SHOULDER, [71, 55])]] },
      { say: L.legs, parts: [['legL', line(HIP, [36, 86])], ['legR', line(HIP, [64, 86])]] }
    ] },
    { intro: L.intro2, end: [L.done2, L.hooray], move: 'hop', steps: [
      { say: L.eyes, parts: [['eyeL', function () { return eye(-1); }], ['eyeR', function () { return eye(1); }]] },
      { say: L.smile, parts: [['smile', smile]] },
      { say: L.hands, parts: [['handL', function () { return hand('armL', -1); }], ['handR', function () { return hand('armR', 1); }]] },
      { say: L.feet, parts: [['footL', function () { return foot('legL', -1); }], ['footR', function () { return foot('legR', 1); }]] }
    ] }
  ];

  /* a guide's path, as points (lines and smiles from start to end; loops start at the top and go round to the left) */
  function quad(a, c, b, t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }
  function guidePts(g) {
    var out = [], i, n;
    if (g.type === 'line') { n = 24; for (i = 0; i <= n; i++) out.push([g.a[0] + (g.b[0] - g.a[0]) * i / n, g.a[1] + (g.b[1] - g.a[1]) * i / n]); }
    else if (g.type === 'smile') { n = 24; for (i = 0; i <= n; i++) out.push(quad(g.a, g.c, g.b, i / n)); }
    else if (g.type === 'loop') { n = 48; for (i = 0; i <= n; i++) { var t = -Math.PI / 2 - 2 * Math.PI * i / n; out.push([g.cx + g.rx * Math.cos(t), g.cy + g.ry * Math.sin(t)]); } }
    else out.push(g.at.slice());
    return out;
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function plen(p) { var s = 0; for (var i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; }
  /* the nearest point on a path: how far, and how far along (0..1) */
  function nearest(path, q) {
    var best = { d: 1e9, t: 0 }, total = plen(path) || 1, run = 0;
    for (var i = 1; i < path.length; i++) {
      var a = path[i - 1], b = path[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, seg = Math.sqrt(l2);
      var u = l2 ? clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2, 0, 1) : 0, p = [a[0] + u * dx, a[1] + u * dy], d = dist(p, q);
      if (d < best.d) best = { d: d, t: (run + u * seg) / total };
      run += seg;
    }
    return best;
  }

  /* ---------- the checks: forgiving on purpose. Every threshold is in TUNE, as a fraction of the area (100 units) ---------- */
  var U = 100;
  function checkLine(g, s) {
    if (s.length < 2 || plen(s) < 2) return false;
    if (Math.min(dist(s[0], g.a), dist(s[0], g.b)) > TUNE.lineStart * U) return false;   /* from either end */
    var path = guidePts(g), t0 = 1, t1 = 0, sum = 0;
    s.forEach(function (q) { var n = nearest(path, q); t0 = Math.min(t0, n.t); t1 = Math.max(t1, n.t); sum += n.d; });
    return t1 - t0 >= TUNE.lineCover && sum / s.length <= TUNE.lineNear * U;
  }
  function checkLoop(g, s) {
    if (s.length < 4) return false;
    var b = box(s), size = Math.max(b.w, b.h), gs = 2 * Math.max(g.rx, g.ry);
    if (size < 2 || b.h <= 0) return false;
    var ratio = b.w / b.h, rr = g.oval ? TUNE.ovalRatio : TUNE.circleRatio;
    if (ratio < rr[0] || ratio > rr[1]) return false;
    if (size < TUNE.loopSize[0] * gs || size > TUNE.loopSize[1] * gs) return false;
    if (plen(s) < 1.8 * size) return false;   /* it goes round, not just across */
    /* closed, or nearly: somewhere in its last third the line comes back near where it started (going past the start is fine) */
    var close = Math.max(TUNE.loopClose * size, TUNE.loopCloseMin * U), shut = false, i;
    for (i = Math.floor(s.length * 2 / 3); i < s.length; i++) if (dist(s[i], s[0]) <= close) { shut = true; break; }
    if (!shut) return false;
    var gx0 = g.cx - g.rx, gx1 = g.cx + g.rx, gy0 = g.cy - g.ry, gy1 = g.cy + g.ry;
    var ix = Math.max(0, Math.min(b.x1, gx1) - Math.max(b.x0, gx0)), iy = Math.max(0, Math.min(b.y1, gy1) - Math.max(b.y0, gy0));
    return ix * iy >= TUNE.loopOverlap * Math.min(b.w * b.h || 1, (gx1 - gx0) * (gy1 - gy0));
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
  function check(g, s) { return g.type === 'line' ? checkLine(g, s) : g.type === 'loop' ? checkLoop(g, s) : g.type === 'smile' ? checkSmile(g, s) : dotHit(g, s); }

  /* ---------- state ---------- */
  var view = null, dhub, play, stage, card, cv, ctx, sayEl, dots, replay, erase, addFace, fin;
  var run = 0, timers = [], raf = 0, cssSize = 0, dpr = 1;
  /* D: the drawing and where we are. kept: his lines that passed ({ pts, part, stage }); fades: lines that missed; sparks: little bursts */
  var D = { kept: [], fades: [], sparks: [], guideFade: null, ink: null, pid: null, stage: 0, step: 0, part: 0, guide: null, ghost: null, busy: true, miss: 0, nudges: 0, idle: 0, move: null, state: '' };

  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(cls, text, id) { var b = make('button', 'btn ' + cls, text); b.type = 'button'; b.id = id; return b; }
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
    for (var i = 1; i <= 4; i++) dots.appendChild(make('li', '', String(i)));
    var row = make('div', 'dbtns');
    replay = btn('lreplay', 'Replay', 'dpReplay'); erase = btn('lreplay derase', 'Erase', 'dpErase');
    replay.addEventListener('click', function () { pop(); stageStart(D.stage); });
    erase.addEventListener('click', function () { if (D.busy || !D.state) return; pop(); eraseStep(); });
    row.appendChild(replay); row.appendChild(erase);
    addFace = btn('ltry glow', 'Add a face!', 'dpAddFace');
    addFace.addEventListener('click', function () { pop(); stageStart(1); });
    fin = make('div', 'lfin'); fin.id = 'dpFin';
    var again = btn('lagain', 'Play again', 'dpAgain'), toHub = btn('ltohub', 'Back to Draw a Person', 'dpToHub');
    again.addEventListener('click', function () { pop(); D.kept = []; stageStart(0); });
    toHub.addEventListener('click', function () { pop(); hubShow(); });
    fin.appendChild(again); fin.appendChild(toHub); fin.appendChild(make('p', 'lsoon', 'More coming soon!'));
    side.appendChild(sayEl); side.appendChild(dots); side.appendChild(row); side.appendChild(addFace); side.appendChild(fin);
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
  function poly(c, p) {   /* lightly smoothed: curves through the midpoints */
    if (p.length === 1) { c.beginPath(); c.arc(p[0][0], p[0][1], c.lineWidth / 2, 0, 7); c.fill(); return; }
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (var i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    c.lineTo(p[p.length - 1][0], p[p.length - 1][1]); c.stroke();
  }
  function arrow(c, p, frac) {   /* the letter guides' arrow: a small white triangle with a soft outline */
    var i = Math.min(p.length - 2, Math.max(1, Math.floor(p.length * frac))), a = p[i - 1], b = p[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    c.save(); c.translate(p[i][0], p[i][1]); c.rotate(ang); c.scale(0.55, 0.55); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, -4.5); c.lineTo(-3, 4.5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function guideDraw(c, g, alpha) {
    var p = guidePts(g);
    c.save(); c.globalAlpha = alpha; c.strokeStyle = GUIDE; c.fillStyle = GUIDE; c.lineWidth = 1.7; c.setLineDash([0.01, 3.1]);
    if (g.type === 'dot') { c.beginPath(); c.arc(g.at[0], g.at[1], 3.4, 0, 7); c.stroke(); }
    else { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.stroke(); }
    c.restore();
  }
  function moveOf(part, now) {   /* the finish: a wave (his right arm) or a little hop (all of him) */
    var m = D.move; if (!m || reduced()) return null;
    var p = (now - m.t0) / m.ms; if (p >= 1) { D.move = null; return null; }
    if (m.kind === 'hop') return { dy: -6 * Math.abs(Math.sin(3 * Math.PI * p)) * (1 - 0.4 * p) };
    if (part === 'armR' || part === 'handR') return { rot: -Math.sin(Math.PI * p) * (0.75 + 0.25 * Math.sin(6 * Math.PI * p)) };
    return null;
  }
  function draw() {
    if (!ctx || !cssSize) return;
    var c = ctx, now = performance.now(), k = cssSize / U * dpr, t = now / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.fillStyle = '#fff'; c.fillRect(0, 0, U, U);
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* the guide: dotted gray; it fades away when the part is done */
    if (D.guide && D.state !== 'finish') guideDraw(c, D.guide, 1);
    if (D.guideFade) { var gf = 1 - (now - D.guideFade.t0) / 500; if (gf > 0) guideDraw(c, D.guideFade.g, gf); else D.guideFade = null; }
    /* his lines */
    D.kept.forEach(function (s) {
      var m = moveOf(s.part, now);
      c.save();
      if (m && m.dy) c.translate(0, m.dy);
      if (m && m.rot) { c.translate(SHOULDER[0], SHOULDER[1]); c.rotate(m.rot); c.translate(-SHOULDER[0], -SHOULDER[1]); }
      c.strokeStyle = LINE; c.fillStyle = LINE; c.lineWidth = s.dot ? 3.6 : LW; poly(c, s.pts);
      c.restore();
    });
    /* a line that missed fades softly */
    D.fades = D.fades.filter(function (f) {
      var a = 1 - (now - f.t0) / 700; if (a <= 0) return false;
      c.save(); c.globalAlpha = a * 0.8; c.strokeStyle = LINE; c.fillStyle = LINE; c.lineWidth = LW; poly(c, f.pts); c.restore(); return true;
    });
    /* the ghost: a green pen draws the guide */
    if (D.ghost) {
      var gh = D.ghost, pr = clamp((now - gh.t0) / gh.ms, 0, 1), gp = guidePts(gh.g);
      c.save(); c.strokeStyle = GREEN; c.fillStyle = GREEN; c.globalAlpha = 0.5; c.lineWidth = LW;
      if (gh.g.type === 'dot') { c.beginPath(); c.arc(gh.g.at[0], gh.g.at[1], 1.8 + 4 * (1 - pr), 0, 7); c.fill(); }
      else {
        var n = Math.max(2, Math.ceil(gp.length * pr)), part = gp.slice(0, n); poly(c, part);
        var tip = part[part.length - 1]; c.globalAlpha = 1; c.fillStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.arc(tip[0], tip[1], 2.4, 0, 7); c.fill(); c.stroke();
      }
      c.restore();
    }
    /* the start dot and arrows, while he can draw (the letter guides' look: a pulsing green dot with a white ring) */
    if (D.guide && !D.ghost && D.state === 'draw') {
      var g = D.guide, p0 = g.type === 'dot' ? g.at : guidePts(g)[0], pu = reduced() ? 1 : 1 + 0.18 * Math.sin(t * 6);
      c.fillStyle = GREEN; c.strokeStyle = '#fff'; c.lineWidth = 1;
      c.beginPath(); c.arc(p0[0], p0[1], 2.8 * pu, 0, 7); c.fill(); c.stroke();
      if (g.type !== 'dot') { var gp2 = guidePts(g); arrow(c, gp2, 0.3); arrow(c, gp2, 0.65); }
    }
    /* what he is drawing right now */
    if (D.ink) { c.strokeStyle = LINE; c.fillStyle = LINE; c.lineWidth = LW; poly(c, D.ink); }
    /* sparkles */
    D.sparks = D.sparks.filter(function (s) {
      var p = (now - s.t0) / 800; if (p >= 1) return false;
      c.save(); c.translate(s.x, s.y); c.globalAlpha = 1 - p; c.fillStyle = SPARK; c.strokeStyle = INK; c.lineWidth = 0.35;
      for (var i = 0; i < 5; i++) {
        var a = i * 2 * Math.PI / 5 + s.r, d = 2 + 7 * p, sz = 1.6 * (1 - p * 0.5);
        c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a);
        c.beginPath(); c.moveTo(0, -sz); c.lineTo(sz * 0.3, -sz * 0.3); c.lineTo(sz, 0); c.lineTo(sz * 0.3, sz * 0.3); c.lineTo(0, sz); c.lineTo(-sz * 0.3, sz * 0.3); c.lineTo(-sz, 0); c.lineTo(-sz * 0.3, -sz * 0.3); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
      c.restore(); return true;
    });
  }
  function loop() { raf = 0; if (!play || play.hidden || view.hidden) return; draw(); raf = requestAnimationFrame(loop); }
  function loopOn() { if (!raf) raf = requestAnimationFrame(loop); }
  function sparkle(x, y) { D.sparks.push({ x: x, y: y, t0: performance.now(), r: Math.random() * 2 }); }

  /* ---------- his finger: one pointer at a time; a second finger or a palm while drawing is ignored ---------- */
  function pos(e) { var r = cv.getBoundingClientRect(), w = r.width || 1; return [clamp((e.clientX - r.left) / w * U, 0, U), clamp((e.clientY - r.top) / w * U, 0, U)]; }
  function input() {
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (D.pid !== null) return;   /* already drawing: ignore any other finger */
      clearTimeout(D.idle);
      if (D.busy || D.state !== 'draw') return;
      D.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      D.ink = [pos(e)];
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
      var ink = D.ink; D.ink = null;
      if (!ink) return;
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
    D.ghost = null; D.ink = null; D.pid = null; D.move = null; D.guideFade = null; D.fades = []; D.sparks = [];
    if (card && card.getAnimations) card.getAnimations().forEach(function (a) { a.cancel(); });
    if (window.WW) window.WW.stop();
  }
  function hubShow() {
    halt(); D.state = ''; D.guide = null;
    play.hidden = true; dhub.hidden = false;
    if (window.WW) window.WW.prompt('Draw a Person');
  }
  /* say the lines; done when the voice ends (or a fallback time) and at least minMs has passed. With sound off the pictures set the pace */
  function sayFor(lines, minMs, r, done) {
    var left = 2, once = false, text = lines.join(' ');
    sayEl.textContent = text;
    function part() { if (r !== run) return; if (--left === 0 && done) done(); }
    function said() { if (once) return; once = true; part(); }
    if (window.WW) window.WW.say(lines, said); else later(said, 300);
    later(said, Math.max(4000, text.length * 110 + 2500));
    later(part, minMs);
  }
  function say(lines) { sayFor(lines, 0, run, null); }
  function setState(s) { D.state = s; attr('state', s); }
  function setBusy(b) { D.busy = b; attr('busy', b ? '1' : null); }
  function showGuide() {
    play.setAttribute('data-guide', JSON.stringify(D.guide, function (k, v) { return typeof v === 'number' ? Math.round(v * 100) / 100 : v; }));
  }
  /* which parts show: drawing (dots, Replay, Erase), finish1 (Add a face!), finish2 (Play again, Back) */
  function layout(mode) {
    attr('mode', mode);
    dots.hidden = mode !== 'draw';
    replay.parentNode.hidden = mode !== 'draw';
    addFace.hidden = mode !== 'finish1';
    fin.hidden = mode !== 'finish2';
  }

  /* a stage from its start: Stage 1 on a blank page; Stage 2 keeps the stick person (and starts its own parts over) */
  function stageStart(si) {
    halt();
    dhub.hidden = true; play.hidden = false;
    if (window.WW) window.WW.prompt('Draw a Person');
    D.stage = si; D.kept = D.kept.filter(function (s) { return s.stage < si; });
    D.guide = null; play.removeAttribute('data-guide');
    layout('draw'); attr('stage', si + 1); attr('step', 0); attr('part', 0); attr('miss', 0); attr('nudges', 0);
    attr('kept', D.kept.length); attr('parts', D.kept.map(function (s) { return s.part; }).join(' '));
    Array.prototype.forEach.call(dots.children, function (li) { li.className = ''; });
    setState('intro'); setBusy(true);
    fit(); loopOn();
    var r = run;
    sayFor([STAGES[si].intro], 1300, r, function () { stepStart(0, r); });
  }
  function stepStart(i, r) {
    if (r !== run) return;
    var st = STAGES[D.stage];
    if (i >= st.steps.length) { stageEnd(r); return; }
    D.step = i; D.nudges = 0; attr('step', i + 1); attr('nudges', 0);
    Array.prototype.forEach.call(dots.children, function (li, j) { li.className = j < i ? 'done' : j === i ? 'on' : ''; });
    partStart(0, r, st.steps[i].say);
  }
  /* a part: its guide appears and the ghost draws it (with the step's line, the first time); then he draws */
  function partStart(k, r, line) {
    if (r !== run) return;
    D.part = k; D.miss = 0; attr('part', k); attr('miss', 0);
    D.guide = STAGES[D.stage].steps[D.step].parts[k][1](); showGuide();
    var left = line ? 2 : 1;
    function one() { if (r !== run) return; if (--left === 0) ready(r); }
    if (line) sayFor([line], 0, r, one);
    ghost(r, one);
  }
  function ghost(r, done) {
    setBusy(true); setState('ghost');
    var g = D.guide, len = g.type === 'dot' ? 0 : plen(guidePts(g)), ms = reduced() ? TUNE.ghostMsCalm : TUNE.ghostMs + len * TUNE.ghostMsPerUnit;
    D.ghost = { g: g, t0: performance.now(), ms: ms };
    later(function () { if (r !== run) return; D.ghost = null; done(); }, ms + 150);
  }
  function ready(r) { if (r !== run) return; setState('draw'); setBusy(false); idleArm(); }

  /* nothing drawn for a while: the ghost draws it again and "Start at the dot." (TUNE.idleMax times per step) */
  function idleArm() {
    clearTimeout(D.idle);
    if (D.nudges >= TUNE.idleMax || D.state !== 'draw') return;
    var r = run;
    D.idle = later(function () {
      if (r !== run || D.busy || D.state !== 'draw' || D.pid !== null) return;
      D.nudges++; attr('nudges', D.nudges);
      say([L.dot]);
      ghost(r, function () { ready(r); });
    }, TUNE.idleMs);
  }

  function stroke(ink) {
    var r = run, g = D.guide, st = STAGES[D.stage].steps[D.step], k = D.part;
    if (check(g, ink)) {
      var id = st.parts[k][0], b = box(ink);
      D.kept.push({ pts: ink, part: id, stage: D.stage, dot: g.type === 'dot' });
      attr('kept', D.kept.length); attr('parts', D.kept.map(function (s) { return s.part; }).join(' '));
      D.guideFade = { g: g, t0: performance.now() }; D.guide = null; play.removeAttribute('data-guide');
      sparkle((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
      pop(); setBusy(true); setState('pass');
      if (k + 1 < st.parts.length) later(function () { partStart(k + 1, r, null); }, 600);
      else later(function () { stepStart(D.step + 1, r); }, 800);
      return;
    }
    /* a miss: it fades softly, never a red X */
    D.fades.push({ pts: ink, t0: performance.now() });
    D.miss++; attr('miss', D.miss);
    say([L.miss]);
    if (D.miss % TUNE.missGhost === 0) { setBusy(true); later(function () { if (r !== run) return; ghost(r, function () { ready(r); }); }, 700); }
    else idleArm();
  }
  /* Erase: this step's lines go, and the step starts over */
  function eraseStep() {
    var ids = STAGES[D.stage].steps[D.step].parts.map(function (p) { return p[0]; });
    halt(); var r = run;
    D.kept = D.kept.filter(function (s) { return ids.indexOf(s.part) < 0; });
    attr('kept', D.kept.length); attr('parts', D.kept.map(function (s) { return s.part; }).join(' '));
    D.nudges = 0; attr('nudges', 0);
    partStart(0, r, STAGES[D.stage].steps[D.step].say);
  }

  function stageEnd(r) {
    if (r !== run) return;
    var st = STAGES[D.stage], fin1 = D.stage === 0;
    D.guide = null; play.removeAttribute('data-guide');
    Array.prototype.forEach.call(dots.children, function (li) { li.className = 'done'; });
    setState('finish'); setBusy(true);
    D.move = { kind: st.move, t0: performance.now(), ms: st.move === 'wave' ? 3200 : 2000 };
    [[22, 14], [78, 18], [14, 60], [86, 62], [50, 96]].forEach(function (p, i) { later(function () { sparkle(p[0], p[1]); }, i * 180); });
    attr('done', D.stage + 1);
    sayFor(st.end, 1800, r, function () {
      layout(fin1 ? 'finish1' : 'finish2'); setState(fin1 ? 'finish1' : 'finish2'); setBusy(false);
    });
  }

  HOST.register({
    id: 'draw-person', title: 'Draw a Person',
    pic: function () { return A.personSVG('A stick person waving'); },
    start: function (v) { build(v); hubShow(); },
    stop: function () { halt(); if (D) { D.state = ''; D.guide = null; } },
    /* Back: the drawing goes to the Draw a Person hub (true); from there, back to New Lessons (false) */
    back: function () { if (play && !play.hidden) { hubShow(); return true; } halt(); return false; }
  });
})();
