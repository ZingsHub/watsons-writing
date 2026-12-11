// New Lessons: Letter Sounds, all 26 letters: the card on the hub and the lesson's own menu; Meet the Letters (the 26 letter cards in
// the teaching order, the letter view with its two pictures and what it says, X's extra line; Next, Previous and the letter strip); the two games, Starts With (never X)
// and Find the Letter (6 rounds, right and wrong taps ("Nice try!", what was tapped, "Let's try again."), distractors never with the target's sound, the finish); Back; the stars (the
// shared rule: one per finished activity, 3 a day; Meet the Letters after 6 different letters) and Reset progress; nothing sent anywhere.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON } = require('./helpers');

const STAR_KEY = 'ww_p_p1_stars_letter-sounds';
const ORDER = 's a t p i n m d g o c k e u r h b f l j v w x y z q';
const LETTERS = ORDER.split(' ');
// each letter's two words, the key word first: [picture, word on screen, line said (her clip's exact text, or "Word." until recorded), first sound]
const WORDS = {
  s: [['sun', 'Sun', 'sun'], ['seesaw', 'Seesaw', 'Seesaw']], a: [['apple', 'Apple', 'Apple.'], ['ant', 'Ant', 'Ant.']],
  t: [['tent', 'Tent', 'Tent.'], ['tire', 'Tire', 'Tire']], p: [['pig', 'Pig', 'pig'], ['pan', 'Pan', 'Pan.']],
  i: [['igloo', 'Igloo', 'Igloo.'], ['insect', 'Insect', 'Insect.']], n: [['nest', 'Nest', 'Nest'], ['net', 'Net', 'Net.']],
  m: [['moon', 'Moon', 'Moon.'], ['mittens', 'Mittens', 'Mittens']], d: [['dog', 'Dog', 'dog'], ['duck', 'Duck', 'duck']],
  g: [['goat', 'Goat', 'goat'], ['gift', 'Gift', 'Gift.']], o: [['octopus', 'Octopus', 'Octopus.'], ['otter', 'Otter', 'Otter.']],
  c: [['cat', 'Cat', 'cat'], ['cow', 'Cow', 'cow']], k: [['kite', 'Kite', 'Kite.'], ['key', 'Key', 'Key.']],
  e: [['egg', 'Egg', 'egg'], ['elephant', 'Elephant', 'Elephant.']], u: [['umbrella', 'Umbrella', 'Umbrella.'], ['up', 'Up', 'Up.']],
  r: [['rug', 'Rug', 'Rug.'], ['ring', 'Ring', 'Ring.']], h: [['hat', 'Hat', 'Hat'], ['hen', 'Hen', 'hen']],
  b: [['ball', 'Ball', 'Ball.'], ['bee', 'Bee', 'bee']], f: [['fish', 'Fish', 'fish'], ['fan', 'Fan', 'Fan.']],
  l: [['leaf', 'Leaf', 'Leaf.'], ['lamp', 'Lamp', 'Lamp.']], j: [['jam', 'Jam', 'Jam.'], ['jet', 'Jet', 'Jet.']],
  v: [['van', 'Van', 'Van.'], ['vase', 'Vase', 'Vase.']], w: [['web', 'Web', 'Web.'], ['worm', 'Worm', 'Worm.']],
  x: [['fox', 'Fox', 'fox', 'f'], ['box', 'Box', 'Box.', 'b']], y: [['yarn', 'Yarn', 'Yarn'], ['yoyo', 'Yo-yo', 'Yo-yo.']],
  z: [['zebra', 'Zebra', 'Zebra.'], ['zipper', 'Zipper', 'Zipper.']], q: [['queen', 'Queen', 'Queen.'], ['quilt', 'Quilt', 'Quilt.']],
};
const SAID_OF = {};
for (const l of LETTERS) for (const w of WORDS[l]) SAID_OF[w[0]] = w[2];
const X_LINE = 'X is at the end of fox.';
// c, k and q (as in queen) all start with the "k" sound
const SOUND_OF = (l) => ({ c: 'k', k: 'k', q: 'k' }[l] || l);
const SOUND = (l) => 'The sound of ' + l.toUpperCase() + '.';
const LINES = (l) => [l.toUpperCase(), SOUND(l), WORDS[l][0][2]].concat(l === 'x' ? [X_LINE] : []);
const NAMES = { meet: 'Meet the Letters', starts: 'Starts With', find: 'Find the Letter' };
const ASK = { starts: 'Which one starts with', find: 'Find the letter that says' };
const PRAISE = ['Great job!', 'You got it!', 'Good job!'];
const OLD_TRY = "Nice try! Let's try again.";   // other lessons still use it; Letter Sounds no longer says it
const NICE = 'Nice try!', AGAIN = "Let's try again.", LETTER_IS = "That's the letter";
// the article said before each word on a wrong tap in Starts With ("That's a" for every word not listed)
const AN = ['apple', 'ant', 'igloo', 'insect', 'octopus', 'otter', 'egg', 'elephant', 'umbrella'], BARE = ['jam', 'yarn', 'up'], THOSE = ['mittens'];
const ARTICLE = (pic) => AN.includes(pic) ? "That's an" : BARE.includes(pic) ? "That's" : THOSE.includes(pic) ? 'Those are' : "That's a";
// what a wrong tap says: a word picture (Starts With) or a letter tile (Find the Letter)
const WRONG_WORD = (pic) => [NICE, ARTICLE(pic), SAID_OF[pic], AGAIN];
const WRONG_LETTER = (l) => [NICE, LETTER_IS, l.toUpperCase(), AGAIN];
const DONE = 'Hooray! You did it!';
// what a tap on a choice says after the praise or the try-again line: that picture's word (Starts With) or the letter's name (Find the Letter)
async function tapped(kind, choice) { return kind === 'starts' ? SAID_OF[await choice.getAttribute('data-word')] : (await choice.getAttribute('data-letter')).toUpperCase(); }

