// Uppercase M and N: the new stroke order (left side, slant(s), right side), traced lifting between strokes.
// The old order (both tall sides first) does not finish the letter. Saved bests are not touched.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, storage, WATSON } = require('./helpers');

const line = (x1, y1, x2, y2) => { const p = []; for (let i = 0; i <= 12; i++) p.push([x1 + (x2 - x1) * i / 12, y1 + (y2 - y1) * i / 12]); return p; };
const M = { left: line(22, 20, 22, 120), down: line(22, 20, 50, 82), up: line(50, 82, 78, 20), right: line(78, 20, 78, 120), oldSlant2: line(78, 20, 50, 82) };
const N = { left: line(26, 20, 26, 120), slant: line(26, 20, 74, 120), right: line(74, 20, 74, 120) };

// Watson, with a saved best of 2 stars for M and 1 for N
const SAVED = Object.assign({}, WATSON, { ww_p_p1_ty_write: JSON.stringify({ A: 3, B: 2, M: 2, N: 1 }) });

async function openLetter(page, ch, steps) {
  await openWith(page, SAVED);
  await tapStart(page);
  await page.locator('#wMenu [data-m="learn"]').click();
  await page.locator('#wTabs [data-w="up"]').click();
  await page.locator('#wGrid .wl[data-c="' + ch + '"]').click();
  await expect(page.locator('#prompt')).toHaveText('Write an uppercase ' + ch);
  await expect(page.locator('#wCap .wstep')).toHaveText(steps);
}
async function stroke(page, pts) {
  const r = await page.locator('#wcv').boundingBox();
  const s = Math.min(r.width / 100, r.height / 160), at = (p) => [r.x + r.width / 2 + (p[0] - 50) * s, r.y + r.height / 2 + (p[1] - 80) * s];
  const q = pts.map(at);
  await page.mouse.move(q[0][0], q[0][1]); await page.mouse.down();
  for (let i = 1; i < q.length; i++) await page.mouse.move(q[i][0], q[i][1], { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(900);   // a short pause before the next stroke, as a child would
}
const done = (page) => page.locator('#wCap .wstep.done');
const best = async (page) => JSON.parse((await storage(page)).ww_p_p1_ty_write);

const M_STEPS = ['1 Tall Down', '2 Slant', '3 Slant', '4 Tall Down'];
const N_STEPS = ['1 Tall Down', '2 Slant', '3 Tall Down'];

test('M in the new order, lifting between strokes, scores full marks', async ({ page }) => {
  await openLetter(page, 'M', M_STEPS);
  const order = [M.left, M.down, M.up, M.right];
  for (let i = 0; i < 4; i++) {
    await stroke(page, order[i]);
    if (i < order.length - 1) await expect(done(page)).toHaveCount(i + 1);   // (the finished letter's popup replaces the steps)
    await expect(page.locator('#wPts')).toHaveText((i + 1) * 10 + ' points');
  }
  await expect(page.locator('#wOver')).toBeVisible();
  await expect(page.locator('#wOverStars')).toHaveText('★★★');
});

test('N in the new order, lifting between strokes, scores full marks', async ({ page }) => {
  await openLetter(page, 'N', N_STEPS);
  const order = [N.left, N.slant, N.right];
  for (let i = 0; i < 3; i++) {
    await stroke(page, order[i]);
    if (i < order.length - 1) await expect(done(page)).toHaveCount(i + 1);   // (the finished letter's popup replaces the steps)
    await expect(page.locator('#wPts')).toHaveText((i + 1) * 10 + ' points');
  }
  await expect(page.locator('#wOver')).toBeVisible();
  await expect(page.locator('#wOverStars')).toHaveText('★★★');
});

test('M in the old order (both sides first, then the slants down) is not accepted', async ({ page }) => {
  await openLetter(page, 'M', M_STEPS);
  await stroke(page, M.left);                     // same first stroke in both orders
  await expect(done(page)).toHaveCount(1);
  await stroke(page, M.right);                    // old step 2: the right side. Now the slant is due, so it does not count
  await expect(done(page)).toHaveCount(1);
  await expect(page.locator('#wCap .wstep.on')).toHaveText('2 Slant');
  await stroke(page, M.down);                     // old step 3 happens to be the new step 2
  await stroke(page, M.oldSlant2);                // old step 4: the right slant drawn DOWN. The new step 3 goes up, so it does not count
  await expect(done(page)).toHaveCount(2);
  await expect(page.locator('#wCap .wstep.on')).toHaveText('3 Slant');
  await expect(page.locator('#wOver')).toBeHidden();
  expect((await best(page)).M).toBe(2);           // the saved best is untouched
});

test('N in the old order (both sides first, then the slant) is not accepted', async ({ page }) => {
  await openLetter(page, 'N', N_STEPS);
  await stroke(page, N.left);
  await stroke(page, N.right);                    // old step 2: the right side. Now the slant is due
  await expect(done(page)).toHaveCount(1);
  await expect(page.locator('#wCap .wstep.on')).toHaveText('2 Slant');
  await expect(page.locator('#wPts')).toHaveText('10 points');
  await stroke(page, N.slant);                    // old step 3 is the new step 2: the right side is still to do
  await expect(done(page)).toHaveCount(2);
  await expect(page.locator('#wCap .wstep.on')).toHaveText('3 Tall Down');
  await expect(page.locator('#wOver')).toBeHidden();
  expect((await best(page)).N).toBe(1);
});

test('the slant of N drawn backwards (bottom right up to the top left) is not accepted', async ({ page }) => {
  await openLetter(page, 'N', N_STEPS);
  await stroke(page, N.left);
  await stroke(page, N.slant.slice().reverse());
  await expect(done(page)).toHaveCount(1);
});

test('saved bests for M and N stay as they were when the letters open', async ({ page }) => {
  await openLetter(page, 'M', M_STEPS);
  const b = await best(page);
  expect([b.M, b.N, b.A, b.B]).toEqual([2, 1, 3, 2]);
});
