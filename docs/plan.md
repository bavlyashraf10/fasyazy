# Fasyazy — how it's built

- **App**: plain HTML/CSS/JS in `site/` (no build step), Arabic RTL, installable PWA (manifest + service worker).
  Hosted on GitHub Pages from the `gh-pages` branch; the workflow `.github/workflows/pages.yml` republishes `site/`
  on every push to main.
  Files: `index.html` (shell + fonts), `style.css` (the whole look; its header explains the identity),
  `app.js` (all screens and logic, one file), `fx.js` (DOM morphing so re-renders keep nodes and animations,
  animation helpers, haptics, confetti, pull-to-refresh, tilt), `art.js` (title emblems as inline SVG),
  `teams.js`, `sw.js`. Bump the `?v=` numbers in index.html and the cache name + list in sw.js together on
  every release.
  Rendering: `render()` builds the tab's HTML and morphs it into the page; children that must keep identity carry
  `data-k`. Do not reuse a class name for two different things (v6 had three such collisions during the build).
  Fonts (Google Fonts): Rakkas (neon), Handjet (LED), Lalezar, Cairo. Aref Ruqaa must not be used: it loses its
  dots in WebKit on Linux, so it could not be verified for iPhones.
- **Testing a UI change**: serve `site/` locally and drive it in a phone-sized headless browser with the backend
  calls mocked from captured responses (fixtures hold friends' names and the invite code, so they are never
  committed). Run the same pass in Chromium and in Playwright's WebKit build, check for console errors and that
  the page never becomes wider than the screen, and look at every screen before publishing.
- **Roll back a release**: each release is merged into main with a merge commit; `git revert -m 1 <that merge commit>`
  on main and push, and the workflow republishes the previous version in about a minute.
- **Database**: Supabase project `fasyazy` (ref utmvffpqagfhwfgcsvvn). Migrations in `supabase/migrations/`.
  Tables have row-level security on with no policies; the app only calls `public.*` functions with the
  publishable key + a session token (join_league, login, get_state, get_round, save_prediction, set_joker,
  get_squads, save_season_picks, update_profile, admin_*).
- **Sync**: edge function `supabase/functions/sync` (deploy with verify_jwt=false). pg_cron:
  `fasyazy-fixtures` every 3 h (next 3 weeks of fixtures, league team lists, squads) and `fasyazy-live` every
  2 min, which only calls the function when a match is within its live window. The function checks the
  `x-cron` header against private.app_settings.cron_secret.
- **Rounds**: built automatically from kickoff times (Cairo): Tue–Thu = midweek round, Fri–Mon = weekend round.
  Only matches with a tracked team (or an admin "big match") and kicking off after game_start_at count.
- **Points**: private.score_match runs when a match finishes (5/3/2/0, joker ×2 on score points, +2 first scorer).
  Titles per round come from private.round_titles.

Parked ideas: reminder push notifications (needs web-push keys + sending job), reactions on picks,
"revenge of the فحل", round share-card image, cups, Egyptian league.
