/* Watson's Writing service worker: works offline after the first visit.
   Bump VERSION whenever index.html, a lesson file or the audio changes, so devices pick up the new copy. */
const VERSION = 'ww-v57';
const SHELL = ['/', '/manifest.webmanifest', '/fonts/fredoka-latin.woff2', '/fonts/fredoka-latin-ext.woff2', '/fonts/nunito-latin.woff2', '/fonts/nunito-latin-ext.woff2', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/audio/manifest.json', '/lessons/lessons.css', '/lessons/lessons-art.js', '/lessons/winter-gear.js', '/lessons/recycling-art.js', '/lessons/recycling.js', '/lessons/draw-person-art.js', '/lessons/draw-person.js', '/lessons/letter-sounds-art.js', '/lessons/letter-sounds-art2.js', '/lessons/letter-sounds.js'];

const OURS = /^ww-v\d+$/;   /* this app's saved copies, one per version */
const CLIP = /^\/audio\/[^/]+\.mp3$/;
const GROUP = 6;            /* clips downloaded at a time */
let CLIPS = { total: 0, copied: 0, downloaded: 0, failed: 0 };   /* how the last install went (the clips it could not get are filled in when played online) */

/* the clip paths in a saved clip list */
async function clipList(c) {
  const r = await c.match('/audio/manifest.json');
  const m = await r.json();
  return Object.values(m).filter((u, i, a) => typeof u === 'string' && CLIP.test(u) && a.indexOf(u) === i);
}
/* copy every clip this version needs that an older version already saved: no internet needed (clip names never change) */
async function copyOld(c, clips) {
  let n = 0;
  const olds = (await caches.keys()).filter((k) => k !== VERSION && OURS.test(k));
  for (const k of olds) {
    const old = await caches.open(k);
    for (const u of clips) {
      if (await c.match(u)) continue;
      const hit = await old.match(u);
      if (hit && hit.ok) { await c.put(u, hit); n++; }
    }
  }
  return n;
}
/* download the clips still missing, a few at a time, each tried twice; one that still fails is skipped (never cancels the update) */
async function fillClips(c, clips) {
  const missing = [];
  for (const u of clips) if (!(await c.match(u))) missing.push(u);
  let got = 0, failed = 0;
  const one = async (u) => {
    for (let t = 0; t < 2; t++) {
      try { const res = await fetch(u); if (res.status === 200) { await c.put(u, res); return true; } } catch (e) {}
    }
    return false;
  };
  for (let i = 0; i < missing.length; i += GROUP) {
    const ok = await Promise.all(missing.slice(i, i + GROUP).map(one));
    ok.forEach((y) => { if (y) got++; else failed++; });
  }
  return { got, failed };
}

/* install: the app and lesson files first, all of them or nothing: if one fails, the install fails and this device keeps the version
   it has, untouched. Then the voice clips: copied from the older saved copy, and only the missing ones downloaded. */
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const had = await caches.has(VERSION);
    const c = await caches.open(VERSION);
    try {
      await c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })));
    } catch (err) {
      if (!had) await caches.delete(VERSION);   /* leave nothing half-saved behind */
      throw err;
    }
    try {
      const clips = await clipList(c);
      const copied = await copyOld(c, clips);
      const { got, failed } = await fillClips(c, clips);
      CLIPS = { total: clips.length, copied, downloaded: got, failed };
    } catch (err) {}   /* a clip problem never stops the update: missing clips are filled in when first played online */
    await self.skipWaiting();
  })());
});
/* activate: only now, with the new copy saved, the older copies go (after a last copy of any clip the old version saved meanwhile) */
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    try { await copyOld(c, await clipList(c)); } catch (err) {}
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k !== VERSION && OURS.test(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
/* answer a byte-range request (Safari's <audio>) from a saved full copy */
function ranged(res, range) {
  return res.arrayBuffer().then((buf) => {
    const n = buf.byteLength, m = /^bytes=(\d*)-(\d*)$/.exec(range) || [];
    const start = m[1] ? +m[1] : m[2] ? Math.max(0, n - +m[2]) : 0;
    const end = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
    return new Response(buf.slice(start, end + 1), { status: 206, headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + n, 'Content-Length': String(end - start + 1) } });
  });
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  if (!sameOrigin) return;   /* everything the app needs, fonts too, comes from its own server */
  /* pages: network first (so updates arrive), fall back to the saved app page when offline. Only the app's own page (/ or /index.html)
     is ever saved as that copy, so no other page (such as some other file on the server) can take its place. */
  if (req.mode === 'navigate') {
    const appPage = url.pathname === '/' || url.pathname === '/index.html';
    e.respondWith(
      fetch(req).then((res) => { if (appPage && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('/', copy)); } return res; })
        .catch(() => caches.match('/'))
    );
    return;
  }
  /* the clip list: network first (so new lines are heard straight away), the saved copy when offline */
  if (url.pathname === '/audio/manifest.json') {
    e.respondWith(
      fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('/audio/manifest.json', copy)); } return res; })
        .catch(() => caches.open(VERSION).then((c) => c.match('/audio/manifest.json')).then((hit) => hit || caches.match('/audio/manifest.json')))
        .then((res) => res || Response.error())
    );
    return;
  }
  /* voice clips requested in pieces: serve the piece from the saved clip, or go to the network */
  if (sameOrigin && req.headers.has('range')) {
    e.respondWith(caches.match(url.pathname).then((hit) => hit ? ranged(hit, req.headers.get('range')) : fetch(req)));
    return;
  }
  /* everything else: saved copy first, refresh it in the background */
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; }).catch(() => hit);
      return hit || net;
    })
  );
});
