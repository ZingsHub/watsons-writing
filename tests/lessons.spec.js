// New Lessons: the menu tile, the hub, and the Winter Gear lesson (Teach, Your Turn, You Choose, Finish and its stars). Also: offline, any page falls back to the app's own page.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON } = require('./helpers');

const ORDER = 'pants boots coat zip hat scarf mitts';
const STAR_KEY = 'ww_p_p1_stars_winter-gear';
const WORDS = { pants: 'Snow pants', boots: 'Boots', coat: 'Coat', hat: 'Hat', scarf: 'Scarf', mitts: 'Mittens', gloves: 'Gloves' };

async function toHub(page) {
  await page.locator('#wMenu [data-m="lessons"]').click();
  await expect(page.locator('#lHub')).toBeVisible();
}
async function soundOff(page) {
  await page.locator('#mute').click();
  await expect(page.locator('#mute')).toHaveText('Sound: off');
}
// the whole Teach stage, muted: every step in order, then the end
async function teachRuns(page) {
  await page.locator('#lHub [data-lesson="winter"]').click();
  await expect(page.locator('#lPlay')).toBeVisible();
  await expect(page.locator('#prompt')).toHaveText('Winter Gear');
  await expect(page.locator('#lSay')).toHaveText("Let's get ready to go outside! Brrr, it's cold! We need our winter gear.");
  const seen = [];
  for (const [n, line] of [[1, 'First, the snow pants.'], [2, 'Next, the boots.'], [3, 'Now, the coat.'], [4, 'Zip it up!'], [5, 'Then a hat or a scarf.'], [6, 'Last, mittens or gloves.']]) {
    await expect(page.locator('#lPlay')).toHaveAttribute('data-step', String(n), { timeout: 15000 });
    await expect(page.locator('#lSay')).toHaveText(line);
    await expect(page.locator('#lDots li.on')).toHaveText(String(n));
    seen.push(n);
  }
  await expect(page.locator('#lPlay')).toHaveAttribute('data-state', 'done', { timeout: 20000 });
  await expect(page.locator('#lSay')).toHaveText('All ready for the snow! Ask a friend for help, or do it by yourself!');
  await expect(page.locator('#lPlay')).toHaveAttribute('data-done', ORDER);
  // every piece is on and in place, and the coat is zipped
  const st = await page.locator('#lStage').evaluate((s) => {
    const q = (n) => s.querySelector('.wg-' + n);
    return { on: ['pants', 'boots', 'coat', 'hat', 'scarf', 'mitts'].map((n) => getComputedStyle(q(n)).opacity), wedge: q('wedge').style.transform, pull: q('pull').style.transform };
  });
  expect(st.on).toEqual(['1', '1', '1', '1', '1', '1']);
  expect(st.wedge).toBe('scaleY(0)');
  expect(st.pull).toBe('translateY(0px)');
  expect(seen).toEqual([1, 2, 3, 4, 5, 6]);
}

// ---------- Your Turn, You Choose, Finish ----------
const lp = (page) => page.locator('#lPlay');
const item = (page, id) => (id === 'zip' ? page.locator('#lZip') : page.locator('#lTray [data-item="' + id + '"]'));
async function ready(page) { await expect(lp(page)).not.toHaveAttribute('data-busy', '1', { timeout: 10000 }); }
// muted, reduced motion (quick slides), Watson on the hub
async function playSetup(page, saved) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWith(page, saved || WATSON);
  await tapStart(page);
  await soundOff(page);
  await toHub(page);
}
// open Winter Gear and go straight from Teach to Your Turn
async function toTurn(page) {
  await page.locator('#lHub [data-lesson="winter"]').click();
  await page.locator('#lTry').click();
  await expect(lp(page)).toHaveAttribute('data-state', 'turn');
  await expect(page.locator('#lSay')).toHaveText('Your turn! Tap the glowing one.');
}
// Your Turn: tap each glowing item in order
async function doTurn(page, picks) {
  for (const id of picks || ['pants', 'boots', 'coat', 'zip', 'hat', 'mitts']) {
    await expect(item(page, id)).toHaveClass(/glow/, { timeout: 10000 });
    await item(page, id).click();
  }
  await expect(lp(page)).toHaveAttribute('data-state', 'choose', { timeout: 10000 });
  await expect(page.locator('#lSay')).toHaveText('Now you choose! What goes on first?');
}
async function tapOk(page, id) {
  await ready(page);
  const before = await lp(page).getAttribute('data-done');
  await item(page, id).click();
  await expect(lp(page)).toHaveAttribute('data-done', (before ? before + ' ' : '') + id);
}
async function tapNo(page, id, line) {
  await ready(page);
  const before = await lp(page).getAttribute('data-done');
  await item(page, id).click();
  await expect(item(page, id)).toHaveClass(/wig/);
  await expect(page.locator('#lSay')).toHaveText(line || "Oops, not yet! Let's try another.");
  expect(await lp(page).getAttribute('data-done')).toBe(before);
  if (id !== 'zip') expect(await page.locator('#lStage .wg-' + id).evaluate((g) => getComputedStyle(g).opacity)).toBe('0');
}
async function doChoose(page, order) {
  for (const id of order || ['pants', 'boots', 'coat', 'zip', 'scarf', 'gloves']) await tapOk(page, id);
  await expect(lp(page)).toHaveAttribute('data-state', 'finish', { timeout: 10000 });
}
const today = (page) => page.evaluate(() => { const t = new Date(), z = (n) => (n < 10 ? '0' : '') + n; return t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate()); });
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STAR_KEY);

