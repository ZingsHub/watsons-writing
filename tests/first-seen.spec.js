// Grown-ups > Storage check: "Saving since:" from ww_first_seen, written once on this device and never overwritten.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, firstRun, grownUps, storage, WATSON } = require('./helpers');

test('ww_first_seen is written on the first run and not overwritten after a reload', async ({ page }) => {
  await openWith(page, {});
  const first = (await storage(page)).ww_first_seen;
  expect(first).toMatch(/^\d{4}-\d\d-\d\dT/);
  expect(Math.abs(Date.parse(first) - Date.now())).toBeLessThan(60000);
  await firstRun(page, 'Ava');
  await page.waitForTimeout(50);
  await page.reload();
  await tapStart(page);
  await grownUps(page);
  expect((await storage(page)).ww_first_seen).toBe(first);
  // the Storage check shows it in the device's own way, e.g. "Dec 3, 3:36 PM"
  const shown = await page.evaluate((f) => new Date(f).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), first);
  await expect(page.locator('#gStSince')).toHaveText(shown);
  await expect(page.locator('#gStore')).toContainText('Saving since: ' + shown);
});

test('an existing device keeps an older date, and a missing key is added', async ({ page }) => {
  const old = '2026-09-01T15:36:00.000Z';
  await openWith(page, Object.assign({}, WATSON, { ww_first_seen: old }));
  await tapStart(page); await grownUps(page);
  expect((await storage(page)).ww_first_seen).toBe(old);
  await page.evaluate(() => localStorage.removeItem('ww_first_seen'));
  await page.reload();
  expect((await storage(page)).ww_first_seen).toMatch(/^\d{4}-/);
});

test("it is not in a progress file or a child's progress keys", async ({ page }, info) => {
  await openWith(page, WATSON);
  await tapStart(page);
  expect(Object.keys(await storage(page)).filter((k) => /first_seen/.test(k))).toEqual(['ww_first_seen']);
  await grownUps(page);
  await page.locator('#gShareBtn').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#gShareKids .pkid').first().click()]);
  const file = info.outputPath(dl.suggestedFilename());
  await dl.saveAs(file);
  const text = require('fs').readFileSync(file, 'utf8');
  expect(JSON.parse(text).app).toBe('watsons-writing-progress');
  expect(text).not.toContain('first_seen');
  expect(text).not.toContain((await storage(page)).ww_first_seen);
});

test('shows Unknown when the date cannot be read', async ({ page }) => {
  await openWith(page, WATSON);
  await page.addInitScript(() => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === 'ww_first_seen' ? 'not a date' : g.call(this, k); }; });
  await page.reload();
  await tapStart(page); await grownUps(page);
  await expect(page.locator('#gStSince')).toHaveText('Unknown');
});

for (const vp of [{ width: 800, height: 1100 }, { width: 1100, height: 800 }, { width: 375, height: 667 }, { width: 320, height: 568 }]) {
  test('the row fits at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await page.setViewportSize(vp);
    await openWith(page, WATSON);
    await tapStart(page); await grownUps(page);
    const row = page.locator('#gStSince').locator('xpath=..');
    await expect(row).toBeVisible();
    const fit = await row.evaluate((el) => { const r = el.getBoundingClientRect(), b = el.parentElement.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; });
    expect(fit).toBe(true);
  });
}
