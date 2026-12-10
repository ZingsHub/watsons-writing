// App updates (public/sw.js and the update code at the end of index.html): the app and lesson files install all or nothing, voice
// clips are copied from the older saved copy and a failed clip never cancels an update, older copies go only once the new one is
// saved, Grown-ups shows how many clips are saved, the clip list is asked for again after a failure, and a new version waits for
// the main menu instead of reloading in the middle of a lesson.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'audio', 'manifest.json'), 'utf8'));
const NCLIPS = new Set(Object.values(MANIFEST)).size;

// what each saved copy holds: its clips and whether the app and lesson files are there
const saved = (page) => page.evaluate(async () => {
  const out = {};
  for (const k of await caches.keys()) {
    const c = await caches.open(k), urls = (await c.keys()).map((r) => new URL(r.url).pathname);
    out[k] = { clips: urls.filter((u) => /^\/audio\/.+\.mp3$/.test(u)).length, page: urls.includes('/'), lesson: urls.includes('/lessons/recycling.js'), list: urls.includes('/audio/manifest.json') };
  }
  return out;
});
// look for a new version now; gives what became of it ('activated', or 'redundant' when its install failed)
const update = (page) => page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  const end = new Promise((res) => reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') res(w.state); });
  }, { once: true }));
  await reg.update();
  return end;
});

