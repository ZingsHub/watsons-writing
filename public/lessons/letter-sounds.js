/* New Lessons: Letter Sounds, all 26 letters. It opens on its own menu of three activities:
   - Meet the Letters: a grid of the letters (in ORDER); a tap opens the letter on its own (uppercase and lowercase, its two pictures,
     Hear it again) and says its name, its sound and its key word ("S" / "The sound of S." / "sun"); X also says "X is at the end of
     fox." because its sound comes at the end of words. Tapping a picture says only that word. Big arrows beside the letter go to the
     next or previous letter in ORDER (after the last, q, comes the first, s), and a strip of all 26 letters along the bottom jumps to any letter; every
     move says the letter's lines again, like opening it from the grid. Back goes to the grid with the last letter's card in view.
   - Starts With: 6 rounds, 6 random letters (never X), three pictures: one of the letter's two words, and two words from other letters
     that never start with the same sound; "Which one starts with" + the sound; tap the picture.
   - Find the Letter: 6 rounds, 6 random letters (X too), three letter tiles (lowercase, uppercase small underneath), none of the other
     two saying the same sound; "Find the letter that says" + the sound.
   In the games a right tap pops, says a praise line (three in turn) and the word or letter, then the next round after a short pause;
   a wrong tap wiggles and says what was tapped, each part its own clip: "Nice try!" / "That's a" (or "That's an", "That's",
   "Those are": ARTICLE) / the word / "Let's try again." in Starts With; "Nice try!" / "That's the letter" / the letter's name /
   "Let's try again." in Find the Letter. No penalty: the round stays until the right one is tapped. Then a finish screen.
   Every line is spoken exactly as its clip's key in the audio manifest (her existing clips where she has the word: "sun", "Hat");
   "The sound of S." is the key for her recording of the pure sound (see letter-sounds-voice-lines.txt).
   A group of lines is her voice only when all of it is recorded.
   Stars, the same as every lesson (WWLessons.stars: ww_p_<id>_stars_letter-sounds, 3 a day at most): one each time an activity is
   finished: Starts With or Find the Letter played to the end, or 6 different letters opened in one visit to Meet the Letters.
   Loaded as its own file (never inline), after winter-gear.js and both art files; it adds its card to the New Lessons hub with
   WWLessons.register. It talks to the app only through window.WW (say, stop, prompt, pop). Nothing else is stored and nothing is sent. */
