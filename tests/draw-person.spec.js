// New Lessons: Draw a Person, part 1 (the hub card, the drawing area, Stage 1 stick person, Stage 2 face, hands and feet).
// Strokes are sent as pointer events in drawing units: the drawing area is 100 x 100 whatever its size on screen.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON } = require('./helpers');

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
  } else if (g.type === 'box') {
    // round the box from any point (o.from: 0..1 of the way round), either way
    const C = [[g.x0, g.y0], [g.x0, g.y1], [g.x1, g.y1], [g.x1, g.y0]], per = [];
    for (let s = 0; s < 4; s++) { const a = C[s], b = C[(s + 1) % 4]; for (let j = 0; j < 12; j++) per.push([a[0] + (b[0] - a[0]) * j / 12, a[1] + (b[1] - a[1]) * j / 12]); }
    if (o.clockwise) per.reverse();
    const k = Math.floor((o.from || 0) * per.length), out = per.slice(k).concat(per.slice(0, k));
    out.push(out[0].slice());
    pts.push(...out);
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
  await expect(page.locator('#dpNext')).toBeVisible();
  await expect(page.locator('#dpNext')).toHaveText('Add a face!');
  await expect(page.locator('#dpNext')).toHaveClass(/glow/);
  // a wobbly line also passes
  await page.locator('#dpNext').click();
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
  await page.locator('#dpNext').click();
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

test('Stages 1 and 2 end to end, on to Stage 3; Replay, Erase and Back work; nothing is saved', async ({ page }) => {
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
  await page.locator('#dpNext').click();
  await expect(page.locator('#dpSay')).toHaveText("Now let's add a face!");
  // Replay on Stage 2 keeps the stick person
  await pass(page);
  await page.locator('#dpReplay').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '6');
  await stage2(page);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head body armL armR legL legR eyeL eyeR smile handL handR footL footR');
  await expect(page.locator('#dpSay')).toHaveText('You drew a friend! Hooray! You did it!');
  // Stage 2 now leads on to the box-body person, on a blank page
  await expect(page.locator('#dpNext')).toHaveText('Box body person!');
  await expect(page.locator('#dpNext')).toHaveClass(/glow/);
  await expect(page.locator('#dpFin')).toBeHidden();
  await page.locator('#dpNext').click();
  await expect(dp(page)).toHaveAttribute('data-stage', '3');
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

// ---------- part 2: Stage 3 (box body), Stage 4 (Decorate), Finish and stars ----------
const SKEY = 'ww_p_p1_stars_draw-person';
// Stage 1 and Stage 2, then on to Stage 3 (a blank page)
async function toStage3(page) {
  await toDraw(page);
  await stage1(page);
  await page.locator('#dpNext').click();
  await stage2(page);
  await expect(page.locator('#dpNext')).toHaveText('Box body person!');
  await page.locator('#dpNext').click();
  await expect(dp(page)).toHaveAttribute('data-stage', '3');
  await expect(page.locator('#dpSay')).toHaveText("Now let's draw a person with a box body!");
}
// Stage 3: the head (a circle, or his own head: { rx, ry }), then the box, arms, legs, eyes and smile
async function stage3(page, head) {
  await ready(page);
  if (head) {
    const g = await guide(page);
    await stroke(page, along(Object.assign({}, g, { rx: head.rx, ry: head.ry })));
    await expect(dp(page)).toHaveAttribute('data-kept', '1');
  } else await pass(page);
  for (let i = 0; i < 8; i++) await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish3', { timeout: 20000 });
  await expect(page.locator('#dpNext')).toHaveText('Decorate!');
}
// the color at a point of the drawing (in drawing units), after the next frames are drawn
async function rgbAt(page, x, y) {
  return page.locator('#dpCanvas').evaluate(async (cv, p) => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const d = cv.getContext('2d').getImageData(Math.round(p[0] * cv.width / 100), Math.round(p[1] * cv.height / 100), 1, 1).data;
    return [d[0], d[1], d[2]];
  }, [x, y]);
}
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 8);
// a whole run from the New Lessons hub to the Finish; returns data-star
async function fullRun(page, head) {
  await toStage3(page);
  await stage3(page, head);
  await page.locator('#dpNext').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await page.locator('#dpPick [data-shirt]').first().click();
  await page.locator('#dpDone').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'finish');
  const star = await dp(page).getAttribute('data-star');
  await page.locator('#dpToHub').click();
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub')).toBeVisible();
  return star;
}

