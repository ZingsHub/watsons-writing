// The voice clip list (public/audio/manifest.json): every line points to a clip that exists, with the exact same name (the server
// is case sensitive even when Windows is not), every clip in public/audio is listed, and the server sends each one.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const AUDIO = path.join(__dirname, '..', 'public', 'audio');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(AUDIO, 'manifest.json'), 'utf8'));
const ON_DISK = fs.readdirSync(AUDIO).filter((f) => f !== 'manifest.json');   // real names, exact case
const PATHS = [...new Set(Object.values(MANIFEST))];
// retired clips: re-recorded under a new number, kept on disk (devices copy saved clips by file name) but no longer in the manifest
const RETIRED = ['127.mp3'];   // the old "fox" (missing its final sound), replaced by 485.mp3 in ww-v60

test('every manifest line points to a clip file that exists, with the exact same name', () => {
  for (const [line, url] of Object.entries(MANIFEST)) {
    expect(url, line).toMatch(/^\/audio\/\d{3}\.mp3$/);
    expect(ON_DISK, line + ' -> ' + url).toContain(url.slice('/audio/'.length));
  }
});

test('every clip in public/audio is in the manifest (except retired ones), and nothing else is in that folder', () => {
  for (const f of ON_DISK) {
    expect(f).toMatch(/^\d{3}\.mp3$/);
    if (RETIRED.includes(f)) { expect(PATHS, f).not.toContain('/audio/' + f); continue; }
    expect(PATHS, f).toContain('/audio/' + f);
  }
});

test('the server sends every clip in the manifest', async ({ request }) => {
  for (const url of PATHS) {
    const r = await request.get(url);
    expect(r.status(), url).toBe(200);
    expect(r.headers()['content-type'], url).toBe('audio/mpeg');
  }
});

test('the service worker saves the manifest and every clip it lists', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');
  const shell = JSON.parse(sw.match(/const SHELL = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));
  expect(shell).toContain('/audio/manifest.json');
  // after the app files, it reads the saved manifest and saves every clip it names (tests/updates.spec.js checks this on a real install)
  expect(sw).toMatch(/c\.match\('\/audio\/manifest\.json'\)[\s\S]*?Object\.values\(m\)/);
});
