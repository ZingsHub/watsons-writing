/* New Lessons: Letter Sounds, with the first six letters (s, a, t, p, i, n). It opens on its own menu of three activities:
   - Meet the Letters: a grid of six big letter cards; a tap opens the letter on its own (uppercase and lowercase, the key-word
     picture, Hear it again) and says its name, its sound and its key word ("S" / "The sound of S." / "sun"); the picture says the word.
   - Starts With: 6 rounds (one per letter, random order), three pictures; "Which one starts with" + the sound; tap the picture.
   - Find the Letter: 6 rounds, three letter tiles (lowercase, uppercase small underneath); "Find the letter that says" + the sound.
   In the games a right tap pops, says a praise line (three in turn) and the word or letter, then the next round after a short pause;
   a wrong tap says "Nice try! Let's try again." and the word or letter tapped: no penalty, the round stays. Then a finish screen.
   Every line is spoken exactly as its clip's key in the audio manifest; "The sound of S." is a placeholder until her recording of the
   pure sound arrives (see letter-sounds-voice-lines.txt). A group of lines is her voice only when all of it is recorded.
   Stars, the same as every lesson (WWLessons.stars: ww_p_<id>_stars_letter-sounds, 3 a day at most): one each time an activity is
   finished: Starts With or Find the Letter played to the end, or all six letters opened in one visit to Meet the Letters.
   Loaded as its own file (never inline), after winter-gear.js; it adds its card to the New Lessons hub with WWLessons.register.
   It talks to the app only through window.WW (say, stop, prompt, pop). Nothing else is stored and nothing is sent. */
