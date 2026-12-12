# Fasyazy — product decisions (source of truth)

Owner: Bavly (manager, not a developer — explain things simply, in Egyptian Arabic, one step at a time).
Last updated: 2026-12-08.

## What it is
A private, just-for-fun football predictions app for Bavly and his friends (max ~30 people).
Not commercial. Installable web app (PWA): opens from a link, "Add to Home screen", full screen, no browser bar.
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
  Lock before the first round is played.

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

## Login and joining
- Sign in with Google (one tap, no passwords).
- Private league: only people with the invite link can join. Each picks the display name shown in the table.
- Bavly is admin (big-match picker, can remove someone if needed).

## Data sources
- Primary: API-Football (api-sports.io) free plan — live updates (~15 s), goals/scorers, lineups, squads,
  all competitions. Limit 100 requests/day → only poll while tracked matches are live; cache everything in our DB.
  MUST VERIFY on day 1 that the free plan includes the CURRENT season.
- Fallback: football-data.org free plan — fixtures and final results (delayed), 10 requests/min.
- If free isn't enough: football-data.org €12/month live plan, or API-Football Pro $19/month — ask Bavly first.
- API keys are entered by Bavly himself into Supabase secrets. Never ask him to paste a key in chat.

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
