// New Lessons: Letter Sounds: the card on the hub and the lesson's own menu; Meet the Letters (the six letter cards, the letter view and
// what it says); the two games, Starts With and Find the Letter (6 rounds, right and wrong taps, the finish); Back; the stars (the shared
// rule: one per finished activity, 3 a day) and Reset progress; and nothing sent anywhere.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON } = require('./helpers');

const STAR_KEY = 'ww_p_p1_stars_letter-sounds';
const LETTERS = [['s', 'Sun'], ['a', 'Apple'], ['t', 'Tent'], ['p', 'Pig'], ['i', 'Igloo'], ['n', 'Nest']];
const WORD_OF = Object.fromEntries(LETTERS);
// the word line, exactly as its clip's key: her existing clips "sun", "pig" and "Nest"; the others until recorded
const WORD_SAID = { Sun: 'sun', Apple: 'Apple.', Tent: 'Tent.', Pig: 'pig', Igloo: 'Igloo.', Nest: 'Nest' };
const SOUND = (l) => 'The sound of ' + l.toUpperCase() + '.';
const LINES = (l, w) => [l.toUpperCase(), SOUND(l), WORD_SAID[w]];
const NAMES = { meet: 'Meet the Letters', starts: 'Starts With', find: 'Find the Letter' };
const ASK = { starts: 'Which one starts with', find: 'Find the letter that says' };
const PRAISE = ['Great job!', 'You got it!', 'Good job!'];
const TRY = "Nice try! Let's try again.";
const DONE = 'Hooray! You did it!';
// what a tap on a choice says after the praise or the try-again line: the word (Starts With) or the letter's name (Find the Letter)
const TAPPED = (kind, l) => (kind === 'starts' ? WORD_SAID[WORD_OF[l]] : l.toUpperCase());

// record every call the lessons make to window.WW.say and window.WW.pop (the bridge is frozen, so wrap it as it is made)
async function spy(page) {
  await page.addInitScript(() => {
    window.__said = []; window.__pops = 0;
    const freeze = Object.freeze;
    Object.freeze = function (o) {
      if (o && typeof o.say === 'function' && typeof o.prompt === 'function' && typeof o.pop === 'function') {
        const say = o.say, pop = o.pop;
        o.say = function (lines, done) { window.__said.push(Array.from(lines)); return say.call(this, lines, done); };
        o.pop = function () { window.__pops++; return pop.call(this); };
      }
      return freeze(o);
    };
  });
}
const said = (page) => page.evaluate(() => window.__said);
const lastSaid = (page) => page.evaluate(() => window.__said[window.__said.length - 1] || null);
const pops = (page) => page.evaluate(() => window.__pops);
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
// open all six letters, going back to the grid after each
async function meetAll(page) { for (const [l] of LETTERS) { await openLetter(page, l); await back(page); await expect(page.locator('#lsGrid')).toBeVisible(); } }

// play a game to the end from the Letter Sounds menu. wrong: also tap one wrong choice first in each round. Returns the targets in order
// and the praise lines heard.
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
    const ls = await ch.evaluateAll((bs) => bs.map((b) => b.getAttribute('data-letter')));
    expect(new Set(ls).size).toBe(3);
    expect(ls).toContain(t);
    // the question: the activity's name first (round 1 only), then "Which one starts with" + the sound
    await expect.poll(() => lastSaid(page)).toEqual([ASK[kind], SOUND(t)]);
    if (n === 1) expect((await said(page)).slice(-2)[0]).toEqual([NAMES[kind]]);
    if (wrong) {
      const w = ls.find((x) => x !== t);
      await page.locator('#lsChoices [data-letter="' + w + '"]').click();
      await expect.poll(() => lastSaid(page)).toEqual([TRY, TAPPED(kind, w)]);
      await expect(game(page)).toHaveAttribute('data-round', String(n));
      await expect(game(page)).toHaveAttribute('data-wrong', '1');
    }
    const p = await pops(page);
    await page.locator('#lsChoices [data-letter="' + t + '"]').click();
    await expect.poll(async () => (await lastSaid(page))[1]).toBe(TAPPED(kind, t));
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
    const b = await cards.nth(i).boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(120);
  }
  await expect(page.locator('#lsGrid')).toBeHidden();
  await expect(game(page)).toBeHidden();
  // each card says its name as it opens
  await toLetters(page);
  expect(await lastSaid(page)).toEqual([NAMES.meet]);
});