(function () {
  'use strict';
  var A = window.WWLetterArt, HOST = window.WWLessons;
  if (!A || !HOST || !HOST.register) return;

  /* ---------- THE TEACHING ORDER: the grid shows the letters in this order. Change this one line for the teacher's order. ---------- */
  var ORDER = 's a t p i n m d g o c k e u r h b f l j v w x y z q'.split(' ');

  /* ---------- the two picture words per letter, the key word first ----------
     W(picture, word on screen, line said, first sound): the line said is her clip's exact text where she has already recorded the word
     ("sun", "Hat"), else the word with a full stop until it is recorded. The first sound is the letter whose sound the word starts with
     (it differs only for X: fox, box). Swapped in for her existing clips (second words only): Seesaw, Tire, Mittens, cow, bee. */
  function W(pic, word, said, starts) { return { pic: pic, word: word, said: said || word + '.', starts: starts }; }
  var WORDS = {
    s: [W('sun', 'Sun', 'sun'), W('seesaw', 'Seesaw', 'Seesaw')],
    a: [W('apple', 'Apple'), W('ant', 'Ant')],
    t: [W('tent', 'Tent'), W('tire', 'Tire', 'Tire')],
    p: [W('pig', 'Pig', 'pig'), W('pan', 'Pan')],
    i: [W('igloo', 'Igloo'), W('insect', 'Insect')],
    n: [W('nest', 'Nest', 'Nest'), W('net', 'Net')],
    m: [W('moon', 'Moon'), W('mittens', 'Mittens', 'Mittens')],
    d: [W('dog', 'Dog', 'dog'), W('duck', 'Duck', 'duck')],
    g: [W('goat', 'Goat', 'goat'), W('gift', 'Gift')],
    o: [W('octopus', 'Octopus'), W('otter', 'Otter')],
    c: [W('cat', 'Cat', 'cat'), W('cow', 'Cow', 'cow')],
    k: [W('kite', 'Kite'), W('key', 'Key')],
    e: [W('egg', 'Egg', 'egg'), W('elephant', 'Elephant')],
    u: [W('umbrella', 'Umbrella'), W('up', 'Up')],
    r: [W('rug', 'Rug'), W('ring', 'Ring')],
    h: [W('hat', 'Hat', 'Hat'), W('hen', 'Hen', 'hen')],
    b: [W('ball', 'Ball'), W('bee', 'Bee', 'bee')],
    f: [W('fish', 'Fish', 'fish'), W('fan', 'Fan')],
    l: [W('leaf', 'Leaf'), W('lamp', 'Lamp')],
    j: [W('jam', 'Jam'), W('jet', 'Jet')],
    v: [W('van', 'Van'), W('vase', 'Vase')],
    w: [W('web', 'Web'), W('worm', 'Worm')],
    x: [W('fox', 'Fox', 'fox', 'f'), W('box', 'Box', 'Box.', 'b')],
    y: [W('yarn', 'Yarn', 'Yarn'), W('yoyo', 'Yo-yo')],
    z: [W('zebra', 'Zebra'), W('zipper', 'Zipper')],
    q: [W('queen', 'Queen'), W('quilt', 'Quilt')]
  };
  /* what a wrong tap in Starts With says before the word (one clip each, never the article on its own): "That's a" unless listed */
  var ARTICLE = {
    apple: "That's an", ant: "That's an", igloo: "That's an", insect: "That's an", octopus: "That's an", otter: "That's an",
    egg: "That's an", elephant: "That's an", umbrella: "That's an",
    jam: "That's", yarn: "That's", up: "That's",
    mittens: 'Those are'
  };
  function article(w) { return ARTICLE[w.pic] || "That's a"; }
  /* letters that say the same first sound: c, k and q (as in queen) all start with "k", so they are never in one round together */
  var SAME = { c: 'k', k: 'k', q: 'k' };
  function sound(l) { return SAME[l] || l; }
  /* X's sound comes at the end of words: an extra line in Meet the Letters, and it is left out of Starts With */
  var EXTRA = { x: ['X is at the end of fox.'] };
  var NO_STARTS = { x: true };

  var STARS = 'letter-sounds', TITLE = 'Letter Sounds', ROUNDS = 6, MEET_STAR = 6, PAUSE = 700;
  var NAMES = { meet: 'Meet the Letters', starts: 'Starts With', find: 'Find the Letter' };
  var ASK = { starts: 'Which one starts with', find: 'Find the letter that says' };
  var NICE = 'Nice try!', AGAIN = "Let's try again.", LETTER_IS = "That's the letter";
  var PRAISE = ['Great job!', 'You got it!', 'Good job!'], DONE = 'Hooray! You did it!';
  var STAR_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50,6 L62,36 L94,38 L69,58 L78,90 L50,72 L22,90 L31,58 L6,38 L38,36 Z" fill="#ffc533" stroke="#2a2118" stroke-width="5" stroke-linejoin="round"/></svg>';
  var ARROW_SVG = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M22,10 L44,30 L22,50" fill="none" stroke="#2a2118" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var EAR_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6,15 H13 L22,7 V33 L13,25 H6 Z" fill="#fff" stroke="#2a2118" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M27,14 Q31,20 27,26 M31,10 Q38,20 31,30" fill="none" stroke="#2a2118" stroke-width="3" stroke-linecap="round"/></svg>';

  /* each word knows its letter and first sound */
  ORDER.forEach(function (l) { WORDS[l].forEach(function (w) { w.letter = l; if (!w.starts) w.starts = l; }); });
  function nameLine(l) { return l.toUpperCase(); }
  function soundLine(l) { return 'The sound of ' + l.toUpperCase() + '.'; }
  function lines(l) { return [nameLine(l), soundLine(l), WORDS[l][0].said].concat(EXTRA[l] || []); }
  function picOf(w) { return A.picSVG(w.pic, w.word); }

  var view = null, menu, grid, one, big, pics, again, star, strip, game, dots, ask, hear, choices, fin, finStar, finMsg;
  var mode = 'menu';   /* menu, meet (the grid), letter (one letter), starts, find, finish */
  var cur = null;      /* the letter open on its own */
  var seen = {};       /* letters opened in this visit to Meet the Letters */
  var meetDone = false, gridY = 0;   /* where the grid was scrolled to, kept while a letter is open */
  var G = null;        /* a game: { kind, order: [letters], i, busy, wrong, right: the word or letter that is right this round } */
  var praiseN = 0, run = 0, sayN = 0, timers = [];

  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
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
    /* Meet the Letters: the grid, one big card per letter with its key-word picture */
    grid = make('div', 'lsgrid'); grid.id = 'lsGrid';
    ORDER.forEach(function (l) {
      var c = make('button', 'lscard'); c.type = 'button'; c.setAttribute('data-letter', l);
      c.setAttribute('aria-label', 'The letter ' + l.toUpperCase() + ', ' + WORDS[l][0].word);
      c.appendChild(make('b', 'lsltr', l.toUpperCase() + l));
      var p = make('span', 'lspic'); p.innerHTML = picOf(WORDS[l][0]); c.appendChild(p);
      c.addEventListener('click', function () { letterOpen(l); });
      grid.appendChild(c);
    });
    /* one letter on its own: Previous, the letter big, Next; its two pictures (tap: that word); Hear it again; and the strip of
       all 26 letters (tap: that letter). Previous and Next go round: after the last letter comes the first */
    one = make('div', 'lsone'); one.id = 'lsOne';
    var nav = make('div', 'lsnav');
    big = make('p', 'lsbig'); big.id = 'lsBig';
    [['lsPrev', 'Previous letter', -1], ['lsNext', 'Next letter', 1]].forEach(function (a) {
      var b = make('button', 'lsarrow'); b.type = 'button'; b.id = a[0]; b.setAttribute('aria-label', a[1]); b.innerHTML = ARROW_SVG;
      b.addEventListener('click', function () { if (cur) letterOpen(ORDER[(ORDER.indexOf(cur) + a[2] + ORDER.length) % ORDER.length]); });
      nav.appendChild(b);
    });
    nav.insertBefore(big, nav.lastChild);
    strip = make('div', 'lsstrip'); strip.id = 'lsStrip';
    ORDER.forEach(function (l) {
      var t = make('button', 'lstile', l); t.type = 'button'; t.setAttribute('data-letter', l); t.setAttribute('aria-label', 'The letter ' + l.toUpperCase());
      t.addEventListener('click', function () { letterOpen(l); });
      strip.appendChild(t);
    });
    pics = make('div', 'lspics'); pics.id = 'lsPics';
    [0, 1].forEach(function (n) {
      var fig = make('div', 'lsfig');
      var b = make('button', 'lspicbtn'); b.type = 'button'; b.id = 'lsPic' + (n + 1);
      b.addEventListener('click', function () { if (cur) say([WORDS[cur][n].said]); });
      fig.appendChild(b); fig.appendChild(make('p', 'lsword'));
      pics.appendChild(fig);
    });
    again = make('button', 'btn lsagain'); again.type = 'button'; again.id = 'lsAgain';
    again.innerHTML = EAR_SVG; again.appendChild(make('span', '', 'Hear it again'));
    star = make('span', 'lsstar'); star.id = 'lsStar'; star.hidden = true; star.innerHTML = STAR_SVG;
    star.setAttribute('role', 'img'); star.setAttribute('aria-label', 'You earned a star');
    again.addEventListener('click', function () { if (cur) say(lines(cur)); });
    one.appendChild(star); one.appendChild(nav); one.appendChild(pics); one.appendChild(again); one.appendChild(strip);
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
  function meetOpen() { halt(); seen = {}; meetDone = false; gridY = 0; gridShow(); say([NAMES.meet]); }
  function gridShow() {
    var last = cur;
    hush(); cur = null; star.hidden = true;
    view.removeAttribute('data-letter');
    Array.prototype.forEach.call(grid.children, function (c) { c.classList.toggle('seen', !!seen[c.getAttribute('data-letter')]); });
    show('meet');
    grid.scrollTop = gridY;
    /* back from a letter: its card in view (the letter he was last on, which Next, Previous or the strip may have changed) */
    var card = last && grid.querySelector('.lscard[data-letter="' + last + '"]');
    if (!card) return;
    var g = grid.getBoundingClientRect(), r = card.getBoundingClientRect();
    if (r.top < g.top || r.bottom > g.bottom) grid.scrollTop += r.top - g.top - (g.height - r.height) / 2;
  }
  function letterOpen(l) {
    if (!WORDS[l]) return;
    var first = !seen[l];
    if (mode === 'meet') gridY = grid.scrollTop;
    seen[l] = true; cur = l;
    if (first) pop();
    big.textContent = '';
    big.appendChild(make('span', 'lsup', l.toUpperCase())); big.appendChild(make('span', 'lslow', l));
    big.setAttribute('aria-label', 'Big ' + l.toUpperCase() + ', little ' + l);
    Array.prototype.forEach.call(pics.children, function (fig, n) {
      var w = WORDS[l][n], b = fig.firstChild;
      b.innerHTML = picOf(w); b.setAttribute('aria-label', w.word); b.setAttribute('data-word', w.pic);
      fig.lastChild.textContent = w.word;
    });
    view.setAttribute('data-letter', l);
    star.hidden = true;
    show('letter');
    stripMark(l);
    if (first) meetCheck();
    say(lines(l));
  }
  /* the strip: the letter open is marked and scrolled into the middle of the strip (sideways only; the page never moves) */
  function stripMark(l) {
    var t = null;
    Array.prototype.forEach.call(strip.children, function (c) {
      var on = c.getAttribute('data-letter') === l;
      c.classList.toggle('on', on); if (on) { c.setAttribute('aria-current', 'true'); t = c; } else c.removeAttribute('aria-current');
    });
    if (!t) return;
    var s = strip.getBoundingClientRect(), r = t.getBoundingClientRect();
    strip.scrollLeft += r.left - s.left - (s.width - r.width) / 2;
  }
  /* 6 different letters opened in this visit: a star (the shared rule: 3 a day at most) */
  function meetCheck() {
    if (meetDone || Object.keys(seen).length < MEET_STAR) return;
    meetDone = true;
    if (!(HOST.stars && HOST.stars.award(STARS))) return;
    star.hidden = false; star.classList.remove('pop'); void star.offsetWidth; star.classList.add('pop');
  }

  /* ---------- the games: Starts With (pictures) and Find the Letter (letter tiles) ---------- */
  function gameOpen(kind) {
    halt(); cur = null;
    var pool = ORDER.filter(function (l) { return kind !== 'starts' || !NO_STARTS[l]; });
    G = { kind: kind, order: shuffle(pool).slice(0, ROUNDS), i: 0, busy: false, wrong: 0, right: null };
    game.setAttribute('data-kind', kind);
    ask.textContent = ASK[kind] + ' ...';
    show(kind);
    roundDraw();
    var g = G;
    sayThen([NAMES[kind]], function () { if (G === g && G.i === 0 && !G.busy && !G.wrong) roundSay(); });
  }
  function target() { return G.order[G.i]; }
  function roundSay() { if (G) say([ASK[G.kind], soundLine(target())]); }
  /* the three choices: the right one and two others from different letters, none starting with (or saying) the target's sound */
  function roundChoices(t) {
    var others = shuffle(ORDER.filter(function (l) { return l !== t; })), out = [], used = {};
    if (G.kind === 'starts') {
      out.push(pick(WORDS[t]));
      others.forEach(function (l) {
        if (out.length >= 3 || used[l]) return;
        var ok = WORDS[l].filter(function (w) { return sound(w.starts) !== sound(t); });
        if (ok.length) { out.push(pick(ok)); used[l] = true; }
      });
      return out.map(function (w) { return { letter: w.letter, starts: w.starts, word: w }; });
    }
    out.push(t);
    others.forEach(function (l) { if (out.length < 3 && sound(l) !== sound(t)) out.push(l); });
    return out.map(function (l) { return { letter: l, starts: l, word: null }; });
  }
  function roundDraw() {
    var t = target(), list = roundChoices(t);
    G.busy = false; G.wrong = 0; G.right = list[0];
    game.setAttribute('data-round', String(G.i + 1)); game.setAttribute('data-target', t); game.removeAttribute('data-busy'); game.removeAttribute('data-wrong');
    Array.prototype.forEach.call(dots.children, function (d, j) { d.className = j < G.i ? 'done' : j === G.i ? 'on' : ''; });
    choices.textContent = '';
    shuffle(list).forEach(function (c) {
      var b = make('button', 'lschoice'); b.type = 'button'; b.setAttribute('data-letter', c.letter); b.setAttribute('data-starts', c.starts);
      if (c.word) { b.innerHTML = picOf(c.word); b.setAttribute('aria-label', c.word.word); b.setAttribute('data-word', c.word.pic); }
      else { b.appendChild(make('b', 'lslow', c.letter)); b.appendChild(make('small', 'lsup', c.letter.toUpperCase())); b.setAttribute('aria-label', 'The letter ' + c.letter.toUpperCase()); }
      if (c === G.right) b.setAttribute('data-right', '1');
      b.addEventListener('click', function () { choose(b, c); });
      choices.appendChild(b);
    });
  }
  function tapLine(c) { return c.word ? c.word.said : nameLine(c.letter); }
  /* a wrong tap: "Nice try!", what he tapped ("That's a" + the word, or "That's the letter" + its name), "Let's try again." */
  function wrongLines(c) { return [NICE, c.word ? article(c.word) : LETTER_IS, tapLine(c), AGAIN]; }
  function choose(b, c) {
    if (!G || G.busy) return;
    var g = G;
    if (c !== G.right) {
      G.wrong++; game.setAttribute('data-wrong', String(G.wrong));
      b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig');
      say(wrongLines(c));
      return;
    }
    G.busy = true; game.setAttribute('data-busy', '1');
    b.classList.add('right'); pop();
    sayThen([PRAISE[praiseN++ % PRAISE.length], tapLine(c)], function () {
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
