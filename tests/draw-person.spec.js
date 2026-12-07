// New Lessons: Draw a Person, part 1 (the hub card, the drawing area, Stage 1 stick person, Stage 2 face, hands and feet).
// Strokes are sent as pointer events in drawing units: the drawing area is 100 x 100 whatever its size on screen.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, WATSON } = require('./helpers');

const dp = (page) => page.locator('#dpPlay');
async function setup(page, opts) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (opts && opts.clock) await page.clock.install();
  await openWith(page, WATSON);
  await tapStart(page);
  await page.locator('#mute').click();
  await expect(page.locator('#mute')).toHaveText('Sound: off');
  await page.locator('#wMenu [data-m="lessons"]').click();
  await expect(page.locator('#lHub')).toBeVisible();
}
async function toDraw(page) {
  await page.locator('#lHub [data-lesson="draw-person"]').click();
  await expect(page.locator('#dpHub')).toBeVisible();
  await page.locator('#dpHub [data-activity="draw"]').click();
  await expect(dp(page)).toBeVisible();
}
async function ready(page) { await expect(dp(page)).toHaveAttribute('data-state', 'draw', { timeout: 20000 }); await expect(dp(page)).not.toHaveAttribute('data-busy', '1'); }
async function guide(page) { return JSON.parse(await dp(page).getAttribute('data-guide')); }

// points along a guide: lines and smiles start to end (or reversed); loops from any angle, either way round
function along(g, o) {
  o = o || {};
  const pts = [];
  if (g.type === 'line') for (let i = 0; i <= 20; i++) pts.push([g.a[0] + (g.b[0] - g.a[0]) * i / 20, g.a[1] + (g.b[1] - g.a[1]) * i / 20]);
  else if (g.type === 'smile') for (let i = 0; i <= 20; i++) { const t = i / 20, u = 1 - t; pts.push([u * u * g.a[0] + 2 * u * t * g.c[0] + t * t * g.b[0], u * u * g.a[1] + 2 * u * t * g.c[1] + t * t * g.b[1]]); }
  else if (g.type === 'loop') {
    const a0 = o.from == null ? -Math.PI / 2 : o.from, dir = o.clockwise ? 1 : -1;
    for (let i = 0; i <= 40; i++) { const a = a0 + dir * 2 * Math.PI * i / 40; pts.push([g.cx + g.rx * Math.cos(a), g.cy + g.ry * Math.sin(a)]); }
  } else pts.push(g.at.slice());
  return o.reverse ? pts.reverse() : pts;
}
// one stroke (pointer 1); extra: a second pointer that lands and moves partway through, and lifts before the first
async function stroke(page, pts, extra) {
  await page.locator('#dpCanvas').evaluate((cv, a) => {
    const r = cv.getBoundingClientRect(), k = r.width / 100;
    const ev = (type, p, id) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, bubbles: true, cancelable: true, clientX: r.left + p[0] * k, clientY: r.top + p[1] * k }));
    const P = a.pts, half = Math.floor(P.length / 2);
    ev('pointerdown', P[0], 1);
    for (let i = 1; i < P.length; i++) {
      if (a.extra && i === half) { const E = a.extra; ev('pointerdown', E[0], 2); E.slice(1).forEach((q) => ev('pointermove', q, 2)); ev('pointerup', E[E.length - 1], 2); }
      ev('pointermove', P[i], 1);
    }
    ev('pointerup', P[P.length - 1], 1);
  }, { pts, extra: extra || null });
}
async function pass(page, o) {
  await ready(page);
  const before = +(await dp(page).getAttribute('data-kept'));
  await stroke(page, along(await guide(page), o));
  await expect(dp(page)).toHaveAttribute('data-kept', String(before + 1));
}
async function stage1(page, o) {
  await expect(dp(page)).toHaveAttribute('data-stage', '1');
  for (let i = 0; i < 6; i++) await pass(page, o && o[i]);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish1', { timeout: 20000 });
}
async function stage2(page) {
  await expect(dp(page)).toHaveAttribute('data-stage', '2');
  for (let i = 0; i < 7; i++) await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish2', { timeout: 20000 });
}
const lsDump = (page) => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });

