# Watson's Writing

Letter and number writing practice (Print Rhythm Leader method), plus three short lessons (Winter Gear, Recycling, Draw a Person), as an installable web app (PWA).

- `public/` the app (index.html, the lessons in `lessons/`, voice clips in `audio/`, fonts, manifest, service worker, icons)
- `server.js` tiny static server (no dependencies); `npm start` runs it on `$PORT`

## Run locally
    node server.js        # then open http://localhost:3000

## Deploy on Railway
1. Push this folder to a GitHub repo.
2. Railway: New Project > Deploy from GitHub repo > pick it. It detects Node and runs `npm start`.
3. Service > Settings > Networking > Generate Domain.
4. Open the domain on the tablet/phone and use "Add to Home Screen" / "Install".

## Updating
Edit `public/index.html` (or a lesson file in `public/lessons/`), bump `VERSION` in `public/sw.js` (e.g. ww-v2), push. Railway redeploys; devices pick up the new version on next open.
