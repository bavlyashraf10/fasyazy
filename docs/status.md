# Fasyazy — status

## Done (2026-12-12)
- Live at https://bavlyashraf10.github.io/fasyazy/ (GitHub Pages, repo bavlyashraf10/fasyazy).
- Database rebuilt for name + PIN login (migration 0002), ESPN sync + schedules (0003). First fixtures sync pulled
  5 rounds; round 1 = weekend Dec 12–14 (LIV-LEE, MCI-CHE, Mallorca-BAR, ARS-BOU, CRY-MUN, RMA-OSA).
- App: join/login, home dashboard (countdown, progress, joker, عاجل ticker, لسه ماتوقعوش + WhatsApp nag,
  فحل/أبو جيصة so far), predict one match at a time (score boxes, first scorer +2, joker, رأي الشلة sticker),
  live/finished match view with everyone's picks, round/last-round/season tables with podium and titles,
  trophy cabinet, شلة cabinet, season picks, end-of-season party screen, admin tools, install card.
- Tested end to end on a phone-sized browser (join, predict, scorer, joker, save, season picks, admin, logout,
  login) and the scoring path (exact 2-0 with joker = 10 points, فحل title) in a rolled-back test.
  Test members removed.

## Now
- 2026-12-12: Google sign-in via Google Identity Services + `google-auth` edge function (migration 0005) is live.
  Bavly (admin, PIN account) should link Google from خزانتي, then share the invite link.
- A leftover test member "تست جوجل" may still exist (Supabase asked for a delete confirmation that got no answer);
  Bavly can remove it from خزانتي → الشلة → شيله.

## Open questions (defaults in use until Bavly says otherwise)
- Joker does not double the first-goalscorer bonus (+2).
- عادل سيميوني round label goes to whoever missed the most matches.
- Season picks lock 2026-12-19 23:59 Cairo.
- Cups not included.

## Not done yet
- Reminder notification 1 h before lock (needs web push) — the "انكشهم في الجروب" WhatsApp button covers it for now.
- Season winners for the bonus must be entered at season end (public.season_results).

## Next
- Watch the first real round (live sync starts automatically ~5 min before kickoff), then tweak with Bavly.