// record every call the lessons make to window.WW.say and window.WW.pop (the bridge is frozen, so wrap it as it is made)
async function spy(page) {
  await page.addInitScript(() => {
    window.__said = []; window.__pops = 0; window.__stops = 0;
    const freeze = Object.freeze;
    Object.freeze = function (o) {
      if (o && typeof o.say === 'function' && typeof o.prompt === 'function' && typeof o.pop === 'function') {
        const say = o.say, pop = o.pop;
        o.say = function (lines, done) { window.__said.push(Array.from(lines)); return say.call(this, lines, done); };
        o.pop = function () { window.__pops++; return pop.call(this); };
        const stop = o.stop;
        if (typeof stop === 'function') o.stop = function () { window.__stops++; return stop.call(this); };
      }
      return freeze(o);
    };
  });
}
const said = (page) => page.evaluate(() => window.__said);
const lastSaid = (page) => page.evaluate(() => window.__said[window.__said.length - 1] || null);
const pops = (page) => page.evaluate(() => window.__pops);
const stops = (page) => page.evaluate(() => window.__stops);
const stars = async (page) => JSON.parse((await page.evaluate((k) => localStorage.getItem(k), STAR_KEY)) || 'null');
const view = (page) => page.locator('[data-lesson-view="letter-sounds"]');
const game = (page) => page.locator('#lsGame');

async function setup(page, saved) {
  await spy(page);
  await openWith(page, saved || WATSON);
  await tapStart(page);
  await page.locator('#mute').click();
  await expect(page.locator('#mute')).toHaveText('Sound: off');
  await page.locator('#wMenu [data-m="lessons"]').click();
  await expect(page.locator('#lHub')).toBeVisible();
}
async function toMenu(page) {
  await page.locator('#lHub [data-lesson="letter-sounds"]').click();
  await expect(page.locator('#lsMenu')).toBeVisible();
  await expect(page.locator('#prompt')).toHaveText('Letter Sounds');
}
async function toLetters(page) {
  await page.locator('#lsMenu [data-activity="meet"]').click();
  await expect(page.locator('#lsGrid')).toBeVisible();
}
const card = (page, l) => page.locator('#lsGrid [data-letter="' + l + '"]');
async function openLetter(page, l) {
  await card(page, l).click();
  await expect(page.locator('#lsOne')).toBeVisible();
  await expect(view(page)).toHaveAttribute('data-letter', l);
}
async function back(page) { await page.locator('#topBack').click(); }
// open these letters, going back to the grid after each
async function meetSome(page, ls) { for (const l of ls) { await openLetter(page, l); await back(page); await expect(page.locator('#lsGrid')).toBeVisible(); } }