test.describe('updates', () => {
  test.use({ serviceWorkers: 'allow' });
  // a throwaway copy of the app on its own port, so a test can change the version and take files away
  const PORT = 3083, URL0 = 'http://localhost:' + PORT;
  let dir, srv;
  const up = async () => {
    srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: 'ignore' });
    for (let i = 0; i < 50; i++) { try { await fetch(URL0 + '/healthz'); return; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } }
  };
  const down = async () => { if (srv) { srv.kill(); await new Promise((r) => srv.on('exit', r)); srv = null; } };
  const version = (v) => {
    const f = path.join(dir, 'public', 'sw.js');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/const VERSION = 'ww-v\d+';/, "const VERSION = '" + v + "';"));
  };
  const gone = (rel) => fs.rmSync(path.join(dir, 'public', rel));
  // the app at ww-v900, installed for offline use with every clip saved
  const installed = async (page) => {
    await page.goto(URL0 + '/');
    await page.evaluate((s) => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }, WATSON);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await expect.poll(() => saved(page), { timeout: 60000 }).toEqual({ 'ww-v900': { clips: NCLIPS, page: true, lesson: true, list: true } });
  };
  test.beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-upd-'));
    fs.cpSync(path.join(ROOT, 'server.js'), path.join(dir, 'server.js'));
    fs.cpSync(path.join(ROOT, 'public'), path.join(dir, 'public'), { recursive: true });
    version('ww-v900');
    await up();
  });
  test.afterEach(async () => { await down(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} });

  test('an app file that fails to download: the install fails and the device keeps its old version, untouched', async ({ page }) => {
    test.setTimeout(120000);
    await installed(page);
    version('ww-v901');
    gone('lessons/recycling.js');   // one lesson file is missing on the server
    expect(await update(page)).toBe('redundant');
    expect(await saved(page)).toEqual({ 'ww-v900': { clips: NCLIPS, page: true, lesson: true, list: true } });   // nothing half-saved, nothing deleted
    expect(await page.evaluate(() => navigator.serviceWorker.controller.state)).toBe('activated');
  });

  test('a clip that fails to download does not cancel the update, and is saved later when it is played online', async ({ page }) => {
    test.setTimeout(120000);
    await installed(page);
    await page.evaluate(() => caches.open('ww-v900').then((c) => c.delete('/audio/005.mp3')));   // not saved on this device...
    const clip = fs.readFileSync(path.join(dir, 'public', 'audio', '005.mp3'));
    gone('audio/005.mp3');                                                                      // ...and not on the server either
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.clearBrowserCache');                                                // (nor in the browser's own download cache)
    version('ww-v901');
    expect(await update(page)).toBe('activated');
    // the update went through: the new copy has every app and lesson file and every other clip; the old copy is gone
    expect(await saved(page)).toEqual({ 'ww-v901': { clips: NCLIPS - 1, page: true, lesson: true, list: true } });
    // the clip is back on the server: the first time it is played online, it is saved
    fs.writeFileSync(path.join(dir, 'public', 'audio', '005.mp3'), clip);
    expect(await page.evaluate(() => fetch('/audio/005.mp3').then((r) => r.status))).toBe(200);
    await expect.poll(() => saved(page)).toEqual({ 'ww-v901': { clips: NCLIPS, page: true, lesson: true, list: true } });
  });

  test('the clips already saved are copied to the new version, with no download', async ({ page }) => {
    test.setTimeout(120000);
    await installed(page);
    for (const f of fs.readdirSync(path.join(dir, 'public', 'audio'))) if (f.endsWith('.mp3')) gone('audio/' + f);   // no clip can be downloaded
    await (await page.context().newCDPSession(page)).send('Network.clearBrowserCache');   // not even from the browser's own download cache
    version('ww-v901');
    expect(await update(page)).toBe('activated');
    expect(await saved(page)).toEqual({ 'ww-v901': { clips: NCLIPS, page: true, lesson: true, list: true } });
  });

  test('Grown-ups > Storage check counts the voice clips saved on this device', async ({ page }) => {
    test.setTimeout(120000);
    await installed(page);
    await tapStart(page);
    await grownUps(page);
    await expect(page.locator('#gStore')).toContainText('Voice clips saved: ' + NCLIPS + ' of ' + NCLIPS);
    await page.evaluate(() => caches.open('ww-v900').then((c) => c.delete('/audio/001.mp3')));
    await page.locator('#topBack').click();
    await expect(page.locator('#wMenu')).toBeVisible();
    await grownUps(page);
    await expect(page.locator('#gStClips')).toHaveText((NCLIPS - 1) + ' of ' + NCLIPS);
  });

  test('a new version is found when the app comes back on screen, waits during a lesson, and loads on the main menu', async ({ page }) => {
    test.setTimeout(120000);
    // the first visit: the service worker taking over is not a new version, so the page does not reload
    await page.goto(URL0 + '/');
    await page.evaluate(() => { window.firstPage = 1; });
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 30000 }).toBe(true);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.firstPage)).toBe(1);
    await installed(page);
    await tapStart(page);
    await page.locator('#mute').click();
    await page.locator('#wMenu [data-m="lessons"]').click();
    await page.locator('#lHub [data-lesson="winter"]').click();
    await expect(page.locator('#lPlay')).toHaveAttribute('data-step', '1', { timeout: 15000 });
    await page.evaluate(() => { window.samePage = 1; });
    let lists = 0;
    page.on('request', (r) => { if (new URL(r.url()).pathname === '/audio/manifest.json') lists++; });
    version('ww-v901');
    // the app comes back on screen: it looks for a new version, which installs and takes over
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect.poll(() => saved(page), { timeout: 60000 }).toEqual({ 'ww-v901': { clips: NCLIPS, page: true, lesson: true, list: true } });
    await expect.poll(() => lists).toBeGreaterThan(0);   // the new version's clip list is loaded
    await page.waitForTimeout(1500);
    // still the same page, the lesson still going
    expect(await page.evaluate(() => window.samePage)).toBe(1);
    await expect(page.locator('#lPlay')).toBeVisible();
    // back to the main menu: now it loads the new version
    const loaded = page.waitForEvent('load');
    await page.locator('#topBack').click();
    await page.locator('#topBack').click();
    await loaded;
    await expect(page.locator('#startBtn')).toBeVisible();
    expect(await page.evaluate(() => window.samePage)).toBeUndefined();
  });
});

test('the clip list that failed to load is asked for again the next time a line is spoken, at most every 30 s', async ({ page }) => {
  await page.clock.install();
  let lists = 0, ok = 0;
  page.on('request', (r) => { if (new URL(r.url()).pathname === '/audio/manifest.json') lists++; });
  page.on('response', (r) => { if (new URL(r.url()).pathname === '/audio/manifest.json' && r.status() === 200) ok++; });
  await page.route('**/audio/manifest.json', (r) => r.fulfill({ status: 404, body: '' }));
  await openWith(page, WATSON);
  await tapStart(page);
  await page.locator('#mute').click();
  const before = lists;
  expect(before).toBeGreaterThan(0);
  await page.unroute('**/audio/manifest.json');
  // a line within 30 s: not asked again yet
  await page.locator('#wMenu [data-m="learn"]').click();
  await expect(page.locator('#wPick')).toBeVisible();
  await page.waitForTimeout(300);
  expect(lists).toBe(before);
  // 30 s later, the next line asks again, and this time it loads
  await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  await page.clock.fastForward(31000);
  await page.locator('#wMenu [data-m="learn"]').click();
  await expect.poll(() => lists).toBe(before + 1);
  await expect.poll(() => ok).toBe(1);
});
