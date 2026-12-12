# Fasyazy — product decisions (source of truth)

Owner: Bavly (manager, not a developer — explain things simply, in Egyptian Arabic, one step at a time).
Last updated: 2026-12-08.

## What it is
A private, just-for-fun football predictions app for Bavly and his friends (max ~30 people).
Not commercial. Installable web app (PWA) at https://bavlyashraf10.github.io/fasyazy/ — opens from a link, "Add to Home screen", full screen, no browser bar.
No Play Store, no APK.

Tone: a friend group's inside jokes. Funny, loud, Egyptian. Visual first: big numbers, crests, colors, icons —
as little reading as possible. Never "professional podcast site" serious.

## Teams and matches
- Tracked teams: Barcelona, Real Madrid, Chelsea, Man United, Man City, Arsenal, Liverpool.
- Competitions: Champions League, Premier League, La Liga (cups not included for now).
- Every match involving a tracked team in those competitions is in the game.
- "Big match" exception: the admin (Bavly) can add ONE Champions League match between untracked teams
  to a round (e.g. Bayern vs PSG) with one tap. Counts normal points. Shown with a flame "ماتش القمة" tag.

## Rounds (not calendar weeks)
- Weekend round: Friday–Monday (Cairo time) — mostly league matches.
- Midweek round: Tuesday–Thursday (Cairo time) — mostly Champions League, plus any midweek league games.
- A window with no tracked matches has no round. Rounds are created automatically.

## Predictions
- Exact score for each match, entered with big +/− score boxes (no keyboard).
- Each match locks at its own kickoff. Can edit freely until then.
- Optional bonus: first goalscorer (pick a player from either squad, or "no goals").
- Joker: one per round, doubles that match's score points. Can be moved until that match kicks off.
- Season predictions: Champions League winner, Premier League champion, La Liga champion.
  Lock 2026-12-19 23:59 Cairo (a week after launch so the group has time to join — default, Bavly can change it).
  Season winners go into public.season_results at the end of the season (manual or a later sync step).

## Points
- Exact score: 5
- Correct result + correct goal difference: 3
- Correct result only: 2
- Wrong: 0
- First goalscorer correct: +2 (Bavly, 2026-12-08). Joker does NOT double it (default).
- Joker: ×2 on that match's score points.
- Season bonus: +30 CL winner, +20 PL champion, +20 La Liga champion.

## Titles (the heart of the fun)
Per round:
- فحل الجولة — 1st in the round
- نائب فحل — 2nd in the round
- أبو جيصة — last in the round (among those who predicted)
- اتنين قبص هنا — got an exact score (per match; can be several people)
- عادل سيميوني — forgot to predict (counted per missed match; the round label goes to whoever missed most)
Ties share the title.
End of season: فحل الموسم / أبو جيصة الموسم + an awards "party" screen with prizes and laughs.

## Features (v1)
- Breaking-news ticker "عاجل": short funny lines generated automatically from what happened
  (exact hits, missed predictions, upsets, title holders).
- Trophy cabinet (خزانتي): how many times each person won each title, joker successes, season picks.
- Group opinion (رأي الشلة): % home / draw / away for each match — anonymous. Shown after you save your own pick.
  Shows a sticker: "ماشي مع الشلة" if you picked the majority outcome, "عكس التيار" if not.