// play a game to the end from the Letter Sounds menu, checking every round. wrong: also tap one wrong choice first in each round.
// Returns the targets in order and the praise lines heard.
async function playGame(page, kind, wrong) {
  await page.locator('#lsMenu [data-activity="' + kind + '"]').click();
  await expect(game(page)).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-kind', kind);
  const targets = [], praise = [];
  for (let n = 1; n <= 6; n++) {
    await expect(game(page)).toHaveAttribute('data-round', String(n), { timeout: 10000 });
    await expect(game(page)).not.toHaveAttribute('data-busy', '1');
    const t = await game(page).getAttribute('data-target');
    targets.push(t);
    const ch = page.locator('#lsChoices .lschoice');
    await expect(ch).toHaveCount(3);
    const info = await ch.evaluateAll((bs) => bs.map((b) => ({ letter: b.dataset.letter, starts: b.dataset.starts, word: b.dataset.word || null, right: b.dataset.right === '1' })));
    const right = info.filter((c) => c.right), others = info.filter((c) => !c.right);
    expect(right.length).toBe(1);
    expect(right[0].letter).toBe(t);
    // the other two: from two different letters, never starting with (or saying) the target's sound
    expect(new Set(info.map((c) => c.letter)).size).toBe(3);
    for (const o of others) expect(SOUND_OF(o.starts)).not.toBe(SOUND_OF(t));
    if (kind === 'starts') {
      expect(WORDS[t].map((w) => w[0])).toContain(right[0].word);
      for (const o of others) expect(WORDS[o.letter].find((w) => w[0] === o.word)).toBeTruthy();
    }
    // the question: the activity's name first (round 1 only), then the question and the sound
    await expect.poll(() => lastSaid(page)).toEqual([ASK[kind], SOUND(t)]);
    if (n === 1) expect((await said(page)).slice(-2)[0]).toEqual([NAMES[kind]]);
    if (wrong) {
      const w = ch.and(page.locator(':not([data-right])')).first();
      const group = kind === 'starts' ? WRONG_WORD(await w.getAttribute('data-word')) : WRONG_LETTER(await w.getAttribute('data-letter'));
      await w.click();
      await expect.poll(() => lastSaid(page)).toEqual(group);
      await expect(w).toHaveClass(/wig/);
      await expect(game(page)).toHaveAttribute('data-round', String(n));
      await expect(game(page)).toHaveAttribute('data-wrong', '1');
    }
    const r = page.locator('#lsChoices [data-right="1"]'), rline = await tapped(kind, r);
    const p = await pops(page);
    await r.click();
    await expect.poll(async () => (await lastSaid(page))[1]).toBe(rline);
    const s = await lastSaid(page);
    expect(PRAISE).toContain(s[0]);
    praise.push(s[0]);
    expect(await pops(page)).toBe(p + 1);
  }
  await expect(page.locator('#lsFin')).toBeVisible({ timeout: 10000 });
  await expect(game(page)).toBeHidden();
  await expect.poll(() => lastSaid(page)).toEqual([DONE]);
  await expect(page.locator('#lsFinMsg')).toHaveText(DONE);
  return { targets, praise };
}

// ---------- the card and the menu ----------
test('Letter Sounds: its card is on the New Lessons page and opens its menu of three activities', async ({ page }) => {
  await setup(page);
  const c = page.locator('#lHub [data-lesson="letter-sounds"]');
  await expect(c).toContainText('Letter Sounds');
  await expect(c.locator('svg')).toBeVisible();
  await expect(c.locator('.lstars')).toBeVisible();
  await toMenu(page);
  const cards = page.locator('#lsMenu .lcard');
  await expect(cards).toHaveCount(3);
  expect(await cards.evaluateAll((cs) => cs.map((x) => [x.getAttribute('data-activity'), x.querySelector(':scope > b').textContent.trim()])))
    .toEqual([['meet', 'Meet the Letters'], ['starts', 'Starts With'], ['find', 'Find the Letter']]);
  for (let i = 0; i < 3; i++) {
    await expect(cards.nth(i).locator('svg')).toBeVisible();
    expect((await cards.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(120);
  }
  await expect(page.locator('#lsGrid')).toBeHidden();
  await expect(game(page)).toBeHidden();
  await toLetters(page);
  expect(await lastSaid(page)).toEqual([NAMES.meet]);
});

// ---------- Meet the Letters ----------
test('the teaching order is one line at the top of letter-sounds.js', async ({ request }) => {
  const src = await (await request.get('/lessons/letter-sounds.js')).text();
  const m = src.match(/^\s*var ORDER = '([a-z ]+)'\.split\(' '\);/m);
  expect(m && m[1]).toBe(ORDER);
  expect(new Set(LETTERS).size).toBe(26);
});

for (const vp of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
  test('26 big letter cards in the teaching order, each with its key-word picture; the grid scrolls, at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await page.setViewportSize(vp);
    await setup(page);
    await toMenu(page);
    await toLetters(page);
    const cards = page.locator('#lsGrid .lscard');
    await expect(cards).toHaveCount(26);
    expect((await cards.evaluateAll((cs) => cs.map((c) => c.getAttribute('data-letter')))).join(' ')).toBe(ORDER);
    for (const l of LETTERS) {
      const c = card(page, l);
      await expect(c.locator('.lsltr')).toHaveText(l.toUpperCase() + l);
      await expect(c.locator('svg')).toHaveAttribute('aria-label', WORDS[l][0][1]);
    }
    for (const l of [LETTERS[0], LETTERS[25]]) {
      await card(page, l).scrollIntoViewIfNeeded();
      const b = await card(page, l).boundingBox();
      expect(b.width).toBeGreaterThanOrEqual(120);
      expect(b.height).toBeGreaterThanOrEqual(120);
    }
    const g = await page.locator('#lsGrid').evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth }));
    expect(g.sh).toBeGreaterThan(g.ch);
    expect(g.sw).toBeLessThanOrEqual(g.cw);
    // back from a letter keeps the grid where it was
    await card(page, 'q').click();
    await back(page);
    await expect(card(page, 'q')).toBeInViewport();
  });
}