test('the box: a box passes from any start, either way; a scribble fails; a circle fails twice and the 3rd miss is taken', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  await toStage3(page);
  await pass(page);   // the head
  await ready(page);
  await expect(page.locator('#dpSay')).toHaveText('Next, the body. Draw a box.');
  const g = await guide(page);
  expect(g.type).toBe('box');
  for (const o of [{ from: 0 }, { from: 0.4, clockwise: true }, { from: 0.15 }, { from: 0.7, clockwise: true }]) {
    await ready(page);
    await stroke(page, along(g, o));
    await expect(dp(page)).toHaveAttribute('data-parts', 'head box');
    await ready(page);   // on to the arms
    await expect(dp(page)).toHaveAttribute('data-step', '3');
    await expect(dp(page)).not.toHaveAttribute('data-auto', '1');
    // Erase goes back one step only when the step has lines; here: start the box again by erasing the arms' step, then Replay-free:
    await page.locator('#dpReplay').click();   // Stage 3 from the start: a blank page
    await expect(dp(page)).toHaveAttribute('data-kept', '0');
    await pass(page);
    await ready(page);
  }
  // a scribble far from the box
  const scribble = []; for (let i = 0; i < 30; i++) scribble.push([86 + 6 * Math.sin(i), 86 + 6 * Math.cos(i * 1.7)]);
  await stroke(page, scribble);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(dp(page)).toHaveAttribute('data-parts', 'head');
  // Erase starts the step over (misses back to 0); then a circle in the box's place: no corners
  await ready(page);
  await page.locator('#dpErase').click();
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-miss', '0');
  const circle = along({ type: 'loop', cx: (g.x0 + g.x1) / 2, cy: (g.y0 + g.y1) / 2, rx: 12, ry: 15 });
  await stroke(page, circle);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await ready(page);
  await stroke(page, along({ type: 'loop', cx: (g.x0 + g.x1) / 2, cy: (g.y0 + g.y1) / 2, rx: 12, ry: 15 }, { from: 0, clockwise: true }));
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await expect(dp(page)).toHaveAttribute('data-parts', 'head');
  await ready(page);   // the ghost drew the box again
  await stroke(page, circle);
  await expect(dp(page)).toHaveAttribute('data-auto', '1');
  await expect(dp(page)).toHaveAttribute('data-parts', 'head box');
  await expect(dp(page)).toHaveAttribute('data-state', 'ghost');   // the box, shown once
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '3');
});