test('Your Turn: tapping the glowing items in order dresses the child and moves on to You Choose', async ({ page }) => {
  test.setTimeout(60000);
  await playSetup(page);
  await toTurn(page);
  const kid0 = await page.locator('#lStage').getAttribute('data-kid');
  // starts bare, every tray item shows its word, only the snow pants glow
  expect(await page.locator('#lStage').evaluate((s) => ['pants', 'boots', 'coat', 'hat', 'scarf', 'mitts', 'gloves'].map((n) => getComputedStyle(s.querySelector('.wg-' + n)).opacity))).toEqual(['0', '0', '0', '0', '0', '0', '0']);
  for (const id in WORDS) await expect(item(page, id).locator('b')).toHaveText(WORDS[id]);
  await expect(page.locator('#lTray .glow')).toHaveCount(1);
  await expect(item(page, 'pants')).toHaveClass(/glow/);
  await expect(page.locator('#lZip')).toBeHidden();
  await item(page, 'pants').click();
  await expect(page.locator('#lSay')).toHaveText('Snow pants');
  await expect(item(page, 'boots')).toHaveClass(/glow/);
  await item(page, 'boots').click();
  await expect(item(page, 'coat')).toHaveClass(/glow/);
  await item(page, 'coat').click();
  // the zipper pull glows once the coat is on, and it is a big target
  await expect(page.locator('#lZip')).toHaveClass(/glow/);
  const z = await page.locator('#lZip').boundingBox();
  expect(z.width >= 64 && z.height >= 64).toBe(true);
  await page.locator('#lZip').click();
  await expect(page.locator('#lSay')).toHaveText('Nice!');
  // hat or scarf: both glow, either one counts; then the other no longer glows but may still go on
  await expect(item(page, 'hat')).toHaveClass(/glow/);
  await expect(item(page, 'scarf')).toHaveClass(/glow/);
  await item(page, 'scarf').click();
  await expect(item(page, 'mitts')).toHaveClass(/glow/);
  await expect(item(page, 'gloves')).toHaveClass(/glow/);
  await expect(item(page, 'hat')).not.toHaveClass(/glow/);
  await tapOk(page, 'hat');
  await expect(lp(page)).toHaveAttribute('data-step', '5');
  await expect(item(page, 'mitts')).toHaveClass(/glow/);
  await item(page, 'gloves').click();
  await expect(lp(page)).toHaveAttribute('data-done', 'pants boots coat zip scarf hat gloves');
  await expect(page.locator('#lSay')).toHaveText('Good job!');
  await expect(page.locator('#lStage')).toHaveClass(/lcheer/);
  // then You Choose, with a new child, bare again, and nothing glowing
  await expect(lp(page)).toHaveAttribute('data-state', 'choose', { timeout: 10000 });
  expect(await page.locator('#lStage').getAttribute('data-kid')).not.toBe(kid0);
  expect(await lp(page).getAttribute('data-done')).toBe('');
  await expect(page.locator('#lTray .glow, #lTray .soft, #lTray .on')).toHaveCount(0);
});

test('Your Turn: a wrong tap puts nothing on and does not move on', async ({ page }) => {
  await playSetup(page);
  await toTurn(page);
  await tapNo(page, 'coat');
  await tapNo(page, 'mitts');
  await expect(lp(page)).toHaveAttribute('data-step', '0');
  await expect(item(page, 'pants')).toHaveClass(/glow/);
  await tapOk(page, 'pants');
  await tapNo(page, 'hat');
  await expect(lp(page)).toHaveAttribute('data-step', '1');
  await expect(item(page, 'boots')).toHaveClass(/glow/);
  // tapping something already on does nothing at all
  await ready(page);
  await item(page, 'pants').click({ force: true });
  await expect(item(page, 'pants')).not.toHaveClass(/wig/);
  await expect(lp(page)).toHaveAttribute('data-done', 'pants');
});

test('Your Turn: the idle reminder every 8 seconds, three times, then just the glow', async ({ page }) => {
  await page.clock.install();
  await playSetup(page);
  await toTurn(page);
  await page.clock.runFor(7000);
  await expect(lp(page)).toHaveAttribute('data-nudges', '0');
  await page.clock.runFor(1200);
  await expect(lp(page)).toHaveAttribute('data-nudges', '1');
  await expect(page.locator('#lSay')).toHaveText('Try the snow pants!');
  await expect(item(page, 'pants')).toHaveClass(/glow/);
  await expect(item(page, 'pants')).toHaveClass(/strong/);
  await page.clock.runFor(8100);
  await expect(lp(page)).toHaveAttribute('data-nudges', '2');
  await page.clock.runFor(8100);
  await expect(lp(page)).toHaveAttribute('data-nudges', '3');
  await page.evaluate(() => { document.getElementById('lSay').textContent = 'x'; });
  await page.clock.runFor(30000);
  await expect(lp(page)).toHaveAttribute('data-nudges', '3');
  await expect(page.locator('#lSay')).toHaveText('x');          // no fourth reminder
  await expect(item(page, 'pants')).toHaveClass(/glow/);       // still glowing
  // the next step starts counting again, with its own line
  await item(page, 'pants').click();
  await page.clock.runFor(1000);
  await expect(item(page, 'boots')).toHaveClass(/glow/);
  await page.clock.runFor(8200);
  await expect(page.locator('#lSay')).toHaveText('Try the boots!');
  await expect(lp(page)).toHaveAttribute('data-nudges', '1');
});

test('You Choose: wrong order is refused, the zip comes before the hat, scarf, mittens and gloves', async ({ page }) => {
  test.setTimeout(60000);
  await playSetup(page);
  await toTurn(page);
  await doTurn(page);
  await tapNo(page, 'coat');
  await tapNo(page, 'boots');
  await tapNo(page, 'hat');
  await tapOk(page, 'pants');
  await tapNo(page, 'coat');
  await tapNo(page, 'mitts');
  await tapOk(page, 'boots');
  await tapNo(page, 'scarf');
  await tapOk(page, 'coat');
  // coat on but open: the accessories wait for the zip
  await expect(page.locator('#lZip')).toBeVisible();
  await expect(page.locator('#lZip')).not.toHaveClass(/glow/);
  await tapNo(page, 'hat', "Don't forget to zip up!");
  await tapNo(page, 'gloves', "Don't forget to zip up!");
  await tapOk(page, 'zip');
  // then any order; two of a pair is fine, and it finishes once one of each pair is on
  await tapOk(page, 'mitts');
  await tapOk(page, 'gloves');
  await expect(lp(page)).toHaveAttribute('data-state', 'choose');
  await tapOk(page, 'hat');
  await expect(lp(page)).toHaveAttribute('data-state', 'finish', { timeout: 10000 });
});

test('You Choose: other valid orders are accepted, and the idle reminders (10 s, then a soft glow)', async ({ page }) => {
  test.setTimeout(60000);
  await page.clock.install();
  await playSetup(page);
  await toTurn(page);
  await doTurn(page, ['pants', 'boots', 'coat', 'zip', 'scarf', 'gloves']);
  await page.clock.runFor(10200);
  await expect(page.locator('#lSay')).toHaveText('What goes on next?');
  await expect(page.locator('#lTray .glow, #lTray .soft')).toHaveCount(0);
  await page.clock.runFor(10200);
  await expect(item(page, 'pants')).toHaveClass(/soft/);
  await expect(page.locator('#lTray .soft')).toHaveCount(1);
  // a tap resets the timer and the glow
  await tapOk(page, 'pants');
  await expect(page.locator('#lTray .soft')).toHaveCount(0);
  await page.clock.runFor(1000);
  await tapOk(page, 'boots'); await page.clock.runFor(1000);
  await tapOk(page, 'coat'); await page.clock.runFor(1000);
  await page.clock.runFor(10200);
  await expect(page.locator('#lSay')).toHaveText("Don't forget to zip up!");
  await page.clock.runFor(10200);
  await expect(page.locator('#lZip')).toHaveClass(/soft/);
  await tapOk(page, 'zip'); await page.clock.runFor(2000);
  await tapOk(page, 'gloves'); await page.clock.runFor(1000);
  await page.clock.runFor(20400);
  await expect(item(page, 'hat')).toHaveClass(/soft/);
  await expect(item(page, 'scarf')).toHaveClass(/soft/);
  await expect(item(page, 'mitts')).not.toHaveClass(/soft/);
  await tapOk(page, 'hat');
  await page.clock.runFor(3000);
  await expect(lp(page)).toHaveAttribute('data-state', 'finish');
});

