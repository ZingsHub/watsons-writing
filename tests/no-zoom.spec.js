// No page zoom on iPad: the viewport rule, touch-action on every screen and writing surface, pinch gestures cancelled,
// a quick second tap on the page background cancelled (but never on buttons), and the farm's own zoom still works.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON, withFarm, openFarm, openBarnyard } = require('./helpers');

const ta = (page, s) => page.locator(s).first().evaluate((el) => getComputedStyle(el).touchAction);
const NOZOOM = /^(pan-x pan-y|none)$/;   // neither lets the browser pinch or double-tap zoom

test('viewport rule turns off page zoom', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
});

test('touch-action: body, scrolling panels and every writing surface', async ({ page }) => {
  await openWith(page, WATSON);
  expect(await ta(page, 'html')).toBe('pan-x pan-y');
  expect(await ta(page, 'body')).toBe('pan-x pan-y');
  await tapStart(page);
  expect(await ta(page, '#wMenu')).toBe('pan-x pan-y');
  // Learn to write: the scrolling letter list (where Safari used to start the rule over) and a letter button
  await page.locator('#wMenu [data-m="learn"]').click();
  expect(await ta(page, '#wGrid')).toBe('pan-x pan-y');
  expect(await ta(page, '#wGrid .wl')).toBe('pan-x pan-y');
  const scrollers = await page.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('body *'), (el) => /auto|scroll/.test(getComputedStyle(el).overflowY)).map((el) => [el.id || el.className, getComputedStyle(el).touchAction]));
  expect(scrollers.length).toBeGreaterThan(5);
  for (const [, v] of scrollers) expect(v).toMatch(NOZOOM);
  // tracing surface
  await page.locator('#wGrid .wl[data-c="A"]').click();
  await expect(page.locator('#wcv')).toBeVisible();
  expect(await ta(page, '#wcv')).toMatch(NOZOOM);
  expect(await ta(page, '.wwrap')).toMatch(NOZOOM);
  // drawing and stamping surface
  await page.goto('/'); await tapStart(page);
  await page.locator('#wMenu [data-m="free"]').click();
  await expect(page.locator('#dcv')).toBeVisible();
  expect(await ta(page, '#dcv')).toMatch(NOZOOM);
  expect(await ta(page, '.dwrap')).toMatch(NOZOOM);
  // Write my name (level 1 traces on the same writing surface)
  await page.goto('/'); await tapStart(page);
  await page.locator('#wMenu [data-m="name"]').click();
  expect(await ta(page, '#nInput')).toBe('pan-x pan-y');
});

test('pinch gestures are cancelled', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  const r = await page.evaluate(() => ['gesturestart', 'gesturechange', 'gestureend'].map((n) => {
    const e = new Event(n, { bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented;
  }));
  expect(r).toEqual([true, true, true]);
});

test('a quick second tap is cancelled on the page background only, never on a button', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  const twice = (sel) => page.evaluate(async (sel) => {
    const el = document.querySelector(sel), out = [];
    for (let i = 0; i < 2; i++) {
      const e = new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [] });
      el.dispatchEvent(e); out.push(e.defaultPrevented);
      await new Promise((r) => setTimeout(r, 120));
    }
    await new Promise((r) => setTimeout(r, 400));
    return out;
  }, sel);
  expect(await twice('body')).toEqual([false, true]);
  expect(await twice('#wMenu [data-m="learn"]')).toEqual([false, false]);
  // a slow second tap on the background is left alone
  const slow = await page.evaluate(async () => {
    const t = () => { const e = new TouchEvent('touchend', { bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; };
    const a = t(); await new Promise((r) => setTimeout(r, 450)); return [a, t()];
  });
  expect(slow).toEqual([false, false]);
});

test.describe('fast taps on a real touch screen', () => {
  test.use({ hasTouch: true });
  test('the Grown-ups keypad takes two quick taps of the same digit', async ({ page }) => {
    await openWith(page, WATSON);
    await tapStart(page);
    await page.locator('#gBtn').click();
    const b = await page.locator('#gPad [data-k="1"]').boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(80);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page.locator('#gAns')).toHaveText(/11/);
  });
});

test('typing still works: profile name, Write my name, Grown-ups math pad', async ({ page }) => {
  await openWith(page, {});
  await page.locator('#pFName').click();
  await page.keyboard.type('Ava');
  await expect(page.locator('#pFName')).toHaveValue('Ava');
  await page.locator('#pFStart').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  await page.locator('#wMenu [data-m="name"]').click();
  await page.locator('#nInput').click();
  await page.keyboard.type('Max');
  await expect(page.locator('#nInput')).toHaveValue('Max');
  await page.goto('/'); await tapStart(page);
  await grownUps(page);
});

test('the farm zoom still works: buttons, two-finger pinch, double-tap to fit', async ({ page }) => {
  await openWith(page, withFarm(50, { v: 4, spent: 0, animals: ['pig'], looks: {}, items: [], away: [], pos: {}, areas: ['barnyard'] }));
  await openFarm(page);
  await openBarnyard(page);
  expect(await ta(page, '#fScene')).toBe('none');   // browser zoom is off here too: only the app zooms
  const scale = () => page.locator('#fWorld').evaluate((w) => { const m = /scale\(([\d.]+)\)/.exec(w.style.transform); return m ? +m[1] : 1; });
  await page.locator('#fZIn').click();
  expect(await scale()).toBeGreaterThan(1);
  await page.locator('#fZFit').click();
  expect(await scale()).toBe(1);
  // two fingers spread apart on the field
  await page.locator('#fScene').evaluate((sc) => {
    const r = sc.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + 40;
    const ev = (t, id, x, prim) => sc.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, isPrimary: prim, pointerType: 'touch', clientX: x, clientY: cy, button: t === 'pointermove' ? -1 : 0 }));
    ev('pointerdown', 11, cx - 40, true); ev('pointerdown', 12, cx + 40, false);
    for (let d = 50; d <= 120; d += 10) { ev('pointermove', 11, cx - d, true); ev('pointermove', 12, cx + d, false); }
    ev('pointerup', 11, cx - 120, true); ev('pointerup', 12, cx + 120, false);
  });
  const z = await scale();
  expect(z).toBeGreaterThan(2);
  // a double-tap on the field shows the whole farm again
  await page.waitForTimeout(500);
  await page.locator('#fScene').evaluate((sc) => {
    const r = sc.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 40;
    const ev = (t) => sc.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 21, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y, button: 0 }));
    ev('pointerdown'); ev('pointerup'); ev('pointerdown'); ev('pointerup');
  });
  await expect.poll(scale).toBe(1);
});
