// New Lessons: Draw a Person. Stage 1 is the teacher's stick person in 11 steps and 3 chapters (Face: head, eyes, nose, smile,
// ears; Upper body: body, arms, hands, fingers; Legs and feet), with no ghost pen and no waiting; Stage 2 is Decorate on the
// stick person he drew (shirt, skin, hair, hat, glasses, dress, and a Draw tab); then the Finish and its star.
// Strokes are sent as pointer events in drawing units. The drawing area shows the units in its data-view ("x0 y0 w h"): exactly
// 0..100 both ways when square (a tablet), and the person's frame (x 8..92, y 0..100) with extra room when upright or wide (a phone).
// Every test fixes the date (page.clock), so the stars can't change day near midnight.
const { test, expect } = require('@playwright/test');
const { openWith, tapStart, grownUps, WATSON } = require('./helpers');

const DAY = new Date('2026-06-15T10:00:00');
const dp = (page) => page.locator('#dpPlay');
async function setup(page, opts) {
  opts = opts || {};
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (opts.clock) await page.clock.install({ time: DAY });
  else await page.clock.setFixedTime(DAY);
  if (opts.init) await page.addInitScript(opts.init);
  await openWith(page, WATSON);
  await tapStart(page);
  if (!opts.sound) {
    await page.locator('#mute').click();
    await expect(page.locator('#mute')).toHaveText('Sound: off');
  }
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
  } else pts.push(g.at.slice());
  return o.reverse ? pts.reverse() : pts;
}
const seg = (a, b, n) => { const out = []; n = n || 8; for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return out; };
// one stroke (pointer 1); extra: a second pointer that lands and moves partway through, and lifts before the first
async function stroke(page, pts, extra) {
  await page.locator('#dpCanvas').evaluate((cv, a) => {
    const r = cv.getBoundingClientRect(), v = document.getElementById('dpPlay').getAttribute('data-view').split(' ').map(Number);
    const ev = (type, p, id) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, bubbles: true, cancelable: true,
      clientX: r.left + (p[0] - v[0]) / v[2] * r.width, clientY: r.top + (p[1] - v[1]) / v[3] * r.height }));
    const P = a.pts, half = Math.floor(P.length / 2);
    ev('pointerdown', P[0], 1);
    for (let i = 1; i < P.length; i++) {
      if (a.extra && i === half) { const E = a.extra; ev('pointerdown', E[0], 2); E.slice(1).forEach((q) => ev('pointermove', q, 2)); ev('pointerup', E[E.length - 1], 2); }
      ev('pointermove', P[i], 1);
    }
    ev('pointerup', P[P.length - 1], 1);
  }, { pts, extra: extra || null });
}
// one part along its guide; a hand's fingers are five strokes (in the order given, or in order). o.size: [sx, sy] to draw a loop
// bigger or smaller than its guide (his own head or body). Gives the guide, as drawn
async function pass(page, o) {
  o = o || {};
  await ready(page);
  const before = await kept(page);
  let g = await guide(page);
  if (g.type === 'fingers') {
    const order = o.order || [0, 1, 2, 3, 4];
    let n = 0;
    for (const i of order) { if (g.f[i].done) continue; await stroke(page, seg(g.f[i].a, g.f[i].b)); n++; await expect(dp(page)).toHaveAttribute('data-kept', String(before + n)); }
    return g;
  }
  if (o.size) g = Object.assign({}, g, { rx: g.rx * o.size[0], ry: g.ry * o.size[1] });
  await stroke(page, along(g, o));
  await expect(dp(page)).toHaveAttribute('data-kept', String(before + 1));
  return g;
}
const PARTS1 = 'head eyeL eyeR nose smile earL earR body armL armR handL handR fingL fingL fingL fingL fingL fingR fingR fingR fingR fingR legL legR footL footR';
// parts until the given step (1..11) is the current one
async function toStep(page, n) { for (let i = 0; i < 40; i++) { await ready(page); if (+(await dp(page).getAttribute('data-step')) >= n) return; await pass(page); } throw new Error('never step ' + n); }
// the whole stick person; shape: { head: [sx, sy], body: [sx, sy] } draws his head and body another size. Gives his head and body
async function stage1(page, shape) {
  await expect(dp(page)).toHaveAttribute('data-stage', '1');
  const drawn = {};
  while ((await kept(page)) < 26) {
    const step = await dp(page).getAttribute('data-step');
    const o = shape && step === '1' ? { size: shape.head } : shape && step === '6' ? { size: shape.body } : {};
    const g = await pass(page, o);
    if (step === '1') drawn.head = g;
    if (step === '6') drawn.body = g;
  }
  await expect(dp(page)).toHaveAttribute('data-state', 'finish1', { timeout: 20000 });
  await expect(dp(page)).toHaveAttribute('data-parts', PARTS1);
  return drawn;
}
async function toDecorate(page, shape) {
  await toDraw(page);
  const drawn = await stage1(page, shape);
  await expect(page.locator('#dpNext')).toHaveText('Decorate!');
  await page.locator('#dpNext').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await expect(dp(page)).toHaveAttribute('data-stage', '2');
  return drawn;
}
const lsDump = (page) => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
const SKEY = 'ww_p_p1_stars_draw-person';
// ---------- Build your own: a whole stick person drawn freely, as strokes in drawing units ----------
// o: head [cx, cy, rx, ry]; body [rx, ry]; armAt: where the arms leave the body (0 top .. 1 bottom); armUp: degrees above level;
// armLen; legLen; wob: wobbly lines; inward: arms and legs drawn from the hand / foot in to the body; cw: loops the other way round;
// oneArm / oneLeg: both arms (both legs) as one line through the body; drop: part names left out
function person(o) {
  o = Object.assign({ head: [50, 17, 10, 12], body: [11, 14], armAt: 0.2, armUp: 35, armLen: 17, legLen: 22, wob: false }, o || {});
  const [hx, hy, hrx, hry] = o.head, [brx, bry] = o.body, bx = hx, by = hy + hry + 1 + bry, W = o.wob;
  const jig = (pts) => W ? pts.map((p, i) => [p[0] + Math.sin(i * 1.7) * 0.5, p[1] + Math.cos(i * 1.3) * 0.5]) : pts;
  const loop = (cx, cy, rx, ry, from) => { const out = []; for (let i = 0; i <= 42; i++) { const a = (from || -Math.PI / 2) + (o.cw ? 1 : -1) * 2 * Math.PI * i / 40, w = 1 + (W ? 0.07 * Math.sin(i * 0.9) : 0); out.push([cx + rx * w * Math.cos(a), cy + ry * w * Math.sin(a)]); } return jig(out); };
  const curve = (a, c, b) => { const out = []; for (let i = 0; i <= 16; i++) out.push(quad(a, c, b, i / 16)); return jig(out); };
  const line = (a, b, n) => jig(seg(a, b, n || 14));
  const on = (cx, cy, rx, ry, t) => [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  const P = [];
  const add = (name, pts) => { if (!(o.drop || []).includes(name)) P.push({ name, pts }); };
  add('head', loop(hx, hy, hrx, hry));
  add('eyes', [[hx - 0.38 * hrx, hy - 0.15 * hry]]); add('eyes', [[hx + 0.38 * hrx, hy - 0.15 * hry]]);
  add('nose', [[hx, hy + 0.15 * hry]]);
  add('smile', curve([hx - 0.45 * hrx, hy + 0.35 * hry], [hx, hy + 0.8 * hry], [hx + 0.45 * hrx, hy + 0.35 * hry]));
  for (const s of [-1, 1]) {
    const th = s < 0 ? Math.PI + 0.15 : -0.15, a = on(hx, hy, hrx, hry, th - s * 0.4), b = on(hx, hy, hrx, hry, th + s * 0.4), m = on(hx, hy, hrx, hry, th);
    const apex = [m[0] + s * 4.5, m[1]];
    add('ears', curve(a, [(4 * apex[0] - a[0] - b[0]) / 2, (4 * apex[1] - a[1] - b[1]) / 2], b));
  }
  add('body', loop(bx, by, brx, bry, o.cw ? 0.3 : undefined));
  const armS = {}, armE = {}, legS = {}, legE = {};
  for (const s of [-1, 1]) {
    const phi = Math.acos(1 - 2 * o.armAt), st = [bx + s * brx * Math.sin(phi), by - bry * Math.cos(phi)], t = o.armUp * Math.PI / 180;
    armS[s] = st; armE[s] = [st[0] + s * o.armLen * Math.cos(t), st[1] - o.armLen * Math.sin(t)];
    const lp = Math.PI - 0.4; legS[s] = [bx + s * brx * Math.sin(lp), by - bry * Math.cos(lp)]; legE[s] = [legS[s][0] + s * 7, legS[s][1] + o.legLen];
  }
  if (o.oneArm) add('arms', jig(seg(armE[-1], armS[-1], 10).concat(seg(armS[-1], armS[1], 10).slice(1), seg(armS[1], armE[1], 10).slice(1))));
  else for (const s of [-1, 1]) add('arms', o.inward ? line(armE[s], armS[s]) : line(armS[s], armE[s]));
  if (o.oneLeg) add('legs', jig(seg(legE[-1], [bx, by + bry - 1], 12).concat(seg([bx, by + bry - 1], legE[1], 12).slice(1))));
  else for (const s of [-1, 1]) add('legs', o.inward ? line(legE[s], legS[s]) : line(legS[s], legE[s]));
  for (const s of [-1, 1]) {
    const u = [armE[s][0] - armS[s][0], armE[s][1] - armS[s][1]], ul = Math.hypot(u[0], u[1]), c = [armE[s][0] + u[0] / ul * 4, armE[s][1] + u[1] / ul * 4];
    add('hands', loop(c[0], c[1], 4.5, 4.5));
    const base = Math.atan2(u[1], u[0]);
    for (let i = -2; i <= 2; i++) { const t = base + i * 30 * Math.PI / 180; add('fingers', line([c[0] + Math.cos(t) * 5.5, c[1] + Math.sin(t) * 5.5], [c[0] + Math.cos(t) * 12, c[1] + Math.sin(t) * 12], 6)); }
    add('feet', loop(legE[s][0] + s * 3.5, legE[s][1] + 2.5, 6, 3.5));
  }
  return P.map((p) => p.pts);
}
async function toBuild(page) {
  await page.locator('#lHub [data-lesson="draw-person"]').click();
  await page.locator('#dpHub [data-activity="build"]').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'build');
  await expect(dp(page)).toHaveAttribute('data-flow', 'build');
}
async function drawAll(page, strokes) {
  const before = await kept(page);
  for (const s of strokes) await stroke(page, s);
  await expect(dp(page)).toHaveAttribute('data-kept', String(before + strokes.length));
}
// I'm done!: gives what was missing ('all' when nothing)
async function done(page) {
  await page.locator('#dpIDone').click();
  await expect(dp(page)).toHaveAttribute('data-found', /./);
  return dp(page).getAttribute('data-found');
}

