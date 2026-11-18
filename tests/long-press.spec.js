// iPad long-press: no text highlighting or menus, but typing fields, tracing and stamping still work.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, firstRun, grownUps, WATSON } = require('./helpers');

const sel = (page, s) => page.locator(s).evaluate((el) => getComputedStyle(el).userSelect || getComputedStyle(el).webkitUserSelect);

// hold the mouse still on a point for 800 ms, then let go; returns whether a context menu was let through
async function longPress(page, x, y) {
  await page.evaluate(() => { window.__menu = 0; window.addEventListener('contextmenu', (e) => { if (!e.defaultPrevented) window.__menu++; }, { once: true }); });
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  return page.evaluate(() => window.__menu);
}
const mid = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const selected = (page) => page.evaluate(() => String(window.getSelection()));
// a right-click / long-press menu request on this element: true when the app blocks it
const menuBlocked = (page, s) => page.locator(s).evaluate((el) => { const r = el.getBoundingClientRect(); const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); el.dispatchEvent(e); return e.defaultPrevented; });

for (const vp of [{ width: 800, height: 1100 }, { width: 1100, height: 800 }]) {
  test.describe('iPad ' + vp.width + 'x' + vp.height, () => {
    test.use({ viewport: vp });

    test('nothing selects except typing fields; first-run name can be typed', async ({ page }) => {
      await openWith(page, {});
      await expect(page.locator('#pFirst')).toBeVisible();
      expect(await sel(page, 'body')).toBe('none');
      expect(await sel(page, '#pFirst h2')).toBe('none');
      expect(await sel(page, '#pFName')).toBe('text');
      await page.locator('#pFName').click();
      await page.keyboard.type('Ava');
      await expect(page.locator('#pFName')).toHaveValue('Ava');
      await page.locator('#pFStart').click();
      await expect(page.locator('#wMenu')).toBeVisible();
      // every input in the app (text, file, checkbox) allows selection
      const bad = await page.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('input, textarea, [contenteditable]'), (el) => getComputedStyle(el).userSelect !== 'text').map((el) => el.id || el.outerHTML.slice(0, 60)));
      expect(bad).toEqual([]);
    });

    test('letter button and heading do not select; long-press leaves no selection or menu', async ({ page }) => {
      await openWith(page, WATSON);
      await tapStart(page);
      // long-press and drag over the menu's text: nothing selected, no menu
      const note = page.locator('#wMenu .wnote');
      const b = await note.boundingBox();
      expect(await longPress(page, b.x + 10, b.y + b.height / 2)).toBe(0);
      await page.mouse.move(b.x + 5, b.y + 5); await page.mouse.down(); await page.mouse.move(b.x + b.width - 5, b.y + b.height - 5, { steps: 8 }); await page.mouse.up();
      expect(await selected(page)).toBe('');

      await page.locator('#wMenu [data-m="learn"]').click();
      await page.locator('#wTabs [data-w="num"]').click();
      const one = page.locator('#wGrid .wl[data-c="1"]');
      expect(await sel(page, '#wGrid .wl[data-c="1"]')).toBe('none');
      expect(await longPress(page, ...(await mid(one)))).toBe(0);   // a hold still counts as a tap: it opens the 1
      expect(await selected(page)).toBe('');
      expect(await sel(page, '#prompt')).toBe('none');

      // trace the 1: one Tall Down from (50, 20) to (50, 120) in letter units
      await expect(page.locator('#wcv')).toBeVisible();
      const r = await page.locator('#wcv').boundingBox();
      const s = Math.min(r.width / 100, r.height / 160), X = (x) => r.x + r.width / 2 + (x - 50) * s, Y = (y) => r.y + r.height / 2 + (y - 80) * s;
      await page.mouse.move(X(50), Y(20)); await page.mouse.down();
      for (let y = 25; y <= 120; y += 5) await page.mouse.move(X(50), Y(y));
      await page.mouse.up();
      await expect(page.locator('#wPts')).toHaveText('10 points');
      await expect(page.locator('#wOver')).toBeVisible();
      expect(await menuBlocked(page, '#wcv')).toBe(true);
    });

    test('Write my name typing and Grown-ups math still work', async ({ page }) => {
      await openWith(page, WATSON);
      await tapStart(page);
      await page.locator('#wMenu [data-m="name"]').click();
      await page.locator('#nInput').click();
      await page.keyboard.type('Max');
      await expect(page.locator('#nInput')).toHaveValue('Max');
      await expect(page.locator('#nGo')).toBeEnabled();
      expect(await menuBlocked(page, '#nInput')).toBe(false);   // typing fields keep their menu (paste etc.)
      await page.goto('/');
      await tapStart(page);
      await grownUps(page);   // types the answer on the math keypad
    });

    test('stamping on the drawing page still works; no menus on the page or the farm', async ({ page }) => {
      await openWith(page, WATSON);
      await tapStart(page);
      await page.locator('#wMenu [data-m="free"]').click();
      await expect(page.locator('#dcv')).toBeVisible();
      await page.locator('#dStamps').click();
      await page.locator('#dTiles [data-k]').first().click();
      const before = await page.locator('#dcv').evaluate((c) => c.toDataURL());
      const [x, y] = await mid(page.locator('#dcv'));
      expect(await longPress(page, x, y)).toBe(0);
      expect(await page.locator('#dcv').evaluate((c) => c.toDataURL())).not.toBe(before);
      expect(await selected(page)).toBe('');
      expect(await menuBlocked(page, '#dcv')).toBe(true);
      await page.goto('/');
      await tapStart(page);
      await page.locator('#wMenu [data-m="farm"]').click();
      await expect(page.locator('#fMap .fmarea').first()).toBeVisible();
      expect(await menuBlocked(page, '#fMap')).toBe(true);
      // a picture: long-press a farm area drawing (it still counts as a tap, but nothing gets selected and no menu opens)
      expect(await longPress(page, ...(await mid(page.locator('#fMap .fmarea svg').first())))).toBe(0);
      expect(await selected(page)).toBe('');
    });
  });
}

test('Progress report still prints normally', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  await grownUps(page);
  await page.locator('#gRepBtn').click();
  const kid = page.locator('#gRepKids .pkid');
  if (await kid.count()) await kid.first().click();
  await expect(page.locator('#gRep')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#printRep')).toBeVisible();
  await expect(page.locator('#printRep')).toContainText('Watson');
  await expect(page.locator('#app')).toBeHidden();
  const pdf = await page.pdf({ format: 'Letter' });   // a real print to PDF: one page
  expect((pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length).toBe(1);
});