test('Draw a Person: the third card on the hub opens its own page; a big square drawing area with Back, Replay and Erase', async ({ page }) => {
  await setup(page);
  await expect(page.locator('#lHub .lcard')).toHaveCount(3);
  const card = page.locator('#lHub .lcard').nth(2);
  await expect(card).toHaveAttribute('data-lesson', 'draw-person');
  await expect(card.locator('b')).toHaveText('Draw a Person');
  await expect(card.locator('svg')).toHaveAttribute('aria-label', 'A stick person waving');
  await card.click();
  await expect(page.locator('#prompt')).toHaveText('Draw a Person');
  await expect(page.locator('#dpHub .lcard')).toHaveCount(1);
  await expect(page.locator('#dpHub [data-activity="draw"] b')).toHaveText('Draw a Person');
  await page.locator('#dpHub [data-activity="draw"]').click();
  await expect(page.locator('#dpSay')).toHaveText("Let's draw a stick person!");
  await ready(page);
  await expect(page.locator('#dpSay')).toHaveText('First, the head. Draw a circle.');
  expect((await guide(page)).type).toBe('loop');
  // square, inside the screen, sharp; only the drawing turns off touch scrolling
  const m = await page.evaluate(() => {
    const cv = document.getElementById('dpCanvas'), r = cv.getBoundingClientRect();
    return { w: r.width, h: r.height, right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight, px: cv.width, dpr: Math.min(devicePixelRatio, 2),
      ta: getComputedStyle(cv).touchAction, stage: getComputedStyle(document.getElementById('dpStage')).touchAction, side: getComputedStyle(document.querySelector('#dpPlay .lside')).touchAction };
  });
  expect(Math.abs(m.w - m.h)).toBeLessThan(1.5);
  expect(m.w).toBeGreaterThan(400);
  expect(m.right <= m.vw && m.bottom <= m.vh).toBe(true);
  expect(Math.abs(m.px - Math.round(m.w * m.dpr))).toBeLessThan(2);
  expect(m.ta).toBe('none');
  expect(m.stage).not.toBe('none'); expect(m.side).not.toBe('none');
  for (const id of ['#dpReplay', '#dpErase', '#topBack']) {
    const b = await page.locator(id).boundingBox();
    expect(b.height >= 64 || id === '#topBack').toBe(true);
    expect(b.width).toBeGreaterThanOrEqual(64);
  }
  // resizing keeps the drawing
  await pass(page);
  await page.setViewportSize({ width: 900, height: 700 });
  await expect(dp(page)).toHaveAttribute('data-kept', '1');
  const ink = await page.locator('#dpCanvas').evaluate((cv) => {
    const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 150 && d[i] < 100) n++;   /* his blue line */
    return { n, w: cv.width, css: cv.getBoundingClientRect().width };
  });
  expect(ink.n).toBeGreaterThan(200);
  expect(Math.abs(ink.w - Math.round(ink.css * Math.min(await page.evaluate(() => devicePixelRatio), 2)))).toBeLessThan(2);
});

test('strokes along each guide pass; lines also pass drawn backwards; a circle passes from another start going the other way', async ({ page }) => {
  test.setTimeout(90000);
  await setup(page);
  await toDraw(page);
  // head: starting at the right side, going clockwise
  await stage1(page, [{ from: 0, clockwise: true }, { reverse: true }, { reverse: true }, {}, { reverse: true }, {}]);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head body armL armR legL legR');
  await expect(page.locator('#dpSay')).toHaveText('You drew a stick person! Hooray! You did it!');
  await expect(page.locator('#dpAddFace')).toBeVisible();
  await expect(page.locator('#dpAddFace')).toHaveClass(/glow/);
  // a wobbly line also passes
  await page.locator('#dpAddFace').click();
  await ready(page);
  await expect(page.locator('#dpSay')).toHaveText('Tap two dots for the eyes.');
  for (let i = 0; i < 2; i++) await pass(page);
  await ready(page);
  const g = await guide(page); expect(g.type).toBe('smile');
  await stroke(page, along(g, { reverse: true }).map((p, i) => [p[0] + Math.sin(i) * 0.9, p[1] + Math.cos(i * 1.3) * 0.9]));
  await expect(dp(page)).toHaveAttribute('data-kept', '9');
  // hands: circles from the bottom, clockwise; feet: ovals from the left
  await ready(page); await stroke(page, along(await guide(page), { from: Math.PI / 2, clockwise: true })); await expect(dp(page)).toHaveAttribute('data-kept', '10');
  await pass(page);
  await ready(page); expect((await guide(page)).rx).toBeGreaterThan((await guide(page)).ry);
  await stroke(page, along(await guide(page), { from: Math.PI, clockwise: false })); await expect(dp(page)).toHaveAttribute('data-kept', '12');
  await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish2', { timeout: 20000 });
});