// the color at a point of the drawing (in drawing units), after the next frames are drawn
async function rgbAt(page, x, y) {
  return page.locator('#dpCanvas').evaluate(async (cv, p) => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const v = document.getElementById('dpPlay').getAttribute('data-view').split(' ').map(Number);
    const d = cv.getContext('2d').getImageData(Math.round((p[0] - v[0]) * cv.width / v[2]), Math.round((p[1] - v[1]) * cv.height / v[3]), 1, 1).data;
    return [d[0], d[1], d[2]];
  }, [x, y]);
}
// how many pixels in a box of the drawing (drawing units) are near a color
async function count(page, hex, bx) {
  return page.locator('#dpCanvas').evaluate(async (cv, a) => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const v = document.getElementById('dpPlay').getAttribute('data-view').split(' ').map(Number), s = cv.width / v[2], b = a.b || [v[0], v[1], v[0] + v[2], v[1] + v[3]];
    const x0 = Math.max(0, Math.round((b[0] - v[0]) * s)), y0 = Math.max(0, Math.round((b[1] - v[1]) * s)), w = Math.min(cv.width - x0, Math.round((b[2] - b[0]) * s)), h = Math.min(cv.height - y0, Math.round((b[3] - b[1]) * s));
    const d = cv.getContext('2d').getImageData(x0, y0, w, h).data, c = [1, 3, 5].map((i) => parseInt(a.hex.slice(i, i + 2), 16));
    let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) <= 10 && Math.abs(d[i + 1] - c[1]) <= 10 && Math.abs(d[i + 2] - c[2]) <= 10) n++;
    return n;
  }, { hex, b: bx || null });
}
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 8);
const tabOpen = (page, t) => page.locator('#dpTabs [data-tab="' + t + '"]').click();

test('Draw a Person: the third card on the hub opens its own page; a big square drawing area with Back, Replay and Erase', async ({ page }) => {
  await setup(page);
  await expect(page.locator('#lHub .lcard')).toHaveCount(3);
  const card = page.locator('#lHub .lcard').nth(2);
  await expect(card).toHaveAttribute('data-lesson', 'draw-person');
  await expect(card.locator('b')).toHaveText('Draw a Person');
  await expect(card.locator('svg')).toHaveAttribute('aria-label', 'A stick person waving');
  await card.click();
  await expect(page.locator('#prompt')).toHaveText('Draw a Person');
  // the Draw a Person page: two big cards, each with a small picture
  await expect(page.locator('#dpHub .lcard')).toHaveCount(2);
  await expect(page.locator('#dpHub [data-activity="draw"] b')).toHaveText('Follow along');
  await expect(page.locator('#dpHub [data-activity="build"] b')).toHaveText('Build your own');
  await expect(page.locator('#dpHub [data-activity="draw"] svg')).toHaveAttribute('aria-label', 'A stick person with a dotted guide to follow');
  await expect(page.locator('#dpHub [data-activity="build"] svg')).toHaveAttribute('aria-label', 'A stick person drawn with a crayon');
  for (const a of ['draw', 'build']) {
    const b = await page.locator('#dpHub [data-activity="' + a + '"]').boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(64); expect(b.width).toBeGreaterThanOrEqual(64);
  }
  await page.locator('#dpHub [data-activity="draw"]').click();
  // the first guide is there at once, with both lines: no intro to wait through
  await expect(page.locator('#dpSay')).toHaveText("Let's draw a stick person! First, the head. Draw a circle.");
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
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
  // no step dots: nothing counts the steps, on any stage
  await expect(page.locator('#dpPlay .ldots, #dpPlay .dchap, #dpDots')).toHaveCount(0);
  await expect(dp(page)).toHaveAttribute('data-view', '0 0 100 100');   // a square on a wide screen: exactly 100 x 100 units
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

test('Stage 1 through all 11 steps in the teacher\'s order: each passing line moves on in under 500 ms, and there is no ghost anywhere', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  await toDraw(page);
  // every state the lesson goes through
  await page.evaluate(() => {
    const p = document.getElementById('dpPlay'); window.__states = [];
    new MutationObserver(() => window.__states.push(p.getAttribute('data-state'))).observe(p, { attributes: true, attributeFilter: ['data-state'] });
  });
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
  // the arms: the time from his finger lifting to the next guide showing
  await step(async () => {
    const g = await guide(page), pts = along(g, { reverse: true });
    const ms = await page.locator('#dpCanvas').evaluate((cv, P) => new Promise((done) => {
      const r = cv.getBoundingClientRect(), k = r.width / 100, play = document.getElementById('dpPlay'), before = play.getAttribute('data-guide');
      const ev = (type, p) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + p[0] * k, clientY: r.top + p[1] * k }));
      ev('pointerdown', P[0]); P.slice(1).forEach((p) => ev('pointermove', p));
      const t0 = performance.now(); ev('pointerup', P[P.length - 1]);
      const look = () => { const g2 = play.getAttribute('data-guide'); if (g2 && g2 !== before && play.getAttribute('data-state') === 'draw') done(performance.now() - t0); else requestAnimationFrame(look); };
      look();
    }), pts);
    expect(ms).toBeLessThan(500);
    await pass(page);
  });
  await step(async () => { await pass(page, { from: Math.PI / 2, clockwise: true }); await pass(page); });   // hands
  await step(async () => { await pass(page, { order: [4, 0, 2, 1, 3] }); await pass(page, { order: [2, 4, 3, 1, 0] }); });   // fingers, any order
  await step(async () => { await pass(page); await pass(page, { reverse: true }); });   // legs
  await step(async () => { const g = await guide(page); expect(g.rx).toBeGreaterThan(g.ry); await pass(page, { from: Math.PI, clockwise: false }); await pass(page); });   // the feet stay ovals
  await expect(dp(page)).toHaveAttribute('data-state', 'finish1');
  expect(says).toEqual(["Let's draw a stick person! First, the head. Draw a circle.", 'Tap two dots for the eyes.', 'Now the nose. Tap one dot.', 'Draw a smile.',
    'Now the ears. Draw a little curve on each side.', 'Next, the body. Draw a big oval.', 'Now the arms. Draw a line for each arm.',
    'Now the hands. Draw a little circle for each hand.', 'Now the fingers. Draw five little lines on each hand.',
    'Last, the legs. Draw a line for each leg.', 'Now the feet. Draw a little oval for each foot.']);
  await expect(dp(page)).toHaveAttribute('data-parts', PARTS1);
  await expect(page.locator('#dpSay')).toHaveText('You drew a stick person! Hooray! You did it!');
  // the Decorate! button is there at once, glowing
  await expect(page.locator('#dpNext')).toBeVisible();
  await expect(page.locator('#dpNext')).toHaveText('Decorate!');
  await expect(page.locator('#dpNext')).toHaveClass(/glow/);
  await expect(page.locator('#dpPlay .ldots, #dpPlay .dchap, #dpDots')).toHaveCount(0);
  const states = await page.evaluate(() => window.__states);
  expect(states.filter((s) => !/^(draw|finish1)$/.test(s))).toEqual([]);   // never a ghost, a pause or a chapter hop
});

