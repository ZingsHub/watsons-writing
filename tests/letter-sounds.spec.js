// New Lessons: Letter Sounds, phase 1 (Meet the Letter): the card on the hub, the six letter cards, the letter view and what it says,
// Back, the one star (once per child, after all six) and Reset progress, and nothing sent anywhere.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON } = require('./helpers');

const STAR_KEY = 'ww_p_p1_stars_letter-sounds';
const LETTERS = [['s', 'Sun'], ['a', 'Apple'], ['t', 'Tent'], ['p', 'Pig'], ['i', 'Igloo'], ['n', 'Nest']];
// the word line, exactly as its clip's key: her existing clips "sun", "pig" and "Nest"; the others until recorded
const WORD_SAID = { Sun: 'sun', Apple: 'Apple.', Tent: 'Tent.', Pig: 'pig', Igloo: 'Igloo.', Nest: 'Nest' };
const LINES = (l, w) => [l.toUpperCase(), 'The sound of ' + l.toUpperCase() + '.', WORD_SAID[w]];

// record every call the lessons make to window.WW.say and window.WW.pop (the bridge is frozen, so wrap it as it is made)
async function spy(page) {
  await page.addInitScript(() => {
    window.__said = []; window.__pops = 0;
    const freeze = Object.freeze;
    Object.freeze = function (o) {
      if (o && typeof o.say === 'function' && typeof o.prompt === 'function' && typeof o.pop === 'function' && !o.__spied) {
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

async function setup(page, saved) {
  await spy(page);
  await openWith(page, saved || WATSON);
  await tapStart(page);
  await page.locator('#mute').click();
  await expect(page.locator('#mute')).toHaveText('Sound: off');
  await page.locator('#wMenu [data-m="lessons"]').click();
  await expect(page.locator('#lHub')).toBeVisible();
}
async function toLetters(page) {
  await page.locator('#lHub [data-lesson="letter-sounds"]').click();
  await expect(page.locator('#lsGrid')).toBeVisible();
  await expect(page.locator('#prompt')).toHaveText('Letter Sounds');
}
const card = (page, l) => page.locator('#lsGrid [data-letter="' + l + '"]');
async function openLetter(page, l) {
  await card(page, l).click();
  await expect(page.locator('#lsOne')).toBeVisible();
  await expect(page.locator('[data-lesson-view="letter-sounds"]')).toHaveAttribute('data-letter', l);
}
async function back(page) { await page.locator('#topBack').click(); }

test('Letter Sounds: its card is on the New Lessons page, with a picture, and it opens', async ({ page }) => {
  await setup(page);
  const c = page.locator('#lHub [data-lesson="letter-sounds"]');
  await expect(c).toContainText('Letter Sounds');
  await expect(c.locator('svg')).toBeVisible();
  await expect(c.locator('.lstars')).toBeVisible();
  await toLetters(page);
  await expect(page.locator('#lsOne')).toBeHidden();
});

for (const vp of [{ width: 1100, height: 800 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
  test('six big letter cards in order (s a t p i n), each with its picture, at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await page.setViewportSize(vp);
    await setup(page);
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

test('the name lines and the recorded words are her clips in the audio manifest; the sound lines are not recorded yet', async ({ request }) => {
  const m = await (await request.get('/audio/manifest.json')).json();
  for (const [l, w] of LETTERS) {
    expect(m[l.toUpperCase()]).toMatch(/^\/audio\/\d+\.mp3$/);
    expect(m['The sound of ' + l.toUpperCase() + '.']).toBeUndefined();
    if (['Sun', 'Pig', 'Nest'].includes(w)) expect(m[WORD_SAID[w]]).toMatch(/^\/audio\/\d+\.mp3$/);
    else expect(m[WORD_SAID[w]]).toBeUndefined();
  }
});

test('Back: the letter goes to the grid, the grid leaves the lesson, then the menu; the voice stops', async ({ page }) => {
  await setup(page);
  await toLetters(page);
  await openLetter(page, 'p');
  await back(page);
  await expect(page.locator('#lsGrid')).toBeVisible();
  await expect(page.locator('#lsOne')).toBeHidden();
  await expect(page.locator('#prompt')).toHaveText('Letter Sounds');
  await back(page);
  await expect(page.locator('#lHub')).toBeVisible();
  await expect(page.locator('[data-lesson-view="letter-sounds"]')).toBeHidden();
  await expect(page.locator('#prompt')).toHaveText('New Lessons');
  await back(page);
  await expect(page.locator('#wMenu')).toBeVisible();
  await expect(page.locator('#lessons')).toBeHidden();
  expect(await page.evaluate(() => !!(window.speechSynthesis && speechSynthesis.speaking))).toBe(false);
});

test('pop the first time each letter opens; one star only after all six, only once; Reset progress clears it', async ({ page }) => {
  await setup(page);
  await toLetters(page);
  const p0 = await pops(page);
  for (const [l] of LETTERS.slice(0, 5)) { await openLetter(page, l); await back(page); }
  expect(await pops(page)).toBe(p0 + 5);
  // the same letter again: no pop, and five of six: no star
  await openLetter(page, 's');
  expect(await pops(page)).toBe(p0 + 5);
  expect(await page.evaluate((k) => localStorage.getItem(k), STAR_KEY)).toBe(null);
  await expect(page.locator('#lsStar')).toBeHidden();
  await back(page);
  // the sixth: the star
  await openLetter(page, 'n');
  expect(await pops(page)).toBe(p0 + 6);
  await expect(page.locator('#lsStar')).toBeVisible();
  const saved = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), STAR_KEY));
  expect(saved.total).toBe(1);
  expect(saved.today).toBe(1);
  // leave and come back, open all six again: still one star
  await back(page); await back(page);
  await expect(page.locator('#lHub [data-lesson="letter-sounds"] .lstars small')).toHaveText('Total 1');
  await toLetters(page);
  for (const [l] of LETTERS) { await openLetter(page, l); await expect(page.locator('#lsStar')).toBeHidden(); await back(page); }
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), STAR_KEY)).total).toBe(1);
  // Reset progress clears it
  await back(page); await back(page);
  await expect(page.locator('#wMenu')).toBeVisible();
  await grownUps(page);
  await page.locator('#gReset').click();
  await page.locator('#gErase').click();
  await expect(page.locator('#gDone')).toBeVisible();
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), STAR_KEY)).toBe(null);
});

test('a child who already has the star does not get another', async ({ page }) => {
  await setup(page, Object.assign({}, WATSON, { [STAR_KEY]: JSON.stringify({ day: '2026-12-01', today: 1, total: 1 }) }));
  await toLetters(page);
  for (const [l] of LETTERS) { await openLetter(page, l); await back(page); }
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), STAR_KEY)).total).toBe(1);
});

test('nothing leaves the device, and nothing is stored but the star', async ({ page }) => {
  const other = [];
  page.on('request', (r) => { if (!/^(http:\/\/localhost:3077\/|data:|blob:)/.test(r.url())) other.push(r.url()); });
  await setup(page);
  const keys = () => page.evaluate(() => Object.keys(localStorage).sort());
  const before = await keys();
  await toLetters(page);
  for (const [l] of LETTERS) { await openLetter(page, l); await page.locator('#lsAgain').click(); await page.locator('#lsPic').click(); await back(page); }
  await back(page); await back(page);
  expect((await keys()).filter((k) => !before.includes(k))).toEqual([STAR_KEY]);
  expect(other).toEqual([]);
});