test('Finish: a star for each run, three a day at most, a new day starts over; Play again and Back', async ({ page }) => {
  test.setTimeout(150000);
  await page.clock.setFixedTime(new Date('2026-06-15T10:00:00'));   // a fixed day, so the stars can't change day near midnight
  await playSetup(page);
  await toTurn(page);
  const day = await today(page);
  expect(day).toBe('2026-06-15');
  for (let n = 1; n <= 4; n++) {
    if (n > 1) {
      await page.locator('#lAgain').click();
      await expect(lp(page)).toHaveAttribute('data-state', 'turn');
    }
    await doTurn(page);
    await doChoose(page);
    await expect(page.locator('#lSay')).toHaveText(n <= 3 ? "You did it! You're ready for the snow! You earned a star!" : "You did it! You're ready for the snow!");
    await expect(lp(page)).toHaveAttribute('data-star', n <= 3 ? '1' : '0');
    if (n <= 3) { await expect(page.locator('#lFinStar')).toBeVisible(); await expect(page.locator('#lFinMsg')).toHaveText('You earned a star!'); }
    else { await expect(page.locator('#lFinStar')).toBeHidden(); await expect(page.locator('#lFinMsg')).toBeHidden(); }
    await expect(page.locator('#lStage .lflake').first()).toBeAttached();
    await expect(page.locator('#lTray')).toBeHidden();
    await expect(page.locator('#lAgain')).toBeVisible();
    await expect(page.locator('#lToHub')).toBeVisible();
    expect(await saved(page)).toEqual({ day, today: Math.min(n, 3), total: Math.min(n, 3) });
  }
  // the hub tile: three slots for today, all filled, and the total
  await page.locator('#lToHub').click();
  await expect(page.locator('#lHub')).toBeVisible();
  await expect(page.locator('#prompt')).toHaveText('New Lessons');
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars i')).toHaveCount(3);
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars i.on')).toHaveCount(3);
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars small')).toHaveText('Total 3');
  // yesterday's count: today starts again at 0, the total stays
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ day: '2020-01-01', today: 3, total: 3 })), STAR_KEY);
  await page.locator('#topBack').click(); await toHub(page);
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars i.on')).toHaveCount(0);
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars small')).toHaveText('Total 3');
  await toTurn(page);
  await doTurn(page);
  await doChoose(page);
  await expect(lp(page)).toHaveAttribute('data-star', '1');
  expect(await saved(page)).toEqual({ day, today: 1, total: 4 });
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars i.on')).toHaveCount(1);
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars small')).toHaveText('Total 4');
});

test('stars are per child, Reset progress clears them, and a progress file never carries them', async ({ page }, info) => {
  const fs = require('fs');
  const S = JSON.stringify({ day: '2026-12-01', today: 2, total: 9 });
  const two = Object.assign({}, WATSON, {
    ww_profiles: JSON.stringify({ v: 1, cur: 'p1', list: [{ id: 'p1', name: 'Watson', face: 0 }, { id: 'p2', name: 'Maya', face: 3 }] }),
    ww_p_p2_meta: JSON.stringify({ name: 'Maya', face: 3 }),
    [STAR_KEY]: S, 'ww_p_p2_stars_winter-gear': S,
  });
  const watson = async () => {
    await expect(page.locator('#pPick')).toBeVisible();
    await page.locator('#pFaces .pkid', { hasText: 'Watson' }).click();
    await expect(page.locator('#wMenu')).toBeVisible();
  };
  await openWith(page, two);
  await watson();
  // the share file
  await grownUps(page);
  await page.locator('#gShareBtn').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#gShareKids .pkid').first().click()]);
  const file = info.outputPath(dl.suggestedFilename());
  await dl.saveAs(file);
  const txt = fs.readFileSync(file, 'utf8');
  expect(txt).not.toMatch(/winter|stars_/i);
  expect(txt).not.toContain('"total"');
  // reset Watson: his lesson stars go, Maya's stay
  await page.reload();
  await watson();
  await grownUps(page);
  await page.locator('#gReset').click();
  await page.locator('#gErase').click();
  await expect(page.locator('#gDone')).toBeVisible();
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), STAR_KEY)).toBe(null);
  expect(await page.evaluate(() => localStorage.getItem('ww_p_p2_stars_winter-gear'))).toBe(S);
});

test('the lesson can only save its own star keys, for the child playing', async ({ page }) => {
  await playSetup(page);
  const r = await page.evaluate(() => {
    window.WW.save('ty_stars', '999'); window.WW.save('stars_x', '1'); window.WW.save('../ww_profiles', 'x'); window.WW.save('stars_Bad!', '1');
    return { ty: localStorage.getItem('ww_p_p1_ty_stars'), x: localStorage.getItem('ww_p_p1_stars_x'), bad: Object.keys(localStorage).filter((k) => /Bad|\.\./.test(k)), read: window.WW.load('ty_stars') };
  });
  expect(r).toEqual({ ty: '42', x: '1', bad: [], read: null });
});

test('the New Lessons tile opens the hub, with the top bar and Back', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  await expect(page.locator('#wMenu [data-m="lessons"]')).toHaveText(/New Lessons/);
  await toHub(page);
  await expect(page.locator('#prompt')).toHaveText('New Lessons');
  await expect(page.locator('#lHub .lcard')).toHaveCount(3);
  await expect(page.locator('#lHub [data-lesson="winter"]')).toContainText('Winter Gear');
  await expect(page.locator('#lHub [data-lesson="winter"] svg')).toBeVisible();
  await expect(page.locator('#topBack')).toBeVisible();
  await expect(page.locator('#topName')).toHaveText('Watson');
  await expect(page.locator('#topFace .pface')).toBeVisible();
  await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  await expect(page.locator('#lessons')).toBeHidden();
});