// ---------- Meet the Letters ----------
for (const vp of [{ width: 1100, height: 800 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
  test('six big letter cards in order (s a t p i n), each with its picture, at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await page.setViewportSize(vp);
    await setup(page);
    await toMenu(page);
    await toLetters(page);
    const cards = page.locator('#lsGrid .lscard');
    await expect(cards).toHaveCount(6);
    expect(await cards.evaluateAll((cs) => cs.map((c) => c.getAttribute('data-letter')))).toEqual(LETTERS.map((x) => x[0]));
    for (const [l, w] of LETTERS) {
      const c = card(page, l);
      await expect(c.locator('.lsltr')).toHaveText(l.toUpperCase() + l);
      await expect(c.locator('svg')).toBeVisible();
      await expect(c.locator('svg')).toHaveAttribute('aria-label', new RegExp(w, 'i'));
      const b = await c.boundingBox();
      expect(b.width).toBeGreaterThanOrEqual(120);
      expect(b.height).toBeGreaterThanOrEqual(120);
    }
  });
}

test('a card opens the letter big and says its name, its sound and its word; Hear it again says them again; the picture says the word', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  await toLetters(page);
  for (const [l, w] of LETTERS) {
    await openLetter(page, l);
    await expect(page.locator('#lsBig')).toHaveText(l.toUpperCase() + l);
    await expect(page.locator('#lsWord')).toHaveText(w);
    await expect(page.locator('#lsPic svg')).toBeVisible();
    expect(await lastSaid(page)).toEqual(LINES(l, w));
    const n = (await said(page)).length;
    await page.locator('#lsAgain').click();
    await expect.poll(async () => (await said(page)).length).toBe(n + 1);
    expect(await lastSaid(page)).toEqual(LINES(l, w));
    await page.locator('#lsPic').click();
    await expect.poll(async () => (await said(page)).length).toBe(n + 2);
    expect(await lastSaid(page)).toEqual([WORD_SAID[w]]);
    const hear = await page.locator('#lsAgain').boundingBox();
    expect(hear.height).toBeGreaterThanOrEqual(64);
    await back(page);
    await expect(page.locator('#lsGrid')).toBeVisible();
  }
  await expect(page.locator('#lsGrid .lscard.seen')).toHaveCount(6);
});

test('the name lines and the recorded words are her clips in the audio manifest; the new lines are not recorded yet', async ({ request }) => {
  const m = await (await request.get('/audio/manifest.json')).json();
  for (const [l, w] of LETTERS) {
    expect(m[l.toUpperCase()]).toMatch(/^\/audio\/\d+\.mp3$/);
    expect(m[SOUND(l)]).toBeUndefined();
    if (['Sun', 'Pig', 'Nest'].includes(w)) expect(m[WORD_SAID[w]]).toMatch(/^\/audio\/\d+\.mp3$/);
    else expect(m[WORD_SAID[w]]).toBeUndefined();
  }
  for (const line of PRAISE.concat([TRY, DONE])) expect(m[line]).toMatch(/^\/audio\/\d+\.mp3$/);
  for (const line of Object.values(NAMES).concat(Object.values(ASK))) expect(m[line]).toBeUndefined();
});

// ---------- the games ----------
test('Starts With: 6 rounds, one per letter; three pictures; a wrong tap says "Nice try" and that word and stays; a right tap pops, praises, says the word and moves on; then the finish', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  const { targets, praise } = await playGame(page, 'starts', true);
  expect([...targets].sort()).toEqual(LETTERS.map((x) => x[0]).sort());
  // the praise lines take turns
  for (let i = 3; i < praise.length; i++) expect(praise[i]).toBe(praise[i - 3]);
  expect(new Set(praise.slice(0, 3)).size).toBe(3);
});

test('Starts With: the choices are pictures, and Hear it again asks again', async ({ page }) => {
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

test('Find the Letter: 6 rounds; three tiles, lowercase with the uppercase small underneath; a wrong tap says "Nice try" and that letter; then the finish', async ({ page }) => {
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
  const { targets } = await playGame(page, 'find', true);
  expect([...targets].sort()).toEqual(LETTERS.map((x) => x[0]).sort());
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
    const t = await game(page).getAttribute('data-target');
    await page.locator('#lsChoices [data-letter="' + t + '"]').click();
    await expect(game(page)).toHaveAttribute('data-round', '2', { timeout: 10000 });
    await back(page);
    await expect(page.locator('#lsMenu')).toBeVisible();
    await expect(game(page)).toBeHidden();
    // nothing from the game goes on after Back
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
test('stars: one each time an activity is finished (all six letters in one visit, or a game to the end), 3 a day; Reset progress clears them', async ({ page }) => {
  await setup(page);
  await toMenu(page);
  // Meet the Letters: five of six, and one opened twice: no star; the sixth: a star, and the pop only the first time each opens
  await toLetters(page);
  const p0 = await pops(page);
  for (const [l] of LETTERS.slice(0, 5)) { await openLetter(page, l); await back(page); }
  await openLetter(page, 's');
  expect(await pops(page)).toBe(p0 + 5);
  expect(await stars(page)).toBe(null);
  await expect(page.locator('#lsStar')).toBeHidden();
  await back(page);
  await openLetter(page, 'n');
  await expect(page.locator('#lsStar')).toBeVisible();
  expect(await pops(page)).toBe(p0 + 6);
  expect((await stars(page)).total).toBe(1);
  // opening them again in the same visit: no more
  await back(page);
  await meetAll(page);
  expect((await stars(page)).total).toBe(1);
  // a new visit to Meet the Letters: all six again, another star
  await back(page);
  await toLetters(page);
  await meetAll(page);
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
  for (const [l] of LETTERS) { await openLetter(page, l); await page.locator('#lsAgain').click(); await page.locator('#lsPic').click(); await back(page); }
  await back(page);
  await playGame(page, 'starts', true);
  await page.locator('#lsToMenu').click();
  await playGame(page, 'find', true);
  await back(page); await back(page);
  expect((await keys()).filter((k) => !before.includes(k))).toEqual([STAR_KEY]);
  expect(other).toEqual([]);
});
