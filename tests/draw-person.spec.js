// New Lessons: Draw a Person. Stage 1 is the teacher's stick person in 11 steps and 3 chapters (Face: head, eyes, nose, smile,
// ears; Upper body: body, arms, hands, fingers; Legs and feet); Stage 2 the box-body person; Stage 3 Decorate; then the Finish.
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
const kept = async (page) => +(await dp(page).getAttribute('data-kept'));

const quad = (a, c, b, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
// points along a guide: lines, smiles and ears start to end (or reversed); loops from any angle, either way round
function along(g, o) {
  o = o || {};
  const pts = [];
  if (g.type === 'line') for (let i = 0; i <= 20; i++) pts.push([g.a[0] + (g.b[0] - g.a[0]) * i / 20, g.a[1] + (g.b[1] - g.a[1]) * i / 20]);
  else if (g.type === 'smile' || g.type === 'ear') for (let i = 0; i <= 20; i++) pts.push(quad(g.a, g.c, g.b, i / 20));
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
const seg = (a, b, n) => { const out = []; n = n || 8; for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return out; };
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
// one part along its guide; a hand's fingers are five strokes (in the order given, or in order)
async function pass(page, o) {
  await ready(page);
  const before = await kept(page), g = await guide(page);
  if (g.type === 'fingers') {
    const order = (o && o.order) || [0, 1, 2, 3, 4];
    let n = 0;
    for (const i of order) { if (g.f[i].done) continue; await stroke(page, seg(g.f[i].a, g.f[i].b)); n++; await expect(dp(page)).toHaveAttribute('data-kept', String(before + n)); }
    return;
  }
  await stroke(page, along(g, o));
  await expect(dp(page)).toHaveAttribute('data-kept', String(before + 1));
}
const PARTS1 = 'head eyeL eyeR nose smile earL earR body armL armR handL handR fingL fingL fingL fingL fingL fingR fingR fingR fingR fingR legL legR footL footR';
// parts until the given step (1..11) is the current one
async function toStep(page, n) { for (let i = 0; i < 40; i++) { await ready(page); if (+(await dp(page).getAttribute('data-step')) >= n) return; await pass(page); } throw new Error('never step ' + n); }
async function stage1(page) {
  await expect(dp(page)).toHaveAttribute('data-stage', '1');
  while ((await kept(page)) < 26) await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish1', { timeout: 20000 });
  await expect(dp(page)).toHaveAttribute('data-parts', PARTS1);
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
  const g = await guide(page);
  expect(g.type).toBe('loop');
  expect(g.ry).toBeGreaterThan(g.rx);   // a big oval, a little taller than wide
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
  // the step dots: 11, in three colored chapter groups (5, 4 and 2)
  const groups = page.locator('#dpDots .dchap');
  await expect(groups).toHaveCount(3);
  for (const [i, n, name] of [[0, 5, 'Face'], [1, 4, 'Upper body'], [2, 2, 'Legs and feet']]) {
    await expect(groups.nth(i).locator('i')).toHaveCount(n);
    await expect(groups.nth(i)).toHaveAttribute('aria-label', name);
  }
  const bg = await groups.evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor));
  expect(new Set(bg).size).toBe(3);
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

test('Stage 1 end to end through all 11 steps, in the teacher\'s order; lines backwards, loops from another start, a wobbly smile', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  await toDraw(page);
  const says = [];
  const step = async (fn) => { await ready(page); says.push(await page.locator('#dpSay').textContent()); await fn(); };
  await step(() => pass(page, { from: 0, clockwise: true }));   // head: starting at the right side, going clockwise
  await step(async () => { await pass(page); await pass(page); });   // two eyes
  await step(async () => { expect((await guide(page)).type).toBe('dot'); await pass(page); });   // the nose
  await step(async () => {   // a wobbly smile, drawn backwards
    const sm = await guide(page); expect(sm.type).toBe('smile');
    await stroke(page, along(sm, { reverse: true }).map((p, i) => [p[0] + Math.sin(i) * 0.9, p[1] + Math.cos(i * 1.3) * 0.9]));
    await expect(dp(page)).toHaveAttribute('data-kept', '5');
  });
  await step(async () => { await pass(page); await pass(page, { reverse: true }); });   // ears
  await step(async () => { const g = await guide(page); expect(g.type).toBe('loop'); expect(g.ry).toBeGreaterThan(g.rx); await pass(page, { from: Math.PI / 2, clockwise: true }); });
  await step(async () => { await pass(page, { reverse: true }); await pass(page); });   // arms
  await step(async () => { await pass(page, { from: Math.PI / 2, clockwise: true }); await pass(page); });   // hands
  await step(async () => { await pass(page, { order: [4, 0, 2, 1, 3] }); await pass(page, { order: [2, 4, 3, 1, 0] }); });   // fingers, any order
  await step(async () => { await pass(page); await pass(page, { reverse: true }); });   // legs
  await step(async () => { const g = await guide(page); expect(g.rx).toBeGreaterThan(g.ry); await pass(page, { from: Math.PI, clockwise: false }); await pass(page); });   // the feet stay ovals
  await expect(dp(page)).toHaveAttribute('data-state', 'finish1', { timeout: 20000 });
  expect(says).toEqual(['First, the head. Draw a circle.', 'Tap two dots for the eyes.', 'Now the nose. Tap one dot.', 'Draw a smile.',
    'Now the ears. Draw a little curve on each side.', 'Next, the body. Draw a big oval.', 'Now the arms. Draw a line for each arm.',
    'Now the hands. Draw a little circle for each hand.', 'Now the fingers. Draw five little lines on each hand.',
    'Last, the legs. Draw a line for each leg.', 'Now the feet. Draw a little oval for each foot.']);
  await expect(dp(page)).toHaveAttribute('data-parts', PARTS1);
  await expect(page.locator('#dpSay')).toHaveText('You drew a stick person! Hooray! You did it!');
  await expect(page.locator('#dpNext')).toBeVisible();
  await expect(page.locator('#dpNext')).toHaveText('Box body person!');
  await expect(page.locator('#dpNext')).toHaveClass(/glow/);
  await expect(page.locator('#dpDots i.done')).toHaveCount(11);
});