for (const vp of [{ width: 1100, height: 800 }, { width: 800, height: 1100 }, { width: 400, height: 780 }]) {
  test('Teach runs all six steps in order with sound off at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize(vp);
    await openWith(page, WATSON);
    await tapStart(page);
    await soundOff(page);
    await toHub(page);
    await teachRuns(page);
    // everything fits: the picture, the words and both buttons are on screen, nothing scrolls sideways
    for (const s of ['#lStage svg', '#lSay', '#lReplay', '#lTry']) {
      const b = await page.locator(s).boundingBox();
      expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, s).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Now you try! glows at the end and starts Your Turn
    await expect(page.locator('#lTry')).toHaveClass(/glow/);
    await page.locator('#lTry').click();
    await expect(page.locator('#lPlay')).toHaveAttribute('data-state', 'turn');
    await expect(page.locator('#lTray .ltile')).toHaveCount(7);
    // the tray, the words and Replay fit too, and every tray item is a big target with its word
    for (const s of ['#lStage svg', '#lSay', '#lTray', '#lReplay']) {
      const b = await page.locator(s).boundingBox();
      expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, s).toBe(true);
    }
    for (const t of await page.locator('#lTray .ltile').all()) {
      const b = await t.boundingBox();
      expect(b.width >= 64 && b.height >= 64, 'tile size').toBe(true);
      expect(b.y + b.height <= vp.height + 1, 'tile on screen').toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('with sound on it still finishes (her clips, or the device voice)', async ({ page }) => {
  test.setTimeout(150000);
  await openWith(page, WATSON);
  await tapStart(page);
  await toHub(page);
  await page.locator('#lHub [data-lesson="winter"]').click();
  await expect(page.locator('#lPlay')).toHaveAttribute('data-state', 'done', { timeout: 140000 });
  await expect(page.locator('#lPlay')).toHaveAttribute('data-done', ORDER);
});

test('a different child each time, and Replay keeps the same child', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  await soundOff(page);
  await toHub(page);
  const kids = [];
  for (let i = 0; i < 6; i++) {
    await page.locator('#lHub [data-lesson="winter"]').click();
    await expect(page.locator('#lStage svg')).toBeVisible();
    kids.push(await page.locator('#lStage').getAttribute('data-kid'));
    if (i === 0) {
      await page.locator('#lReplay').click();
      expect(await page.locator('#lStage').getAttribute('data-kid')).toBe(kids[0]);
      await expect(page.locator('#lPlay')).toHaveAttribute('data-step', '0');
    }
    await page.locator('#topBack').click();
    await expect(page.locator('#lHub')).toBeVisible();
  }
  for (let i = 1; i < kids.length; i++) expect(kids[i], 'play ' + (i + 1)).not.toBe(kids[i - 1]);
});

test('Back stops the animation and the voice; leaving New Lessons stops everything', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  await soundOff(page);
  await toHub(page);
  await page.locator('#lHub [data-lesson="winter"]').click();
  await expect(page.locator('#lPlay')).toHaveAttribute('data-step', '2', { timeout: 15000 });
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub')).toBeVisible();
  await expect(page.locator('#prompt')).toHaveText('New Lessons');
  const done = await page.locator('#lPlay').getAttribute('data-done');
  await page.waitForTimeout(3000);
  expect(await page.locator('#lPlay').getAttribute('data-done')).toBe(done);   // nothing more went on
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#lStage')).length)).toBe(0);
  expect(await page.evaluate(() => !!(window.speechSynthesis && speechSynthesis.speaking))).toBe(false);
  // and from a running lesson straight out: Back twice reaches the menu, with sound on
  await page.locator('#mute').click();
  await page.locator('#lHub [data-lesson="winter"]').click();
  await page.waitForTimeout(1500);
  await page.locator('#topBack').click(); await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => !!(window.speechSynthesis && speechSynthesis.speaking))).toBe(false);
});

test('reduced motion: the pieces appear without sliding', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWith(page, WATSON);
  await tapStart(page);
  await soundOff(page);
  await toHub(page);
  await page.locator('#lHub [data-lesson="winter"]').click();
  await expect(page.locator('#lPlay')).toHaveAttribute('data-step', '1', { timeout: 15000 });
  await expect.poll(() => page.locator('#lStage .wg-pants').evaluate((g) => getComputedStyle(g).opacity)).toBe('1');
  const slides = await page.locator('#lStage').evaluate((s) => s.querySelector('.wg-pants').getAnimations().map((a) => a.effect.getKeyframes().some((k) => k.transform)));
  expect(slides.every((x) => !x)).toBe(true);
});

test('nothing is stored before a run is finished, and nothing leaves the device', async ({ page }) => {
  const other = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:3077')) other.push(r.url()); });
  await openWith(page, WATSON);
  await tapStart(page);
  await soundOff(page);
  const before = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  await toHub(page);
  await page.locator('#lHub [data-lesson="winter"]').click();
  await expect(page.locator('#lPlay')).toHaveAttribute('data-step', '3', { timeout: 15000 });
  await page.locator('#topBack').click();
  const after = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  expect(after).toBe(before);
  expect(other).toEqual([]);
});

// ---------- Recycling: the card, its hub, and Learn ----------
const RLEARN = [
  [1, "Let's learn about recycling!"], [2, 'Recycling gives old things a new job.'], [3, 'This is the recycling bin.'],
  [4, 'This is the trash bin.'], [5, 'Empty and clean things go in the recycling bin.'], [6, 'Now you try!'],
];
const rp = (page) => page.locator('#rPlay');
async function toRecycling(page) {
  await page.locator('#lHub [data-lesson="recycling"]').click();
  await expect(page.locator('#rHub')).toBeVisible();
  await expect(page.locator('#prompt')).toHaveText('Recycling');
}

test('Recycling: the second card on the hub, with the recycling bin, opens its own hub with Learn', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  await toHub(page);
  const card = page.locator('#lHub .lcard').nth(1);
  await expect(card).toHaveAttribute('data-lesson', 'recycling');
  await expect(card.locator('b')).toHaveText('Recycling');
  await expect(card.locator('svg')).toHaveAttribute('aria-label', 'A blue recycling bin');
  await expect(card.locator('svg text')).toHaveText('Recycle');
  await toRecycling(page);
  await expect(page.locator('#rHub .lcard')).toHaveCount(1);
  await expect(page.locator('#rHub [data-activity="learn"] b')).toHaveText('Learn');
  const b = await page.locator('#rHub [data-activity="learn"]').boundingBox();
  expect(b.width >= 64 && b.height >= 64).toBe(true);
  // Back: the Recycling hub -> New Lessons -> the menu
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub')).toBeVisible();
  await expect(page.locator('#rHub')).toBeHidden();
  await expect(page.locator('#prompt')).toHaveText('New Lessons');
  await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
});

