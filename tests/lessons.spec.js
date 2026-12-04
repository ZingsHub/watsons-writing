// New Lessons: the menu tile, the hub, and the Winter Gear lesson (Teach stage). Also: offline, any page falls back to the app's own page.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, WATSON } = require('./helpers');

const ORDER = 'pants boots coat zip hat scarf mitts';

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

test('the New Lessons tile opens the hub, with the top bar and Back', async ({ page }) => {
  await openWith(page, WATSON);
  await tapStart(page);
  await expect(page.locator('#wMenu [data-m="lessons"]')).toHaveText(/New Lessons/);
  await toHub(page);
  await expect(page.locator('#prompt')).toHaveText('New Lessons');
  await expect(page.locator('#lHub .lcard')).toHaveCount(1);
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
    // Now you try! only shows the note for grown-ups for now
    await page.locator('#lTry').click();
    await expect(page.locator('#lSoon')).toBeVisible();
    await expect(page.locator('#lSoon')).toContainText('Coming soon');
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

test('nothing is stored and nothing leaves the device', async ({ page }) => {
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
    await expect.poll(() => page.evaluate(async () => !!(await caches.match('/lessons/winter-gear.js')) && !!(await caches.match('/lessons/lessons-art.js')) && !!(await caches.match('/lessons/lessons.css'))), { timeout: 30000 }).toBe(true);
    // open another page online (the art preview): it must not become the saved app page
    await page.goto(URL0 + '/lessons-style.html');
    await expect(page.locator('.note')).toHaveText('Art preview, not part of the app.');
    await page.waitForTimeout(500);
    await down();   // offline
    for (const url of ['/', '/lessons-style.html', '/some/other/page']) {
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