test('every letter opens big with its two pictures and says its name, sound and key word; each picture says its own word; X also says where its sound is', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await toLetters(page);
  for (const l of LETTERS) {
    await card(page, l).scrollIntoViewIfNeeded();
    await openLetter(page, l);
    await expect(page.locator('#lsBig')).toHaveText(l.toUpperCase() + l);
    expect(await lastSaid(page)).toEqual(LINES(l));
    for (const n of [1, 2]) {
      const w = WORDS[l][n - 1];
      await expect(page.locator('#lsPic' + n)).toHaveAttribute('data-word', w[0]);
      await expect(page.locator('#lsPic' + n + ' svg')).toHaveAttribute('aria-label', w[1]);
      await expect(page.locator('#lsPics .lsfig').nth(n - 1).locator('.lsword')).toHaveText(w[1]);
      const k = (await said(page)).length;
      await page.locator('#lsPic' + n).click();
      await expect.poll(async () => (await said(page)).length).toBe(k + 1);
      expect(await lastSaid(page)).toEqual([w[2]]);
    }
    const k = (await said(page)).length;
    await page.locator('#lsAgain').click();
    await expect.poll(async () => (await said(page)).length).toBe(k + 1);
    expect(await lastSaid(page)).toEqual(LINES(l));
    await back(page);
    await expect(page.locator('#lsGrid')).toBeVisible();
  }
  expect(LINES('x')).toEqual(['X', SOUND('x'), 'fox', X_LINE]);
  await expect(page.locator('#lsGrid .lscard.seen')).toHaveCount(26);
});

// ---------- moving between letters: Next, Previous and the letter strip ----------
const strip = (page) => page.locator('#lsStrip .lstile');
// every move: the voice is stopped first, then the letter's lines are said once, exactly as from the grid; the strip marks it
async function moved(page, l, n, s) {
  await expect(view(page)).toHaveAttribute('data-letter', l);
  await expect(page.locator('#lsBig')).toHaveText(l.toUpperCase() + l);
  await expect.poll(async () => (await said(page)).length).toBe(n + 1);
  expect(await lastSaid(page)).toEqual(LINES(l));
  expect(await stops(page)).toBeGreaterThan(s);
  await expect(page.locator('#lsStrip .lstile.on')).toHaveCount(1);
  await expect(page.locator('#lsStrip .lstile.on')).toHaveAttribute('data-letter', l);
  await expect(page.locator('#lsStrip .lstile.on')).toHaveAttribute('aria-current', 'true');
  // the marked tile is scrolled into view inside the strip
  const inView = await page.evaluate(() => { const s = document.querySelector('#lsStrip').getBoundingClientRect(), t = document.querySelector('#lsStrip .on').getBoundingClientRect(); return t.left >= s.left - 1 && t.right <= s.right + 1; });
  expect(inView).toBe(true);
}
async function step(page, id, l) {
  const n = (await said(page)).length, s = await stops(page);
  await page.locator(id).click();
  await moved(page, l, n, s);
}

