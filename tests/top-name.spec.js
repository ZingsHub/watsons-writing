// The top bar shows the child playing (face and name) instead of "Watson's Writing"; the app name only while nobody is chosen.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, firstRun, grownUps, addChild, openShop } = require('./helpers');

const APP = "Watson's Writing";
const title = (page) => page.locator('#topName');

test('app name before a child exists, the child\'s name after first run', async ({ page }) => {
  await openWith(page, {});
  await expect(page.locator('#pFirst')).toBeVisible();
  await expect(title(page)).toHaveText(APP);
  await expect(page.locator('#topFace')).toBeHidden();
  await firstRun(page, 'Ava', 2);
  await expect(title(page)).toHaveText('Ava');
});

test('updates when adding, switching, renaming and deleting, without a reload', async ({ page }) => {
  await openWith(page, {});
  await firstRun(page, 'Ava');
  await grownUps(page);
  await expect(title(page)).toHaveText('Ava');
  await expect(page.locator('#topFace .pface')).toBeVisible();   // below the menu: the face in front of the name
  await addChild(page, 'Bo', 5);
  await expect(title(page)).toHaveText('Ava');                    // adding a child does not change who is playing
  // switch to Bo from the menu's face button: Who's playing? shows the app name, then Bo
  await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  await page.locator('#pMe').click();
  await expect(page.locator('#pPick')).toBeVisible();
  await expect(title(page)).toHaveText(APP);
  await page.locator('#pFaces .pkid', { hasText: 'Bo' }).click();
  await expect(title(page)).toHaveText('Bo');
  // rename Bo (the child playing)
  await grownUps(page);
  await page.locator('#gKids [data-act="edit"]').nth(1).click();
  await page.locator('#gEName').fill('Bobby');
  await page.locator('#gESave').click();
  await expect(title(page)).toHaveText('Bobby');
  // delete Bobby: Ava is playing again
  await page.locator('#gKids [data-act="del"]').nth(1).click();
  await page.locator('#gDelYes').click();
  if (await page.locator('#gDelYes').isVisible()) await page.locator('#gDelYes').click();   // asked twice
  await expect(page.locator('#gHome')).toBeVisible();
  await expect(title(page)).toHaveText('Ava');
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);   // never reloaded
});

test('the name is plain text and does nothing when tapped', async ({ page }) => {
  await openWith(page, {});
  await firstRun(page, '<b>Kai</b>');
  await expect(title(page)).toHaveText(/Kai/);
  expect(await page.locator('#topTitle b').count()).toBe(0);
  expect(await page.locator('#topTitle button, #topTitle a').count()).toBe(0);
  await title(page).click();
  await expect(page.locator('#wMenu')).toBeVisible();
  await expect(page.locator('#pPick')).toBeHidden();
});

test('a 20-letter name ends in … and never pushes the buttons off screen', async ({ page }) => {
  for (const vp of [{ width: 400, height: 780 }, { width: 320, height: 640 }, { width: 800, height: 1100 }]) {
    await page.setViewportSize(vp);
    await page.goto('/'); await page.evaluate(() => localStorage.clear()); await page.reload();   // a brand-new device each time
    await firstRun(page, 'Alexandra Wilhelmina');
    await expect(title(page)).toHaveText('Alexandra Wilhelmina');
    const m = await page.evaluate(() => {
      const n = document.querySelector('#topName'), bar = document.querySelector('.bar'), W = document.documentElement.clientWidth;
      const ins = ['#mute', '#stars', '#pMe', '#topTitle'].every((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.left >= 0 && r.right <= W + 0.5; });
      const tops = ['#mute', '#stars', '#topTitle'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top + document.querySelector(s).getBoundingClientRect().height / 2));
      return { cut: n.scrollWidth > n.clientWidth, ell: getComputedStyle(n).textOverflow, wrap: getComputedStyle(n.parentElement).whiteSpace, ins, oneRow: Math.max(...tops) - Math.min(...tops) < 8, page: document.documentElement.scrollWidth <= W };
    });
    if (vp.width < 500) expect(m.cut).toBe(true);    // shortened on a phone
    expect(m.ell).toBe('ellipsis');
    expect(m.wrap).toBe('nowrap');
    expect(m.ins).toBe(true);
    expect(m.oneRow).toBe(true);
    expect(m.page).toBe(true);
  }
});

test('the name is on at least five screens', async ({ page }) => {
  await openWith(page, {});
  await firstRun(page, 'Ava');
  const seen = [];
  const check = async (what) => { await expect(page.locator('#topTitle')).toBeVisible(); await expect(title(page)).toHaveText('Ava'); seen.push(what); };
  await check('menu');
  await page.locator('#wMenu [data-m="learn"]').click(); await check('Learn to write');
  await page.locator('#wGrid .wl').first().click(); await expect(page.locator('#wPlay')).toBeVisible(); await check('tracing');
  await page.goto('/'); await tapStart(page);
  await page.locator('#wMenu [data-m="quiz"]').click(); await check('Writing Quiz');
  await page.goto('/'); await tapStart(page);
  await page.locator('#wMenu [data-m="name"]').click(); await check('Write my name');
  await page.goto('/'); await tapStart(page);
  await page.locator('#wMenu [data-m="free"]').click(); await expect(page.locator('#dPlay')).toBeVisible(); await check('Free writing');
  await page.goto('/'); await tapStart(page);
  await page.locator('#wMenu [data-m="farm"]').click(); await expect(page.locator('#fMap .fmarea').first()).toBeVisible(); await check('My Farm');
  await openShop(page); await check('the shop');
  await page.goto('/'); await tapStart(page);
  await grownUps(page); await check('Grown-ups');
  expect(seen.length).toBeGreaterThanOrEqual(5);
});
