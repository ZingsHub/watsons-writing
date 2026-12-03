// Lowercase e (Peterson): the line across the middle first, left to right, then the hook up and around, ending bottom right.
// Also the uppercase wording on the Learn page.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, WATSON } = require('./helpers');

const LINE = []; for (let x = 28; x <= 72; x += 4) LINE.push([x, 95]);
const HOOK = []; for (let a = 0; a >= -315; a -= 15) { const t = a * Math.PI / 180; HOOK.push([50 + 22 * Math.cos(t), 95 + 25 * Math.sin(t)]); }

async function openE(page) {
  await openWith(page, WATSON);
  await tapStart(page);
  await page.locator('#wMenu [data-m="learn"]').click();
  await page.locator('#wTabs [data-w="lo"]').click();
  await page.locator('#wGrid .wl[data-c="e"]').click();
  await expect(page.locator('#prompt')).toHaveText('Write a lowercase e');
  await expect(page.locator('#wCap .wstep')).toHaveText(['1 Slide', '2 Hook Around']);
}
// letter units (100 x 160 space) -> a point on the screen
async function mapper(page) {
  const r = await page.locator('#wcv').boundingBox();
  const s = Math.min(r.width / 100, r.height / 160);
  return (p) => [r.x + r.width / 2 + (p[0] - 50) * s, r.y + r.height / 2 + (p[1] - 80) * s];
}
// one finger stroke through these points
async function stroke(page, pts) {
  const at = await mapper(page);
  const q = pts.map(at);
  await page.mouse.move(q[0][0], q[0][1]); await page.mouse.down();
  for (let i = 1; i < q.length; i++) await page.mouse.move(q[i][0], q[i][1], { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(150);
}

test('new order: line left to right, then the hook (two strokes) scores full marks', async ({ page }) => {
  await openE(page);
  await stroke(page, LINE);
  await expect(page.locator('#wPts')).toHaveText('10 points');
  await expect(page.locator('#wCap .wstep.done')).toHaveCount(1);
  await stroke(page, HOOK);
  await expect(page.locator('#wPts')).toHaveText('20 points');
  await expect(page.locator('#wOver')).toBeVisible();
  await expect(page.locator('#wOverStars')).toHaveText('★★★');
});

test('new order without lifting: the line runs straight into the hook', async ({ page }) => {
  await openE(page);
  await stroke(page, LINE.concat(HOOK.slice(1)));
  await expect(page.locator('#wPts')).toHaveText('20 points');
  await expect(page.locator('#wOver')).toBeVisible();
});

test('old order (hook first) is not accepted', async ({ page }) => {
  await openE(page);
  await stroke(page, HOOK);
  await expect(page.locator('#wPts')).toHaveText('0 points');
  await expect(page.locator('#wCap .wstep.done')).toHaveCount(0);
  await expect(page.locator('#wOver')).toBeHidden();
  // the old order in one unbroken motion (hook, then back across): the e is not finished. Only the line part counts
  // (as step 1, the way continuous writing works for every letter), and the hook still has to be written after it
  await page.waitForTimeout(800);
  await stroke(page, HOOK.concat([[28, 95]], LINE.slice(1)));
  await expect(page.locator('#wCap .wstep.done')).toHaveCount(1);
  await expect(page.locator('#wCap .wstep.on')).toHaveText('2 Hook Around');
  await expect(page.locator('#wOver')).toBeHidden();
});

test('the line drawn backwards (right to left) is not accepted', async ({ page }) => {
  await openE(page);
  await stroke(page, LINE.slice().reverse());
  await expect(page.locator('#wPts')).toHaveText('0 points');
  await expect(page.locator('#wCap .wstep.done')).toHaveCount(0);
});

test('uppercase wording on the Learn and Quiz pages', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  await page.locator('#wMenu [data-m="learn"]').click();
  await expect(page.locator('#wTabs [data-w="up"] b')).toHaveText('Uppercase');
  await page.locator('#wGrid .wl[data-c="A"]').click();
  await expect(page.locator('#prompt')).toHaveText('Write an uppercase A');
  await expect(page.locator('body')).not.toContainText(/capital/i);
});