test('Next and Previous go through the letters in ORDER and wrap round at both ends; each move stops the voice and says the letter again', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await toLetters(page);
  await openLetter(page, 's');
  await expect(page.locator('#lsPrev')).toHaveAttribute('aria-label', 'Previous letter');
  await expect(page.locator('#lsNext')).toHaveAttribute('aria-label', 'Next letter');
  // big enough for small fingers
  for (const id of ['#lsPrev', '#lsNext']) {
    const b = await page.locator(id).boundingBox();
    expect(Math.max(b.width, b.height)).toBeGreaterThanOrEqual(90);
  }
  // Next all the way round: s a t ... q, then back to s
  for (let i = 1; i <= LETTERS.length; i++) await step(page, '#lsNext', LETTERS[i % LETTERS.length]);
  // Previous from the first wraps to the last, then on backwards
  await step(page, '#lsPrev', 'q');
  await step(page, '#lsPrev', 'z');
  await step(page, '#lsNext', 'q');
  await step(page, '#lsNext', 's');
  await step(page, '#lsPrev', 'q');
  // the rest of the letter view is unchanged: Hear it again and the pictures
  let n = (await said(page)).length;
  await page.locator('#lsAgain').click();
  await expect.poll(async () => (await said(page)).length).toBe(n + 1);
  expect(await lastSaid(page)).toEqual(LINES('q'));
  await page.locator('#lsPic2').click();
  await expect.poll(async () => (await said(page)).length).toBe(n + 2);
  expect(await lastSaid(page)).toEqual([WORDS.q[1][2]]);
});

test('the letter strip: all 26 in ORDER, lowercase; a tap jumps to that letter, marks it and says its lines; Back goes to the grid with that letter in view', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await toLetters(page);
  await openLetter(page, 's');
  await expect(strip(page)).toHaveCount(26);
  expect(await strip(page).evaluateAll((ts) => ts.map((t) => t.textContent))).toEqual(LETTERS);
  expect(await strip(page).evaluateAll((ts) => ts.map((t) => t.dataset.letter))).toEqual(LETTERS);
  const b = await strip(page).first().boundingBox();
  expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(56);
  // one row that scrolls sideways; the page itself does not scroll up and down
  const row = await page.evaluate(() => { const s = document.querySelector('#lsStrip'), ts = [...s.children].map((t) => t.getBoundingClientRect().top); return { one: Math.max(...ts) - Math.min(...ts) < 2, scrolls: s.scrollWidth > s.clientWidth, page: document.scrollingElement.scrollHeight - innerHeight }; });
  expect(row.one).toBe(true);
  expect(row.page).toBeLessThanOrEqual(0);
  await expect(page.locator('#lsStrip .lstile.on')).toHaveAttribute('data-letter', 's');
  for (const l of ['q', 'm', 'x', 'a', 'q']) {
    const n = (await said(page)).length, s = await stops(page);
    await page.locator('#lsStrip [data-letter="' + l + '"]').click();
    await moved(page, l, n, s);
  }
  // Back: the grid, scrolled so the card of the letter he was last on (q, the last card) is in view
  await back(page);
  await expect(page.locator('#lsGrid')).toBeVisible();
  const inView = await page.evaluate(() => { const g = document.querySelector('#lsGrid').getBoundingClientRect(), c = document.querySelector('#lsGrid [data-letter="q"]').getBoundingClientRect(); return c.top >= g.top - 1 && c.bottom <= g.bottom + 1; });
  expect(inView).toBe(true);
  await expect(card(page, 'q')).toHaveClass(/seen/);
  await expect(card(page, 'm')).toHaveClass(/seen/);
});

test('letters reached by Next, Previous or the strip pop the first time and count toward the 6-letter star', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await toLetters(page);
  const p0 = await pops(page);
  await openLetter(page, 's');                                   // 1
  await step(page, '#lsNext', 'a');                              // 2
  await step(page, '#lsPrev', 's');                              // s again: no pop, no new letter
  await step(page, '#lsPrev', 'q');                              // 3 (wrapped)
  const n = (await said(page)).length, s = await stops(page);
  await page.locator('#lsStrip [data-letter="m"]').click();      // 4
  await moved(page, 'm', n, s);
  await step(page, '#lsNext', 'd');                              // 5
  expect(await pops(page)).toBe(p0 + 5);
  expect(await stars(page)).toBe(null);
  await expect(page.locator('#lsStar')).toBeHidden();
  await step(page, '#lsNext', 'g');                              // 6: the star
  await expect(page.locator('#lsStar')).toBeVisible();
  expect(await pops(page)).toBe(p0 + 6);
  expect((await stars(page)).total).toBe(1);
  // more letters the same visit: no more stars
  await step(page, '#lsNext', 'o');
  await step(page, '#lsNext', 'c');
  expect((await stars(page)).total).toBe(1);
});

