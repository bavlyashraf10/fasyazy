# Fasyazy — status

## Done
- 2026-12-08: product decisions agreed (docs/product.md), design direction approved (docs/design-prototype.html),
  build plan written (docs/plan.md).
- 2026-12-08: Supabase project `fasyazy` created (ref utmvffpqagfhwfgcsvvn, eu-central-1, org "Nawarona").
- 2026-12-08: migration 0001_init applied — profiles, competitions, teams, players, rounds, matches,
  predictions, jokers, season_picks, match_points, row-level security, join_league / match_opinion /
  missing_predictions functions, scoring function (tested: 5/3/2/0 correct).
  Security advisor warns that the 3 public functions are callable by signed-in users — intentional,
  each checks membership inside.

## Now
- Slice 0 (setup): Bavly creating the GitHub repo bavlyashraf10/fasyazy, then API-Football and
  football-data.org accounts, then Google sign-in setup.

## Open questions (defaults in use until Bavly says otherwise)
- Joker does not double the first-goalscorer bonus (+2).
- عادل سيميوني round label goes to whoever missed the most matches.
- Cups not included for now.
- Season picks lock: 2026-12-31 23:59 Cairo (placeholder in private.app_settings — set to the first round's kickoff).

## Next
- Verify API-Football free plan covers the current season (needs Bavly's key in Supabase secrets).
- Slice 1: skeleton + Google login + invite link.