test('the step\'s line never blocks him: he can draw while it plays, and his first touch stops it', async ({ page }) => {
  await setup(page, {
    clock: true, sound: true,
    init: () => { window.__cancels = 0; try { const s = window.speechSynthesis; const f = s.cancel.bind(s); s.cancel = () => { window.__cancels++; return f(); }; } catch (e) {} }
  });
  await toDraw(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
  await expect(dp(page)).toHaveAttribute('data-talk', '1');   // the line is playing
  const g = await guide(page), pts = along(g);
  const r = await page.locator('#dpCanvas').evaluate((cv, P) => {
    const b = cv.getBoundingClientRect(), k = b.width / 100, play = document.getElementById('dpPlay');
    const ev = (type, p) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + p[0] * k, clientY: b.top + p[1] * k }));
    const c0 = window.__cancels;
    ev('pointerdown', P[0]);
    const out = { stopped: window.__cancels > c0, talk: play.getAttribute('data-talk') };
    P.slice(1).forEach((p) => ev('pointermove', p)); ev('pointerup', P[P.length - 1]);
    return out;
  }, pts);
  expect(r.stopped).toBe(true);
  expect(r.talk).toBe(null);
  await expect(dp(page)).toHaveAttribute('data-kept', '1');   // the head he drew while the line played counts
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  await expect(dp(page)).toHaveAttribute('data-talk', '1');   // the next step's line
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
  // the left ear drawn top to bottom, then the right ear bottom to top
  await stroke(page, along(L1));
  await expect(dp(page)).toHaveAttribute('data-parts', /earL$/);
  const R1 = await guide(page);
  expect(R1.side).toBe(1);
  // the left ear's curve again, for the right ear: the wrong side
  await stroke(page, along(L1));
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await stroke(page, inward(R1));
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await stroke(page, along(R1, { reverse: true }));
  await expect(dp(page)).toHaveAttribute('data-parts', /earL earR$/);
  // the other way round, after Replay and Erase: left bottom to top, right top to bottom
  await expect(dp(page)).toHaveAttribute('data-step', '6');
  await page.locator('#dpReplay').click();
  await toStep(page, 5);
  const L2 = await guide(page);
  await stroke(page, along(L2, { reverse: true }));
  await expect(dp(page)).toHaveAttribute('data-parts', /earL$/);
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
  // a short line from the hand pointing back toward the body: no finger there
  const back = [c[0] - dm[0] * (g.hand.r + 1), c[1] - dm[1] * (g.hand.r + 1)];
  await stroke(page, seg(back, [back[0] - dm[0] * 6, back[1] - dm[1] * 6]));
  await expect(dp(page)).toHaveAttribute('data-miss', '3');
  await expect(dp(page)).toHaveAttribute('data-kept', '17');
  // after 3 misses on this hand, the same short line from the hand counts as a finger
  await stroke(page, seg(back, [back[0] - dm[0] * 6, back[1] - dm[1] * 6]));
  await expect(dp(page)).toHaveAttribute('data-kept', '18');
  await expect(dp(page)).toHaveAttribute('data-fingers', '1');
  // still no long lines
  await stroke(page, seg(mid.a, [mid.a[0] + dm[0] * 25, mid.a[1] + dm[1] * 25], 20));
  await expect(dp(page)).toHaveAttribute('data-kept', '18');
  await pass(page);
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '10');
  await expect(page.locator('#dpSay')).toHaveText('Last, the legs. Draw a line for each leg.');
});

test('chapters: Face, Upper body, Legs and feet change straight away, with no pause, no words, no button and nothing saved', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  const before = await lsDump(page);
  await toDraw(page);
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-chapter', '1');
  await toStep(page, 5);
  await pass(page);
  await pass(page);
  // the last ear: Upper body starts at once
  await expect(dp(page)).toHaveAttribute('data-chapter', '2');
  await expect(dp(page)).toHaveAttribute('data-step', '6');
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
  await expect(page.locator('#dpSay')).toHaveText('Next, the body. Draw a big oval.');
  await expect(page.locator('#dpNext')).toBeHidden();
  await expect(page.locator('#dpPlay .lside button:visible')).toHaveCount(2);   // only Replay and Erase
  await expect(page.locator('#dpPlay .ldots, #dpPlay .dchap, #dpDots')).toHaveCount(0);   // nothing on screen counts the steps
  await toStep(page, 10);
  await expect(dp(page)).toHaveAttribute('data-chapter', '3');
  expect(await lsDump(page)).toEqual(before);
});