test('a wrong tap says "Nice try!", what was tapped and "Let\'s try again.": That\'s a / That\'s an / That\'s (jam) / Those are (mittens) / That\'s the letter', async ({ page }) => {
  // the same random choices every run (a seeded sequence), so the words needed come up quickly; the check itself does not depend on it
  await page.addInitScript(() => { let a = 4242; Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await setup(page);
  await toMenu(page);
  const want = { "That's a": null, "That's an": null, jam: null, mittens: null };
  for (let tries = 0; tries < 400 && Object.values(want).includes(null); tries++) {
    await page.locator('#lsMenu [data-activity="starts"]').click();
    await expect(game(page)).toHaveAttribute('data-round', '1');
    for (const w of await page.locator('#lsChoices .lschoice:not([data-right])').all()) {
      const pic = await w.getAttribute('data-word'), key = (pic === 'jam' || pic === 'mittens') ? pic : ARTICLE(pic);
      if (!(key in want) || want[key]) continue;
      await w.click();
      await expect.poll(() => lastSaid(page)).toEqual(WRONG_WORD(pic));
      await expect(w).toHaveClass(/wig/);
      await expect(game(page)).toHaveAttribute('data-round', '1');   // the round stays
      want[key] = pic;
    }
    await back(page);
    await expect(page.locator('#lsMenu')).toBeVisible();
  }
  expect(want["That's a"]).toBeTruthy();
  expect(AN).toContain(want["That's an"]);
  expect(WRONG_WORD('jam')).toEqual([NICE, "That's", 'Jam.', AGAIN]);
  expect(WRONG_WORD('mittens')).toEqual([NICE, 'Those are', 'Mittens', AGAIN]);
  expect(want.jam).toBe('jam');
  expect(want.mittens).toBe('mittens');
  // Find the Letter: "That's the letter" + the letter's name
  await page.locator('#lsMenu [data-activity="find"]').click();
  await expect(game(page)).toHaveAttribute('data-round', '1');
  const w = page.locator('#lsChoices .lschoice:not([data-right])').first(), l = await w.getAttribute('data-letter');
  await w.click();
  await expect.poll(() => lastSaid(page)).toEqual([NICE, LETTER_IS, l.toUpperCase(), AGAIN]);
  await expect(game(page)).toHaveAttribute('data-round', '1');
  // the old single try-again line is never said in Letter Sounds
  expect((await said(page)).flat()).not.toContain(OLD_TRY);
});

test('every line Letter Sounds says has her clip in the audio manifest (exact text), every wrong-tap group too; C and K share one clip', async ({ request }) => {
  const m = await (await request.get('/audio/manifest.json')).json();
  const clip = /^\/audio\/\d+\.mp3$/;
  const lines = [];
  for (const l of LETTERS) lines.push(l.toUpperCase(), SOUND(l), ...WORDS[l].map((w) => w[2]));
  lines.push(X_LINE, ...Object.values(NAMES), ...Object.values(ASK), ...PRAISE, DONE);
  // every wrong-tap group: all 52 words and all 26 letters, each line of it
  for (const l of LETTERS) { lines.push(...WRONG_LETTER(l)); for (const w of WORDS[l]) lines.push(...WRONG_WORD(w[0])); }
  expect(lines).not.toContain(OLD_TRY);
  expect(m[OLD_TRY]).toMatch(clip);   // kept for the other lessons
  const missing = lines.filter((line) => !clip.test(m[line] || ''));
  expect(missing).toEqual([]);
  expect(m[SOUND('c')]).toMatch(clip);
  expect(m[SOUND('k')]).toBe(m[SOUND('c')]);
});

// ---------- the games ----------
test('Starts With: 6 rounds, 6 different letters, never X; the right picture is one of its two words; the others never start with its sound; wrong and right taps; the finish', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  const seen = new Set();
  for (let play = 0; play < 3; play++) {
    const { targets, praise } = await playGame(page, 'starts', play === 0);
    expect(new Set(targets).size).toBe(6);
    expect(targets).not.toContain('x');
    targets.forEach((t) => seen.add(t));
    if (play === 0) {
      for (let i = 3; i < praise.length; i++) expect(praise[i]).toBe(praise[i - 3]);
      expect(new Set(praise.slice(0, 3)).size).toBe(3);
    }
    await page.locator('#lsToMenu').click();
  }
  // the letters come from the whole set, not only the first six
  expect([...seen].some((l) => !'satpin'.includes(l))).toBe(true);
});

test('Starts With: the choices are big pictures, and Hear it again asks again', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await page.locator('#lsMenu [data-activity="starts"]').click();
  await expect(game(page)).toHaveAttribute('data-round', '1');
  const ch = page.locator('#lsChoices .lschoice');
  for (let i = 0; i < 3; i++) {
    await expect(ch.nth(i).locator('svg')).toBeVisible();
    const b = await ch.nth(i).boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(120);
    expect(b.height).toBeGreaterThanOrEqual(120);
  }
  const t = await game(page).getAttribute('data-target');
  await expect.poll(() => lastSaid(page)).toEqual([ASK.starts, SOUND(t)]);
  const n = (await said(page)).length;
  await page.locator('#lsHear').click();
  await expect.poll(async () => (await said(page)).length).toBe(n + 1);
  expect(await lastSaid(page)).toEqual([ASK.starts, SOUND(t)]);
  expect((await page.locator('#lsHear').boundingBox()).height).toBeGreaterThanOrEqual(64);
});

