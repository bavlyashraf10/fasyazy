# Fasyazy — how it's built

- **App**: plain HTML/CSS/JS in `site/` (no build step), Arabic RTL, installable PWA (manifest + service worker).
  Hosted on GitHub Pages from the `gh-pages` branch; the workflow `.github/workflows/pages.yml` republishes `site/`
  on every push to main.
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