- "لسه ماتوقعوش": avatars of friends who haven't predicted yet + "انكشهم في الجروب" button
  (shares a funny WhatsApp message via the phone's share sheet).
- Reminder notification ~1 hour before predictions lock.
- Live scores inside the app during matches.
- Club and competition crests come from the data provider's image URLs (not stored or redrawn by us).

## Login and joining (final, 2026-12-12)
- Main way in: Sign in with Google through Google Identity Services (Google's own button, popup). The app sends
  the Google ID token to the `google-auth` edge function, which verifies it against Google's keys (audience =
  our Client ID) and calls svc_google_login / svc_google_join / svc_google_link. Members are matched by
  members.google_sub. This needs only the public Client ID — the Supabase Auth route (migration 0004) was dropped
  because Bavly couldn't get into the Supabase dashboard.
- Google Client ID (public): 992962955526-lm551hgc11aaed9a64rrak15g08rodut.apps.googleusercontent.com,
  Google Cloud project "Fasyazy" (Bavly's account), authorized JavaScript origin https://bavlyashraf10.github.io.
  The Client secret is not used anywhere.
- Backup way in: name + 4-digit PIN (bcrypt, 8 wrong tries = 10-minute lock). PIN members can link Google from خزانتي.
- Private league: invite link (`?i=<invite code>`), max 30; the codes are remembered in localStorage.
- Admin = whoever joins through the admin link (`?i=<invite>&a=<admin code>`) — Bavly. Codes live only in the
  database (private.app_settings), never in this public repo.

## Admin dashboard, notifications and photos (agreed 2026-12-12)
- Admins get a 5th tab "الأدمن" (also reachable from خزانتي): counts (members, finished the round, season picks,
  notifications on), per match WHO predicted and who hasn't, members list (login method, round progress, season
  picks x/3, notifications on/off, joker, points, last seen), activity feed, notification log, controls (invite link
  share/copy/new link, season-picks lock date, sync now, big match, make/remove admin, reset PIN, remove).
- Visibility (Bavly's choice): before a match starts / before the season lock the admin sees only WHO predicted,
  never WHAT. After kickoff everyone sees everyone's picks and points; season picks become visible after the lock.
- Notifications (web push): each member turns them on from the home banner or خزانتي (iPhone: only after installing
  to the home screen). Automatic: a reminder ~1 hour before a match locks to whoever hasn't predicted it, and one
  reminder 24 h before the season-picks lock. Manual: the admin sends to one person, "اللي لسه ماتوقعوش" or everyone;
  people without notifications get a WhatsApp fallback.
- Profile photos: every member can add/change/remove their photo (cab → camera, or عدّل); an admin can add or change
  anyone's photo from the member sheet in the dashboard. Photos are cropped to a small square in the phone.

## Data source (changed 2026-12-12)
- ESPN's public site API (no account, no key) — Bavly chose it so he wouldn't have to sign up anywhere.
  Gives fixtures, live score + clock, goal scorers, squads, crests. Unofficial: if it ever breaks, switch the
  `sync` edge function to football-data.org (needs Bavly to make a free account and enter the key himself).
- ESPN team ids: Barcelona 83, Real Madrid 86, Chelsea 363, Man United 360, Man City 382, Arsenal 359, Liverpool 364.
- First goalscorer = first goal that is not an own goal (penalty shoot-outs ignored).

## Design direction (approved 2026-12-08)
See docs/design-prototype.html (open in a phone-sized browser). It's the reference for structure and feel:
- Dark indigo base #120B2E, cards #1E1546, accent lime #C6F432, pink #FF4D8D, yellow #FFD23F, cyan #3DDCFF, lilac #B9A3FF.
- Fonts: Lalezar (headings, numbers), Cairo (body). Arabic, RTL.
- Bottom nav: الرئيسية · توقّع · الترتيب · خزانتي.
- Home = round dashboard (live countdown to lock, "your picks 3/5" progress, joker, continue button),
  ticker, "لسه ماتوقعوش", current فحل / أبو جيصة, round fixtures grid with done/not-done marks.
- Predict = one match at a time, pager 1/5, big score boxes, joker row, save → "اتسجل!" burst → group opinion.
- Rankings = round/season toggle, podium for top 3 with title stickers, list below, Simeone row.
- Cabinet = title counts grid, season picks with crests, countdown to the end-of-season party.
In the prototype crests are colored circles; the real app uses the provider's crest images.
Bavly said design tweaks can come later — build, then iterate.

## Rules for working with Bavly
- Work in small slices; each slice gets a preview link he can open on his phone before moving on.
- Before sending him anything visual, check every screen yourself as a user would (overlaps, unreadable text, RTL issues).
- Step-by-step instructions with English button names must be written fully in English.
- Only official, trusted packages and tools. Nothing of unknown origin on his computer.
- Tell him which effort level suits the next work (medium for talk/planning, high for building).