test('a miss fades with "Nice try!" and does not move on; after 2 misses the guide shows stronger for a moment (no ghost)', async ({ page }) => {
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
  await expect(dp(page)).not.toHaveAttribute('data-flash', '1');
  // a straight line across the head is not a circle; the 2nd miss: the guide brighter and thicker, and he can go on at once
  await stroke(page, [[40, 17], [50, 17], [60, 17]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '2');
  await expect(dp(page)).toHaveAttribute('data-flash', '1');
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
  await expect(dp(page)).not.toHaveAttribute('data-busy', '1');
  await expect(dp(page)).not.toHaveAttribute('data-flash', '1', { timeout: 3000 });   // just for a moment
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  // a tap far from the eye's dot
  await pass(page);
  await stroke(page, [[90, 90]]);
  await expect(dp(page)).toHaveAttribute('data-miss', '1');
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  // the nose: a tap far away misses; a short scribble on the dot counts
  await pass(page); await pass(page);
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

test('idle 8 s: the start dot pulses bigger and "Start at the dot.", at most 3 times per step', async ({ page }) => {
  test.setTimeout(90000);
  await setup(page, { clock: true });
  await toDraw(page);
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
  await expect(page.locator('#dpSay')).toHaveText("Let's draw a stick person! First, the head. Draw a circle.");
  await page.clock.runFor(7000);
  await expect(dp(page)).toHaveAttribute('data-nudges', '0');
  await expect(dp(page)).not.toHaveAttribute('data-pulse', '1');
  for (let n = 1; n <= 3; n++) {
    await page.clock.runFor(n === 1 ? 1200 : 6200);   // 8 s after the last one
    await expect(dp(page)).toHaveAttribute('data-nudges', String(n));
    await expect(dp(page)).toHaveAttribute('data-pulse', '1');
    await expect(page.locator('#dpSay')).toHaveText('Start at the dot.');
    await expect(dp(page)).toHaveAttribute('data-state', 'draw');   // still his turn: no ghost
    await page.clock.runFor(2000);
    await expect(dp(page)).not.toHaveAttribute('data-pulse', '1');
  }
  await page.clock.runFor(30000);
  await expect(dp(page)).toHaveAttribute('data-nudges', '3');
  await expect(dp(page)).toHaveAttribute('data-state', 'draw');
  // the next step counts again from 0
  await stroke(page, along(await guide(page)));
  await expect(dp(page)).toHaveAttribute('data-kept', '1');
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  await expect(dp(page)).toHaveAttribute('data-nudges', '0');
  await page.clock.runFor(8200);
  await expect(dp(page)).toHaveAttribute('data-nudges', '1');
});

test('Stage 1 to Decorate; Replay, Erase and Back work; nothing is saved', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  const before = await lsDump(page);
  await toDraw(page);
  // Replay on Stage 1: a blank page, from the start
  await pass(page);
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  await page.locator('#dpReplay').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await expect(page.locator('#dpSay')).toHaveText("Let's draw a stick person! First, the head. Draw a circle.");
  await expect(dp(page)).toHaveAttribute('data-step', '1');
  // Erase: this step's lines go and the step starts over (one eye drawn)
  await pass(page); await pass(page);
  await expect(dp(page)).toHaveAttribute('data-parts', 'head eyeL');
  await page.locator('#dpErase').click();
  await expect(dp(page)).toHaveAttribute('data-parts', 'head');
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-step', '2');
  await expect(dp(page)).toHaveAttribute('data-part', '0');
  await stage1(page);
  await expect(page.locator('#dpReplay')).toBeHidden();
  await page.locator('#dpNext').click();
  // Stage 2: Decorate, on his stick person
  await expect(dp(page)).toHaveAttribute('data-stage', '2');
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await expect(dp(page)).toHaveAttribute('data-kept', '26');
  await expect(page.locator('#dpSay')).toHaveText('Time to decorate! Pick a color for the shirt.');
  // Back: Decorate -> the Draw a Person page -> New Lessons -> the menu
  await page.locator('#topBack').click();
  await expect(page.locator('#dpHub')).toBeVisible();
  await expect(dp(page)).toBeHidden();
  await page.locator('#dpHub [data-activity="draw"]').click();
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await page.locator('#topBack').click();
  await page.locator('#topBack').click();
  await expect(page.locator('#lHub')).toBeVisible();
  await expect(page.locator('[data-lesson-view="draw-person"]')).toBeHidden();
  await page.locator('#topBack').click();
  await expect(page.locator('#wMenu')).toBeVisible();
  expect(await lsDump(page)).toEqual(before);
});

test('Decorate on his stick person: shirt and skin fill his own loops; hair, hats, glasses and dresses go on, recolor and come off; Replay; one star', async ({ page }) => {
  test.setTimeout(180000);
  await setup(page);
  const before = await lsDump(page);
  const drawn = await toDecorate(page);
  // seven tabs, each with a picture and its word, all at least 64 px
  await expect(page.locator('#dpTabs .dtab')).toHaveCount(7);
  for (const [t, w] of [['shirt', 'Shirt'], ['skin', 'Skin'], ['hair', 'Hair'], ['hat', 'Hat'], ['glasses', 'Glasses'], ['dress', 'Dress'], ['draw', 'Draw']]) {
    const b = page.locator('#dpTabs [data-tab="' + t + '"]');
    await expect(b.locator('b')).toHaveText(w);
    await expect(b.locator('svg')).toBeVisible();
    const bb = await b.boundingBox(); expect(bb.width >= 64 && bb.height >= 64).toBe(true);
  }
  const body = [drawn.body.cx, drawn.body.cy], H = drawn.head;
  const shirts = page.locator('#dpPick [data-shirt]');
  await expect(shirts).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    const b = shirts.nth(i), c = await b.getAttribute('data-shirt'), bb = await b.boundingBox();
    expect(bb.width >= 64 && bb.height >= 64).toBe(true);
    await b.click();
    await expect(dp(page)).toHaveAttribute('data-shirt', c);
    expect(near(await rgbAt(page, ...body), hexRgb(c))).toBe(true);
  }
  await tabOpen(page, 'skin');
  await expect(page.locator('#dpSay')).toHaveText('Pick a skin color.');
  const skins = page.locator('#dpPick [data-skin]');
  await expect(skins).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    const c = await skins.nth(i).getAttribute('data-skin');
    await skins.nth(i).click();
    expect(near(await rgbAt(page, H.cx + 0.6 * H.rx, H.cy + 0.15 * H.ry), hexRgb(c))).toBe(true);
  }
  await tabOpen(page, 'hair');
  await expect(page.locator('#dpSay')).toHaveText('Pick some hair.');
  await expect(page.locator('#dpPick [data-hair]')).toHaveCount(6);
  await expect(page.locator('#dpPick [data-hair-color]')).toHaveCount(8);
  await page.locator('#dpPick [data-hair="short"]').click();
  for (let i = 0; i < 8; i++) {
    const b = page.locator('#dpPick [data-hair-color]').nth(i), c = await b.getAttribute('data-hair-color');
    await b.click();
    await expect(dp(page)).toHaveAttribute('data-hair-color', c);
    expect(near(await rgbAt(page, H.cx, H.cy - 0.9 * H.ry), hexRgb(c))).toBe(true);
  }
  await tabOpen(page, 'hat');
  await expect(page.locator('#dpSay')).toHaveText('Pick a hat.');
  await expect(page.locator('#dpPick [data-hat]')).toHaveCount(5);
  for (const h of ['beanie', 'cap', 'crown', 'cowboy', 'none']) { await page.locator('#dpPick [data-hat="' + h + '"]').click(); await expect(dp(page)).toHaveAttribute('data-hat', h); }
  // glasses across his eyes: every style in two frame colors; none takes them off
  await tabOpen(page, 'glasses');
  await expect(page.locator('#dpSay')).toHaveText('Pick some glasses.');
  await expect(page.locator('#dpPick [data-glasses]')).toHaveCount(5);
  await expect(page.locator('#dpPick [data-glasses-color]')).toHaveCount(6);
  const eyes = [H.cx - H.rx, H.cy - 0.6 * H.ry, H.cx + H.rx, H.cy + 0.3 * H.ry];
  for (const s of ['round', 'square', 'sunglasses', 'star']) {
    await page.locator('#dpPick [data-glasses="' + s + '"]').click();
    await expect(dp(page)).toHaveAttribute('data-glasses', s);
    for (const c of ['#e8413a', '#8b5cf6']) {
      await page.locator('#dpPick [data-glasses-color="' + c + '"]').click();
      await expect(dp(page)).toHaveAttribute('data-glasses-color', c);
      expect(await count(page, c, eyes)).toBeGreaterThan(20);
    }
    expect(await count(page, '#e8413a', eyes)).toBe(0);   // recolored all over
  }
  await page.locator('#dpPick [data-glasses="none"]').click();
  expect(await count(page, '#8b5cf6', eyes)).toBe(0);
  // dresses over his body and the top of his legs: every style, recolored; none takes it off (the shirt shows again)
  await tabOpen(page, 'dress');
  await expect(page.locator('#dpSay')).toHaveText('Pick a dress.');
  await expect(page.locator('#dpPick [data-dress]')).toHaveCount(5);
  await expect(page.locator('#dpPick [data-dress-color]')).toHaveCount(8);
  const shirt = await dp(page).getAttribute('data-shirt');
  for (const s of ['aline', 'party', 'long', 'straps']) {
    await page.locator('#dpPick [data-dress="' + s + '"]').click();
    for (const c of ['#3fb04a', '#ff8a3d']) {
      await page.locator('#dpPick [data-dress-color="' + c + '"]').click();
      expect(near(await rgbAt(page, body[0] - 0.3 * drawn.body.rx, body[1] + 0.55 * drawn.body.ry), hexRgb(c))).toBe(true);
      // and down past the bottom of his body, over the top of his legs
      expect(near(await rgbAt(page, body[0], body[1] + drawn.body.ry + 3), hexRgb(c))).toBe(true);
    }
  }
  await page.locator('#dpPick [data-dress="none"]').click();
  expect(near(await rgbAt(page, ...body), hexRgb(shirt))).toBe(true);
  // Replay in Decorate takes everything off and keeps his stick person
  await page.locator('#dpPick [data-dress="party"]').click();
  await page.locator('#dpReplay').click();
  for (const k of ['shirt', 'skin']) await expect(dp(page)).not.toHaveAttribute('data-' + k, /./);
  for (const k of ['hair', 'hat', 'glasses', 'dress']) await expect(dp(page)).toHaveAttribute('data-' + k, 'none');
  await expect(dp(page)).toHaveAttribute('data-tab', 'shirt');
  expect(near(await rgbAt(page, ...body), [255, 255, 255])).toBe(true);
  await expect(dp(page)).toHaveAttribute('data-kept', '26');
  // All done -> Finish: the star
  const third = await page.locator('#dpPick [data-shirt]').nth(2).getAttribute('data-shirt');
  await page.locator('#dpPick [data-shirt]').nth(2).click();
  const done = page.locator('#dpDone');
  await expect(done).toHaveText('All done!');
  await done.click();
  await expect(dp(page)).toHaveAttribute('data-state', 'finish');
  await expect(dp(page)).toHaveAttribute('data-star', '1');
  await expect(page.locator('#dpSay')).toHaveText('All done! What a great drawing! You earned a star!');
  await expect(page.locator('#dpFinStar')).toBeVisible();
  await expect(page.locator('#dpFinMsg')).toHaveText('You earned a star!');
  await expect(page.locator('#dpAgain')).toHaveText('Play again');
  await expect(page.locator('#dpToHub')).toHaveText('Back to Draw a Person');
  await expect(page.locator('#dpReplay')).toBeHidden();
  expect(near(await rgbAt(page, ...body), hexRgb(third))).toBe(true);   // the decorated person, on the Finish
  // a tap on the celebration skips it
  await page.locator('#dpCanvas').click({ position: { x: 20, y: 20 } });
  await expect(dp(page)).toHaveAttribute('data-state', 'finish');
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
  // Play again: a blank page at Stage 1
  await card.click();
  await page.locator('#dpHub [data-activity="draw"]').click();
  await expect(dp(page)).toHaveAttribute('data-stage', '1');
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
});

test('the Draw tab: lines in the chosen color and width; Undo; Clear drawing leaves the stickers; other tabs never draw', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  const drawn = await toDecorate(page);
  await page.locator('#dpPick [data-shirt="#2bb3b1"]').click();
  // the Shirt tab is open: a touch on the drawing draws nothing
  const line = (y) => seg([8, y], [40, y], 20);
  await stroke(page, line(92));
  await expect(dp(page)).toHaveAttribute('data-free', '0');
  expect(await count(page, '#e8413a', [0, 85, 50, 99])).toBe(0);
  await tabOpen(page, 'draw');
  await expect(page.locator('#dpSay')).toHaveText('Draw anything you like!');
  await expect(page.locator('#dpPick [data-draw-color]')).toHaveCount(10);
  await expect(page.locator('#dpPick [data-draw-width]')).toHaveCount(3);
  for (const id of ['#dpUndo', '#dpClear']) { const b = await page.locator(id).boundingBox(); expect(b.height >= 64 && b.width >= 64).toBe(true); }
  await expect(page.locator('#dpClear')).toHaveText('Clear drawing');
  // red, thin; then blue, thick: thicker lines cover more
  await page.locator('#dpPick [data-draw-color="#e8413a"]').click();
  await page.locator('#dpPick [data-draw-width="0"]').click();
  await stroke(page, line(92));
  await expect(dp(page)).toHaveAttribute('data-free', '1');
  const thin = await count(page, '#e8413a', [0, 85, 50, 99]);
  expect(thin).toBeGreaterThan(50);
  await page.locator('#dpPick [data-draw-color="#2f5fd0"]').click();
  await page.locator('#dpPick [data-draw-width="2"]').click();
  await expect(dp(page)).toHaveAttribute('data-draw-width', '2');
  await stroke(page, seg([60, 92], [92, 92], 20));
  await expect(dp(page)).toHaveAttribute('data-free', '2');
  const thick = await count(page, '#2f5fd0', [55, 85, 99, 99]);
  expect(thick).toBeGreaterThan(thin * 2);
  // free drawing goes on top of the stickers: across his shirt
  await page.locator('#dpPick [data-draw-color="#ffd23f"]').click();
  await stroke(page, seg([drawn.body.cx - 4, drawn.body.cy], [drawn.body.cx + 4, drawn.body.cy], 10));
  await expect(dp(page)).toHaveAttribute('data-free', '3');
  expect(near(await rgbAt(page, drawn.body.cx, drawn.body.cy), hexRgb('#ffd23f'))).toBe(true);
  // Undo: the last line goes
  await page.locator('#dpUndo').click();
  await expect(dp(page)).toHaveAttribute('data-free', '2');
  expect(near(await rgbAt(page, drawn.body.cx, drawn.body.cy), hexRgb('#2bb3b1'))).toBe(true);
  expect(await count(page, '#2f5fd0', [55, 85, 99, 99])).toBe(thick);
  // Clear drawing: only his own drawing goes; the shirt and his stick person stay
  await page.locator('#dpClear').click();
  await expect(dp(page)).toHaveAttribute('data-free', '0');
  expect(await count(page, '#e8413a', [0, 85, 50, 99])).toBe(0);
  expect(await count(page, '#2f5fd0', [55, 85, 99, 99])).toBe(0);
  expect(near(await rgbAt(page, drawn.body.cx, drawn.body.cy), hexRgb('#2bb3b1'))).toBe(true);
  await expect(dp(page)).toHaveAttribute('data-kept', '26');
  // a palm while he draws is ignored here too
  await stroke(page, line(92), [[90, 20], [80, 25], [70, 30]]);
  await expect(dp(page)).toHaveAttribute('data-free', '1');
  // Replay in Decorate clears it; the drawing shows on the Finish
  await page.locator('#dpReplay').click();
  await expect(dp(page)).toHaveAttribute('data-free', '0');
  await tabOpen(page, 'draw');
  await stroke(page, line(92));
  await page.locator('#dpDone').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'finish');
  expect(await count(page, '#e8413a', [0, 85, 50, 99])).toBeGreaterThan(50);
});

