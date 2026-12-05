/* New Lessons: Recycling (the second lesson). This file: its own small hub and the Learn stage. The sorting games come next.
   Item list based on the City of Grand Rapids and Kent County DPW recycling guides: items must be empty, clean and loose;
   no plastic bags, no foam, no flexible plastic. Verify with the school before release.
   Loaded as its own file (never inline), after winter-gear.js: it adds its card to the New Lessons hub with WWLessons.register.
   It talks to the app only through window.WW (say, stop, prompt, pop). Nothing is stored and nothing is sent. */
(function () {
  'use strict';
  var R = window.WWRecycleArt, HOST = window.WWLessons;
  if (!R || !HOST || !HOST.register) return;

  /* --- Learn: each line is its own clip, said in order. Steps 3 and 4 drop three things each into their bin --- */
  var L = {
    hello: "Let's learn about recycling!", job: 'Recycling gives old things a new job.',
    rBin: 'This is the recycling bin.', rIt: 'Recycle it!', tBin: 'This is the trash bin.', tIt: 'Trash it!',
    clean: 'Empty and clean things go in the recycling bin.', go: 'Now you try!'
  };
  var DROP_R = ['milk-jug', 'pop-can', 'cardboard-box'], DROP_T = ['plastic-bag', 'foam-cup', 'banana-peel'];
  var NAME = {}; R.ITEMS.forEach(function (it) { NAME[it.id] = it.name; });

  var view = null, rhub, play, stage, sayEl, dots, tryBtn, soon, colR, colT, ring;
  var run = 0, timers = [];

  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(cls, text, id) { var b = make('button', 'btn ' + cls, text); b.type = 'button'; b.id = id; return b; }
  function pop() { if (window.WW) window.WW.pop(); }
  function anim(el, kf, ms, opt) { if (!el || !el.animate) return null; var o = { duration: ms, easing: 'ease-out', fill: 'none' }; for (var k in opt || {}) o[k] = opt[k]; return el.animate(kf, o); }

  function build(v) {
    view = v;
    if (view.firstChild) return;
    /* the Recycling hub: one card per activity (Learn now; the sorting games next) */
    rhub = make('div', 'lhub'); rhub.id = 'rHub';
    var c = make('button', 'lcard'); c.type = 'button'; c.setAttribute('data-activity', 'learn');
    var pic = make('span', 'lpic rpair'); pic.innerHTML = R.binSVG('recycle') + R.binSVG('trash');
    c.appendChild(pic); c.appendChild(make('b', '', 'Learn'));
    c.addEventListener('click', function () { pop(); learnOpen(); });
    rhub.appendChild(c);
    /* Learn: the two bins on the left, the words and buttons on the right (the same layout as Winter Gear's Teach) */
    play = make('div', 'lplay rplay'); play.id = 'rPlay'; play.hidden = true;
    stage = make('div', 'lstage rstage'); stage.id = 'rStage';
    var scene = make('div', 'rscene');
    colR = make('div', 'rcol'); colR.setAttribute('data-bin', 'recycle');
    colT = make('div', 'rcol'); colT.setAttribute('data-bin', 'trash');
    var wR = make('div', 'rbinwrap'), wT = make('div', 'rbinwrap');
    ring = make('div', 'rring'); ring.innerHTML = R.ringSVG();
    wR.appendChild(ring);
    var bR = make('div', 'rbin'), bT = make('div', 'rbin');
    bR.innerHTML = R.binSVG('recycle'); bT.innerHTML = R.binSVG('trash');
    wR.appendChild(bR); wT.appendChild(bT);
    colR.appendChild(wR); colT.appendChild(wT);
    scene.appendChild(colR); scene.appendChild(colT); stage.appendChild(scene);
    var side = make('div', 'lside');
    sayEl = make('p', 'lsay'); sayEl.id = 'rSay'; sayEl.setAttribute('aria-live', 'polite');
    dots = make('ol', 'ldots'); dots.id = 'rDots';
    for (var i = 1; i <= 6; i++) dots.appendChild(make('li', '', String(i)));
    var replay = btn('lreplay', 'Replay', 'rReplay');
    tryBtn = btn('ltry', 'Now you try!', 'rTry');
    soon = make('p', 'lsoon', 'Coming soon. (For grown-ups: the sorting games are not built yet.)'); soon.id = 'rSoon'; soon.hidden = true;
    replay.addEventListener('click', function () { pop(); learn(); });
    tryBtn.addEventListener('click', function () { pop(); soon.hidden = false; var r = run; later(function () { if (r === run) soon.hidden = true; }, 4000); });
    side.appendChild(sayEl); side.appendChild(dots); side.appendChild(replay); side.appendChild(tryBtn); side.appendChild(soon);
    play.appendChild(stage); play.appendChild(side);
    view.appendChild(rhub); view.appendChild(play);
  }

  /* stop everything that is running: timers, animations, the voice */
  function halt() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    if (stage) {
      Array.prototype.forEach.call(stage.querySelectorAll('*'), function (el) { if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); }); });
      Array.prototype.forEach.call(stage.querySelectorAll('.rdrop'), function (el) { el.remove(); });
    }
    if (window.WW) window.WW.stop();
  }
  function hubShow() {
    halt();
    play.hidden = true; rhub.hidden = false;
    if (window.WW) window.WW.prompt('Recycling');
  }
  function learnOpen() {
    halt();
    rhub.hidden = true; play.hidden = false;
    if (window.WW) window.WW.prompt('Recycling');
    learn();
  }

  /* say the lines and wait at least minMs; then done (the voice never holds it up for long, and with sound off the pictures set the pace) */
  function sayFor(lines, minMs, r, done) {
    var left = 2, saidOnce = false, text = lines.join(' ');
    sayEl.textContent = lines.map(function (t) { return /[.!?]$/.test(t) ? t : t + '.'; }).join(' ');   /* on screen: "A milk jug. Recycle it!" */
    function part() { if (r !== run) return; if (--left === 0) done(); }
    function said() { if (saidOnce) return; saidOnce = true; part(); }
    if (window.WW) window.WW.say(lines, said); else later(said, 300);
    later(said, Math.max(4000, text.length * 110 + 2500));
    later(part, minMs);
  }
  /* one thing appears over its bin, waits while its name is said, then drops in; the bin gives a little bump */
  function drop(col, id, line, r, done) {
    var calm = reduced(), d = make('div', 'rdrop');
    d.setAttribute('data-item', id); d.innerHTML = R.itemSVG(id);
    col.appendChild(d);
    anim(d, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-40%) scale(0.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], calm ? 200 : 500, { easing: 'cubic-bezier(.3,1.4,.5,1)' });
    sayFor([NAME[id], line], 1700, r, function () {
      var a = anim(d, calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: 'translateY(95%) scale(0.45)', opacity: 1, offset: 0.75 }, { transform: 'translateY(115%) scale(0.3)', opacity: 0 }], calm ? 250 : 700, { easing: 'ease-in', fill: 'forwards' });
      later(function () {
        if (r !== run) return;
        d.remove();
        var dn = play.getAttribute('data-dropped'); play.setAttribute('data-dropped', (dn ? dn + ' ' : '') + id);
        if (!calm) anim(col.querySelector('.rbin'), [{ transform: 'none' }, { transform: 'scale(1.06, 0.94)' }, { transform: 'none' }], 350);
        later(done, 350);
      }, a ? (calm ? 250 : 700) : 0);
    });
  }
  function drops(col, ids, line, r, done) {
    var k = 0;
    (function next() { if (r !== run) return; if (k >= ids.length) { done(); return; } drop(col, ids[k++], line, r, next); })();
  }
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
    halt();
    var r = run;
    play.setAttribute('data-state', 'learn'); play.setAttribute('data-step', '0'); play.setAttribute('data-dropped', '');
    tryBtn.classList.remove('glow'); soon.hidden = true; sayEl.textContent = '';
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

  HOST.register({
    id: 'recycling', title: 'Recycling',
    pic: function () { return R.binSVG('recycle', 'A blue recycling bin'); },
    start: function (v) { build(v); hubShow(); },
    stop: function () { halt(); },
    /* Back: Learn goes to the Recycling hub (true); from the Recycling hub, back to New Lessons (false) */
    back: function () { if (play && !play.hidden) { hubShow(); return true; } halt(); return false; }
  });
})();