test('the guides follow what he drew: ears on his head, arms on his body, hands and fingers at his arms, legs and feet below his body', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  await toDraw(page);
  // a smaller head, to the right
  await ready(page);
  const hd = { type: 'loop', cx: 56, cy: 18, rx: 8, ry: 10 };
  await stroke(page, along(hd)); await expect(dp(page)).toHaveAttribute('data-kept', '1');
  await toStep(page, 5);
  const e = await guide(page);
  expect(e.type).toBe('ear'); expect(e.side).toBe(-1);
  for (const p of [e.a, e.b]) expect(Math.abs(Math.hypot((p[0] - hd.cx) / hd.rx, (p[1] - hd.cy) / hd.ry) - 1)).toBeLessThan(0.12);   // on his head
  expect(e.a[0]).toBeLessThan(hd.cx); expect(Math.min(e.a[1], e.b[1])).toBeLessThan(hd.cy); expect(e.a[1]).toBeLessThan(e.b[1]);
  await toStep(page, 6);
  const bg = await guide(page);
  expect(bg.cx).toBeCloseTo(hd.cx, 0); expect(bg.cy - bg.ry).toBeGreaterThan(hd.cy + hd.ry - 1);   // under his head
  // a wider body, drawn lower
  const body = { type: 'loop', cx: 56, cy: 50, rx: 14, ry: 15 };
  await ready(page); await stroke(page, along(body)); await expect(dp(page)).toHaveAttribute('data-kept', '8');
  await ready(page);
  const a = await guide(page);
  expect(a.type).toBe('line');
  expect(Math.abs(Math.hypot((a.a[0] - body.cx) / body.rx, (a.a[1] - body.cy) / body.ry) - 1)).toBeLessThan(0.1);   // on his body's side
  expect(a.a[1]).toBeLessThan(body.cy); expect(a.a[1]).toBeGreaterThan(body.cy - body.ry);   // a bit below the top
  const ang = Math.atan2(a.a[1] - a.b[1], a.a[0] - a.b[0]) * 180 / Math.PI;   // up and out to the left, about 35 degrees
  expect(Math.abs(ang - 35)).toBeLessThan(3);
  // his left arm a bit steeper than the guide: the hand follows HIS arm
  await stroke(page, seg(a.a, [a.b[0] + 2, a.b[1] - 4], 16)); await expect(dp(page)).toHaveAttribute('data-kept', '9');
  await pass(page);
  await ready(page);
  const h = await guide(page);
  expect(Math.hypot(h.cx - (a.b[0] + 2), h.cy - (a.b[1] - 4))).toBeLessThan(6);
  await pass(page); await pass(page);
  await ready(page);
  const f = await guide(page);
  expect(f.type).toBe('fingers'); expect(f.f).toHaveLength(5);
  expect(Math.hypot(f.hand.cx - h.cx, f.hand.cy - h.cy)).toBeLessThan(1.5);
  // every finger points away from the arm (out of the hand, on the far side from the body)
  for (const x of f.f) {
    const out = [x.b[0] - x.a[0], x.b[1] - x.a[1]], toArm = [a.a[0] - f.hand.cx, a.a[1] - f.hand.cy];
    expect(out[0] * toArm[0] + out[1] * toArm[1]).toBeLessThan(0);
  }
  await pass(page); await pass(page);
  await ready(page);
  const l = await guide(page);
  expect(Math.abs(Math.hypot((l.a[0] - body.cx) / body.rx, (l.a[1] - body.cy) / body.ry) - 1)).toBeLessThan(0.1);
  expect(l.a[1]).toBeGreaterThan(body.cy + 0.8 * body.ry);   // from the bottom of his body
});

