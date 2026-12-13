# Fasyazy — status

## Done
- 2026-12-12: live at https://bavlyashraf10.github.io/fasyazy/ (GitHub Pages, repo bavlyashraf10/fasyazy). Name + PIN and
  Google login, ESPN sync and schedules, rounds / points / joker / titles, tables, cabinet, season picks, admin
  dashboard (0006), web push (0007, `push` function, cron `fasyazy-remind` every 10 min), profile photos (0008,
  `avatar` function, bucket `avatars`). App v5.
- 2026-12-13 (night): **v6 — new visual identity and experience pass**, front end only (no database or function
  changes). Bavly's brief: make it stunning, colours and identity may change, "surprise me". What changed is listed
  in docs/product.md → "Design direction (v6)". New files `site/fx.js`, `site/art.js`; `style.css`, `app.js`,
  `index.html` rewritten; new app icon; privacy page now mentions photos and the notification address.
- Bugs fixed on the way (some were already in v5): an expired session showed "النت فيه مشكلة" and could get stuck
  instead of going to the sign-in screen; the admin send-sheet ignored its own message box; a tie for a title
  showed only one name; scores inside Arabic sentences could read backwards; big animations could make the whole
  page zoom out on Android.

## How v6 was checked before publishing
- Every screen and flow driven in a phone-sized headless browser against responses captured from the real
  backend (home in all round states, predict / scorer / joker / save, live match, round end + pack opening, goal
  moment, tables, cabinet, season picks, profile, admin dashboard and its sheets, sign-in screens, install guide),
  at 320 / 360 / 390 / 430 px wide, with 8 and 18 members, an empty league, and "reduce motion" on.
- The same pass in Playwright's WebKit build (closest thing to iPhone Safari available here): no errors. It caught
  the Aref Ruqaa font losing its dots, so the neon font is Rakkas.
- Real backend, read-only: a made-up session token is rejected and the app lands on the sign-in screen.
- **Not checked**: a signed-in session against the live database (creating a temporary test member on the live
  league was blocked by the session's safety guard, and nobody was impersonated), a real iPhone or Android phone,
  real push delivery from v6 (the push code is unchanged from v5).

## Now
- 9 members (Bavly admin + 8). Nobody has a photo yet, nobody has turned notifications on yet.
- Round 1 (weekend Dec 12–14): three matches finished, three on Sunday Dec 13 (Arsenal–Bournemouth 16:00,
  Crystal Palace–Man United 21:00, Real Madrid–Osasuna 22:00 Cairo). The first "باكو الجولة" opens for everyone
  when the last one finishes.
- Waiting for Bavly's reaction to v6 on his own phone.

## Open questions (defaults in use until Bavly says otherwise)
- Does he like the new identity (night café: neon sign, LED boards, stickers), and is anything too much or too
  slow on the friends' phones?
- Joker does not double the first-goalscorer bonus (+2).
- عادل سيميوني round label goes to whoever missed the most matches.
- Season picks lock 2026-12-19 23:59 Cairo.
- Cups not included.

## Not done yet
- Season winners for the bonus must be entered at season end (public.season_results).
- Parked: round share-card image, a small live-score strip on the other tabs.

## Next
- Fix whatever Bavly reports from real phones (iPhone Safari first), then watch the first pack opening on Sunday night.
- If v6 has to come down: `git revert -m 1` its merge commit on main and push (see docs/plan.md).