test('every hair style, hat, pair of glasses and dress goes on a small, a large and an oval head and body; three runs earn three stars', async ({ page }) => {
  test.setTimeout(400000);
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await setup(page);
  const shapes = [{ head: [0.65, 0.65], body: [0.75, 0.75] }, { head: [1.4, 1.3], body: [1.3, 1.2] }, { head: [0.9, 1.15], body: [0.75, 1.3] }];
  for (let n = 0; n < shapes.length; n++) {
    const drawn = await toDecorate(page, shapes[n]);
    const bad = await page.evaluate(async (d) => {
      const P = document.getElementById('dpPick'), cv = document.getElementById('dpCanvas'), out = [];
      const tab = (t) => document.querySelector('#dpTabs [data-tab="' + t + '"]').click();
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const cnt = (hex, b) => {
        const s = cv.width / 100, x0 = Math.max(0, Math.round(b[0] * s)), y0 = Math.max(0, Math.round(b[1] * s)), w = Math.max(1, Math.min(cv.width - x0, Math.round((b[2] - b[0]) * s))), h = Math.max(1, Math.min(cv.height - y0, Math.round((b[3] - b[1]) * s)));
        const px = cv.getContext('2d').getImageData(x0, y0, w, h).data, c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); let n = 0;
        for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - c[0]) <= 10 && Math.abs(px[i + 1] - c[1]) <= 10 && Math.abs(px[i + 2] - c[2]) <= 10) n++;
        return n;
      };
      const H = d.head, B = d.body, head = [H.cx - 1.8 * H.rx, H.cy - 1.7 * H.ry, H.cx + 1.8 * H.rx, H.cy + 1.7 * H.ry], eyes = [H.cx - H.rx, H.cy - 0.6 * H.ry, H.cx + H.rx, H.cy + 0.3 * H.ry];
      const legs = [B.cx - 2 * B.rx, B.cy - B.ry, B.cx + 2 * B.rx, B.cy + B.ry + 30];
      tab('skin'); P.querySelector('[data-skin]').click();
      const HAT = { beanie: '#e8413a', cap: '#2f74d0', crown: '#ffc533', cowboy: '#b27a45' };
      for (const hair of ['short', 'long', 'curly', 'pigtails', 'spiky', 'none']) for (const hat of ['none', 'beanie', 'cap', 'crown', 'cowboy']) {
        tab('hair'); P.querySelector('[data-hair="' + hair + '"]').click(); P.querySelector('[data-hair-color="#f27ab6"]').click();
        tab('hat'); P.querySelector('[data-hat="' + hat + '"]').click();
        await frame();
        if (hair !== 'none' && hat === 'none' && cnt('#f27ab6', head) < 30) out.push(hair);
        if (hat !== 'none' && cnt(HAT[hat], head) < 30) out.push(hat + ' on ' + hair);
      }
      for (const g of ['round', 'square', 'sunglasses', 'star']) {
        tab('glasses'); P.querySelector('[data-glasses="' + g + '"]').click(); P.querySelector('[data-glasses-color="#8b5cf6"]').click();
        await frame();
        if (cnt('#8b5cf6', eyes) < 15) out.push('glasses ' + g);
      }
      tab('glasses'); P.querySelector('[data-glasses="none"]').click();
      for (const s of ['aline', 'party', 'long', 'straps']) {
        tab('dress'); P.querySelector('[data-dress="' + s + '"]').click(); P.querySelector('[data-dress-color="#3fb04a"]').click();
        await frame();
        if (cnt('#3fb04a', legs) < 200) out.push('dress ' + s);
      }
      return out;
    }, drawn);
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
  const today = '2026-06-15';
  expect(await page.evaluate(() => { const t = new Date(), z = (n) => (n < 10 ? '0' : '') + n; return t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate()); })).toBe(today);
  const run = async () => {
    await toDecorate(page);
    await page.locator('#dpPick [data-shirt]').first().click();
    await page.locator('#dpDone').click();
    await expect(dp(page)).toHaveAttribute('data-state', 'finish');
    const star = await dp(page).getAttribute('data-star');
    if (star === '0') await expect(page.locator('#dpFinStar')).toBeHidden();
    await page.locator('#dpToHub').click();
    await page.locator('#topBack').click();
    await expect(page.locator('#lHub')).toBeVisible();
    return star;
  };
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SKEY, JSON.stringify({ day: today, today: 3, total: 3 })]);
  expect(await run()).toBe('0');   // the 4th run today
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), SKEY))).toEqual({ day: today, today: 3, total: 3 });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SKEY, JSON.stringify({ day: '2020-01-01', today: 3, total: 3 })]);
  expect(await run()).toBe('1');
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

// ---------- part B: Skip, Draw another!, Build your own and the missing parts ----------
test('Skip is there while he follows the guided stick person and takes his lines to Build your own; nothing else changes', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  const before = await lsDump(page);
  await toDraw(page);
  await expect(page.locator('#dpSkip')).toBeVisible();
  const sb = await page.locator('#dpSkip').boundingBox(), cb = await page.locator('#dpCanvas').boundingBox();
  expect(sb.height).toBeGreaterThanOrEqual(64); expect(sb.width).toBeGreaterThanOrEqual(64);
  expect(sb.y).toBeLessThan(cb.y + cb.height / 2);   // up at the top
  await toStep(page, 6);   // the face is drawn: head, eyes, nose, smile, ears
  await expect(dp(page)).toHaveAttribute('data-kept', '7');
  await page.locator('#dpSkip').click();
  await expect(dp(page)).toHaveAttribute('data-flow', 'build');
  await expect(dp(page)).toHaveAttribute('data-state', 'build');
  await expect(dp(page)).toHaveAttribute('data-kept', '7');
  await expect(dp(page)).toHaveAttribute('data-parts', 'head eyeL eyeR nose smile earL earR');
  await expect(dp(page)).not.toHaveAttribute('data-guide', /./);
  await expect(page.locator('#dpSkip')).toBeHidden();
  await expect(page.locator('#dpSay')).toHaveText('Now draw your own stick person!');
  // his lines are still on the page
  expect(await count(page, '#2f74d0', [30, 0, 70, 35])).toBeGreaterThan(100);
  // he draws the rest his own way (the face is already there): straight on to Decorate
  await drawAll(page, person({ drop: ['head', 'eyes', 'nose', 'smile', 'ears'], wob: true }));
  expect(await done(page)).toBe('all');
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await expect(dp(page)).toHaveAttribute('data-stage', '2');
  expect(await lsDump(page)).toEqual(before);
});

test('the end of Follow along: Decorate! and Draw another!; his finished Follow along person is found complete when drawn freely', async ({ page }) => {
  test.setTimeout(120000);
  await setup(page);
  await toDraw(page);
  // record every line he draws while following along (every one passes)
  await page.locator('#dpCanvas').evaluate((cv) => {
    const at = (e) => { const r = cv.getBoundingClientRect(), v = document.getElementById('dpPlay').getAttribute('data-view').split(' ').map(Number); return [v[0] + (e.clientX - r.left) / r.width * v[2], v[1] + (e.clientY - r.top) / r.height * v[3]]; };
    window.__dpRec = [];
    cv.addEventListener('pointerdown', (e) => { if (e.isPrimary) window.__dpRec.push([at(e)]); });
    cv.addEventListener('pointermove', (e) => { if (e.isPrimary) window.__dpRec[window.__dpRec.length - 1].push(at(e)); });
  });
  await stage1(page);
  const rec = await page.evaluate(() => window.__dpRec);
  expect(rec.length).toBe(26);
  await expect(page.locator('#dpSkip')).toBeHidden();
  await expect(page.locator('#dpNext')).toHaveText('Decorate!');
  await expect(page.locator('#dpAnother')).toHaveText('Draw another!');
  await expect(page.locator('#dpNext')).toHaveClass(/glow/); await expect(page.locator('#dpAnother')).toHaveClass(/glow/);
  for (const id of ['#dpNext', '#dpAnother']) expect((await page.locator(id).boundingBox()).height).toBeGreaterThanOrEqual(64);
  // Draw another!: Build your own on a blank page
  await page.locator('#dpAnother').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'build');
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  expect(await count(page, '#2f74d0')).toBe(0);
  // the same 26 lines, drawn freely (the taps as taps): nothing missing
  await drawAll(page, rec);
  expect(await done(page)).toBe('all');
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
});