test('a scribble far from the guide misses: it fades, "Nice try!", no advance; two misses and the ghost draws it again', async ({ page }) => {
  await setup(page);
  await toDraw(page);
  await ready(page);
  const scribble = [];
  for (let i = 0; i < 30; i++) scribble.push([86 + 6 * Math.sin(i), 86 + 6 * Math.cos(i * 1.7)]);
  await stroke(page, scribble);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(page.locator('#dpSay')).toHaveText("Nice try! Let's try again.");
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await expect(dp(page)).toHaveAttribute('data-step', '1');
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
  // a straight line across the head is not a circle
  await stroke(page, [[38, 21], [50, 21], [62, 21]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await expect(dp(page)).toHaveAttribute('data-state', 'ghost', { timeout: 5000 });
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  // a line drawn somewhere else, on the body step
  await pass(page);
  await ready(page);
  await stroke(page, [[80, 20], [85, 50], [88, 80]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  // a tap far from the eye's dot, on Stage 2
  for (let i = 0; i < 5; i++) await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish1', { timeout: 20000 });
  await page.locator('#dpAddFace').click();
  await ready(page);
  await stroke(page, [[90, 90]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(dp(page)).toHaveAttribute('data-kept', '6');
});

test('a second finger or palm landing while he draws is ignored', async ({ page }) => {
  await setup(page);
  await toDraw(page);
  await ready(page);
  const palm = [[90, 90], [80, 85], [70, 80], [60, 92]];
  await stroke(page, along(await guide(page)), palm);
  await expect(dp(page)).toHaveAttribute('data-kept', '1');
  await expect(dp(page)).toHaveAttribute('data-miss', '0');
  // a second finger on its own while a stroke is in progress does not start a new line either
  await ready(page);
  const r = await page.locator('#dpCanvas').evaluate((cv) => {
    const b = cv.getBoundingClientRect(), k = b.width / 100, ev = (t, x, y, id) => cv.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true, clientX: b.left + x * k, clientY: b.top + y * k }));
    ev('pointerdown', 50, 34, 1); ev('pointermove', 50, 45, 1);
    ev('pointerdown', 10, 10, 7); ev('pointerup', 10, 10, 7);
    const mid = document.getElementById('dpPlay').getAttribute('data-miss');
    ev('pointermove', 50, 55, 1); ev('pointermove', 50, 64, 1); ev('pointerup', 50, 64, 1);
    return mid;
  });
  expect(r).toBe('0');
  await expect(dp(page)).toHaveAttribute('data-kept', '2');
});

test('idle 8 s: the ghost draws again with "Start at the dot.", at most 3 times per step', async ({ page }) => {
  test.setTimeout(90000);
  await setup(page, { clock: true });
  await toDraw(page);
  const until = async (state) => { for (let i = 0; i < 60; i++) { if ((await dp(page).getAttribute('data-state')) === state && !(await dp(page).getAttribute('data-busy'))) return; await page.clock.runFor(250); } throw new Error('never ' + state); };
  await until('draw');
  await expect(page.locator('#dpSay')).toHaveText('First, the head. Draw a circle.');
  await page.clock.runFor(7000);
  await expect(dp(page)).toHaveAttribute('data-nudges', '0');
  for (let n = 1; n <= 3; n++) {
    await page.clock.runFor(1200);
    await expect(dp(page)).toHaveAttribute('data-nudges', String(n));
    await expect(page.locator('#dpSay')).toHaveText('Start at the dot.');
    await expect(dp(page)).toHaveAttribute('data-state', 'ghost');
    await until('draw');
    if (n < 3) await page.clock.runFor(7000);
  }
  await page.clock.runFor(30000);
  await expect(dp(page)).toHaveAttribute('data-nudges', '3');
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
  // the next step counts again from 0
  await stroke(page, along(await guide(page)));
  await expect(dp(page)).toHaveAttribute('data-kept', '1');
  await until('draw');
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  await expect(dp(page)).toHaveAttribute('data-nudges', '0');
  await page.clock.runFor(8200);
  await expect(dp(page)).toHaveAttribute('data-nudges', '1');
});

test('both stages end to end; Replay, Erase and Back work; nothing is saved', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  const before = await lsDump(page);
  await toDraw(page);
  // Replay on Stage 1: a blank page, from the start
  await pass(page);
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  await page.locator('#dpReplay').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await expect(page.locator('#dpSay')).toHaveText("Let's draw a stick person!");
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '1');
  // Erase: this step's lines go and the step starts over
  await pass(page); await pass(page); await pass(page);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head body armL');
  await ready(page);
  await page.locator('#dpErase').click();
  await expect(dp(page)).toHaveAttribute('data-parts', 'head body');
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '3');
  await expect(dp(page)).toHaveAttribute('data-part', '0');
  for (let i = 0; i < 4; i++) await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish1', { timeout: 20000 });
  await expect(page.locator('#dpReplay')).toBeHidden();
  await page.locator('#dpAddFace').click();
  await expect(page.locator('#dpSay')).toHaveText("Now let's add a face!");
  // Replay on Stage 2 keeps the stick person
  await pass(page);
  await page.locator('#dpReplay').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '6');
  await stage2(page);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head body armL armR legL legR eyeL eyeR smile handL handR footL footR');
  await expect(page.locator('#dpSay')).toHaveText('You drew a friend! Hooray! You did it!');
  await expect(page.locator('#dpAgain')).toHaveText('Play again');
  await expect(page.locator('#dpToHub')).toHaveText('Back to Draw a Person');
  await expect(page.locator('#dpFin .lsoon')).toHaveText('More coming soon!');
  // Play again: a blank page, Stage 1
  await page.locator('#dpAgain').click();
  await expect(dp(page)).toHaveAttribute('data-stage', '1');
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await ready(page);
  // Back: the drawing -> the Draw a Person page -> New Lessons -> the menu
  await page.locator('#topBack').click();
  await expect(page.locator('#dpHub')).toBeVisible();
  await expect(dp(page)).toBeHidden();
  await page.locator('#dpHub [data-activity="draw"]').click();
  await ready(page);
  await page.locator('#topBack').click();
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub')).toBeVisible();
  await expect(page.locator('[data-lesson-view="draw-person"]')).toBeHidden();
  await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  expect(await lsDump(page)).toEqual(before);
});