test('Stage 3 and Decorate end to end: every shirt and skin color fills his own loops, hair recolors, hats go on; Replay and Back in every stage; one star', async ({ page }) => {
  test.setTimeout(150000);
  await setup(page);
  const before = await lsDump(page);
  await toStage3(page);
  // Stage 3: Replay starts it over on a blank page; Back goes to the Draw a Person page
  await pass(page);
  await page.locator('#dpReplay').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await expect(dp(page)).toHaveAttribute('data-stage', '3');
  await ready(page);
  await expect(page.locator('#dpSay')).toHaveText('First, the head. Draw a circle.');
  for (let i = 0; i < 6; i++) await pass(page);   // head, box, arms, legs
  await ready(page);
  await expect(page.locator('#dpSay')).toHaveText('Tap two dots for the eyes.');
  await expect(dp(page)).toHaveAttribute('data-step', '5');
  await pass(page); await pass(page);
  await ready(page);
  await expect(page.locator('#dpSay')).toHaveText('Draw a smile.');
  await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish3', { timeout: 20000 });
  await expect(dp(page)).toHaveAttribute('data-parts', 'head box armL armR legL legR eyeL eyeR smile');
  await expect(page.locator('#dpSay')).toHaveText('You drew a box body person! Hooray! You did it!');
  await expect(page.locator('#dpNext')).toHaveClass(/glow/);
  await page.locator('#dpNext').click();
  // Decorate
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await expect(page.locator('#dpSay')).toHaveText('Time to decorate! Pick a color for the shirt.');
  await expect(page.locator('#dpTabs .dtab')).toHaveCount(4);
  for (const [t, w] of [['shirt', 'Shirt'], ['skin', 'Skin'], ['hair', 'Hair'], ['hat', 'Hat']]) {
    const b = page.locator('#dpTabs [data-tab="' + t + '"]');
    await expect(b.locator('b')).toHaveText(w);
    await expect(b.locator('svg')).toBeVisible();
    const bb = await b.boundingBox(); expect(bb.width >= 64 && bb.height >= 64).toBe(true);
  }
  const body = [50, 51], headC = [50, 23];
  const shirts = page.locator('#dpPick [data-shirt]');
  await expect(shirts).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    const b = shirts.nth(i), c = await b.getAttribute('data-shirt'), bb = await b.boundingBox();
    expect(bb.width >= 64 && bb.height >= 64).toBe(true);
    await b.click();
    await expect(dp(page)).toHaveAttribute('data-shirt', c);
    expect(near(await rgbAt(page, ...body), hexRgb(c))).toBe(true);
  }
  await page.locator('#dpTabs [data-tab="skin"]').click();
  await expect(page.locator('#dpSay')).toHaveText('Pick a skin color.');
  const skins = page.locator('#dpPick [data-skin]');
  await expect(skins).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    const c = await skins.nth(i).getAttribute('data-skin');
    await skins.nth(i).click();
    expect(near(await rgbAt(page, ...headC), hexRgb(c))).toBe(true);
  }
  await page.locator('#dpTabs [data-tab="hair"]').click();
  await expect(page.locator('#dpSay')).toHaveText('Pick some hair.');
  await expect(page.locator('#dpPick [data-hair]')).toHaveCount(6);
  await expect(page.locator('#dpPick [data-hair-color]')).toHaveCount(8);
  await page.locator('#dpPick [data-hair="short"]').click();
  await expect(dp(page)).toHaveAttribute('data-hair', 'short');
  for (let i = 0; i < 8; i++) {
    const b = page.locator('#dpPick [data-hair-color]').nth(i), c = await b.getAttribute('data-hair-color');
    await b.click();
    await expect(dp(page)).toHaveAttribute('data-hair-color', c);
    expect(near(await rgbAt(page, 50, 23 - 0.9 * 11), hexRgb(c))).toBe(true);
  }
  await page.locator('#dpTabs [data-tab="hat"]').click();
  await expect(page.locator('#dpSay')).toHaveText('Pick a hat.');
  await expect(page.locator('#dpPick [data-hat]')).toHaveCount(5);
  for (const h of ['beanie', 'cap', 'crown', 'cowboy', 'none']) { await page.locator('#dpPick [data-hat="' + h + '"]').click(); await expect(dp(page)).toHaveAttribute('data-hat', h); }
  // Replay in Decorate takes everything off
  await page.locator('#dpPick [data-hat="crown"]').click();
  await page.locator('#dpReplay').click();
  await expect(dp(page)).not.toHaveAttribute('data-shirt', /./);
  await expect(dp(page)).not.toHaveAttribute('data-skin', /./);
  await expect(dp(page)).toHaveAttribute('data-hair', 'none');
  await expect(dp(page)).toHaveAttribute('data-hat', 'none');
  await expect(dp(page)).toHaveAttribute('data-tab', 'shirt');
  expect(near(await rgbAt(page, ...body), [255, 255, 255])).toBe(true);
  await expect(dp(page)).toHaveAttribute('data-kept', '9');   // his drawing stays
  // All done -> Finish: the star
  await page.locator('#dpPick [data-shirt]').nth(2).click();
  const done = page.locator('#dpDone');
  await expect(done).toHaveText('All done!');
  await done.click();
  await expect(dp(page)).toHaveAttribute('data-state', 'finish');
  await expect(dp(page)).toHaveAttribute('data-star', '1');
  await expect(page.locator('#dpSay')).toHaveText('What a great drawing! You earned a star!');
  await expect(page.locator('#dpFinStar')).toBeVisible();
  await expect(page.locator('#dpFinMsg')).toHaveText('You earned a star!');
  await expect(page.locator('#dpAgain')).toHaveText('Play again');
  await expect(page.locator('#dpToHub')).toHaveText('Back to Draw a Person');
  await expect(page.locator('#dpReplay')).toBeHidden();
  // Back from the Finish; the hub card shows the star
  await page.locator('#topBack').click();
  await expect(page.locator('#dpHub')).toBeVisible();
  await page.locator('#topBack').click();
  const card = page.locator('#lHub [data-lesson="draw-person"]');
  await expect(card.locator('.lstars i')).toHaveCount(3);
  await expect(card.locator('.lstars i.on')).toHaveCount(1);
  await expect(card.locator('.lstars small')).toHaveText('Total 1');
  // the only thing saved: the stars
  const after = await lsDump(page);
  expect(JSON.parse(after[SKEY])).toMatchObject({ today: 1, total: 1 });
  delete after[SKEY];
  expect(after).toEqual(before);
  // Play again: a blank page at Stage 1; Back from Stage 4 too
  await card.click();
  await page.locator('#dpHub [data-activity="draw"]').click();
  await expect(dp(page)).toHaveAttribute('data-stage', '1');
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
});