test('Build your own: a blank page, no guides, no start dots, no prompts, no idle hints; Undo; Clear asks twice; the template card grows and shrinks beside the drawing', async ({ page }) => {
  test.setTimeout(90000);
  await setup(page, { clock: true });
  const before = await lsDump(page);
  await toBuild(page);
  await expect(page.locator('#dpSay')).toHaveText('Now draw your own stick person!');
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  for (const id of ['#dpSkip', '#dpReplay', '#dpErase', '#dpTabs', '#dpTplBtn']) await expect(page.locator(id)).toBeHidden();
  for (const id of ['#dpRef', '#dpBUndo', '#dpBClear', '#dpIDone', '#topBack']) {
    await expect(page.locator(id)).toBeVisible();
    const b = await page.locator(id).boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(64); expect(b.height >= 64 || id === '#topBack').toBe(true);
  }
  await expect(page.locator('#dpIDone')).toHaveText("I'm done!");
  // drawing: his marker only; the page stays blank apart from his lines
  expect(await count(page, '#2f9a43')).toBe(0);   // no green start dot
  const P = person();
  await drawAll(page, P.slice(0, 3));
  await expect(dp(page)).not.toHaveAttribute('data-guide', /./);
  expect(await count(page, '#9a958c')).toBe(0);   // no dotted guide
  expect(await count(page, '#2f9a43')).toBe(0);
  // left alone for a long time: no hints, no pulse, no words
  await page.clock.runFor(30000);
  await expect(dp(page)).not.toHaveAttribute('data-nudges', /./);
  await expect(dp(page)).not.toHaveAttribute('data-pulse', /./);
  await expect(page.locator('#dpSay')).toHaveText('Now draw your own stick person!');
  await expect(page.locator('#dpAsk')).toBeHidden();
  // Undo: the last line goes
  await page.locator('#dpBUndo').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '2');
  // Clear: the first tap asks, and goes back to normal after 3 seconds
  await page.locator('#dpBClear').click();
  await expect(page.locator('#dpBClear')).toHaveText('Tap again to clear');
  await expect(dp(page)).toHaveAttribute('data-kept', '2');
  await page.clock.runFor(3100);
  await expect(page.locator('#dpBClear')).toHaveText('Clear');
  await expect(dp(page)).toHaveAttribute('data-kept', '2');
  // two taps: cleared
  await page.locator('#dpBClear').click();
  await page.locator('#dpBClear').click();
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  await expect(page.locator('#dpBClear')).toHaveText('Clear');
  expect(await count(page, '#2f74d0')).toBe(0);
  // the template card: small, tap bigger, tap smaller; never over the drawing; the drawing stays a square
  const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const small = await page.locator('#dpRef').boundingBox();
  expect(overlap(small, await page.locator('#dpCanvas').boundingBox())).toBe(false);
  await expect(page.locator('#dpRef svg')).toHaveAttribute('aria-label', /stick person to copy/);
  await page.locator('#dpRef').click();
  await expect(dp(page)).toHaveAttribute('data-ref', 'big');
  await expect(page.locator('#dpRef')).toHaveAttribute('aria-pressed', 'true');
  const big = await page.locator('#dpRef').boundingBox();
  expect(big.height).toBeGreaterThan(small.height * 1.4);
  await page.waitForTimeout(100);
  expect(overlap(big, await page.locator('#dpCanvas').boundingBox())).toBe(false);
  await page.locator('#dpRef').click();
  await expect(dp(page)).not.toHaveAttribute('data-ref', /./);
  // a tap on the template never draws
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
  // upright on a tablet, too (a phone has the Template button instead: see the phone tests)
  for (const vp of [{ width: 768, height: 1024 }]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(150);
    for (const on of [false, true]) {
      if (on) await page.locator('#dpRef').click();
      await page.waitForTimeout(150);
      const r = await page.locator('#dpRef').boundingBox(), c = await page.locator('#dpCanvas').boundingBox();
      expect(overlap(r, c)).toBe(false);
      expect(r.y + r.height <= vp.height && c.y + c.height <= vp.height).toBe(true);
      for (const id of ['#dpBUndo', '#dpBClear', '#dpIDone']) { const b = await page.locator(id).boundingBox(); expect(b.height).toBeGreaterThanOrEqual(64); expect(b.y + b.height).toBeLessThanOrEqual(vp.height); }
    }
    await page.locator('#dpRef').click();
  }
  expect(await lsDump(page)).toEqual(before);
});

test('finding the parts: a whole stick person drawn many ways is complete (round and tall heads, small and big bodies, wobbly lines, arms from different places, lines drawn either way)', async ({ page }) => {
  test.setTimeout(150000);
  await setup(page);
  await toBuild(page);
  const ways = [
    {},
    { head: [50, 17, 11, 11], body: [8, 10.5], wob: true },
    { head: [50, 18, 9, 14], body: [14, 17], armAt: 0.45, armUp: 0, legLen: 18 },
    { head: [50, 12, 6.5, 7.8], body: [15, 18], armAt: 0.06, armUp: 60, wob: true },
    { head: [52, 16, 12, 13], body: [12, 15], inward: true, cw: true, armUp: -25 },
    { body: [12, 15], oneArm: true, oneLeg: true, wob: true },
    { head: [46, 16, 13, 14], body: [10, 12], armAt: 0.3, armUp: 15, armLen: 12, legLen: 16 }
  ];
  for (const [i, w] of ways.entries()) {
    await drawAll(page, person(w));
    expect(await done(page), 'way ' + i).toBe('all');
    await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
    // Decorate uses his own lines: two eyes, a head and a body
    for (const p of ['head', 'body', 'eyeL', 'eyeR', 'armL', 'armR', 'legL', 'legR']) expect((await dp(page).getAttribute('data-parts')).split(' ')).toContain(p);
    await page.locator('#topBack').click();
    await page.locator('#dpHub [data-activity="build"]').click();
    await expect(dp(page)).toHaveAttribute('data-state', 'build');
  }
});

test('finding the parts: missing exactly one part asks for exactly that part; a blank page asks for the head; scribbles never break it', async ({ page }) => {
  test.setTimeout(150000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await setup(page);
  await toBuild(page);
  const again = async () => { await page.locator('#topBack').click(); await page.locator('#dpHub [data-activity="build"]').click(); await expect(dp(page)).toHaveAttribute('data-state', 'build'); };
  for (const [drop, want] of [['nose', 'nose'], ['ears', 'ears'], ['fingers', 'fingers'], ['feet', 'feet'], ['smile', 'smile'], ['eyes', 'eyes'], ['hands', 'hands'], ['legs', 'legs'], ['arms', 'arms']]) {
    await drawAll(page, person({ drop: [drop], wob: true }));
    expect(await done(page), 'no ' + drop).toBe(want);
    await expect(dp(page)).toHaveAttribute('data-state', 'ask');
    await expect(dp(page)).toHaveAttribute('data-asking', want);
    await again();
  }
  // a blank page: the head first
  expect(await done(page)).toBe('head body');
  await expect(dp(page)).toHaveAttribute('data-asking', 'head');
  await again();
  // random scribbles (a fixed seed): never an error, always a card or Decorate
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 4; k++) {
    const S = [];
    for (let j = 0; j < 14 + k * 6; j++) { const n = 1 + Math.floor(rnd() * 30), s = []; let x = rnd() * 100, y = rnd() * 100; for (let q = 0; q < n; q++) { x = Math.max(0, Math.min(100, x + (rnd() - 0.5) * 14)); y = Math.max(0, Math.min(100, y + (rnd() - 0.5) * 14)); s.push([x, y]); } S.push(s); }
    await drawAll(page, S);
    await done(page);
    await expect(dp(page)).toHaveAttribute('data-state', /^(ask|decorate)$/);
    await again();
  }
  expect(errors).toEqual([]);
});

