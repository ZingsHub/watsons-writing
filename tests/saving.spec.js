// Saving: profiles and Write my name names survive a reload, switching children, a service worker update and a second open tab.
// Also the Grown-ups Storage check.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, firstRun, grownUps, addChild, storage } = require('./helpers');

// Write my name: type a word and pick level 1 (the name is saved as soon as a level is picked)
async function writeName(page, w) {
  await page.locator('#wMenu [data-m="name"]').click();
  await page.locator('#nInput').fill(w);
  await page.locator('#nGo').click();
  await page.locator('#nLvls .nlv').first().click();
  await expect(page.locator('#wPlay')).toBeVisible();
}
// the saved names shown on the Write my name screen
async function namesShown(page) {
  await page.locator('#wMenu [data-m="name"]').click();
  await expect(page.locator('#nEntry')).toBeVisible();
  const t = await page.locator('#nSaved .nchipn').allTextContents();
  return t.map((s) => s.trim());
}
// from anywhere: back to a fresh start screen and pick a child (or just start, with one child)
async function startAs(page, who) {
  await page.goto('/');
  if (who) { await page.locator('#pFaces .pkid', { hasText: who }).click(); await expect(page.locator('#wMenu')).toBeVisible(); }
  else await tapStart(page);
}

test('a new child and a name are still there after a reload', async ({ page }) => {
  await openWith(page, {});
  await firstRun(page, 'Ava', 2);
  await writeName(page, 'Max');
  await page.reload();
  await tapStart(page);
  await expect(page.locator('#pMe')).toHaveAttribute('aria-label', /^Ava is playing/);
  expect(await namesShown(page)).toContain('Max');
  const s = await storage(page), idx = JSON.parse(s.ww_profiles);
  expect(idx.list.map((p) => p.name)).toEqual(['Ava']);
  expect(JSON.parse(s['ww_p_' + idx.cur + '_meta']).name).toBe('Ava');
  expect(JSON.parse(s['ww_p_' + idx.cur + '_ww_names'])[0].n).toBe('Max');
});

test('each child keeps their own names after switching and reloading', async ({ page }) => {
  await openWith(page, {});
  await firstRun(page, 'Ava');
  await writeName(page, 'Max');
  await page.goto('/'); await tapStart(page);
  await grownUps(page); await addChild(page, 'Bo');
  await startAs(page, 'Bo');
  expect(await namesShown(page)).toEqual([]);
  await startAs(page, 'Bo');
  await writeName(page, 'Kai');
  await page.reload();
  await page.locator('#pFaces .pkid', { hasText: 'Ava' }).click();
  expect(await namesShown(page)).toEqual(['Max']);
  await startAs(page, 'Bo');
  expect(await namesShown(page)).toEqual(['Kai']);
});

test.describe('with the service worker on', () => {
  test.use({ serviceWorkers: 'allow' });
  // a throwaway copy of the app on its own port, so the test can publish a new service worker without touching the real files
  const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
  const PORT = 3078, URL0 = 'http://localhost:' + PORT;
  let dir, srv;
  test.beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-sw-'));
    fs.cpSync(path.join(__dirname, '..', 'server.js'), path.join(dir, 'server.js'));
    fs.cpSync(path.join(__dirname, '..', 'public'), path.join(dir, 'public'), { recursive: true });
    srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: 'ignore' });
    for (let i = 0; i < 50; i++) { try { await fetch(URL0 + '/'); return; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } }
  });
  test.afterAll(() => { if (srv) srv.kill(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} });

  test('progress survives a service worker update', async ({ page }) => {
    await page.goto(URL0 + '/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await firstRun(page, 'Ava');
    await writeName(page, 'Max');
    // a new version of the app is published: the service worker changes, installs, and clears the old caches
    const f = path.join(dir, 'public', 'sw.js');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/const VERSION = '[^']+'/, "const VERSION = 'ww-test-next'"));
    const v = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration(); await reg.update();
      for (let i = 0; i < 100; i++) { const k = await caches.keys(); if (k.length === 1 && k[0] === 'ww-test-next') return k; await new Promise((r) => setTimeout(r, 100)); }
      return caches.keys();
    });
    expect(v).toEqual(['ww-test-next']);
    await page.reload();
    await page.locator('#startBtn').click();
    await expect(page.locator('#pMe')).toHaveAttribute('aria-label', /^Ava is playing/);
    expect(await namesShown(page)).toEqual(['Max']);
  });
});

test('two open tabs do not wipe each other\'s children or names', async ({ page, context }) => {
  await openWith(page, {});
  await firstRun(page, 'Ava');
  const b = await context.newPage(); await b.goto('/'); await tapStart(b);
  await writeName(b, 'Max');                         // tab B writes a name
  await b.goto('/'); await tapStart(b); await grownUps(b); await addChild(b, 'Bo');   // and adds a child
  await writeName(page, 'Sam');                      // tab A, opened earlier, writes a name
  const a2 = await context.newPage(); await a2.goto('/');
  await a2.locator('#pFaces .pkid', { hasText: 'Ava' }).click();
  expect(await namesShown(a2)).toEqual(['Sam', 'Max']);
  // tab A adds a child too: Bo (added in tab B) must stay
  const c = await context.newPage(); await c.goto('/'); await c.locator('#pFaces .pkid', { hasText: 'Ava' }).click();
  await b.goto('/'); await b.locator('#pFaces .pkid', { hasText: 'Ava' }).click(); await grownUps(b);
  await grownUps(c); await addChild(c, 'Cy');
  await expect(b.locator('#gKids')).toContainText('Cy');   // tab B's Grown-ups list catches up by itself
  await addChild(b, 'Dee');
  expect(JSON.parse((await storage(page)).ww_profiles).list.map((p) => p.name)).toEqual(['Ava', 'Bo', 'Cy', 'Dee']);
});

test('Storage check in Grown-ups: works, and the warning when saving fails', async ({ page }) => {
  await openWith(page, {});
  await firstRun(page, 'Ava');
  await expect(page.locator('#gStore')).toBeHidden();      // children never see it
  await grownUps(page);
  await expect(page.locator('#gStore')).toBeVisible();
  await expect(page.locator('#gStSave')).toHaveText('Yes');
  await expect(page.locator('#gStKeep')).toHaveText(/^(Yes|No|Not supported)$/);
  await expect(page.locator('#gStMode')).toHaveText('Browser tab');
  await expect(page.locator('#gStWarn')).toBeHidden();
  // a device where every save fails (like a locked-down browser)
  await page.addInitScript(() => { Storage.prototype.setItem = function () { throw new Error('QuotaExceededError'); }; });
  await page.reload();
  await tapStart(page);
  await grownUps(page);
  await expect(page.locator('#gStSave')).toHaveText('No');
  await expect(page.locator('#gStWarn')).toBeVisible();
  await expect(page.locator('#gStWarn')).toContainText('This device is not saving progress.');
});
