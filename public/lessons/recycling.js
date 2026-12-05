/* New Lessons: Recycling (the second lesson): its own small hub, Learn, then the sorting games (Sort Together, You Sort) and Finish.
   Item list based on the City of Grand Rapids and Kent County DPW recycling guides: items must be empty, clean and loose;
   no plastic bags, no foam, no flexible plastic. Verify with the school before release.
   Loaded as its own file (never inline), after winter-gear.js: it adds its card to the New Lessons hub with WWLessons.register,
   and keeps its stars with the hub's star helper (WWLessons.stars: ww_p_<id>_stars_recycling, on this device only).
   It talks to the app only through window.WW (say, stop, prompt, pop). Nothing else is stored and nothing is sent. */
(function () {
  'use strict';
  var R = window.WWRecycleArt, HOST = window.WWLessons;
  if (!R || !HOST || !HOST.register) return;

  /* --- the lines, exactly as recorded (each its own clip, said in order) --- */
  var L = {
    hello: "Let's learn about recycling!", job: 'Recycling gives old things a new job.',
    rBin: 'This is the recycling bin.', rIt: 'Recycle it!', tBin: 'This is the trash bin.', tIt: 'Trash it!',
    clean: 'Empty and clean things go in the recycling bin.', go: 'Now you try!',
    sort: "Let's sort!", what: 'What is it?', tapGlow: 'Tap the glowing bin.', oops: 'Oops, not that bin. Try the other one!',
    you: 'Now you sort! Which bin?', which: 'Which bin?', all: 'You sorted them all!', star: 'You earned a star!'
  };
  var IT_LINE = { recycle: L.rIt, trash: L.tIt };
  var DROP_R = ['milk-jug', 'pop-can', 'cardboard-box'], DROP_T = ['plastic-bag', 'foam-cup', 'banana-peel'];
  var TAUGHT = DROP_R.concat(DROP_T);   /* Sort Together uses the six from Learn */
  var NAME = {}, KIND = {}; R.ITEMS.forEach(function (it) { NAME[it.id] = it.name; KIND[it.id] = it.kind; });
  var TOG_IDLE = 8000, TOG_NUDGES = 3, FREE_IDLE = 10000, ZONE = 30, STARS = 'recycling';
  var STAR_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50,6 L62,36 L94,38 L69,58 L78,90 L50,72 L22,90 L31,58 L6,38 L38,36 Z" fill="#ffc533" stroke="#2a2118" stroke-width="5" stroke-linejoin="round"/></svg>';

  var view = null, rhub, play, stage, scene, mid, prog, sayEl, dots, tryBtn, replay, fin, finStar, finMsg, colR, colT, ring;
  var run = 0, timers = [];
  var S = null;        /* a sorting stage: { mode: 'together' | 'free', items, i, wrong, busy, nudges, idle, card, dx, dy } */
  var RUN = null;      /* one run (Sort Together + You Sort): { together: [ids], free: [ids], named: { id: true } } */
  var lastFree = '';

  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(cls, text, id) { var b = make('button', 'btn ' + cls, text); b.type = 'button'; b.id = id; return b; }
  function pop() { if (window.WW) window.WW.pop(); }
  function anim(el, kf, ms, opt) { if (!el || !el.animate) return null; var o = { duration: ms, easing: 'ease-out', fill: 'none' }; for (var k in opt || {}) o[k] = opt[k]; return el.animate(kf, o); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function col(kind) { return kind === 'trash' ? colT : colR; }

  function build(v) {
    view = v;
    if (view.firstChild) return;
    /* the Recycling hub: one card per activity */
    rhub = make('div', 'lhub'); rhub.id = 'rHub';
    var c = make('button', 'lcard'); c.type = 'button'; c.setAttribute('data-activity', 'learn');
    var pic = make('span', 'lpic rpair'); pic.innerHTML = R.binSVG('recycle') + R.binSVG('trash');
    c.appendChild(pic); c.appendChild(make('b', '', 'Learn'));
    c.addEventListener('click', function () { pop(); learnOpen(); });
    rhub.appendChild(c);
    /* the play area: the two bins (and, while sorting, one thing in the middle) on the left; words and buttons on the right */
    play = make('div', 'lplay rplay'); play.id = 'rPlay'; play.hidden = true;
    stage = make('div', 'lstage rstage'); stage.id = 'rStage';
    scene = make('div', 'rscene');
    colR = make('div', 'rcol'); colR.setAttribute('data-bin', 'recycle');
    colT = make('div', 'rcol'); colT.setAttribute('data-bin', 'trash');
    var wR = make('div', 'rbinwrap'), wT = make('div', 'rbinwrap');
    ring = make('div', 'rring'); ring.innerHTML = R.ringSVG();
    wR.appendChild(ring);
    var bR = make('div', 'rbin'), bT = make('div', 'rbin');
    bR.innerHTML = R.binSVG('recycle'); bT.innerHTML = R.binSVG('trash');
    wR.appendChild(bR); wT.appendChild(bT);
    colR.appendChild(wR); colT.appendChild(wT);
    [['recycle', wR, 'The recycling bin'], ['trash', wT, 'The trash bin']].forEach(function (b) {
      b[1].setAttribute('data-kind', b[0]); b[1].setAttribute('aria-label', b[2]);
      b[1].addEventListener('click', function () { binTap(b[0]); });
    });
    scene.appendChild(colR); scene.appendChild(colT);
    prog = make('ol', 'rprog'); prog.id = 'rProg'; prog.hidden = true;
    mid = make('div', 'rmid'); mid.id = 'rMid';
    stage.appendChild(scene); stage.appendChild(prog); stage.appendChild(mid);
    var side = make('div', 'lside');
    sayEl = make('p', 'lsay'); sayEl.id = 'rSay'; sayEl.setAttribute('aria-live', 'polite');
    dots = make('ol', 'ldots'); dots.id = 'rDots';
    for (var i = 1; i <= 6; i++) dots.appendChild(make('li', '', String(i)));
    replay = btn('lreplay', 'Replay', 'rReplay');
    tryBtn = btn('ltry', 'Now you try!', 'rTry');
    replay.addEventListener('click', function () { pop(); if (S) stageStart(S.mode); else learn(); });
    tryBtn.addEventListener('click', function () { pop(); runStart(); });
    /* the finish: a star (when one is earned), Play again and Back to Recycling */
    fin = make('div', 'lfin'); fin.id = 'rFin'; fin.hidden = true;
    finStar = make('span', 'lfstar'); finStar.id = 'rFinStar'; finStar.innerHTML = STAR_SVG;
    finMsg = make('p', 'lfmsg'); finMsg.id = 'rFinMsg';
    var again = btn('lagain', 'Play again', 'rAgain'), toHub = btn('ltohub', 'Back to Recycling', 'rToHub');
    again.addEventListener('click', function () { pop(); runStart(); });
    toHub.addEventListener('click', function () { pop(); hubShow(); });
    fin.appendChild(finStar); fin.appendChild(finMsg); fin.appendChild(again); fin.appendChild(toHub);
    side.appendChild(sayEl); side.appendChild(dots); side.appendChild(replay); side.appendChild(tryBtn); side.appendChild(fin);
    play.appendChild(stage); play.appendChild(side);
    view.appendChild(rhub); view.appendChild(play);
  }

  /* stop everything that is running: timers, animations, the voice, the thing being sorted */
  function halt() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    if (stage) {
      Array.prototype.forEach.call(stage.querySelectorAll('*'), function (el) { if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); }); });
      Array.prototype.forEach.call(stage.querySelectorAll('.rdrop, .rcard, .lsnow'), function (el) { el.remove(); });
      glowOff(); scene.classList.remove('pick');
    }
    if (window.WW) window.WW.stop();
  }
  function hubShow() {
    halt(); S = null;
    play.hidden = true; rhub.hidden = false;
    if (window.WW) window.WW.prompt('Recycling');
  }
  function learnOpen() {
    halt();
    rhub.hidden = true; play.hidden = false;
    if (window.WW) window.WW.prompt('Recycling');
    learn();
  }
  /* which parts show: learn (step dots, Replay, Now you try!), together / free (progress dots, Replay), finish */
  function layout(mode) {
    play.setAttribute('data-mode', mode);
    dots.hidden = mode !== 'learn';
    tryBtn.hidden = mode !== 'learn';
    replay.hidden = mode === 'finish';
    prog.hidden = !(mode === 'together' || mode === 'free');
    fin.hidden = mode !== 'finish';
  }

  /* say the lines and wait at least minMs; then done (the voice never holds it up for long, and with sound off the pictures set the pace) */
  function sayFor(lines, minMs, r, done) {
    var left = 2, saidOnce = false, text = lines.join(' ');
    sayEl.textContent = lines.map(function (t) { return /[.!?]$/.test(t) ? t : t + '.'; }).join(' ');   /* on screen: "A milk jug. Recycle it!" */
    function part() { if (r !== run) return; if (--left === 0 && done) done(); }
    function said() { if (saidOnce) return; saidOnce = true; part(); }
    if (window.WW) window.WW.say(lines, said); else later(said, 300);
    later(said, Math.max(4000, text.length * 110 + 2500));
    later(part, minMs);
  }
  function say(lines) { sayFor(lines, 0, run, null); }

  /* ---------- Learn ---------- */
  /* one thing appears over its bin, waits while its name is said, then drops in; the bin gives a little bump */
  function drop(c, id, line, r, done) {
    var calm = reduced(), d = make('div', 'rdrop');
    d.setAttribute('data-item', id); d.innerHTML = R.itemSVG(id);
    c.appendChild(d);
    anim(d, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-40%) scale(0.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], calm ? 200 : 500, { easing: 'cubic-bezier(.3,1.4,.5,1)' });
    sayFor([NAME[id], line], 1700, r, function () {
      var a = anim(d, calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: 'translateY(95%) scale(0.45)', opacity: 1, offset: 0.75 }, { transform: 'translateY(115%) scale(0.3)', opacity: 0 }], calm ? 250 : 700, { easing: 'ease-in', fill: 'forwards' });
      later(function () {
        if (r !== run) return;
        d.remove();
        var dn = play.getAttribute('data-dropped'); play.setAttribute('data-dropped', (dn ? dn + ' ' : '') + id);
        bounce(c, 1);
        later(done, 350);
      }, a ? (calm ? 250 : 700) : 0);
    });
  }
  function drops(c, ids, line, r, done) {
    var k = 0;
    (function next() { if (r !== run) return; if (k >= ids.length) { done(); return; } drop(c, ids[k++], line, r, next); })();
  }
  function bounce(c, n) { if (!reduced()) anim(c.querySelector('.rbin'), [{ transform: 'none' }, { transform: 'translateY(-8%) scale(1.04, 0.97)' }, { transform: 'none' }], 420, { iterations: n || 1 }); }
  function hi(which) {
    colR.classList.toggle('hi', which === 'recycle'); colR.classList.toggle('dim', which === 'trash');
    colT.classList.toggle('hi', which === 'trash'); colT.classList.toggle('dim', which === 'recycle');
  }

  var STEPS = [
    function (r, done) {   /* 1: both bins slide in */
      var calm = reduced();
      colR.style.opacity = '1'; colT.style.opacity = '1';
      anim(colR, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateX(-130%)', opacity: 0 }, { transform: 'none', opacity: 1 }], calm ? 250 : 1000);
      anim(colT, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateX(130%)', opacity: 0 }, { transform: 'none', opacity: 1 }], calm ? 250 : 1000);
      sayFor([L.hello], 1800, r, done);
    },
    function (r, done) {   /* 2: the arrows spin round the recycling bin */
      var calm = reduced();
      ring.style.opacity = '1';
      anim(ring, [{ opacity: 0 }, { opacity: 1 }], 400);
      if (!calm) anim(ring, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], 4000, { easing: 'linear', iterations: Infinity });
      sayFor([L.job], 3600, r, function () {
        anim(ring, [{ opacity: 1 }, { opacity: 0 }], 400);
        later(function () { if (r !== run) return; ring.getAnimations().forEach(function (a) { a.cancel(); }); ring.style.opacity = '0'; done(); }, 400);
      });
    },
    function (r, done) {   /* 3: the recycling bin, and three things that go in it */
      hi('recycle');
      sayFor([L.rBin], 1600, r, function () { drops(colR, DROP_R, L.rIt, r, done); });
    },
    function (r, done) {   /* 4: the trash bin, and three things that go in it */
      hi('trash');
      sayFor([L.tBin], 1600, r, function () { drops(colT, DROP_T, L.tIt, r, done); });
    },
    function (r, done) {   /* 5: both bins side by side */
      hi('');
      colR.classList.add('shine');
      sayFor([L.clean], 2600, r, function () { colR.classList.remove('shine'); done(); });
    },
    function (r, done) {   /* 6: now you try */
      tryBtn.classList.add('glow');
      sayFor([L.go], 600, r, done);
    }
  ];

  function learn() {
    halt(); S = null; layout('learn');
    var r = run;
    play.setAttribute('data-state', 'learn'); play.setAttribute('data-step', '0'); play.setAttribute('data-dropped', '');
    tryBtn.classList.remove('glow'); sayEl.textContent = '';
    hi(''); colR.classList.remove('shine');
    colR.style.opacity = '0'; colT.style.opacity = '0'; ring.style.opacity = '0';
    step(0, r);
  }
  function step(i, r) {
    if (r !== run) return;
    Array.prototype.forEach.call(dots.children, function (li, j) { li.className = j < i ? 'done' : j === i ? 'on' : ''; });
    if (i >= STEPS.length) { play.setAttribute('data-state', 'done'); return; }
    play.setAttribute('data-step', String(i + 1));
    STEPS[i](r, function () { if (r !== run) return; later(function () { step(i + 1, r); }, 400); });
  }

  /* ---------- sorting: Sort Together (the six from Learn, the right bin glows), then You Sort (8 of the 12, 4 and 4, nothing glows) ---------- */
  /* You Sort's eight: 4 to recycle and 4 for the trash from all twelve, shuffled; never the same set twice in a row */
  function drawFree() {
    var set, sig, n = 0;
    do {
      set = shuffle(R.ITEMS.filter(function (it) { return it.kind === 'recycle'; }).map(function (it) { return it.id; })).slice(0, 4)
        .concat(shuffle(R.ITEMS.filter(function (it) { return it.kind === 'trash'; }).map(function (it) { return it.id; })).slice(0, 4));
      sig = set.slice().sort().join(' ');
      n++;
    } while (sig === lastFree && n < 20);
    lastFree = sig;
    return shuffle(set);
  }
  /* a new run: new random items, starting at Sort Together */
  function runStart() {
    RUN = { together: shuffle(TAUGHT), free: drawFree(), named: {} };
    if (window.WW) window.WW.prompt('Recycling');
    stageStart('together');
  }
  /* a stage from the start, with this run's items (Replay keeps them) */
  function stageStart(mode) {
    halt();
    if (!RUN) RUN = { together: shuffle(TAUGHT), free: drawFree(), named: {} };
    rhub.hidden = true; play.hidden = false;
    var items = RUN[mode];
    S = { mode: mode, items: items, i: 0, wrong: 0, busy: true, nudges: 0, idle: null, idleStep: 0, card: null, dx: 0, dy: 0 };
    layout(mode); hi(''); colR.classList.remove('shine');
    colR.style.opacity = '1'; colT.style.opacity = '1'; ring.style.opacity = '0';
    prog.textContent = '';
    items.forEach(function () { prog.appendChild(make('li', '')); });
    play.setAttribute('data-state', mode); play.setAttribute('data-items', items.join(' ')); play.setAttribute('data-done', '0');
    play.setAttribute('data-busy', '1'); play.setAttribute('data-nudges', '0'); play.removeAttribute('data-current');
    var r = run;
    sayFor([mode === 'together' ? L.sort : L.you], 900, r, function () { showItem(r); });
  }
  function progDraw() { Array.prototype.forEach.call(prog.children, function (li, j) { li.className = j < S.i ? 'done' : j === S.i ? 'on' : ''; }); }

  function glowOff() { [colR, colT].forEach(function (c) { if (c) c.classList.remove('glow', 'strong', 'soft'); }); }
  function glow(kind, how) { col(kind).classList.add(how || 'glow'); }

  /* the next thing: big in the middle with its name under it, and its name said */
  function showItem(r) {
    if (r !== run || !S) return;
    if (S.i >= S.items.length) { stageDone(r); return; }
    var id = S.items[S.i], calm = reduced();
    S.wrong = 0; S.nudges = 0; S.idleStep = 0; S.dx = 0; S.dy = 0;
    play.setAttribute('data-current', id); play.setAttribute('data-wrong', '0'); play.setAttribute('data-nudges', '0');
    progDraw();
    var card = make('div', 'rcard'), inner = make('div', 'rin');
    card.id = 'rCard'; card.setAttribute('data-item', id); card.setAttribute('data-kind', KIND[id]);
    card.setAttribute('role', 'button'); card.setAttribute('aria-label', NAME[id] + '. Drag it to a bin, or tap it and then tap a bin.');
    inner.innerHTML = R.itemSVG(id); inner.appendChild(make('b', '', NAME[id]));
    card.appendChild(inner); mid.appendChild(card); S.card = card;
    cardInput(card);
    anim(card, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-30%) scale(0.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], calm ? 150 : 450, { easing: 'cubic-bezier(.3,1.4,.5,1)' });
    S.busy = false; play.removeAttribute('data-busy');
    var lines;
    if (S.mode === 'together') { lines = [NAME[id], L.tapGlow]; glow(KIND[id]); }
    else lines = RUN.named[id] ? [NAME[id]] : [L.what, NAME[id]];
    RUN.named[id] = true;
    say(lines);
    idleArm();
  }

  /* --- moving the thing: drag it onto a bin, or tap it (it lifts, the bins pulse) and tap a bin. Only the thing itself has touch-action: none --- */
  function setT(dx, dy) { S.dx = dx; S.dy = dy; S.card.style.transform = (dx || dy) ? 'translate(' + dx + 'px, ' + dy + 'px)' : ''; }
  function lift(on) { if (!S || !S.card) return; S.card.classList.toggle('lift', on); scene.classList.toggle('pick', on); play.toggleAttribute('data-lifted', on); }
  function zoneAt(x, y) {
    var hit = null;
    ['recycle', 'trash'].forEach(function (k) {
      var b = col(k).querySelector('.rbinwrap').getBoundingClientRect();
      if (x >= b.left - ZONE && x <= b.right + ZONE && y >= b.top - ZONE && y <= b.bottom + ZONE) hit = k;
    });
    return hit;
  }
  function cardInput(card) {
    var d = null;
    card.addEventListener('pointerdown', function (e) {
      if (!S || S.busy || S.card !== card || d) return;
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      try { card.setPointerCapture(e.pointerId); } catch (x) {}
      poke();
    });
    card.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.abs(dx) + Math.abs(dy) < 10) return;
      if (!d.moved) { d.moved = true; card.classList.add('drag'); lift(false); }
      setT(dx, dy);
      var z = zoneAt(e.clientX, e.clientY);
      colR.classList.toggle('over', z === 'recycle'); colT.classList.toggle('over', z === 'trash');
    });
    function end(e, cancel) {
      if (!d || e.pointerId !== d.id) return;
      var was = d; d = null;
      card.classList.remove('drag'); colR.classList.remove('over'); colT.classList.remove('over');
      if (!S || S.card !== card) return;
      if (!was.moved) { if (!cancel) { pop(); lift(!card.classList.contains('lift')); } return; }
      var z = cancel ? null : zoneAt(e.clientX, e.clientY);
      if (z) answer(z); else floatBack(false);
    }
    card.addEventListener('pointerup', function (e) { end(e, false); });
    card.addEventListener('pointercancel', function (e) { end(e, true); });
  }
  function binTap(kind) {
    if (!S || S.busy || !S.card) return;
    answer(kind);
  }
  /* back to the middle; wiggle: a soft shake when it was the wrong bin */
  function floatBack(wiggle) {
    var card = S.card, inner = card.querySelector('.rin'), from = card.style.transform || 'none', calm = reduced();
    setT(0, 0); lift(false);
    if (from !== 'none' && !calm) anim(card, [{ transform: from }, { transform: 'none' }], 380, { easing: 'cubic-bezier(.3,1.3,.5,1)' });
    if (wiggle) { inner.classList.remove('wig'); void inner.offsetWidth; inner.classList.add('wig'); var r = run; later(function () { if (r === run) inner.classList.remove('wig'); }, 800); }
  }

  function answer(kind) {
    var id = S.items[S.i], r = run, card = S.card;
    clearTimeout(S.idle);
    if (KIND[id] !== kind) {   /* the wrong bin: back to the middle, a soft wiggle, never counts against anything */
      S.wrong++; play.setAttribute('data-wrong', String(S.wrong));
      floatBack(true);
      say([L.oops]);
      if (S.mode === 'free' && S.wrong >= 2) glow(KIND[id], 'soft');
      idleArm();
      return;
    }
    /* the right bin: it drops in, the bin bounces, "Recycle it!" or "Trash it!", then the next one */
    S.busy = true; play.setAttribute('data-busy', '1');
    glowOff(); lift(false);
    var calm = reduced(), c = card.getBoundingClientRect(), b = col(kind).querySelector('.rbinwrap').getBoundingClientRect();
    var tx = S.dx + (b.left + b.width / 2) - (c.left + c.width / 2), ty = S.dy + (b.top + b.height * 0.2) - (c.top + c.height / 2);
    var from = card.style.transform || 'none', to = 'translate(' + Math.round(tx) + 'px, ' + Math.round(ty) + 'px) scale(0.25)';
    anim(card, calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: from, opacity: 1 }, { transform: to, opacity: 1, offset: 0.8 }, { transform: to, opacity: 0 }], calm ? 200 : 550, { easing: 'ease-in', fill: 'forwards' });
    pop();
    later(function () {
      if (r !== run) return;
      card.remove(); S.card = null;
      bounce(col(kind), 1);
      S.i++; play.setAttribute('data-done', String(S.i)); play.removeAttribute('data-current'); progDraw();
      sayFor([IT_LINE[kind]], 900, r, function () { showItem(r); });
    }, calm ? 200 : 560);
  }

  /* nothing happens for a while. Sort Together: "Tap the glowing bin." and a stronger glow, every 8 s, three times at most.
     You Sort: "Which bin?" after 10 s, again after 10 s more, then after 10 s more the right bin glows softly. Any touch starts it over */
  function poke() { if (S && S.mode === 'free') S.idleStep = 0; idleArm(); }
  function idleArm() {
    if (!S) return;
    clearTimeout(S.idle);
    var r = run, id = S.items[S.i];
    if (S.mode === 'together') {
      if (S.nudges >= TOG_NUDGES) return;
      S.idle = later(function () {
        if (r !== run || !S || S.busy) return;
        S.nudges++; play.setAttribute('data-nudges', String(S.nudges));
        say([L.tapGlow]); glow(KIND[id], 'strong');
        idleArm();
      }, TOG_IDLE);
    } else {
      if (S.idleStep >= 3) return;
      S.idle = later(function () {
        if (r !== run || !S || S.busy) return;
        S.idleStep++; play.setAttribute('data-nudges', String(S.idleStep));
        if (S.idleStep <= 2) say([L.which]); else glow(KIND[id], 'soft');
        idleArm();
      }, FREE_IDLE);
    }
  }

  /* a stage is done: Sort Together goes on to You Sort; You Sort goes to the finish */
  function stageDone(r) {
    if (r !== run) return;
    S.busy = true; play.setAttribute('data-busy', '1'); progDraw();
    bounce(colR, 2); bounce(colT, 2);
    if (S.mode === 'together') later(function () { if (r === run) stageStart('free'); }, 1100);
    else later(function () { if (r === run) finish(); }, 700);
  }

  function finish() {
    halt();
    S = null;
    var star = !!(HOST.stars && HOST.stars.award(STARS));
    layout('finish');
    play.setAttribute('data-state', 'finish'); play.setAttribute('data-star', star ? '1' : '0'); play.removeAttribute('data-busy'); play.removeAttribute('data-current');
    bounce(colR, 3); bounce(colT, 3);
    /* a few falling leaves */
    var fall = make('div', 'lsnow'), i, LEAF = ['#3fb08a', '#9ccf4a', '#ff8a3d', '#ffc533'];
    for (i = 0; i < 12; i++) {
      var f = make('span', 'lflake rleaf');
      f.style.left = (4 + (i * 37) % 92) + '%';
      f.style.animationDelay = (-((i * 0.83) % 6)).toFixed(2) + 's';
      f.style.animationDuration = (5 + (i % 4)) + 's';
      f.style.setProperty('--s', String(0.7 + (i % 3) * 0.25));
      f.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0,-9 Q8,-3 0,9 Q-8,-3 0,-9 Z" fill="' + LEAF[i % 4] + '" stroke="#2a2118" stroke-width="1.4"/><path d="M0,-6 V7" stroke="#2a2118" stroke-width="1" fill="none"/></svg>';
      fall.appendChild(f);
    }
    stage.appendChild(fall);
    finStar.hidden = !star; finMsg.hidden = !star;
    finMsg.textContent = star ? L.star : '';
    finStar.classList.remove('pop'); void finStar.offsetWidth; if (star) finStar.classList.add('pop');
    say(star ? [L.all, L.star] : [L.all]);
  }

  HOST.register({
    id: 'recycling', title: 'Recycling', stars: STARS,
    pic: function () { return R.binSVG('recycle', 'A blue recycling bin'); },
    start: function (v) { build(v); hubShow(); },
    stop: function () { halt(); S = null; },
    /* Back: Learn or a game goes to the Recycling hub (true); from the Recycling hub, back to New Lessons (false) */
    back: function () { if (play && !play.hidden) { hubShow(); return true; } halt(); return false; }
  });
})();