for (const vp of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 400, height: 780 }]) {
  test('Recycling Learn plays all six steps by itself with sound off at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(vp);
    await openWith(page, WATSON);
    await tapStart(page);
    await soundOff(page);
    await toHub(page);
    await toRecycling(page);
    await page.locator('#rHub [data-activity="learn"]').click();
    await expect(rp(page)).toBeVisible();
    for (const [n, line] of RLEARN) {
      await expect(rp(page)).toHaveAttribute('data-step', String(n), { timeout: 30000 });
      await expect(page.locator('#rDots li.on')).toHaveText(String(n));
      if (n === 3) {
        await expect(page.locator('#rStage .rcol[data-bin="recycle"]')).toHaveClass(/hi/);
        await expect(page.locator('#rStage .rcol[data-bin="trash"]')).toHaveClass(/dim/);
        await expect(page.locator('#rStage .rdrop[data-item="milk-jug"]')).toBeVisible({ timeout: 10000 });
        await expect(page.locator('#rSay')).toHaveText('A milk jug. Recycle it!');
      } else if (n === 4) {
        await expect(page.locator('#rStage .rcol[data-bin="trash"]')).toHaveClass(/hi/);
        await expect(page.locator('#rStage .rdrop[data-item="plastic-bag"]')).toBeVisible({ timeout: 10000 });
        await expect(page.locator('#rSay')).toHaveText('A plastic bag. Trash it!');
      } else await expect(page.locator('#rSay')).toHaveText(line);
      if (n === 2) expect(await page.locator('#rStage .rring').evaluate((e) => getComputedStyle(e).opacity)).not.toBe('0');
    }
    await expect(rp(page)).toHaveAttribute('data-state', 'done', { timeout: 20000 });
    // only the three to recycle and the three for the trash, in order; the other six wait for the sorting games
    await expect(rp(page)).toHaveAttribute('data-dropped', 'milk-jug pop-can cardboard-box plastic-bag foam-cup banana-peel');
    await expect(page.locator('#rTry')).toHaveClass(/glow/);
    await expect(page.locator('#rTry')).toHaveText('Now you try!');
    // everything fits, nothing scrolls sideways, and the buttons are big targets
    for (const s of ['#rStage', '#rSay', '#rReplay', '#rTry']) {
      const b = await page.locator(s).boundingBox();
      expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, s).toBe(true);
    }
    for (const s of ['#rReplay', '#rTry']) expect((await page.locator(s).boundingBox()).height >= 44).toBe(true);
    for (const bin of ['recycle', 'trash']) {
      const b = await page.locator('#rStage .rcol[data-bin="' + bin + '"] .rbin').boundingBox();
      expect(b.x >= 0 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, bin).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Now you try! starts Sort Together
    await page.locator('#rTry').click();
    await expect(rp(page)).toHaveAttribute('data-state', 'together');
    await expect(page.locator('#rCard')).toBeVisible({ timeout: 10000 });
    for (const s of ['#rCard', '#rStage .rbinwrap[data-kind="recycle"]', '#rStage .rbinwrap[data-kind="trash"]', '#rReplay']) {
      const b = await page.locator(s).boundingBox();
      expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, s).toBe(true);
      expect(b.width >= 64 && b.height >= 44, s + ' size').toBe(true);
    }
  });
}

test('Recycling Learn: Replay starts over, Back stops everything, and nothing is stored or sent', async ({ page }) => {
  test.setTimeout(60000);
  const other = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:3077')) other.push(r.url()); });
  await openWith(page, WATSON);
  await tapStart(page);
  await soundOff(page);
  const before = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  await toHub(page);
  await toRecycling(page);
  await page.locator('#rHub [data-activity="learn"]').click();
  await expect(rp(page)).toHaveAttribute('data-step', '3', { timeout: 20000 });
  await expect(page.locator('#rStage .rdrop')).toHaveCount(1, { timeout: 10000 });
  await page.locator('#rReplay').click();
  await expect(rp(page)).toHaveAttribute('data-step', '1');
  await expect(rp(page)).toHaveAttribute('data-dropped', '');
  await expect(page.locator('#rStage .rdrop')).toHaveCount(0);
  await expect(page.locator('#rSay')).toHaveText("Let's learn about recycling!");
  await expect(rp(page)).toHaveAttribute('data-step', '3', { timeout: 20000 });
  // Back: Learn -> the Recycling hub, and it all stops there
  await page.locator('#topBack').click();
  await expect(page.locator('#rHub')).toBeVisible();
  await expect(rp(page)).toBeHidden();
  await expect(page.locator('#prompt')).toHaveText('Recycling');
  const st = await rp(page).getAttribute('data-step'), dr = await rp(page).getAttribute('data-dropped');
  await page.waitForTimeout(3000);
  expect(await rp(page).getAttribute('data-step')).toBe(st);
  expect(await rp(page).getAttribute('data-dropped')).toBe(dr);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#rStage')).length)).toBe(0);
  // then New Lessons, and Winter Gear still works after it
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub')).toBeVisible();
  await page.locator('#lHub [data-lesson="winter"]').click();
  await expect(page.locator('#lPlay')).toBeVisible();
  await expect(page.locator('#rHub')).toBeHidden();
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub')).toBeVisible();
  // from a running Learn straight out, with sound on: Back three times reaches the menu and the voice stops
  await page.locator('#mute').click();
  await toRecycling(page);
  await page.locator('#rHub [data-activity="learn"]').click();
  await page.waitForTimeout(1500);
  await page.locator('#topBack').click(); await page.locator('#topBack').click(); await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => !!(window.speechSynthesis && speechSynthesis.speaking))).toBe(false);
  const after = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  expect(after).toBe(before);
  expect(other).toEqual([]);
});

test('Recycling: the shared item list has 6 to recycle and 6 for the trash, unique ids, and a picture for each', async ({ page }) => {
  await openWith(page, WATSON);
  const r = await page.evaluate(() => {
    const R = window.WWRecycleArt;
    return { items: R.ITEMS.map((it) => ({ id: it.id, name: it.name, kind: it.kind })), frozen: Object.isFrozen(R.ITEMS),
      pics: R.ITEMS.map((it) => /^<svg [^>]*viewBox="0 0 100 100"/.test(R.itemSVG(it.id))), bins: [R.binSVG('recycle'), R.binSVG('trash')].map((s) => (/<text[^>]*>([^<]*)<\/text>/.exec(s) || [])[1]) };
  });
  expect(r.items.filter((it) => it.kind === 'recycle')).toHaveLength(6);
  expect(r.items.filter((it) => it.kind === 'trash')).toHaveLength(6);
  expect(r.items).toHaveLength(12);
  expect(new Set(r.items.map((it) => it.id)).size).toBe(12);
  expect(r.items.map((it) => it.name)).toEqual(['A milk jug', 'A pop can', 'A glass jar', 'A cardboard box', 'A newspaper', 'A cereal box',
    'A plastic bag', 'A foam cup', 'A banana peel', 'A chip bag', 'A napkin', 'A plastic straw']);
  expect(r.frozen).toBe(true);
  expect(r.pics.every(Boolean)).toBe(true);
  expect(r.bins).toEqual(['Recycle', 'Trash']);   // the words on the bins: never colour alone
});

// ---------- Recycling: Sort Together, You Sort, Finish and stars ----------
const TAUGHT = ['milk-jug', 'pop-can', 'cardboard-box', 'plastic-bag', 'foam-cup', 'banana-peel'];
const RKIND = { 'milk-jug': 'recycle', 'pop-can': 'recycle', 'glass-jar': 'recycle', 'cardboard-box': 'recycle', newspaper: 'recycle', 'cereal-box': 'recycle',
  'plastic-bag': 'trash', 'foam-cup': 'trash', 'banana-peel': 'trash', 'chip-bag': 'trash', napkin: 'trash', 'plastic-straw': 'trash' };