test('Find the Letter: 6 rounds of 6 different letters (X may come up); tiles lowercase with the uppercase small underneath; never two letters with the same sound; the finish', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await page.locator('#lsMenu [data-activity="find"]').click();
  await expect(game(page)).toHaveAttribute('data-round', '1');
  const tiles = page.locator('#lsChoices .lschoice');
  for (let i = 0; i < 3; i++) {
    const l = await tiles.nth(i).getAttribute('data-letter');
    await expect(tiles.nth(i).locator('.lslow')).toHaveText(l);
    await expect(tiles.nth(i).locator('.lsup')).toHaveText(l.toUpperCase());
    const big = await tiles.nth(i).locator('.lslow').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    const small = await tiles.nth(i).locator('.lsup').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(big).toBeGreaterThan(small * 2);
  }
  await back(page);
  await expect(page.locator('#lsMenu')).toBeVisible();
  for (let play = 0; play < 2; play++) {
    const { targets } = await playGame(page, 'find', play === 0);
    expect(new Set(targets).size).toBe(6);
    await page.locator('#lsToMenu').click();
  }
});

test('the finish: Play again starts the same game over; Back to Letter Sounds goes to the menu', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await playGame(page, 'find', false);
  await page.locator('#lsPlayAgain').click();
  await expect(game(page)).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-kind', 'find');
  await expect(game(page)).toHaveAttribute('data-round', '1');
  await back(page);
  await expect(page.locator('#lsMenu')).toBeVisible();
  await playGame(page, 'starts', false);
  await page.locator('#lsToMenu').click();
  await expect(page.locator('#lsMenu')).toBeVisible();
  await expect(page.locator('#lsFin')).toBeHidden();
});

// ---------- Back ----------
test('Back: a letter goes to the grid, the grid to the menu, the menu leaves the lesson, then the main menu; the voice stops', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await toLetters(page);
  await openLetter(page, 'p');
  await back(page);
  await expect(page.locator('#lsGrid')).toBeVisible();
  await expect(page.locator('#lsOne')).toBeHidden();
  await back(page);
  await expect(page.locator('#lsMenu')).toBeVisible();
  await expect(page.locator('#lsGrid')).toBeHidden();
  await expect(page.locator('#prompt')).toHaveText('Letter Sounds');
  await back(page);
  await expect(page.locator('#lHub')).toBeVisible();
  await expect(view(page)).toBeHidden();
  await expect(page.locator('#prompt')).toHaveText('New Lessons');
  await back(page);
  await expect(page.locator('#wMenu')).toBeVisible();
  await expect(page.locator('#lessons')).toBeHidden();
  expect(await page.evaluate(() => !!(window.speechSynthesis && speechSynthesis.speaking))).toBe(false);
});