(function () {
  'use strict';
  var A = window.WWLetterArt, HOST = window.WWLessons;
  if (!A || !HOST || !HOST.register) return;

  var STARS = 'letter-sounds', TITLE = 'Letter Sounds', ROUNDS = 6, PAUSE = 700;
  var NAMES = { meet: 'Meet the Letters', starts: 'Starts With', find: 'Find the Letter' };
  var ASK = { starts: 'Which one starts with', find: 'Find the letter that says' };
  var PRAISE = ['Great job!', 'You got it!', 'Good job!'], TRY = "Nice try! Let's try again.", DONE = 'Hooray! You did it!';
  var STAR_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50,6 L62,36 L94,38 L69,58 L78,90 L50,72 L22,90 L31,58 L6,38 L38,36 Z" fill="#ffc533" stroke="#2a2118" stroke-width="5" stroke-linejoin="round"/></svg>';
  var EAR_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6,15 H13 L22,7 V33 L13,25 H6 Z" fill="#fff" stroke="#2a2118" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M27,14 Q31,20 27,26 M31,10 Q38,20 31,30" fill="none" stroke="#2a2118" stroke-width="3" stroke-linecap="round"/></svg>';

  /* the lines for one letter, exactly as their clips' keys: the name is her letter-name clip ("S"); the word uses her clip where she
     already has one ("sun", "pig", "Nest"), else "Apple." until it is recorded */
  var WORD_SAID = { sun: 'sun', pig: 'pig', nest: 'Nest' };
  function nameLine(L) { return L.letter.toUpperCase(); }
  function soundLine(L) { return 'The sound of ' + L.letter.toUpperCase() + '.'; }
  function wordLine(L) { return WORD_SAID[L.pic] || L.word + '.'; }
  function lines(L) { return [nameLine(L), soundLine(L), wordLine(L)]; }
  function byLetter(l) { for (var i = 0; i < A.LETTERS.length; i++) if (A.LETTERS[i].letter === l) return A.LETTERS[i]; return null; }

  var view = null, menu, grid, one, big, pic, word, again, star, game, dots, ask, hear, choices, fin, finStar, finMsg;
  var mode = 'menu';   /* menu, meet (the grid), letter (one letter), starts, find, finish */
  var cur = null;      /* the letter open on its own */
  var seen = {};       /* letters opened in this visit to Meet the Letters */
  var meetDone = false;
  var G = null;        /* a game: { kind, order: [letters], i, busy, wrong } */
  var praiseN = 0, run = 0, sayN = 0, timers = [];

  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function btn(cls, id, text) { var b = make('button', 'btn ' + cls, text); b.type = 'button'; b.id = id; return b; }
  function pop() { if (window.WW) window.WW.pop(); }
  function hush() { sayN++; if (window.WW) window.WW.stop(); }
  /* say a group of lines (stopping anything still being said); done runs once it has been said */
  function say(ls, done) { hush(); var n = sayN; if (window.WW) window.WW.say(ls, function () { if (n === sayN && done) done(); }); else if (done) later(done, 300); return n; }
  /* say, then go on: done after the lines have been said, or after a long enough wait if the voice never answers */
  function sayThen(ls, done) {
    var r = run, gone = false;
    function go() { if (gone || r !== run) return; gone = true; done(); }
    say(ls, go);
    later(go, Math.max(4000, ls.join(' ').length * 110 + 2500));
  }
  /* stop everything that is running: timers and the voice */
  function halt() { run++; timers.forEach(clearTimeout); timers = []; hush(); }
  function show(m) {
    mode = m; view.setAttribute('data-state', m);
    menu.hidden = m !== 'menu'; grid.hidden = m !== 'meet'; one.hidden = m !== 'letter';
    game.hidden = !(m === 'starts' || m === 'find'); fin.hidden = m !== 'finish';
    if (window.WW) window.WW.prompt(TITLE);
  }

  function build(v) {
    view = v;
    if (view.firstChild) return;
    /* the menu: three big cards */
    menu = make('div', 'lsmenu'); menu.id = 'lsMenu';
    ['meet', 'starts', 'find'].forEach(function (k) {
      var c = make('button', 'lcard'); c.type = 'button'; c.setAttribute('data-activity', k);
      var p = make('span', 'lpic'); p.innerHTML = A.menuSVG(k); c.appendChild(p); c.appendChild(make('b', '', NAMES[k]));
      c.addEventListener('click', function () { pop(); if (k === 'meet') meetOpen(); else gameOpen(k); });
      menu.appendChild(c);
    });
    /* Meet the Letters: the grid, one big card per letter */
    grid = make('div', 'lsgrid'); grid.id = 'lsGrid';
    A.LETTERS.forEach(function (L) {
      var c = make('button', 'lscard'); c.type = 'button'; c.setAttribute('data-letter', L.letter);
      c.setAttribute('aria-label', 'The letter ' + L.letter.toUpperCase() + ', ' + L.word);
      c.appendChild(make('b', 'lsltr', L.letter.toUpperCase() + L.letter));
      var p = make('span', 'lspic'); p.innerHTML = A.picSVG(L.pic); c.appendChild(p);
      c.addEventListener('click', function () { letterOpen(L.letter); });
      grid.appendChild(c);
    });
    /* one letter on its own: the letter big, its picture (tap: the word), and Hear it again */
    one = make('div', 'lsone'); one.id = 'lsOne';
    big = make('p', 'lsbig'); big.id = 'lsBig';
    pic = make('button', 'lspicbtn'); pic.type = 'button'; pic.id = 'lsPic';
    word = make('p', 'lsword'); word.id = 'lsWord';
    again = make('button', 'btn lsagain'); again.type = 'button'; again.id = 'lsAgain';
    again.innerHTML = EAR_SVG; again.appendChild(make('span', '', 'Hear it again'));
    star = make('span', 'lsstar'); star.id = 'lsStar'; star.hidden = true; star.innerHTML = STAR_SVG;
    star.setAttribute('role', 'img'); star.setAttribute('aria-label', 'You earned a star');
    pic.addEventListener('click', function () { if (cur) say([wordLine(byLetter(cur))]); });
    again.addEventListener('click', function () { if (cur) say(lines(byLetter(cur))); });
    one.appendChild(star); one.appendChild(big); one.appendChild(pic); one.appendChild(word); one.appendChild(again);
    /* a game: the round dots, Hear it again, and three choices */
    game = make('div', 'lsgame'); game.id = 'lsGame';
    dots = make('ol', 'lsdots'); dots.id = 'lsDots';
    for (var i = 1; i <= ROUNDS; i++) dots.appendChild(make('li', '', String(i)));
    ask = make('p', 'lsask'); ask.id = 'lsAsk';
    hear = make('button', 'btn lsagain'); hear.type = 'button'; hear.id = 'lsHear';
    hear.innerHTML = EAR_SVG; hear.appendChild(make('span', '', 'Hear it again'));
    hear.addEventListener('click', function () { if (G && !G.busy) roundSay(); });
    choices = make('div', 'lschoices'); choices.id = 'lsChoices';
    game.appendChild(dots); game.appendChild(ask); game.appendChild(choices); game.appendChild(hear);
    /* the finish: a star (when one is earned), Play again and Back to Letter Sounds */
    fin = make('div', 'lsfin'); fin.id = 'lsFin';
    finStar = make('span', 'lfstar'); finStar.id = 'lsFinStar'; finStar.innerHTML = STAR_SVG;
    finMsg = make('p', 'lfmsg', DONE); finMsg.id = 'lsFinMsg';
    var playAgain = btn('lagain', 'lsPlayAgain', 'Play again'), toMenu = btn('ltohub', 'lsToMenu', 'Back to Letter Sounds');
    playAgain.addEventListener('click', function () { pop(); if (G) gameOpen(G.kind); });
    toMenu.addEventListener('click', function () { pop(); menuShow(); });
    fin.appendChild(finStar); fin.appendChild(finMsg); fin.appendChild(playAgain); fin.appendChild(toMenu);
    [menu, grid, one, game, fin].forEach(function (e) { view.appendChild(e); });
  }

  function menuShow() { halt(); cur = null; G = null; show('menu'); }

  /* ---------- Meet the Letters ---------- */
  function meetOpen() { halt(); seen = {}; meetDone = false; gridShow(); say([NAMES.meet]); }
  function gridShow() {
    hush(); cur = null; star.hidden = true;
    view.removeAttribute('data-letter');
    Array.prototype.forEach.call(grid.children, function (c) { c.classList.toggle('seen', !!seen[c.getAttribute('data-letter')]); });
    show('meet');
  }
  function letterOpen(l) {
    var L = byLetter(l); if (!L) return;
    var first = !seen[l];
    seen[l] = true; cur = l;
    if (first) pop();
    big.textContent = '';
    big.appendChild(make('span', 'lsup', l.toUpperCase())); big.appendChild(make('span', 'lslow', l));
    big.setAttribute('aria-label', 'Big ' + l.toUpperCase() + ', little ' + l);
    pic.innerHTML = A.picSVG(L.pic); pic.setAttribute('aria-label', L.word);
    word.textContent = L.word;
    view.setAttribute('data-letter', l);
    star.hidden = true;
    show('letter');
    if (first) meetCheck();
    say(lines(L));
  }
  /* all six opened in this visit: a star (the shared rule: 3 a day at most) */
  function meetCheck() {
    if (meetDone || !A.LETTERS.every(function (L) { return seen[L.letter]; })) return;
    meetDone = true;
    if (!(HOST.stars && HOST.stars.award(STARS))) return;
    star.hidden = false; star.classList.remove('pop'); void star.offsetWidth; star.classList.add('pop');
  }

  /* ---------- the games: Starts With (pictures) and Find the Letter (letter tiles) ---------- */
  function gameOpen(kind) {
    halt(); cur = null;
    G = { kind: kind, order: shuffle(A.LETTERS.map(function (L) { return L.letter; })), i: 0, busy: false, wrong: 0 };
    game.setAttribute('data-kind', kind);
    ask.textContent = ASK[kind] + ' ...';
    show(kind);
    roundDraw();
    var g = G;
    sayThen([NAMES[kind]], function () { if (G === g && G.i === 0 && !G.busy && !G.wrong) roundSay(); });
  }
  function target() { return byLetter(G.order[G.i]); }
  function roundSay() { if (G) say([ASK[G.kind], soundLine(target())]); }
  function tapLine(L) { return G.kind === 'starts' ? wordLine(L) : nameLine(L); }
  function roundDraw() {
    var T = target(), others = shuffle(A.LETTERS.filter(function (L) { return L !== T; })).slice(0, 2);
    G.busy = false; G.wrong = 0;
    game.setAttribute('data-round', String(G.i + 1)); game.setAttribute('data-target', T.letter); game.removeAttribute('data-busy');
    Array.prototype.forEach.call(dots.children, function (d, j) { d.className = j < G.i ? 'done' : j === G.i ? 'on' : ''; });
    choices.textContent = '';
    shuffle([T].concat(others)).forEach(function (L) {
      var b = make('button', 'lschoice'); b.type = 'button'; b.setAttribute('data-letter', L.letter);
      if (G.kind === 'starts') { b.innerHTML = A.picSVG(L.pic); b.setAttribute('aria-label', L.word); }
      else { b.appendChild(make('b', 'lslow', L.letter)); b.appendChild(make('small', 'lsup', L.letter.toUpperCase())); b.setAttribute('aria-label', 'The letter ' + L.letter.toUpperCase()); }
      b.addEventListener('click', function () { choose(b, L); });
      choices.appendChild(b);
    });
  }
  function choose(b, L) {
    if (!G || G.busy) return;
    var g = G;
    if (L !== target()) {
      G.wrong++; game.setAttribute('data-wrong', String(G.wrong));
      b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig');
      say([TRY, tapLine(L)]);
      return;
    }
    G.busy = true; game.setAttribute('data-busy', '1');
    b.classList.add('right'); pop();
    sayThen([PRAISE[praiseN++ % PRAISE.length], tapLine(L)], function () {
      later(function () { if (G !== g) return; G.i++; if (G.i >= ROUNDS) gameFinish(); else { roundDraw(); roundSay(); } }, PAUSE);
    });
  }
  function gameFinish() {
    halt();
    var got = !!(HOST.stars && HOST.stars.award(STARS));
    view.setAttribute('data-star', got ? '1' : '0');
    show('finish');
    finStar.hidden = !got;
    finStar.classList.remove('pop'); void finStar.offsetWidth; if (got) finStar.classList.add('pop');
    say([DONE]);
  }

  HOST.register({
    id: 'letter-sounds', title: TITLE, stars: STARS,
    pic: function () { return A.cardSVG(); },
    start: function (v) { build(v); view.removeAttribute('data-star'); menuShow(); },
    stop: function () { halt(); cur = null; G = null; },
    /* Back: one letter goes to the grid; the grid, a game or its finish go to the Letter Sounds menu (true);
       from the menu, back to New Lessons (false) */
    back: function () {
      if (mode === 'letter') { gridShow(); return true; }
      if (mode !== 'menu') { menuShow(); return true; }
      halt(); return false;
    }
  });
})();