const RNAME = { 'milk-jug': 'A milk jug', 'pop-can': 'A pop can', 'glass-jar': 'A glass jar', 'cardboard-box': 'A cardboard box', newspaper: 'A newspaper', 'cereal-box': 'A cereal box',
  'plastic-bag': 'A plastic bag', 'foam-cup': 'A foam cup', 'banana-peel': 'A banana peel', 'chip-bag': 'A chip bag', napkin: 'A napkin', 'plastic-straw': 'A plastic straw' };
const RSTAR = 'ww_p_p1_stars_recycling';
const other = (k) => (k === 'recycle' ? 'trash' : 'recycle');
const binEl = (page, k) => page.locator('#rStage .rbinwrap[data-kind="' + k + '"]');
const colEl = (page, k) => page.locator('#rStage .rcol[data-bin="' + k + '"]');
// the thing in the middle, once it can be moved: its id
async function current(page) {
  await expect(page.locator('#rPlay:not([data-busy]) #rCard')).toBeVisible({ timeout: 10000 });
  return page.locator('#rCard').getAttribute('data-item');
}
// open Recycling and go from Learn straight to Sort Together (muted, reduced motion)
async function toSort(page, saved) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWith(page, saved || WATSON);
  await tapStart(page);
  await soundOff(page);
  await toHub(page);
  await toRecycling(page);
  await page.locator('#rHub [data-activity="learn"]').click();
  await page.locator('#rTry').click();
  await expect(rp(page)).toHaveAttribute('data-state', 'together');
}
async function tapTap(page, bin) {
  const id = await current(page);
  await page.locator('#rCard').click();
  await expect(rp(page)).toHaveAttribute('data-lifted', '');
  await expect(page.locator('#rCard')).toHaveClass(/lift/);
  await binEl(page, bin || RKIND[id]).click();
  return id;
}
async function dragTo(page, bin) {
  const id = await current(page);
  const a = await page.locator('#rCard').boundingBox(), b = await binEl(page, bin || RKIND[id]).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 20, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  return id;
}
// sort every thing in the stage into its right bin (by tapping the bin)
async function sortAll(page, how) {
  const n = (await rp(page).getAttribute('data-items')).split(' ').length, seen = [];
  for (let i = 0; i < n; i++) {
    const id = how ? await how(page) : await (async () => { const x = await current(page); await binEl(page, RKIND[x]).click(); return x; })();
    seen.push(id);
    await expect(rp(page)).toHaveAttribute('data-done', String(i + 1), { timeout: 10000 });
  }
  return seen;
}
async function fullRun(page) {
  await sortAll(page);
  await expect(rp(page)).toHaveAttribute('data-state', 'free', { timeout: 10000 });
  await sortAll(page);
  await expect(rp(page)).toHaveAttribute('data-state', 'finish', { timeout: 10000 });
}

test('Sort Together: tap the thing, then the glowing bin, for each of the six from Learn; then You Sort', async ({ page }) => {
  test.setTimeout(60000);
  await toSort(page);
  const items = (await rp(page).getAttribute('data-items')).split(' ');
  expect(items.slice().sort()).toEqual(TAUGHT.slice().sort());
  await expect(page.locator('#rProg li')).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    const id = await current(page);
    expect(id).toBe(items[i]);
    await expect(page.locator('#rCard b')).toHaveText(RNAME[id]);
    await expect(page.locator('#rSay')).toHaveText(RNAME[id] + '. Tap the glowing bin.');
    await expect(colEl(page, RKIND[id])).toHaveClass(/glow/);
    await expect(colEl(page, other(RKIND[id]))).not.toHaveClass(/glow/);
    await tapTap(page);
    await expect(rp(page)).toHaveAttribute('data-done', String(i + 1), { timeout: 10000 });
    await expect(page.locator('#rSay')).toHaveText(RKIND[id] === 'recycle' ? 'Recycle it!' : 'Trash it!');
    await expect(page.locator('#rProg li.done')).toHaveCount(i + 1);
  }
  // You Sort: eight things, nothing glows
  await expect(rp(page)).toHaveAttribute('data-state', 'free', { timeout: 10000 });
  await expect(page.locator('#rSay')).toHaveText('Now you sort! Which bin?');
  await current(page);
  await expect(page.locator('#rProg li')).toHaveCount(8);
  await expect(page.locator('#rStage .rcol.glow, #rStage .rcol.soft')).toHaveCount(0);
});

test('Sort Together: dragging each thing onto its bin works too; only the thing itself turns off touch scrolling', async ({ page }) => {
  test.setTimeout(60000);
  await toSort(page);
  await current(page);
  const ta = await page.evaluate(() => ({ card: getComputedStyle(document.getElementById('rCard')).touchAction, bin: getComputedStyle(document.querySelector('#rStage .rbinwrap')).touchAction, stage: getComputedStyle(document.getElementById('rStage')).touchAction }));
  expect(ta.card).toBe('none');
  expect(ta.bin).not.toBe('none');
  expect(ta.stage).not.toBe('none');
  // a drop just outside the bin still counts (the drop zone is 30 px bigger on every side)
  const id0 = await current(page);
  const a = await page.locator('#rCard').boundingBox(), b = await binEl(page, RKIND[id0]).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y - 20, { steps: 10 }); await page.mouse.up();
  await expect(rp(page)).toHaveAttribute('data-done', '1', { timeout: 10000 });
  for (let i = 1; i < 6; i++) { await dragTo(page); await expect(rp(page)).toHaveAttribute('data-done', String(i + 1), { timeout: 10000 }); }
  await expect(rp(page)).toHaveAttribute('data-state', 'free', { timeout: 10000 });
  // dropped in the open (no bin): it just floats back, nothing counted
  const id = await current(page);
  const c = await page.locator('#rCard').boundingBox();
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.mouse.down();
  await page.mouse.move(c.x + c.width / 2 + 60, c.y + 10, { steps: 5 }); await page.mouse.up();
  await expect(rp(page)).toHaveAttribute('data-done', '0');
  await expect(rp(page)).toHaveAttribute('data-wrong', '0');
  await expect.poll(() => page.locator('#rCard').evaluate((e) => e.style.transform)).toBe('');
  expect(await rp(page).getAttribute('data-current')).toBe(id);
});