test('the missing-part card: the template with only that part highlighted; Add it! runs its guided step and goes on; No thanks never asks again; one star', async ({ page }) => {
  test.setTimeout(150000);
  await setup(page);
  const before = await lsDump(page);
  await toBuild(page);
  // no nose, no ears, no feet
  await drawAll(page, person({ drop: ['nose', 'ears', 'feet'], head: [48, 18, 11, 12.5], wob: true }));
  expect(await done(page)).toBe('nose ears feet');
  await expect(page.locator('#dpAsk')).toBeVisible();
  await expect(dp(page)).toHaveAttribute('data-asking', 'nose');
  await expect(page.locator('#dpAskName')).toHaveText('Nose');
  await expect(page.locator('#dpAskLine')).toHaveText('Now the nose. Tap one dot.');
  await expect(page.locator('#dpSay')).toHaveText("Almost done! Let's add one more thing. Now the nose. Tap one dot.");
  await expect(page.locator('#dpAsk svg [data-part]')).toHaveCount(11);
  await expect(page.locator('#dpAsk svg .on')).toHaveCount(1);
  await expect(page.locator('#dpAsk svg .on')).toHaveAttribute('data-part', 'nose');
  await expect(page.locator('#dpAsk svg .dhi')).toHaveCount(1);
  for (const id of ['#dpAddIt', '#dpNoThanks']) { const b = await page.locator(id).boundingBox(); expect(b.height).toBeGreaterThanOrEqual(64); expect(b.width).toBeGreaterThanOrEqual(64); }
  // the card is over the page: the drawing can't be drawn on
  await stroke(page, seg([10, 90], [30, 95]));
  await expect(dp(page)).toHaveAttribute('data-state', 'ask');
  // Add it!: the nose's guided step, on his own head
  await page.locator('#dpAddIt').click();
  await expect(page.locator('#dpAsk')).toBeHidden();
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-mode', 'add');
  await expect(page.locator('#dpSkip')).toBeHidden();
  let g = await guide(page);
  expect(g.type).toBe('dot');
  expect(Math.abs(g.at[0] - 48)).toBeLessThan(1.5); expect(Math.abs(g.at[1] - (18 + 0.15 * 12.5))).toBeLessThan(2);
  expect(await count(page, '#2f9a43')).toBeGreaterThan(5);   // the green start dot is back for the guided step
  await pass(page);
  // straight on to the next missing part; no "Almost done!" this time
  await expect(dp(page)).toHaveAttribute('data-asking', 'ears');
  await expect(page.locator('#dpSay')).toHaveText('Now the ears. Draw a little curve on each side.');
  await expect(page.locator('#dpAsk svg .on')).toHaveAttribute('data-part', 'ears');
  // No thanks: skipped for good
  await page.locator('#dpNoThanks').click();
  await expect(dp(page)).toHaveAttribute('data-asking', 'feet');
  await expect(dp(page)).toHaveAttribute('data-declined', 'ears');
  // Add it! for the feet: both feet at the ends of his legs; Erase starts only this step over
  await page.locator('#dpAddIt').click();
  await ready(page);
  g = await guide(page);
  expect(g.type).toBe('loop');
  const k0 = await kept(page);
  await pass(page);
  await expect(dp(page)).toHaveAttribute('data-kept', String(k0 + 1));
  await page.locator('#dpErase').click();
  await ready(page);
  await expect(dp(page)).toHaveAttribute('data-kept', String(k0));
  await pass(page); await pass(page);
  // nothing else is missing (the ears are never asked again): Decorate, then the Finish and one star
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await expect(page.locator('#dpSay')).toHaveText('Time to decorate! Pick a color for the shirt.');
  await page.locator('#dpPick [data-shirt]').first().click();
  await page.locator('#dpDone').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'finish');
  await expect(dp(page)).toHaveAttribute('data-star', '1');
  const after = await lsDump(page);
  expect(JSON.parse(after[SKEY])).toEqual({ day: '2026-06-15', today: 1, total: 1 });
  delete after[SKEY]; delete after.ty_stars;
  const b2 = Object.assign({}, before); delete b2.ty_stars;
  expect(after).toEqual(b2);
  // Play again: a new blank Build your own
  await page.locator('#dpAgain').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'build');
  await expect(dp(page)).toHaveAttribute('data-kept', '0');
});

test('both card buttons always work: No thanks to everything on a blank page reaches Decorate; No thanks during a step too; a whole Build your own run earns a star like Follow along', async ({ page }) => {
  test.setTimeout(150000);
  await setup(page);
  const before = await lsDump(page);
  await toBuild(page);
  // a blank page, No thanks every time: head and body, and nothing that needs them
  await done(page);
  const asked = [];
  for (let i = 0; i < 12; i++) {
    const s = await dp(page).getAttribute('data-state');
    if (s === 'decorate') break;
    asked.push(await dp(page).getAttribute('data-asking'));
    await page.locator('#dpNoThanks').click();
  }
  expect(asked).toEqual(['head', 'body']);
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  // Back, then a person without fingers: Add it!, then No thanks during its step
  await page.locator('#topBack').click();
  await page.locator('#dpHub [data-activity="build"]').click();
  await drawAll(page, person({ drop: ['fingers'] }));
  expect(await done(page)).toBe('fingers');
  await page.locator('#dpAddIt').click();
  await ready(page);
  expect((await guide(page)).type).toBe('fingers');
  await expect(page.locator('#dpAddNo')).toBeVisible();
  expect((await page.locator('#dpAddNo').boundingBox()).height).toBeGreaterThanOrEqual(64);
  await page.locator('#dpAddNo').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await page.locator('#dpDone').click();
  await expect(dp(page)).toHaveAttribute('data-star', '1');
  // a whole run with nothing missing: one more star
  await page.locator('#dpAgain').click();
  await drawAll(page, person({ wob: true }));
  expect(await done(page)).toBe('all');
  await page.locator('#dpDone').click();
  await expect(dp(page)).toHaveAttribute('data-star', '1');
  expect(JSON.parse((await lsDump(page))[SKEY])).toEqual({ day: '2026-06-15', today: 2, total: 2 });
  const after = await lsDump(page); delete after[SKEY]; delete after.ty_stars;
  const b2 = Object.assign({}, before); delete b2.ty_stars;
  expect(after).toEqual(b2);
});

// ---------- phones: the drawing area is the star of the screen ----------
const PHONES = [{ width: 375, height: 667 }, { width: 390, height: 844 }, { width: 430, height: 932 }, { width: 844, height: 390 }, { width: 667, height: 375 }];
const upright = (vp) => vp.height > vp.width;
// the page never scrolls, either way
async function noScroll(page, what) {
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, bw: document.body.scrollWidth, bh: document.body.scrollHeight,
    x: scrollX, y: scrollY, vw: innerWidth, vh: innerHeight }));
  expect(m.sw <= m.vw && m.bw <= m.vw, what + ': sideways ' + JSON.stringify(m)).toBe(true);
  expect(m.sh <= m.vh && m.bh <= m.vh, what + ': down ' + JSON.stringify(m)).toBe(true);
  expect(m.x === 0 && m.y === 0, what).toBe(true);
}
// every button showing in the play area (outside the scrolling rows of Decorate) is at least 64 x 64 and wholly on screen;
// the scrolling rows themselves are wholly on screen and their buttons 64 x 64
async function buttonsOk(page, vp, what) {
  const r = await page.evaluate(() => {
    const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const box = (e) => { const b = e.getBoundingClientRect(); return { id: e.id || e.textContent.trim().slice(0, 16), x: b.left, y: b.top, w: b.width, h: b.height, inRow: !!e.closest('.dtabs, .dpick') }; };
    const play = document.getElementById('dpPlay');
    return { btns: [...play.querySelectorAll('button')].filter(vis).map(box), rows: [...play.querySelectorAll('.dtabs, .dpick')].filter(vis).map(box) };
  });
  expect(r.btns.length, what).toBeGreaterThan(0);
  for (const b of r.btns) {
    expect(b.w >= 63.5 && b.h >= 63.5, what + ' ' + JSON.stringify(b)).toBe(true);
    if (!b.inRow) expect(b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= vp.width + 0.5 && b.y + b.h <= vp.height + 0.5, what + ' on screen ' + JSON.stringify(b)).toBe(true);
  }
  for (const b of r.rows) expect(b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= vp.width + 0.5 && b.y + b.h <= vp.height + 0.5, what + ' row on screen ' + JSON.stringify(b)).toBe(true);
}
// the drawing area: upright, at least 95% of the width and 60% of the height, upright in shape; on its side, nearly the whole
// height with the controls beside it
async function bigArea(page, vp, what) {
  const c = await page.locator('#dpCard').boundingBox();
  if (upright(vp)) {
    expect(c.width / vp.width, what + ' width').toBeGreaterThanOrEqual(0.95);
    expect(c.height / vp.height, what + ' height').toBeGreaterThanOrEqual(0.6);
    expect(c.height, what + ' upright shape').toBeGreaterThan(c.width);
  } else {
    expect(c.height / vp.height, what + ' height').toBeGreaterThanOrEqual(0.78);
    const side = await page.locator('#dpPlay .lside').boundingBox();
    expect(side.x, what + ' controls beside it').toBeGreaterThanOrEqual(c.x + c.width - 0.5);
  }
  expect(c.x >= 0 && c.y >= 0 && c.x + c.width <= vp.width && c.y + c.height <= vp.height, what + ' on screen').toBe(true);
  // the instruction line is on screen and never over the drawing
  const s = await page.locator('#dpSay').boundingBox();
  expect(s.y + s.height <= c.y + 0.5 || s.x >= c.x + c.width - 0.5, what + ' line not over the drawing').toBe(true);
  // the canvas fills the card and is sharp
  const m = await page.locator('#dpCanvas').evaluate((cv) => ({ w: cv.getBoundingClientRect().width, h: cv.getBoundingClientRect().height, pw: cv.width, ph: cv.height, dpr: Math.min(devicePixelRatio, 2) }));
  expect(Math.abs(m.pw - Math.round(m.w * m.dpr))).toBeLessThan(2); expect(Math.abs(m.ph - Math.round(m.h * m.dpr))).toBeLessThan(2);
  // never stretched: one drawing unit is as wide as it is tall
  const v = (await dp(page).getAttribute('data-view')).split(' ').map(Number);
  expect(Math.abs(m.w / v[2] - m.h / v[3])).toBeLessThan(0.02);
  // the person's whole frame is on show
  expect(v[0] <= 8.01 && v[1] <= 0.01 && v[0] + v[2] >= 91.99 && v[1] + v[3] >= 99.99, what + ' frame ' + v).toBe(true);
}

