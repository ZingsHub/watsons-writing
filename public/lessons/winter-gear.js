/* New Lessons: the hub (one card per lesson) and the Winter Gear lesson: Teach, Your Turn (guided), You Choose (free choice), Finish.
   Loaded as its own file (never inline). It talks to the app only through window.WW, the small bridge in index.html:
   WW.say(lines, done) speaks her clips or the on-device voice (nothing when sound is off), WW.stop() stops the voice,
   WW.prompt(text) sets the title line, WW.load(k) / WW.save(k, v) read and write this child's lesson stars (keys "stars_<lesson>" only).
   The app calls WWLessons.open(), .close() and .back().
   The only thing saved is the star count per child (ww_p_<id>_stars_winter-gear, on this device only). Nothing is sent anywhere. */
(function () {
  'use strict';
  var A = window.WWArt;
  if (!A) return;

  /* --- the lessons on the hub: add a new lesson by adding an entry here (stars: the name in its star key, stars_<name>),
     or from its own file with WWLessons.register({ id, title, stars, pic(), start(view), stop(), back() }) (see recycling.js) --- */
  var LESSONS = [
    { id: 'winter', stars: 'winter-gear', title: 'Winter Gear', pic: function () { return A.kidSVG(A.KIDS[2], A.fullSet(0), 'A child dressed for snow'); }, open: function () { winterOpen(); } }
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
  var FROM = { pants: 'translateY(130px)', boots: 'translateY(70px)', coat: 'translateY(-40px)', hat: 'translateY(-70px)', scarf: 'translateX(60px)', mitts: 'translateY(50px)', gloves: 'translateY(50px)' };
  var SLIDE_MS = 1100, ZIP_MS = 1500;

  /* --- Your Turn and You Choose: the tray (in this order), what each one says, and the guided steps --- */
  var ITEMS = [
    { id: 'pants', gear: 'snowPants', word: 'Snow pants', vb: '52 116 96 198' },
    { id: 'boots', gear: 'boots', word: 'Boots', vb: '40 242 120 96' },
    { id: 'coat', gear: 'coat', word: 'Coat', vb: '18 104 164 154' },
    { id: 'hat', gear: 'hat', word: 'Hat', vb: '44 -4 112 88' },
    { id: 'scarf', gear: 'scarf', word: 'Scarf', vb: '64 108 72 104' },
    { id: 'mitts', gear: 'mittens', word: 'Mittens' },
    { id: 'gloves', gear: 'gloves', word: 'Gloves' }
  ];
  var WORD = {}; ITEMS.forEach(function (it) { WORD[it.id] = it.word; });
  var GUIDE = [
    { ok: ['pants'], remind: 'Try the snow pants!' },
    { ok: ['boots'], remind: 'Try the boots!' },
    { ok: ['coat'], remind: 'Try the coat!' },
    { ok: ['zip'], remind: 'Zip it up!' },
    { ok: ['hat', 'scarf'], remind: 'Try the hat or the scarf!' },
    { ok: ['mitts', 'gloves'], remind: 'Try the mittens or the gloves!' }
  ];
  var L_TURN = 'Your turn! Tap the glowing one.', L_OOPS = "Oops, not yet! Let's try another.", L_NICE = 'Nice!', L_GOOD = 'Good job!';
  var L_CHOOSE = 'Now you choose! What goes on first?', L_NEXT = 'What goes on next?', L_ZIPUP = "Don't forget to zip up!";
  var L_DONE = "You did it! You're ready for the snow!", L_STAR = 'You earned a star!';
  var TURN_IDLE = 8000, TURN_NUDGES = 3, CHOOSE_IDLE = 10000, STAR_CAP = 3;

  var root = null, hub, play, stage, sayEl, dots, tray, replay, tryBtn, fin, finStar, finMsg, zipBtn;
  var run = 0, timers = [], kid = null, outfit = null, lastSig = '';
  var P = null;   /* the play stages: { mode: 'turn' | 'choose', on: { id: true }, step, busy, nudges, idle } */

  function $(s) { return root.querySelector(s); }
  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(cls, text, id) { var b = make('button', 'btn ' + cls, text); b.type = 'button'; b.id = id; return b; }
  function say(lines, done) { sayEl.textContent = lines.join(' '); if (window.WW) window.WW.say(lines, done); else if (done) later(done, 300); }
  function pop() { if (window.WW) window.WW.pop(); }

  /* --- stars: { day: "YYYY-MM-DD" (local time), today: n, total: n } per child, through the bridge; a new day starts today at 0 --- */
  function dayNow() { var t = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate()); }
  function starsGet(name) {
    var d = null, o = { day: dayNow(), today: 0, total: 0 };
    try { d = JSON.parse((window.WW && window.WW.load && window.WW.load('stars_' + name)) || 'null'); } catch (e) {}
    if (d && typeof d === 'object') {
      o.total = Math.max(0, Math.min(99999, Math.floor(Number(d.total)) || 0));
      if (d.day === o.day) o.today = Math.max(0, Math.min(STAR_CAP, Math.floor(Number(d.today)) || 0));
    }
    return o;
  }
  /* one finished run: a star, unless today's cap is reached. true when a star was earned */
  function starsAward(name) {
    if (!(window.WW && window.WW.save)) return false;
    var o = starsGet(name);
    if (o.today >= STAR_CAP) return false;
    o.today++; o.total++;
    window.WW.save('stars_' + name, JSON.stringify(o));
    return true;
  }
  function starsDraw() {
    LESSONS.forEach(function (L) {
      var box = hub.querySelector('[data-lesson="' + L.id + '"] .lstars'); if (!box || !L.stars) return;
      var o = starsGet(L.stars);
      box.setAttribute('aria-label', 'Stars today: ' + o.today + ' of ' + STAR_CAP + '. Stars in all: ' + o.total + '.');
      Array.prototype.forEach.call(box.querySelectorAll('i'), function (s, j) { s.className = j < o.today ? 'on' : ''; });
      box.querySelector('small').textContent = 'Total ' + o.total;
    });
  }

  function build() {
    root = document.getElementById('lessons');
    if (!root || root.firstChild) return;
    hub = make('div', 'lhub'); hub.id = 'lHub';
    LESSONS.forEach(addCard);
    play = make('div', 'lplay'); play.id = 'lPlay'; play.hidden = true;
    stage = make('div', 'lstage'); stage.id = 'lStage';
    var side = make('div', 'lside');
    sayEl = make('p', 'lsay'); sayEl.id = 'lSay'; sayEl.setAttribute('aria-live', 'polite');
    dots = make('ol', 'ldots'); dots.id = 'lDots';
    for (var i = 1; i <= 6; i++) dots.appendChild(make('li', '', String(i)));
    tray = make('div', 'ltray'); tray.id = 'lTray';
    ITEMS.forEach(function (it) {
      var t = make('button', 'ltile'); t.type = 'button'; t.setAttribute('data-item', it.id);
      t.appendChild(make('span', 'ltpic')); t.appendChild(make('b', '', it.word));
      t.addEventListener('click', function () { tap(it.id); });
      tray.appendChild(t);
    });
    replay = btn('lreplay', 'Replay', 'lReplay');
    tryBtn = btn('ltry', 'Now you try!', 'lTry');
    replay.addEventListener('click', function () {
      pop();
      if (P && P.mode === 'turn') turnStart(false); else if (P && P.mode === 'choose') chooseStart(false); else teach();
    });
    tryBtn.addEventListener('click', function () { pop(); turnStart(true); });
    /* the finish: a star (when one is earned), Play again and Back to New Lessons */
    fin = make('div', 'lfin'); fin.id = 'lFin'; fin.hidden = true;
    finStar = make('span', 'lfstar'); finStar.id = 'lFinStar';
    finStar.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50,6 L62,36 L94,38 L69,58 L78,90 L50,72 L22,90 L31,58 L6,38 L38,36 Z" fill="#ffc533" stroke="#2a2118" stroke-width="5" stroke-linejoin="round"/></svg>';
    finMsg = make('p', 'lfmsg'); finMsg.id = 'lFinMsg';
    var again = btn('lagain', 'Play again', 'lAgain'), toHub = btn('ltohub', 'Back to New Lessons', 'lToHub');
    again.addEventListener('click', function () { pop(); turnStart(true); });
    toHub.addEventListener('click', function () { pop(); showHub(); });
    fin.appendChild(finStar); fin.appendChild(finMsg); fin.appendChild(again); fin.appendChild(toHub);
    side.appendChild(sayEl); side.appendChild(dots); side.appendChild(tray); side.appendChild(replay); side.appendChild(tryBtn); side.appendChild(fin);
    play.appendChild(stage); play.appendChild(side);
    /* the zipper pull: a big invisible target over the pull. Tap it or drag it up */
    zipBtn = make('button', 'lzip'); zipBtn.type = 'button'; zipBtn.id = 'lZip'; zipBtn.hidden = true; zipBtn.setAttribute('aria-label', 'Zip up the coat');
    var zy = null;
    zipBtn.addEventListener('pointerdown', function (e) { zy = e.clientY; try { zipBtn.setPointerCapture(e.pointerId); } catch (x) {} });
    zipBtn.addEventListener('pointermove', function (e) { if (zy !== null && zy - e.clientY > 24) { zy = null; tap('zip'); } });
    zipBtn.addEventListener('pointerup', function () { zy = null; });
    zipBtn.addEventListener('pointercancel', function () { zy = null; });
    zipBtn.addEventListener('click', function () { tap('zip'); });
    window.addEventListener('resize', zipPlace);
    root.appendChild(hub); root.appendChild(play);
  }

  /* one card on the hub */
  function addCard(L) {
    var b = make('button', 'lcard'); b.type = 'button'; b.setAttribute('data-lesson', L.id);
    var pic = make('span', 'lpic'); pic.innerHTML = L.pic(); b.appendChild(pic); b.appendChild(make('b', '', L.title));
    if (L.stars) {
      var st = make('span', 'lstars'), i; st.setAttribute('role', 'img');
      for (i = 0; i < STAR_CAP; i++) st.appendChild(make('i', '', '★'));
      st.appendChild(make('small', '', ''));
      b.appendChild(st);
    }
    b.addEventListener('click', function () { pop(); if (L.start) extOpen(L); else L.open(); });
    hub.appendChild(b);
  }
  /* --- a lesson from its own file: it gets its own view inside #lessons and runs itself; Back asks it first (true: it went up a level) --- */
  var ext = null;
  function register(L) {
    if (!L || typeof L.id !== 'string' || typeof L.start !== 'function' || LESSONS.some(function (x) { return x.id === L.id; })) return;
    LESSONS.push(L);
    if (hub) addCard(L);
  }
  function extStop() { if (!ext) return; try { ext.stop(); } catch (e) {} ext.view.hidden = true; ext = null; }
  function extOpen(L) {
    halt(); build(); extStop();
    if (!L.view) { L.view = make('div', 'lext'); L.view.setAttribute('data-lesson-view', L.id); L.view.hidden = true; root.appendChild(L.view); }
    hub.hidden = true; play.hidden = true; L.view.hidden = false; ext = L;
    L.start(L.view);
  }

  /* stop everything that is running: timers, slides, the voice */
  function halt() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    if (stage) Array.prototype.forEach.call(stage.querySelectorAll('g'), function (g) { if (g.getAnimations) g.getAnimations().forEach(function (a) { a.cancel(); }); });
    if (window.WW) window.WW.stop();
  }

  function showHub() {
    halt(); build(); extStop();
    P = null;
    play.hidden = true; hub.hidden = false;
    starsDraw();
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
    hub.hidden = true; play.hidden = false;
    if (window.WW) window.WW.prompt('Winter Gear');
    teach();
  }
  /* which parts of the side panel show: teach (Replay, Now you try!), turn / choose (the tray, Replay), finish */
  function layout(mode) {
    play.setAttribute('data-mode', mode);
    tray.hidden = !(mode === 'turn' || mode === 'choose');
    replay.hidden = mode === 'finish';
    tryBtn.hidden = mode !== 'teach';
    dots.hidden = mode === 'finish';
    fin.hidden = mode !== 'finish';
  }

  /* the child in indoor clothes, with every piece drawn but hidden until it goes on */
  function piece(n) { return stage.querySelector('.wg-' + n); }
  function dress() {
    stage.innerHTML = A.kidSVG(kid, outfit, 'A child getting ready for the snow', 'wg');
    stage.appendChild(zipBtn); zipBtn.hidden = true; zipBtn.className = 'lzip';
    stage.classList.remove('lcheer');
    stage.setAttribute('data-kid', A.kidSig(kid));
    stage.setAttribute('data-hands', outfit.mittens && outfit.gloves ? 'both' : outfit.mittens ? 'mittens' : 'gloves');
    ['pants', 'boots', 'coat', 'hat', 'scarf', 'mitts', 'gloves'].forEach(function (n) { var g = piece(n); if (g) g.style.opacity = '0'; });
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
    halt(); P = null; dress(); layout('teach');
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

  /* ---------- Your Turn and You Choose ---------- */
  function tile(id) { return tray.querySelector('[data-item="' + id + '"]'); }
  function target(id) { return id === 'zip' ? zipBtn : tile(id); }
  /* every piece of gear can go on in play (mittens and gloves both), in this run's colours */
  function playOutfit() {
    var w = A.randomOutfit();
    if (!w.mittens) w.mittens = A.SETS.mittens[Math.floor(Math.random() * A.SETS.mittens.length)];
    if (!w.gloves) w.gloves = A.SETS.gloves[Math.floor(Math.random() * A.SETS.gloves.length)];
    return w;
  }
  function trayFill() {
    ITEMS.forEach(function (it) {
      var t = tile(it.id);
      t.querySelector('.ltpic').innerHTML = A.gearSVG(it.gear, outfit[it.gear], it.vb, it.word);
      t.className = 'ltile'; t.removeAttribute('aria-disabled');
    });
  }
  function glowOff() {
    ITEMS.forEach(function (it) { tile(it.id).classList.remove('glow', 'strong', 'soft'); });
    zipBtn.classList.remove('glow', 'strong', 'soft');
  }
  function glow(ids, how) { ids.forEach(function (id) { var t = target(id); if (t && !P.on[id]) t.classList.add(how || 'glow'); }); }
  /* the six numbered dots: green for every part that is done, and (Your Turn) the current one */
  function dotsDraw() {
    var o = P.on, have = [o.pants, o.boots, o.coat, o.zip, o.hat || o.scarf, o.mitts || o.gloves];
    Array.prototype.forEach.call(dots.children, function (li, j) { li.className = have[j] ? 'done' : P.mode === 'turn' && j === P.step ? 'on' : ''; });
  }
  /* the pull sits at the bottom of the open coat; the target covers it (at least 72 px) */
  function zipPlace() {
    if (!zipBtn || zipBtn.hidden || !stage) return;
    var p = piece('pull'); if (!p) return;
    var r = p.getBoundingClientRect(), s = stage.getBoundingClientRect(), d = Math.max(72, r.height * 3);
    zipBtn.style.width = zipBtn.style.height = d + 'px';
    zipBtn.style.left = (r.left + r.width / 2 - s.left - d / 2) + 'px';
    zipBtn.style.top = (r.top + r.height / 2 - s.top - d / 2) + 'px';
  }

  function playStart(mode, newKid) {
    halt(); build();
    if (newKid || !kid) { kid = pickKid(); outfit = playOutfit(); }
    if (!outfit.mittens || !outfit.gloves) outfit = playOutfit();
    P = { mode: mode, on: {}, step: 0, busy: false, nudges: 0, idle: null };
    hub.hidden = true; play.hidden = false;
    if (window.WW) window.WW.prompt('Winter Gear');
    dress(); layout(mode); trayFill(); glowOff();
    play.setAttribute('data-state', mode); play.setAttribute('data-step', '0'); play.setAttribute('data-done', ''); play.setAttribute('data-nudges', '0');
    play.removeAttribute('data-busy');
    dotsDraw();
  }
  function turnStart(newKid) {
    playStart('turn', newKid);
    say([L_TURN]);
    glow(GUIDE[0].ok);
    idleArm();
  }
  function chooseStart(newKid) {
    playStart('choose', newKid);
    say([L_CHOOSE]);
    idleArm();
  }

  /* You Choose: what may go on now. Snow pants, boots, coat and the zip in that order; then the hat, scarf, mittens and gloves in any order */
  function allowed(id) {
    var o = P.on;
    if (o[id]) return false;
    if (id === 'pants') return true;
    if (id === 'boots') return !!o.pants;
    if (id === 'coat') return !!o.boots;
    if (id === 'zip') return !!o.coat;
    return !!o.zip;
  }
  function complete() { var o = P.on; return !!(o.pants && o.boots && o.coat && o.zip && (o.hat || o.scarf) && (o.mitts || o.gloves)); }
  /* what goes on next (for the soft glow in You Choose) */
  function nextIds() {
    var o = P.on;
    if (!o.pants) return ['pants']; if (!o.boots) return ['boots']; if (!o.coat) return ['coat']; if (!o.zip) return ['zip'];
    var a = [];
    if (!(o.hat || o.scarf)) a.push('hat', 'scarf');
    if (!(o.mitts || o.gloves)) a.push('mitts', 'gloves');
    return a;
  }

  function tap(id) {
    if (!P || P.busy || P.on[id] || play.hidden) return;
    var ok = P.mode === 'turn'
      ? GUIDE[P.step].ok.indexOf(id) >= 0 || (P.step > 4 && (id === 'hat' || id === 'scarf'))   /* the other of hat or scarf may still go on */
      : allowed(id);
    if (ok) right(id); else wrong(id);
  }
  function wrong(id) {
    var t = target(id), r = run;
    if (t) { t.classList.remove('wig'); void t.offsetWidth; t.classList.add('wig'); later(function () { if (r === run) t.classList.remove('wig'); }, 700); }
    var zipFirst = P.mode === 'choose' && P.on.coat && !P.on.zip && ['hat', 'scarf', 'mitts', 'gloves'].indexOf(id) >= 0;
    say([zipFirst ? L_ZIPUP : L_OOPS]);
    idleArm();
  }
  function right(id) {
    var r = run;
    P.busy = true; P.on[id] = true; play.setAttribute('data-busy', '1');
    clearTimeout(P.idle); glowOff();
    pop();
    if (id === 'zip') { zipBtn.hidden = true; say([L_NICE]); }
    else { var t = tile(id); t.classList.add('on'); t.setAttribute('aria-disabled', 'true'); say([WORD[id]]); }
    put(id, function () {
      if (r !== run) return;
      P.busy = false; play.removeAttribute('data-busy');
      if (id === 'coat') { zipBtn.hidden = false; zipPlace(); }
      if (P.mode === 'turn') {
        if (GUIDE[P.step].ok.indexOf(id) >= 0) { P.step++; P.nudges = 0; play.setAttribute('data-step', String(P.step)); play.setAttribute('data-nudges', '0'); }
        dotsDraw();
        if (P.step >= GUIDE.length) { stageDone(); return; }
        glow(GUIDE[P.step].ok);
      } else {
        dotsDraw();
        if (complete()) { stageDone(); return; }
      }
      idleArm();
    });
  }

  /* nothing tapped for a while. Your Turn: the reminder for this step and a stronger glow, every 8 s, three times at most.
     You Choose: after 10 s "What goes on next?" (or the zip reminder), after 10 s more the next one glows softly */
  function idleArm() {
    if (!P) return;
    clearTimeout(P.idle);
    var r = run;
    if (P.mode === 'turn') {
      if (P.nudges >= TURN_NUDGES) return;
      P.idle = later(function () {
        if (r !== run || !P || P.busy) return;
        P.nudges++; play.setAttribute('data-nudges', String(P.nudges));
        say([GUIDE[P.step].remind]);
        glow(GUIDE[P.step].ok, 'strong');
        idleArm();
      }, TURN_IDLE);
    } else {
      ITEMS.forEach(function (it) { tile(it.id).classList.remove('soft'); }); zipBtn.classList.remove('soft');
      P.idle = later(function () {
        if (r !== run || !P || P.busy) return;
        play.setAttribute('data-nudges', '1');
        say([P.on.coat && !P.on.zip ? L_ZIPUP : L_NEXT]);
        P.idle = later(function () {
          if (r !== run || !P || P.busy) return;
          play.setAttribute('data-nudges', '2');
          glow(nextIds(), 'soft');
        }, CHOOSE_IDLE);
      }, CHOOSE_IDLE);
    }
  }

  /* a stage is done: a cheer (a hop and "Good job!"), then the next part */
  function stageDone() {
    var r = run, mode = P.mode;
    P.busy = true; play.setAttribute('data-busy', '1'); clearTimeout(P.idle); glowOff(); zipBtn.hidden = true;
    stage.classList.remove('lcheer'); void stage.offsetWidth; stage.classList.add('lcheer');
    say([L_GOOD]);
    later(function () { if (r !== run) return; if (mode === 'turn') chooseStart(true); else finish(); }, 2200);
  }

  function finish() {
    halt();
    P = null;
    var star = starsAward('winter-gear');
    layout('finish');
    play.setAttribute('data-state', 'finish'); play.setAttribute('data-star', star ? '1' : '0'); play.removeAttribute('data-busy');
    stage.classList.remove('lcheer');
    var snow = make('div', 'lsnow'), i;
    for (i = 0; i < 14; i++) {
      var f = make('span', 'lflake');
      f.style.left = (4 + (i * 37) % 92) + '%';
      f.style.animationDelay = (-((i * 0.83) % 6)).toFixed(2) + 's';
      f.style.animationDuration = (5 + (i % 4)) + 's';
      f.style.setProperty('--s', String(0.6 + (i % 3) * 0.3));
      f.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0,-9V9M-7.8,-4.5L7.8,4.5M-7.8,4.5L7.8,-4.5M-2.5,-7L0,-5L2.5,-7M-2.5,7L0,5L2.5,7" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';
      snow.appendChild(f);
    }
    stage.appendChild(snow);
    finStar.hidden = !star; finMsg.hidden = !star;
    finMsg.textContent = star ? L_STAR : '';
    finStar.classList.remove('pop'); void finStar.offsetWidth; if (star) finStar.classList.add('pop');
    say(star ? [L_DONE, L_STAR] : [L_DONE]);
  }

  window.WWLessons = Object.freeze({
    open: function () { showHub(); },
    close: function () { halt(); extStop(); P = null; if (root) { play.hidden = true; hub.hidden = false; } },
    /* Back: the lesson goes to the hub (true); on the hub the app leaves New Lessons (false) */
    back: function () {
      if (ext) { if (!ext.back()) showHub(); return true; }
      if (root && !play.hidden) { showHub(); return true; }
      halt(); return false;
    },
    register: register,
    /* the stars helper every lesson shares: get(name) -> { day, today, total }, award(name) -> true when a star was earned (3 a day) */
    stars: Object.freeze({ get: starsGet, award: starsAward })
  });
})();