test('a wrong bin sends the thing back with a wiggle and does not move on', async ({ page }) => {
  await toSort(page);
  const id = await current(page);
  await binEl(page, other(RKIND[id])).click();
  await expect(page.locator('#rCard .rin')).toHaveClass(/wig/);
  await expect(page.locator('#rSay')).toHaveText('Oops, not that bin. Try the other one!');
  await expect(rp(page)).toHaveAttribute('data-wrong', '1');
  await expect(rp(page)).toHaveAttribute('data-done', '0');
  expect(await rp(page).getAttribute('data-current')).toBe(id);
  // dragged onto the wrong bin: back to the middle too
  await dragTo(page, other(RKIND[id]));
  await expect(rp(page)).toHaveAttribute('data-wrong', '2');
  await expect.poll(() => page.locator('#rCard').evaluate((e) => e.style.transform)).toBe('');
  await expect(rp(page)).toHaveAttribute('data-done', '0');
  await expect(colEl(page, RKIND[id])).toHaveClass(/glow/);   // still glowing for the right one
  await binEl(page, RKIND[id]).click();
  await expect(rp(page)).toHaveAttribute('data-done', '1', { timeout: 10000 });
});

test('idle reminders: Sort Together every 8 s (3 at most); You Sort "Which bin?" twice then a soft glow; 2 wrong answers light the right bin', async ({ page }) => {
  test.setTimeout(90000);
  await page.clock.install();
  await toSort(page);
  const id = await current(page);
  await page.clock.runFor(8100);
  await expect(rp(page)).toHaveAttribute('data-nudges', '1');
  await expect(page.locator('#rSay')).toHaveText('Tap the glowing bin.');
  await expect(colEl(page, RKIND[id])).toHaveClass(/strong/);
  await page.clock.runFor(8100); await expect(rp(page)).toHaveAttribute('data-nudges', '2');
  await page.clock.runFor(8100); await expect(rp(page)).toHaveAttribute('data-nudges', '3');
  await page.evaluate(() => { document.getElementById('rSay').textContent = 'x'; });
  await page.clock.runFor(30000);
  await expect(page.locator('#rSay')).toHaveText('x');
  await expect(colEl(page, RKIND[id])).toHaveClass(/glow/);
  // on to You Sort
  await sortAll(page);
  await expect(rp(page)).toHaveAttribute('data-state', 'free', { timeout: 10000 });
  const f = await current(page);
  await expect(page.locator('#rStage .rcol.glow, #rStage .rcol.soft')).toHaveCount(0);
  await page.clock.runFor(10100);
  await expect(page.locator('#rSay')).toHaveText('Which bin?');
  await expect(page.locator('#rStage .rcol.soft')).toHaveCount(0);
  await page.evaluate(() => { document.getElementById('rSay').textContent = 'x'; });
  await page.clock.runFor(10100);
  await expect(page.locator('#rSay')).toHaveText('Which bin?');
  await page.clock.runFor(10100);
  await expect(colEl(page, RKIND[f])).toHaveClass(/soft/);
  await expect(colEl(page, other(RKIND[f]))).not.toHaveClass(/soft/);
  await binEl(page, RKIND[f]).click();
  await expect(rp(page)).toHaveAttribute('data-done', '1', { timeout: 10000 });
  // the next one: two wrong answers and the right bin glows softly
  const g = await current(page);
  await expect(page.locator('#rStage .rcol.soft')).toHaveCount(0);
  await binEl(page, other(RKIND[g])).click();
  await expect(rp(page)).toHaveAttribute('data-wrong', '1');
  await expect(page.locator('#rStage .rcol.soft')).toHaveCount(0);
  await binEl(page, other(RKIND[g])).click();
  await expect(rp(page)).toHaveAttribute('data-wrong', '2');
  await expect(colEl(page, RKIND[g])).toHaveClass(/soft/);
});

test('You Sort: 8 of the 12, exactly 4 and 4; "What is it?" only for a thing not named yet; a new run draws a new set', async ({ page }) => {
  test.setTimeout(120000);
  await toSort(page);
  const sets = [];
  for (let run = 0; run < 2; run++) {
    if (run) { await page.locator('#rAgain').click(); await expect(rp(page)).toHaveAttribute('data-state', 'together'); }
    await sortAll(page);
    await expect(rp(page)).toHaveAttribute('data-state', 'free', { timeout: 10000 });
    const items = (await rp(page).getAttribute('data-items')).split(' ');
    expect(items).toHaveLength(8);
    expect(new Set(items).size).toBe(8);
    expect(items.every((id) => RKIND[id])).toBe(true);
    expect(items.filter((id) => RKIND[id] === 'recycle')).toHaveLength(4);
    expect(items.filter((id) => RKIND[id] === 'trash')).toHaveLength(4);
    sets.push(items.slice().sort().join(' '));
    for (let i = 0; i < 8; i++) {
      const id = await current(page);
      await expect(page.locator('#rCard b')).toHaveText(RNAME[id]);
      await expect(page.locator('#rSay')).toHaveText(TAUGHT.includes(id) ? RNAME[id] + '.' : 'What is it? ' + RNAME[id] + '.');
      await binEl(page, RKIND[id]).click();
      await expect(rp(page)).toHaveAttribute('data-done', String(i + 1), { timeout: 10000 });
    }
    await expect(rp(page)).toHaveAttribute('data-state', 'finish', { timeout: 10000 });
  }
  expect(sets[1]).not.toBe(sets[0]);
});

test('Recycling stars: one per finished run, none on the 4th, a new day starts over; the hub shows both lessons\' stars', async ({ page }) => {
  test.setTimeout(240000);
  await page.clock.setFixedTime(new Date('2026-06-15T10:00:00'));   // a fixed day, so the stars can't change day near midnight
  await toSort(page);
  const day = await today(page);
  expect(day).toBe('2026-06-15');
  for (let n = 1; n <= 4; n++) {
    if (n > 1) { await page.locator('#rAgain').click(); await expect(rp(page)).toHaveAttribute('data-state', 'together'); }
    await fullRun(page);
    await expect(rp(page)).toHaveAttribute('data-star', n <= 3 ? '1' : '0');
    await expect(page.locator('#rSay')).toHaveText(n <= 3 ? 'You sorted them all! You earned a star!' : 'You sorted them all!');
    if (n <= 3) await expect(page.locator('#rFinStar')).toBeVisible(); else await expect(page.locator('#rFinStar')).toBeHidden();
    await expect(page.locator('#rStage .rleaf').first()).toBeAttached();
    await expect(page.locator('#rAgain')).toBeVisible();
    await expect(page.locator('#rToHub')).toHaveText('Back to Recycling');
    await expect(page.locator('#rReplay')).toBeHidden();
    expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), RSTAR)).toEqual({ day, today: Math.min(n, 3), total: Math.min(n, 3) });
  }
  await page.locator('#rToHub').click();
  await expect(page.locator('#rHub')).toBeVisible();
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub [data-lesson="recycling"] .lstars i')).toHaveCount(3);
  await expect(page.locator('#lHub [data-lesson="recycling"] .lstars i.on')).toHaveCount(3);
  await expect(page.locator('#lHub [data-lesson="recycling"] .lstars small')).toHaveText('Total 3');
  await expect(page.locator('#lHub [data-lesson="winter"] .lstars i.on')).toHaveCount(0);
  // yesterday's count: today back to 0, the total kept
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ day: '2020-01-01', today: 3, total: 3 })), RSTAR);
  await page.locator('#topBack').click(); await toHub(page);
  await expect(page.locator('#lHub [data-lesson="recycling"] .lstars i.on')).toHaveCount(0);
  await toRecycling(page);
  await page.locator('#rHub [data-activity="learn"]').click();
  await page.locator('#rTry').click();
  await fullRun(page);
  await expect(rp(page)).toHaveAttribute('data-star', '1');
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), RSTAR)).toEqual({ day, today: 1, total: 4 });
});