test('ears: a curve bulging out passes on either side, either way; bulging in, far from the head or on the wrong side misses', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  await toDraw(page);
  await toStep(page, 5);
  await expect(page.locator('#dpSay')).toHaveText('Now the ears. Draw a little curve on each side.');
  const L1 = await guide(page);
  const inward = (g) => { const m = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2]; return along(Object.assign({}, g, { c: [2 * m[0] - g.c[0], 2 * m[1] - g.c[1]] })); };
  const moved = (g, dx) => along(g).map((p) => [p[0] + dx, p[1]]);
  // bulging in: a miss; far from the head: a miss
  await stroke(page, inward(L1));
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(page.locator('#dpSay')).toHaveText("Nice try! Let's try again.");
  await expect(dp(page)).toHaveAttribute('data-kept', '5');
  await stroke(page, moved(L1, -16));
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await ready(page);   // the ghost drew it again
  // the left ear drawn top to bottom, then the right ear bottom to top
  await stroke(page, along(L1));
  await expect(dp(page)).toHaveAttribute('data-parts', /earL$/);
  await ready(page);
  const R1 = await guide(page);
  expect(R1.side).toBe(1);
  // the left ear's curve again, for the right ear: the wrong side
  await stroke(page, along(L1));
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await stroke(page, inward(R1));
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await ready(page);
  await stroke(page, along(R1, { reverse: true }));
  await expect(dp(page)).toHaveAttribute('data-parts', /earL earR$/);
  // the other way round, after Erase: left bottom to top, right top to bottom
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '6');
  await page.locator('#dpReplay').click();
  await toStep(page, 5);
  const L2 = await guide(page);
  await stroke(page, along(L2, { reverse: true }));
  await expect(dp(page)).toHaveAttribute('data-parts', /earL$/);
  await ready(page);
  await page.locator('#dpErase').click();   // Erase: this step's ears go, the step starts over
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head eyeL eyeR nose smile');
  await pass(page, { reverse: true }); await pass(page);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head eyeL eyeR nose smile earL earR');
});

