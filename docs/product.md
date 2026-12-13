# Fasyazy — product decisions (source of truth)

Owner: Bavly (manager, not a developer — explain things simply, in Egyptian Arabic, one step at a time).
Last updated: 2026-12-13.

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

## Design direction (v6, 2026-12-13 — replaces the 2026-12-08 look)
Bavly asked for a big visual and experience upgrade and gave full freedom: "ما عنديش مشكلة لو غيّرت الألوان / الهوية…
عايزك تبهرني وتفاجئني". The indigo + lime look was dropped (it read like the Premier League / fantasy apps).
docs/design-prototype.html is now only the reference for structure and flow; the look is defined in site/style.css.
He has not reacted to v6 yet — treat everything in this section as built, awaiting his feedback.

Identity: "the corner café on match night". Three materials, each with one job:
- NEON (the sign): the logo and the celebration headlines. Font Rakkas (a ruq'ah sign-painter's hand), white-hot
  text with a coloured glow. Pink by default; amber / mint / violet for moments.
- LED board (live facts): ticker, countdown, scores, score boxes, points. Font Handjet (variable, ELGR axis).
  Amber = waiting or draft, red = live, mint = saved or earned, white = final.
- Stickers and tickets (the game): titles are die-cut stickers with their own drawn emblems (site/art.js), the
  prediction is a printed ticket with a perforation, the round result is a sealed pack.
Reading text is Cairo; headings and sticker text are Lalezar.
Palette: night plum #130A1E (cards #1E1330 / #2A1B42), ink #FFF5E9, muted #B7A3CC, pink #FF2E97, amber #FFB224
(main button), mint #3BF0B5 (saved / success), blue #5C8DFF, red #FF4A3D (live), violet #B88CFF, gold #FFC83D.
Title sticker colours: فحل gold, نائب فحل light blue, أبو جيصة pink, اتنين قبص هنا mint, عادل سيميوني violet, joker orange.
App icon: the neon letter ف with an amber dot on plum.

Moments and behaviour added in v6:
- باكو الجولة: when a round ends, each member opens a sealed pack (tear → cards: points count-up, rank in the
  round, exact hits, own titles, the round podium). It replaces the old title pop-ups. Until a member opens it
  the app does not spoil the round for them (ticker, titles card and the round table stay sealed; the table has
  "وريني الترتيب على طول" to skip). It can be replayed from the home card ("الباكو تاني").
- Goal moment: if a tracked match's score changes while the app is open, a full-screen neon "جووول" with the
  new score and what it means for your own pick.
- "لو خلص كده +N": during a live match everyone's pick shows the points it would earn if it ended now.
- Exact hit ("اتنين قبص هنا!") celebrates right away while the round is still running; once the round is over
  the pack does the reveal instead.
- Prediction ticket: steppers, LED digits (amber draft → mint saved), "اتسجّل" stamp, gold ×2 joker sticker.
- Player card and stickers have a holographic shine that follows the phone's tilt (iPhone asks permission once,
  from خزانتي) or a finger drag.
- Install guide sheet with numbered steps for iPhone (Safari) and Android (Chrome).
- Small things: pull down to refresh, light vibration on actions (where the phone supports it), messages appear
  at the top, sheets can be dragged down to close, the bottom bar slides between tabs, the screen no longer
  flickers on refresh, an expired session goes straight to the sign-in screen.
- Respects "reduce motion": no confetti, no flying cards, everything still works.

## Rules for working with Bavly
- Work in small slices; each slice gets a preview link he can open on his phone before moving on.
- Before sending him anything visual, check every screen yourself as a user would (overlaps, unreadable text, RTL issues).
- Step-by-step instructions with English button names must be written fully in English.
- Only official, trusted packages and tools. Nothing of unknown origin on his computer.
- Tell him which effort level suits the next work (medium for talk/planning, high for building).