test('phones: the drawing area is big (95% of the width and 60% of the height upright, the full height on its side), no step dots, one bar of controls, every button 64 x 64 on screen, nothing scrolls', async ({ page }) => {
  test.setTimeout(300000);
  await setup(page);
  for (const vp of PHONES) {
    const w = vp.width + 'x' + vp.height;
    await page.setViewportSize(vp);
    // Follow along: no heading, no dots, Skip in the bar with Replay and Erase
    if (await page.locator('#dpHub').isVisible()) await page.locator('#dpHub [data-activity="draw"]').click(); else await toDraw(page);
    await ready(page);
    await page.waitForTimeout(150);
    await expect(page.locator('#prompt')).toBeHidden();
    await expect(page.locator('#dpPlay .ldots, #dpPlay .dchap, #dpDots')).toHaveCount(0);
    await bigArea(page, vp, w + ' follow');
    for (const id of ['#dpSkip', '#dpReplay', '#dpErase']) await expect(page.locator(id)).toBeVisible();
    const bar = await Promise.all(['#dpSkip', '#dpReplay', '#dpErase'].map((id) => page.locator(id).boundingBox()));
    if (upright(vp)) expect(Math.max(...bar.map((b) => b.y)) - Math.min(...bar.map((b) => b.y))).toBeLessThan(1);   // one row
    await buttonsOk(page, vp, w + ' follow'); await noScroll(page, w + ' follow');
    await pass(page); await pass(page);   // he can draw: the head and an eye
    await expect(dp(page)).toHaveAttribute('data-step', '2');
    await page.locator('#topBack').click();
    // Build your own: Template, Undo, Clear and I'm done! in one bar; no card taking room
    await page.locator('#dpHub [data-activity="build"]').click();
    await expect(dp(page)).toHaveAttribute('data-state', 'build');
    await page.waitForTimeout(150);
    await bigArea(page, vp, w + ' build');
    await expect(page.locator('#dpRef')).toBeHidden();
    for (const id of ['#dpTplBtn', '#dpBUndo', '#dpBClear', '#dpIDone']) await expect(page.locator(id)).toBeVisible();
    await buttonsOk(page, vp, w + ' build'); await noScroll(page, w + ' build');
    // Clear's "Tap again to clear" still fits
    await page.locator('#dpBClear').click();
    await buttonsOk(page, vp, w + ' clear armed'); await noScroll(page, w + ' clear armed');
    // a person without a nose: the card
    await drawAll(page, person({ drop: ['nose'], wob: true }));
    expect(await done(page)).toBe('nose');
    await expect(page.locator('#dpAsk')).toBeVisible();
    await buttonsOk(page, vp, w + ' ask'); await noScroll(page, w + ' ask');
    const pic = await page.locator('#dpAsk .daskpic').boundingBox();
    expect(pic.height, w + ' ask picture').toBeGreaterThan(110);
    // Add it!: the guided step in the bar (Erase, No thanks)
    await page.locator('#dpAddIt').click();
    await ready(page);
    await bigArea(page, vp, w + ' add');
    await buttonsOk(page, vp, w + ' add'); await noScroll(page, w + ' add');
    await pass(page);
    // Decorate: the person, the tabs, the choices, Replay and All done! all fit
    await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
    for (const t of ['shirt', 'hair', 'dress', 'draw']) {
      await tabOpen(page, t);
      await page.waitForTimeout(100);
      await buttonsOk(page, vp, w + ' decorate ' + t); await noScroll(page, w + ' decorate ' + t);
      const c = await page.locator('#dpCard').boundingBox();
      expect(c.height / vp.height, w + ' decorate person room').toBeGreaterThanOrEqual(upright(vp) ? 0.38 : 0.78);
    }
    // Finish
    await page.locator('#dpDone').click();
    await expect(dp(page)).toHaveAttribute('data-state', 'finish');
    await buttonsOk(page, vp, w + ' finish'); await noScroll(page, w + ' finish');
    await page.locator('#topBack').click();
    await expect(page.locator('#dpHub')).toBeVisible();
    await expect(page.locator('#prompt')).toBeVisible();   // the heading is back off the drawing page
  }
});

test('phones: Follow along completes upright with strokes along the guides', async ({ page }) => {
  test.setTimeout(150000);
  await setup(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await toDraw(page);
  await expect(dp(page)).toHaveAttribute('data-view', /^8 /);   // upright: the frame and room above and below
  await stage1(page);
  await page.locator('#dpNext').click();
  await expect(dp(page)).toHaveAttribute('data-state', 'decorate');
  await page.locator('#dpDone').click();
  await expect(dp(page)).toHaveAttribute('data-star', '1');
});

test('the same person is found complete, and the same missing part asked for, whether the drawing area is upright, square or wide', async ({ page }) => {
  test.setTimeout(240000);
  await setup(page);
  const again = async () => { await page.locator('#topBack').click(); await page.locator('#dpHub [data-activity="build"]').click(); await expect(dp(page)).toHaveAttribute('data-state', 'build'); };
  let first = true;
  for (const vp of [{ width: 390, height: 844 }, { width: 1100, height: 800 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(vp);
    if (first) { await toBuild(page); first = false; } else await again();
    await page.waitForTimeout(150);
    const v = (await dp(page).getAttribute('data-view')).split(' ').map(Number), shape = v[3] > v[2] + 1 ? 'upright' : v[2] > v[3] + 1 ? 'wide' : 'square';
    expect(shape).toBe(vp.width === 1100 ? 'square' : upright(vp) ? 'upright' : 'wide');
    for (const w of [{}, { wob: true, head: [50, 17, 11, 11], body: [8, 10.5] }, { oneArm: true, oneLeg: true, wob: true }]) {
      await drawAll(page, person(w));
      expect(await done(page), shape + ' ' + JSON.stringify(w)).toBe('all');
      await again();
    }
    for (const [drop, want] of [['nose', 'nose'], ['ears', 'ears'], ['fingers', 'fingers'], ['feet', 'feet'], ['arms', 'arms']]) {
      await drawAll(page, person({ drop: [drop], wob: true }));
      expect(await done(page), shape + ' no ' + drop).toBe(want);
      await expect(dp(page)).toHaveAttribute('data-asking', want);
      await expect(page.locator('#dpAsk svg .on')).toHaveCount(1);
      await expect(page.locator('#dpAsk svg .on')).toHaveAttribute('data-part', want);
      await again();
    }
  }
});

test('the guides and checks are the same at every shape: the same guide places in drawing units, and a line just inside the limits passes everywhere', async ({ page }) => {
  test.setTimeout(150000);
  await setup(page);
  const seen = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 1100, height: 800 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(vp);
    if (!seen.length) await toDraw(page); else { await page.locator('#dpReplay').click(); }
    await ready(page);
    const head = await guide(page);
    await pass(page);
    await pass(page); await pass(page);   // the eyes
    const nose = await guide(page);
    // a tap 9 units from the nose dot (the limit is 10): passes at every shape
    await stroke(page, [[nose.at[0] + 9, nose.at[1]]]);
    await expect(dp(page)).toHaveAttribute('data-step', '4');
    seen.push([head, nose]);
  }
  expect(seen[1]).toEqual(seen[0]); expect(seen[2]).toEqual(seen[0]);
});

test('phones: the Template button shows the template over everything and any tap closes it; a tablet keeps the card beside the drawing', async ({ page }) => {
  test.setTimeout(90000);
  await setup(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await toBuild(page);
  await drawAll(page, person().slice(0, 2));
  await expect(page.locator('#dpRef')).toBeHidden();
  await expect(page.locator('#dpTpl')).toBeHidden();
  await page.locator('#dpTplBtn').click();
  await expect(page.locator('#dpTpl')).toBeVisible();
  await expect(dp(page)).toHaveAttribute('data-tpl', 'open');
  await expect(page.locator('#dpTpl svg')).toHaveAttribute('aria-label', /stick person to copy/);
  const o = await page.locator('#dpTpl').boundingBox(), sv = await page.locator('#dpTpl svg').boundingBox();
  expect(o.width >= 389 && o.height >= 843).toBe(true);   // the whole screen
  expect(sv.height).toBeGreaterThan(360); expect(sv.width).toBeGreaterThan(340);   // the person big
  // a tap anywhere closes it, and never draws
  await page.mouse.click(30, 820);
  await expect(page.locator('#dpTpl')).toBeHidden();
  await expect(dp(page)).not.toHaveAttribute('data-tpl', /./);
  await expect(dp(page)).toHaveAttribute('data-kept', '2');
  await page.locator('#dpTplBtn').click();
  await page.mouse.click(200, 300);
  await expect(page.locator('#dpTpl')).toBeHidden();
  await expect(dp(page)).toHaveAttribute('data-kept', '2');
  // on its side too
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator('#dpTplBtn').click();
  await expect(page.locator('#dpTpl')).toBeVisible();
  await page.mouse.click(420, 200);
  await expect(page.locator('#dpTpl')).toBeHidden();
  // an iPad, either way up: the card, no Template button
  for (const vp of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(150);
    await expect(page.locator('#dpRef')).toBeVisible();
    await expect(page.locator('#dpTplBtn')).toBeHidden();
    const r = await page.locator('#dpRef').boundingBox(), c = await page.locator('#dpCanvas').boundingBox();
    expect(r.x + r.width <= c.x || r.x >= c.x + c.width || r.y >= c.y + c.height || r.y + r.height <= c.y).toBe(true);
    await expect(dp(page)).toHaveAttribute('data-view', '0 0 100 100');
  }
});