test('Back in the middle of a game, and from the finish, goes to the Letter Sounds menu; the game starts fresh next time', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  for (const kind of ['starts', 'find']) {
    await page.locator('#lsMenu [data-activity="' + kind + '"]').click();
    await expect(game(page)).toHaveAttribute('data-round', '1');
    await page.locator('#lsChoices [data-right="1"]').click();
    await expect(game(page)).toHaveAttribute('data-round', '2', { timeout: 10000 });
    await back(page);
    await expect(page.locator('#lsMenu')).toBeVisible();
    await expect(game(page)).toBeHidden();
    const n = (await said(page)).length;
    await page.waitForTimeout(1500);
    expect((await said(page)).length).toBe(n);
    await page.locator('#lsMenu [data-activity="' + kind + '"]').click();
    await expect(game(page)).toHaveAttribute('data-round', '1');
    await back(page);
  }
  await playGame(page, 'starts', false);
  await back(page);
  await expect(page.locator('#lsMenu')).toBeVisible();
  await back(page);
  await expect(page.locator('#lHub')).toBeVisible();
});

// ---------- stars ----------
test('stars: one for 6 different letters in one visit to Meet the Letters, one per finished game, 3 a day; Reset progress clears them', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  // five different letters, and one opened twice: no star; a sixth different letter: a star; the pop only the first time each opens
  await toLetters(page);
  const p0 = await pops(page);
  await meetSome(page, ['s', 'a', 't', 'p', 'i', 's']);
  expect(await pops(page)).toBe(p0 + 5);
  expect(await stars(page)).toBe(null);
  await card(page, 'z').scrollIntoViewIfNeeded();
  await openLetter(page, 'z');
  await expect(page.locator('#lsStar')).toBeVisible();
  expect(await pops(page)).toBe(p0 + 6);
  expect((await stars(page)).total).toBe(1);
  // more letters in the same visit, even all 26: no more
  await back(page);
  await meetSome(page, LETTERS.slice(6));
  expect((await stars(page)).total).toBe(1);
  // a new visit to Meet the Letters: six more, another star
  await back(page);
  await toLetters(page);
  await meetSome(page, ['m', 'd', 'g', 'o', 'c', 'k']);
  expect((await stars(page)).total).toBe(2);
  await back(page);
  // Starts With to the end: the third star today
  await playGame(page, 'starts', false);
  await expect(page.locator('#lsFinStar')).toBeVisible();
  await expect(view(page)).toHaveAttribute('data-star', '1');
  expect(await stars(page)).toMatchObject({ today: 3, total: 3 });
  // Find the Letter to the end: the day's three are used up, so no star
  await page.locator('#lsToMenu').click();
  await playGame(page, 'find', false);
  await expect(page.locator('#lsFinStar')).toBeHidden();
  await expect(view(page)).toHaveAttribute('data-star', '0');
  expect(await stars(page)).toMatchObject({ today: 3, total: 3 });
  // the hub card shows today's three and the total
  await back(page); await back(page);
  await expect(page.locator('#lHub [data-lesson="letter-sounds"] .lstars i.on')).toHaveCount(3);
  await expect(page.locator('#lHub [data-lesson="letter-sounds"] .lstars small')).toHaveText('Total 3');
  // Reset progress clears them
  await back(page);
  await expect(page.locator('#wMenu')).toBeVisible();
  await grownUps(page);
  await page.locator('#gReset').click();
  await page.locator('#gErase').click();
  await expect(page.locator('#gDone')).toBeVisible();
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), STAR_KEY)).toBe(null);
});

test('stars: a new day starts over; Find the Letter alone earns one', async ({ page }) => {
  await setup(page, Object.assign({}, WATSON, { [STAR_KEY]: JSON.stringify({ day: '2026-12-01', today: 3, total: 9 }) }));
  await toMenu(page);
  await playGame(page, 'find', false);
  await expect(page.locator('#lsFinStar')).toBeVisible();
  expect(await stars(page)).toMatchObject({ today: 1, total: 10 });
});

// ---------- privacy ----------
test('nothing leaves the device, and nothing is stored but the stars', async ({ page }) => {
  const other = [];
  page.on('request', (r) => { if (!/^(http:\/\/localhost:3077\/|data:|blob:)/.test(r.url())) other.push(r.url()); });
  await setup(page);
  const keys = () => page.evaluate(() => Object.keys(localStorage).sort());
  const before = await keys();
  await toMenu(page);
  await toLetters(page);
  for (const l of LETTERS.slice(0, 8)) { await openLetter(page, l); await page.locator('#lsAgain').click(); await page.locator('#lsPic1').click(); await page.locator('#lsPic2').click(); await back(page); }
  await back(page);
  await playGame(page, 'starts', true);
  await page.locator('#lsToMenu').click();
  await playGame(page, 'find', true);
  await back(page); await back(page);
  expect((await keys()).filter((k) => !before.includes(k))).toEqual([STAR_KEY]);
  expect(other).toEqual([]);
});
