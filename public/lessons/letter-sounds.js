/* New Lessons: Letter Sounds, phase 1 ("Meet the Letter"): a grid of six big letter cards (s, a, t, p, i, n); a tap opens the letter
   on its own: uppercase and lowercase, the key-word picture and a big Hear it again button. Opening it (and Hear it again) says three
   lines: the letter's name, its sound, and its key word ("S" / "The sound of S." / "sun"); a tap on the picture says only the word.
   "The sound of S." is a placeholder until her recording of the pure sound arrives: that exact text is the line's key in the audio
   manifest (see letter-sounds-voice-lines.txt for what to record). Until then the device voice reads the lines.
   Loaded as its own file (never inline), after winter-gear.js: it adds its card to the New Lessons hub with WWLessons.register,
   and keeps its stars with the hub's star helper (WWLessons.stars: ww_p_<id>_stars_letter-sounds, on this device only):
   one star, once per child, the first time all six letters have been opened in one visit.
   It talks to the app only through window.WW (say, stop, prompt, pop). Nothing else is stored and nothing is sent. */
(function () {
  'use strict';
  var A = window.WWLetterArt, HOST = window.WWLessons;
  if (!A || !HOST || !HOST.register) return;

  var STARS = 'letter-sounds', TITLE = 'Letter Sounds';
  var STAR_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50,6 L62,36 L94,38 L69,58 L78,90 L50,72 L22,90 L31,58 L6,38 L38,36 Z" fill="#ffc533" stroke="#2a2118" stroke-width="5" stroke-linejoin="round"/></svg>';
  var EAR_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6,15 H13 L22,7 V33 L13,25 H6 Z" fill="#fff" stroke="#2a2118" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M27,14 Q31,20 27,26 M31,10 Q38,20 31,30" fill="none" stroke="#2a2118" stroke-width="3" stroke-linecap="round"/></svg>';

  /* the three lines for one letter, exactly as their clips' keys in the audio manifest (each its own clip): the name is her
     letter-name clip ("S"); the word uses her clip where she already has one ("sun", "pig", "Nest"), else "Apple." until recorded */
  var WORD_SAID = { sun: 'sun', pig: 'pig', nest: 'Nest' };
  function wordLine(L) { return WORD_SAID[L.pic] || L.word + '.'; }
  function lines(L) { var U = L.letter.toUpperCase(); return [U, 'The sound of ' + U + '.', wordLine(L)]; }
  function byLetter(l) { for (var i = 0; i < A.LETTERS.length; i++) if (A.LETTERS[i].letter === l) return A.LETTERS[i]; return null; }

  var view = null, grid, one, big, pic, word, again, star;
  var cur = null;      /* the letter open on its own, or null on the grid */
  var seen = {};       /* letters opened this visit */

  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function pop() { if (window.WW) window.WW.pop(); }
  function hush() { if (window.WW) window.WW.stop(); }
  function say(ls) { hush(); if (window.WW) window.WW.say(ls); }

  function build(v) {
    view = v;
    if (view.firstChild) return;
    /* the grid: one big card per letter */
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
    one = make('div', 'lsone'); one.id = 'lsOne'; one.hidden = true;
    big = make('p', 'lsbig'); big.id = 'lsBig';
    pic = make('button', 'lspicbtn'); pic.type = 'button'; pic.id = 'lsPic';
    word = make('p', 'lsword'); word.id = 'lsWord';
    again = make('button', 'btn lsagain'); again.type = 'button'; again.id = 'lsAgain';
    again.innerHTML = EAR_SVG; again.appendChild(make('span', '', 'Hear it again'));
    star = make('span', 'lsstar'); star.id = 'lsStar'; star.hidden = true; star.innerHTML = STAR_SVG;
    star.setAttribute('role', 'img'); star.setAttribute('aria-label', 'You earned a star');
    pic.addEventListener('click', function () { if (cur) say([wordLine(byLetter(cur))]); });
    again.addEventListener('click', function () { if (cur) { say(lines(byLetter(cur))); } });
    one.appendChild(star); one.appendChild(big); one.appendChild(pic); one.appendChild(word); one.appendChild(again);
    view.appendChild(grid); view.appendChild(one);
  }

  function gridShow() {
    hush(); cur = null;
    one.hidden = true; grid.hidden = false; star.hidden = true;
    view.setAttribute('data-state', 'grid'); view.removeAttribute('data-letter');
    Array.prototype.forEach.call(grid.children, function (c) { c.classList.toggle('seen', !!seen[c.getAttribute('data-letter')]); });
    if (window.WW) window.WW.prompt(TITLE);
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
    grid.hidden = true; one.hidden = false;
    view.setAttribute('data-state', 'letter'); view.setAttribute('data-letter', l);
    star.hidden = true;
    if (first) starCheck();
    say(lines(L));
  }

  /* one star, once per child: the first time all six have been opened (in one visit) */
  function starCheck() {
    if (!A.LETTERS.every(function (L) { return seen[L.letter]; })) return;
    if (!HOST.stars || HOST.stars.get(STARS).total > 0) return;
    if (!HOST.stars.award(STARS)) return;
    view.setAttribute('data-star', '1');
    star.hidden = false; star.classList.remove('pop'); void star.offsetWidth; star.classList.add('pop');
  }

  HOST.register({
    id: 'letter-sounds', title: TITLE, stars: STARS,
    pic: function () { return A.cardSVG(); },
    start: function (v) { build(v); seen = {}; view.removeAttribute('data-star'); gridShow(); },
    stop: function () { hush(); cur = null; },
    /* Back: a letter goes to the grid (true); from the grid, back to New Lessons (false) */
    back: function () { if (cur) { gridShow(); return true; } hush(); return false; }
  });
})();
