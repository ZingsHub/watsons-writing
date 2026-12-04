/* New Lessons: the hub (one card per lesson) and the Winter Gear lesson, Teach stage.
   Loaded as its own file (never inline). It talks to the app only through window.WW, the small bridge in index.html:
   WW.say(lines, done) speaks her clips or the on-device voice (nothing when sound is off), WW.stop() stops the voice,
   WW.prompt(text) sets the title line. The app calls WWLessons.open(), .close() and .back().
   Nothing is stored and nothing is sent: the child and the gear colours are picked in memory each time. */
(function () {
  'use strict';
  var A = window.WWArt;
  if (!A) return;

  /* --- the lessons on the hub: add a new lesson by adding an entry here --- */
  var LESSONS = [
    { id: 'winter', title: 'Winter Gear', pic: function () { return A.kidSVG(A.KIDS[2], A.fullSet(0), 'A child dressed for snow'); }, open: function () { winterOpen(); } }
  ];

  /* --- Winter Gear, Teach: the lines are spoken exactly as written; each step's pieces slide on in order --- */
  var STEPS = [
    { say: ["Let's get ready to go outside!", "Brrr, it's cold! We need our winter gear."], put: [] },
    { say: ['First, the snow pants.'], put: ['pants'] },
    { say: ['Next, the boots.'], put: ['boots'] },
    { say: ['Now, the coat.'], put: ['coat'] },
    { say: ['Zip it up!'], put: ['zip'] },
    { say: ['Then a hat or a scarf.'], put: ['hat', 'scarf'] },
    { say: ['Last, mittens or gloves.'], put: ['mitts'] },
    { say: ['All ready for the snow!', 'Ask a friend for help, or do it by yourself!'], put: [] }
  ];
  /* where each piece starts before it slides into place */
  var FROM = { pants: 'translateY(130px)', boots: 'translateY(70px)', coat: 'translateY(-40px)', hat: 'translateY(-70px)', scarf: 'translateX(60px)', mitts: 'translateY(50px)' };
  var SLIDE_MS = 1100, ZIP_MS = 1500;

  var root = null, hub, play, stage, sayEl, dots, tryBtn, soon;
  var run = 0, timers = [], kid = null, outfit = null, lastSig = '';

  function $(s) { return root.querySelector(s); }
  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  function build() {
    root = document.getElementById('lessons');
    if (!root || root.firstChild) return;
    hub = make('div', 'lhub'); hub.id = 'lHub';
    LESSONS.forEach(function (L) {
      var b = make('button', 'lcard'); b.type = 'button'; b.setAttribute('data-lesson', L.id);
      var pic = make('span', 'lpic'); pic.innerHTML = L.pic(); b.appendChild(pic); b.appendChild(make('b', '', L.title));
      b.addEventListener('click', function () { if (window.WW) window.WW.pop(); L.open(); });
      hub.appendChild(b);
    });
    play = make('div', 'lplay'); play.id = 'lPlay'; play.hidden = true;
    stage = make('div', 'lstage'); stage.id = 'lStage';
    var side = make('div', 'lside');
    sayEl = make('p', 'lsay'); sayEl.id = 'lSay'; sayEl.setAttribute('aria-live', 'polite');
    dots = make('ol', 'ldots'); dots.id = 'lDots';
    for (var i = 1; i <= 6; i++) dots.appendChild(make('li', '', String(i)));
    var replay = make('button', 'btn lreplay', 'Replay'); replay.type = 'button'; replay.id = 'lReplay';
    tryBtn = make('button', 'btn ltry', 'Now you try!'); tryBtn.type = 'button'; tryBtn.id = 'lTry';
    soon = make('p', 'lsoon', 'Coming soon. (For grown-ups: the practice part is not built yet.)'); soon.id = 'lSoon'; soon.hidden = true;
    replay.addEventListener('click', function () { if (window.WW) window.WW.pop(); teach(); });
    tryBtn.addEventListener('click', function () { if (window.WW) window.WW.pop(); soon.hidden = false; later(function () { soon.hidden = true; }, 4000); });
    side.appendChild(sayEl); side.appendChild(dots); side.appendChild(replay); side.appendChild(tryBtn); side.appendChild(soon);
    play.appendChild(stage); play.appendChild(side);
    root.appendChild(hub); root.appendChild(play);
  }

  /* stop everything that is running: timers, slides, the voice */
  function halt() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    if (stage) Array.prototype.forEach.call(stage.querySelectorAll('g'), function (g) { if (g.getAnimations) g.getAnimations().forEach(function (a) { a.cancel(); }); });
    if (window.WW) window.WW.stop();
  }

  function showHub() {
    halt(); build();
    play.hidden = true; hub.hidden = false;
    if (window.WW) window.WW.prompt('New Lessons');
  }

  /* a new random child each time, never the same as the one before */
  function pickKid() {
    var k, n = 0;
    do { k = A.randomKid(); n++; } while (A.kidSig(k) === lastSig && n < 20);
    lastSig = A.kidSig(k);
    return k;
  }
  function winterOpen() {
    halt(); build();
    kid = pickKid(); outfit = A.randomOutfit();
    hub.hidden = true; play.hidden = false; soon.hidden = true;
    if (window.WW) window.WW.prompt('Winter Gear');
    teach();
  }

  /* the child in indoor clothes, with every piece drawn but hidden until its step */
  function piece(n) { return stage.querySelector('.wg-' + n); }
  function dress() {
    stage.innerHTML = A.kidSVG(kid, outfit, 'A child getting ready for the snow', 'wg');
    stage.setAttribute('data-kid', A.kidSig(kid));
    stage.setAttribute('data-hands', outfit.mittens ? 'mittens' : 'gloves');
    ['pants', 'boots', 'coat', 'hat', 'scarf', 'mitts'].forEach(function (n) { var g = piece(n); if (g) g.style.opacity = '0'; });
    var w = piece('wedge'), p = piece('pull');
    if (w) w.style.transform = 'scaleY(1)';
    if (p) p.style.transform = 'translateY(112px)';
  }
  /* one piece goes on; done() when it is in place */
  function put(n, done) {
    var calm = reduced(), els, kf, ms;
    if (n === 'zip') {
      els = [[piece('wedge'), 'scaleY(1)', 'scaleY(0)'], [piece('pull'), 'translateY(112px)', 'translateY(0px)']]; ms = ZIP_MS;
      els.forEach(function (e) {
        if (!e[0]) return;
        if (!calm && e[0].animate) e[0].animate([{ transform: e[1] }, { transform: e[2] }], { duration: ms, easing: 'ease-in-out' });
        e[0].style.transform = e[2];
      });
    } else {
      var g = piece(n);
      if (g) {
        g.style.opacity = '1';
        ms = calm ? 250 : SLIDE_MS;
        kf = calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: FROM[n], opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.85 }, { transform: 'none', opacity: 1 }];
        if (g.animate) g.animate(kf, { duration: ms, easing: 'ease-out' });
      }
    }
    var d = play.getAttribute('data-done'); play.setAttribute('data-done', (d ? d + ' ' : '') + n);
    later(done, calm ? 250 : (ms || SLIDE_MS));
  }

  function teach() {
    halt(); dress();
    var r = run;
    play.setAttribute('data-done', ''); play.setAttribute('data-state', 'teach');
    tryBtn.classList.remove('glow');
    step(0, r);
  }
  /* each step: say its line and put its pieces on; the next step waits for both (and the voice never holds it up for long) */
  function step(i, r) {
    if (r !== run) return;
    if (i >= STEPS.length) { play.setAttribute('data-state', 'done'); tryBtn.classList.add('glow'); return; }
    var s = STEPS[i], text = s.say.join(' '), left = 2, saidOnce = false;
    play.setAttribute('data-step', String(i));
    sayEl.textContent = text;
    Array.prototype.forEach.call(dots.children, function (li, j) { li.className = j + 1 < i ? 'done' : j + 1 === i ? 'on' : ''; });
    function part() { if (r !== run) return; if (--left === 0) later(function () { step(i + 1, r); }, 400); }
    function said() { if (saidOnce) return; saidOnce = true; part(); }
    if (window.WW) window.WW.say(s.say, said); else later(said, 300);
    later(said, Math.max(4000, text.length * 110 + 2500));   /* a voice that never finishes (or sound switched off mid-line) */
    var k = 0;
    (function next() {
      if (r !== run) return;
      if (k >= s.put.length) { later(part, s.put.length ? 200 : 1400); return; }
      put(s.put[k++], next);
    })();
  }

  window.WWLessons = Object.freeze({
    open: function () { showHub(); },
    close: function () { halt(); if (root) { play.hidden = true; hub.hidden = false; } },
    /* Back: the lesson goes to the hub (true); on the hub the app leaves New Lessons (false) */
    back: function () { if (root && !play.hidden) { showHub(); return true; } halt(); return false; }
  });
})();