test('every hair style and hat goes on a small, a large and an oval head; three runs earn three stars', async ({ page }) => {
  test.setTimeout(300000);
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await setup(page);
  const heads = [{ rx: 6, ry: 6 }, { rx: 22, ry: 22 }, { rx: 8, ry: 12.5 }];
  for (let n = 0; n < heads.length; n++) {
    const h = heads[n];
    await toStage3(page);
    await stage3(page, h);
    await page.locator('#dpNext').click();
    await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
    // all combinations, checked at points inside the hair and the hat
    const bad = await page.evaluate(async (hd) => {
      const P = document.getElementById('dpPick'), cv = document.getElementById('dpCanvas'), out = [];
      const tab = (t) => document.querySelector('#dpTabs [data-tab="' + t + '"]').click();
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const at = (x, y) => { const d = cv.getContext('2d').getImageData(Math.round(x * cv.width / 100), Math.round(y * cv.height / 100), 1, 1).data; return [d[0], d[1], d[2]]; };
      const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), ok = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 10);
      tab('skin'); P.querySelector('[data-skin]').click();
      const HAT = { beanie: [-0.9, '#e8413a'], cap: [-0.9, '#2f74d0'], crown: [-1.1, '#ffc533'], cowboy: [-1.0, '#b27a45'] };
      for (const hair of ['short', 'long', 'curly', 'pigtails', 'spiky', 'none']) for (const hc of ['#26211d', '#f27ab6']) for (const hat of ['none', 'beanie', 'cap', 'crown', 'cowboy']) {
        tab('hair'); P.querySelector('[data-hair="' + hair + '"]').click(); P.querySelector('[data-hair-color="' + hc + '"]').click();
        tab('hat'); P.querySelector('[data-hat="' + hat + '"]').click();
        await frame();
        if (hat === 'none' && hair !== 'none') { const y = 23 - 0.9 * hd.ry; if (!ok(at(50, y), rgb(hc))) out.push(hair + ' ' + hc + ' at ' + y); }
        if (hat !== 'none') { const y = 23 + HAT[hat][0] * hd.ry; if (y > 1 && !ok(at(50, y), rgb(HAT[hat][1]))) out.push(hat + ' on ' + hair + ' at ' + y); }
      }
      return out;
    }, h);
    expect(bad).toEqual([]);
    await page.locator('#dpDone').click();
    await expect(dp(page)).toHaveAttribute('data-star', '1');
    const s = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), SKEY));
    expect(s).toMatchObject({ today: n + 1, total: n + 1 });
    await page.locator('#dpToHub').click();
    await page.locator('#topBack').click();
  }
  await expect(page.locator('#lHub [data-lesson="draw-person"] .lstars i.on')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('stars: none after 3 in a day; a new day starts today at 0 and keeps the total', async ({ page }) => {
  test.setTimeout(200000);
  await setup(page);
  const today = await page.evaluate(() => { const t = new Date(), z = (n) => (n < 10 ? '0' : '') + n; return t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate()); });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SKEY, JSON.stringify({ day: today, today: 3, total: 3 })]);
  expect(await fullRun(page)).toBe('0');   // the 4th run today
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), SKEY))).toEqual({ day: today, today: 3, total: 3 });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SKEY, JSON.stringify({ day: '2020-01-01', today: 3, total: 3 })]);
  expect(await fullRun(page)).toBe('1');
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), SKEY))).toEqual({ day: today, today: 1, total: 4 });
  await expect(page.locator('#lHub [data-lesson="draw-person"] .lstars i.on')).toHaveCount(1);
  await expect(page.locator('#lHub [data-lesson="draw-person"] .lstars small')).toHaveText('Total 4');
});

test('Reset progress clears the draw-person stars of the child playing; the share file does not have them', async ({ page }, info) => {
  const fs = require('fs');
  const S = JSON.stringify({ day: '2026-12-01', today: 2, total: 7 });
  const two = Object.assign({}, WATSON, {
    ww_profiles: JSON.stringify({ v: 1, cur: 'p1', list: [{ id: 'p1', name: 'Watson', face: 0 }, { id: 'p2', name: 'Maya', face: 3 }] }),
    ww_p_p2_meta: JSON.stringify({ name: 'Maya', face: 3 }),
    [SKEY]: S, 'ww_p_p2_stars_draw-person': S,
  });
  const watson = async () => {
    await expect(page.locator('#pPick')).toBeVisible();
    await page.locator('#pFaces .pkid', { hasText: 'Watson' }).click();
    await expect(page.locator('#wMenu')).toBeVisible();
  };
  await openWith(page, two);
  await watson();
  await grownUps(page);
  await page.locator('#gShareBtn').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#gShareKids .pkid').first().click()]);
  const file = info.outputPath(dl.suggestedFilename());
  await dl.saveAs(file);
  expect(fs.readFileSync(file, 'utf8')).not.toMatch(/stars_|draw-person/i);
  await page.reload();
  await watson();
  await grownUps(page);
  await page.locator('#gReset').click();
  await page.locator('#gErase').click();
  await expect(page.locator('#gDone')).toBeVisible();
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), SKEY)).toBe(null);
  expect(await page.evaluate(() => localStorage.getItem('ww_p_p2_stars_draw-person'))).toBe(S);
});