test('fingers: five short lines in any order; a long line or one far from the hand misses; after 3 misses any short line from the hand counts', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  await toDraw(page);
  await toStep(page, 9);
  await expect(page.locator('#dpSay')).toHaveText('Now the fingers. Draw five little lines on each hand.');
  let g = await guide(page);
  expect(g.type).toBe('fingers'); expect(g.f).toHaveLength(5);
  const lens = g.f.map((f) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]));
  lens.forEach((l) => { expect(l).toBeGreaterThan(3); expect(l).toBeLessThan(15); });
  // any order; each line takes one finger, and the guide shows the ones left
  const order = [3, 0, 4, 2, 1];
  for (let n = 0; n < 5; n++) {
    const f = g.f[order[n]];
    await stroke(page, seg(f.b, f.a));   // drawn from the tip in to the hand: also fine
    await expect(dp(page)).toHaveAttribute('data-kept', String(12 + n + 1));
    if (n < 4) {
      await expect(dp(page)).toHaveAttribute('data-fingers', String(n + 1));
      await expect(dp(page)).toHaveAttribute('data-state', 'draw');
      expect((await guide(page)).f[order[n]].done).toBe(true);
    }
  }
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-parts', /handR fingL fingL fingL fingL fingL$/);
  // the right hand
  g = await guide(page);
  const c = [g.hand.cx, g.hand.cy], u = (f) => { const d = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); return [(f.b[0] - f.a[0]) / d, (f.b[1] - f.a[1]) / d]; };
  const mid = g.f[2], dm = u(mid);
  // a long line out of the hand
  await stroke(page, seg(mid.a, [mid.a[0] + dm[0] * 25, mid.a[1] + dm[1] * 25], 20));
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(dp(page)).toHaveAttribute('data-kept', '17');
  // a short line far from the hand
  await stroke(page, seg([50, 90], [55, 90]));
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await ready(page);
  // a short line from the hand pointing back toward the body: no finger there
  const back = [c[0] - dm[0] * (g.hand.r + 1), c[1] - dm[1] * (g.hand.r + 1)];
  await stroke(page, seg(back, [back[0] - dm[0] * 6, back[1] - dm[1] * 6]));
  await expect(dp(page)).toHaveAttribute('data-miss', '3');
  await expect(dp(page)).toHaveAttribute('data-kept', '17');
  // after 3 misses on this hand, the same short line from the hand counts as a finger
  await ready(page);
  await stroke(page, seg(back, [back[0] - dm[0] * 6, back[1] - dm[1] * 6]));
  await expect(dp(page)).toHaveAttribute('data-kept', '18');
  await expect(dp(page)).toHaveAttribute('data-fingers', '1');
  // still no long lines
  await stroke(page, seg(mid.a, [mid.a[0] + dm[0] * 25, mid.a[1] + dm[1] * 25], 20));
  await expect(dp(page)).toHaveAttribute('data-kept', '18');
  await ready(page);
  await pass(page);
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '10');
  await expect(page.locator('#dpSay')).toHaveText('Last, the legs. Draw a line for each leg.');
});