test('Recycling: Replay restarts the stage with the same things; Back leaves it; the lesson saves nothing but its stars', async ({ page }) => {
  test.setTimeout(90000);
  const sent = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:3077')) sent.push(r.url()); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWith(page, WATSON);
  await tapStart(page);
  await soundOff(page);
  const before = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  await toHub(page); await toRecycling(page);
  await page.locator('#rHub [data-activity="learn"]').click();
  await page.locator('#rTry').click();
  const items = await rp(page).getAttribute('data-items');
  await current(page); await binEl(page, RKIND[await current(page)]).click();
  await expect(rp(page)).toHaveAttribute('data-done', '1', { timeout: 10000 });
  await page.locator('#rReplay').click();
  await expect(rp(page)).toHaveAttribute('data-done', '0');
  await expect(rp(page)).toHaveAttribute('data-state', 'together');
  expect(await rp(page).getAttribute('data-items')).toBe(items);
  expect(await current(page)).toBe(items.split(' ')[0]);
  await sortAll(page);
  await expect(rp(page)).toHaveAttribute('data-state', 'free', { timeout: 10000 });
  const free = await rp(page).getAttribute('data-items');
  await binEl(page, RKIND[await current(page)]).click();
  await page.locator('#rReplay').click();
  await expect(rp(page)).toHaveAttribute('data-state', 'free');
  await expect(rp(page)).toHaveAttribute('data-done', '0');
  expect(await rp(page).getAttribute('data-items')).toBe(free);
  // Back from a game: the Recycling hub, and it all stops
  await page.locator('#topBack').click();
  await expect(page.locator('#rHub')).toBeVisible();
  await expect(page.locator('#rCard')).toHaveCount(0);
  // a whole run, then compare what is saved: only the Recycling stars were added
  await page.locator('#rHub [data-activity="learn"]').click();
  await page.locator('#rTry').click();
  await fullRun(page);
  const after = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  const changed = Object.keys(after).filter((k) => after[k] !== before[k]).concat(Object.keys(before).filter((k) => !(k in after)));
  expect(changed).toEqual([RSTAR]);
  expect(sent).toEqual([]);
});

test('Reset progress clears every ww_p_<id>_stars_* key for the child playing; the share file has none of them', async ({ page }, info) => {
  const fs = require('fs');
  const S = JSON.stringify({ day: '2026-12-01', today: 2, total: 9 });
  const two = Object.assign({}, WATSON, {
    ww_profiles: JSON.stringify({ v: 1, cur: 'p1', list: [{ id: 'p1', name: 'Watson', face: 0 }, { id: 'p2', name: 'Maya', face: 3 }] }),
    ww_p_p2_meta: JSON.stringify({ name: 'Maya', face: 3 }),
    'ww_p_p1_stars_winter-gear': S, ww_p_p1_stars_recycling: S, 'ww_p_p1_stars_some-later-lesson': S, ww_p_p2_stars_recycling: S,
  });
  const watson = async () => {
    await expect(page.locator('#pPick')).toBeVisible();
    await page.locator('#pFaces .pkid', { hasText: 'Watson' }).click();
    await expect(page.locator('#wMenu')).toBeVisible();
  };
  await openWith(page, two);
  await watson();
  await grownUps(page);
  await page.locator('#gShareBtn').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#gShareKids .pkid').first().click()]);
  const file = info.outputPath(dl.suggestedFilename());
  await dl.saveAs(file);
  const txt = fs.readFileSync(file, 'utf8');
  expect(txt).not.toMatch(/stars_|recycling|winter-gear|later-lesson/i);
  await page.reload();
  await watson();
  await grownUps(page);
  await page.locator('#gReset').click();
  await page.locator('#gErase').click();
  await expect(page.locator('#gDone')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => /^ww_p_p1_stars_/.test(k)))).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('ww_p_p2_stars_recycling'))).toBe(S);
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });
  // a throwaway copy of the app on its own port, so the test can switch the server off (truly offline: the browser's offline switch
  // does not stop the service worker's own requests)
  const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
  const PORT = 3079, URL0 = 'http://localhost:' + PORT;
  let dir, srv;
  const up = async () => {
    srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: 'ignore' });
    for (let i = 0; i < 50; i++) { try { await fetch(URL0 + '/healthz'); return; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } }
  };
  const down = async () => { if (srv) { srv.kill(); await new Promise((r) => srv.on('exit', r)); srv = null; } };
  test.beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-lessons-'));
    fs.cpSync(path.join(__dirname, '..', 'server.js'), path.join(dir, 'server.js'));
    fs.cpSync(path.join(__dirname, '..', 'public'), path.join(dir, 'public'), { recursive: true });
    // another page on the same address (only in this test's copy, never in the app)
    fs.writeFileSync(path.join(dir, 'public', 'other.html'), '<!DOCTYPE html><title>Other</title><p class="note">Another page, not part of the app.</p>');
  });
  test.afterAll(async () => { await down(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} });

  test('offline, every page falls back to the app itself, and no other page can replace it', async ({ page }) => {
    test.setTimeout(90000);
    await up();
    await page.goto(URL0 + '/');
    await page.evaluate((s) => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }, WATSON);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    // the lesson files are saved for offline use
    await expect.poll(() => page.evaluate(async () => !!(await caches.match('/lessons/winter-gear.js')) && !!(await caches.match('/lessons/lessons-art.js')) && !!(await caches.match('/lessons/lessons.css')) && !!(await caches.match('/lessons/recycling-art.js')) && !!(await caches.match('/lessons/recycling.js'))), { timeout: 30000 }).toBe(true);
    // open another page online: it must not become the saved app page
    await page.goto(URL0 + '/other.html');
    await expect(page.locator('.note')).toHaveText('Another page, not part of the app.');
    await page.waitForTimeout(500);
    await down();   // offline
    for (const url of ['/', '/other.html', '/some/other/page']) {
      await page.goto(URL0 + url);
      await expect(page.locator('#startBtn'), url).toBeVisible();
      await expect(page, url).toHaveTitle("Watson's Writing");
    }
    // and the lessons work offline
    await page.goto(URL0 + '/');
    await tapStart(page);
    await page.locator('#mute').click();
    await toHub(page);
    await page.locator('#lHub [data-lesson="winter"]').click();
    await expect(page.locator('#lPlay')).toHaveAttribute('data-step', '1', { timeout: 15000 });
  });
});
