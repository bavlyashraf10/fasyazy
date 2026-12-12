# Fasyazy — build plan

Stack
- Frontend: Vite + React + TypeScript, installable PWA, Arabic RTL. Hosted on Cloudflare Pages (Bavly already uses it).
- Backend: Supabase — Postgres, Google auth, row-level security, Edge Functions, pg_cron for scheduled syncs.
- Data: API-Football (primary) + football-data.org (fallback). Keys live in Supabase secrets only.

Slices (each ends with a phone preview link and Bavly's OK)

0. Setup — Bavly: GitHub repo, Supabase project, API-Football + football-data.org accounts,
   Google sign-in setup. Claude: verify API-Football free plan covers the current season.
1. Skeleton — app shell, bottom nav, fonts/colors from the prototype, Google login, invite link, display name, avatar.
2. Fixtures — sync tracked teams' matches + crests, auto-create rounds (weekend / midweek, Cairo time),
   admin "big match" picker.
3. Predict — one-at-a-time flow, score boxes, joker, first-scorer bonus, lock at kickoff, home dashboard + countdown.
4. Live + scoring — live polling only during tracked matches, final results, points engine, round titles.
5. Rankings + cabinet — round/season tables with podium, trophy cabinet.
6. Fun layer — عاجل ticker, رأي الشلة + sticker, لسه ماتوقعوش + WhatsApp share, reminder notification.
7. Season — season predictions (lock before first round), end-of-season party screen.
8. Launch — install-as-app polish, invite the group, watch the first real round, fix what hurts.

Later / ideas parked
- Reactions on friends' predictions, "revenge of the فحل" (winner writes a line on أبو جيصة's profile),
  round share card image, cups (FA Cup, Copa del Rey), Egyptian league.