test('chapters: Face, Upper body, Legs and feet change on their own with a small hop, no words, no button and nothing saved', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  const before = await lsDump(page);
  await toDraw(page);
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-chapter', '1');
  await toStep(page, 5);
  await expect(dp(page)).toHaveAttribute('data-chapter', '1');
  await pass(page); await pass(page);
  // the end of the Face chapter: a pause with a hop, then Upper body starts by itself
  await expect(dp(page)).toHaveAttribute('data-state', 'chapter', { timeout: 5000 });
  const words = await page.locator('#dpSay').textContent();
  await expect(page.locator('#dpNext')).toBeHidden();
  await expect(page.locator('#dpPlay .lside button:visible')).toHaveCount(2);   // only Replay and Erase
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-chapter', '2');
  await expect(dp(page)).toHaveAttribute('data-step', '6');
  await expect(page.locator('#dpSay')).toHaveText('Next, the body. Draw a big oval.');
  expect(words).toBe('Now the ears. Draw a little curve on each side.');   // nothing new said for the chapter
  await expect(page.locator('#dpDots .dchap[data-ch="1"] i.done')).toHaveCount(5);
  await toStep(page, 10);
  await expect(dp(page)).toHaveAttribute('data-chapter', '3');
  await expect(page.locator('#dpDots .dchap[data-ch="2"] i.done')).toHaveCount(4);
  expect(await lsDump(page)).toEqual(before);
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
  await stroke(page, [[40, 17], [50, 17], [60, 17]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await expect(dp(page)).toHaveAttribute('data-state', 'ghost', { timeout: 5000 });
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  // a tap far from the eye's dot
  await pass(page);
  await ready(page);
  await stroke(page, [[90, 90]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  // the nose: a tap far away misses; a short scribble on the dot counts
  await pass(page); await pass(page);
  await ready(page);
  const n = (await guide(page)).at;
  await stroke(page, [[n[0] + 15, n[1]]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await stroke(page, [[n[0] - 1.5, n[1] - 1], [n[0] + 1.5, n[1]], [n[0] - 1, n[1] + 1.5]]);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head eyeL eyeR nose');
  // the body: a line somewhere else misses
  await toStep(page, 6);
  await stroke(page, [[80, 20], [85, 50], [88, 80]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(dp(page)).toHaveAttribute('data-step', '6');
});

test('a second finger or palm landing while he draws is ignored', async ({ page }) => {
  await setup(page);
  await toDraw(page);
  await ready(page);
  const palm = [[90, 90], [80, 85], [70, 80], [60, 92]];
  await stroke(page, along(await guide(page)), palm);
  await expect(dp(page)).toHaveAttribute('data-kept', '1');
  await expect(dp(page)).toHaveAttribute('data-miss', '0');
  // a second finger on its own while a stroke is in progress does not start a new line either (on the left eye)
  await ready(page);
  const at = (await guide(page)).at;
  const r = await page.locator('#dpCanvas').evaluate((cv, at) => {
    const b = cv.getBoundingClientRect(), k = b.width / 100, ev = (t, x, y, id) => cv.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true, clientX: b.left + x * k, clientY: b.top + y * k }));
    ev('pointerdown', at[0], at[1], 1);
    ev('pointerdown', 10, 90, 7); ev('pointerup', 10, 90, 7);
    const mid = document.getElementById('dpPlay').getAttribute('data-miss');
    ev('pointerup', at[0], at[1], 1);
    return mid;
  }, at);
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

test('Stage 1 end to end, on to Stage 2; Replay, Erase and Back work; nothing is saved', async ({ page }) => {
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
  // Erase: this step's lines go and the step starts over (one eye drawn)
  await pass(page); await pass(page);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head eyeL');
  await ready(page);
  await page.locator('#dpErase').click();
  await expect(dp(page)).toHaveAttribute('data-parts', 'head');
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  await expect(dp(page)).toHaveAttribute('data-part', '0');
  await stage1(page);
  await expect(page.locator('#dpReplay')).toBeHidden();
  await page.locator('#dpNext').click();
  // Stage 2: the box-body person, on a blank page
  await expect(dp(page)).toHaveAttribute('data-stage', '2');
  await expect(page.locator('#dpSay')).toHaveText("Now let's draw a person with a box body!");
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await expect(page.locator('#dpDots .dchap')).toHaveCount(1);
  await expect(page.locator('#dpDots i')).toHaveCount(5);
  await ready(page);
  await expect(dp(page)).not.toHaveAttribute('data-chapter', /./);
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

// ---------- Stage 2 (box body), Stage 3 (Decorate), Finish and stars ----------
const SKEY = 'ww_p_p1_stars_draw-person';
// Stage 1, then on to Stage 2 (a blank page)
async function toStage2(page) {
  await toDraw(page);
  await stage1(page);
  await expect(page.locator('#dpNext')).toHaveText('Box body person!');
  await page.locator('#dpNext').click();
  await expect(dp(page)).toHaveAttribute('data-stage', '2');
  await expect(page.locator('#dpSay')).toHaveText("Now let's draw a person with a box body!");
}
// Stage 2: the head (a circle, or his own head: { rx, ry }), then the box, arms, legs, eyes and smile
async function boxStage(page, head) {
  await ready(page);
  if (head) {
    const g = await guide(page);
    await stroke(page, along(Object.assign({}, g, { rx: head.rx, ry: head.ry })));
    await expect(dp(page)).toHaveAttribute('data-kept', '1');
  } else await pass(page);
  for (let i = 0; i < 8; i++) await pass(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'finish2', { timeout: 20000 });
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
  await toStage2(page);
  await boxStage(page, head);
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
  await toStage2(page);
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
    await page.locator('#dpReplay').click();   // Stage 2 from the start: a blank page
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

test('Stage 2 (box body) and Decorate end to end: every shirt and skin color fills his own loops, hair recolors, hats go on; Replay and Back in every stage; one star', async ({ page }) => {
  test.setTimeout(150000);
  await setup(page);
  const before = await lsDump(page);
  await toStage2(page);
  // Stage 2: Replay starts it over on a blank page; Back goes to the Draw a Person page
  await pass(page);
  await page.locator('#dpReplay').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await expect(dp(page)).toHaveAttribute('data-stage', '2');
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
  await expect(dp(page)).toHaveAttribute('data-state', 'finish2', { timeout: 20000 });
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
  // Play again: a blank page at Stage 1; Back from Decorate too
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
    await toStage2(page);
    await boxStage(page, h);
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
