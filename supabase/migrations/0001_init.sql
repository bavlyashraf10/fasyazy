-- Fasyazy — initial schema
-- Members are people who joined with the invite link (they have a row in public.profiles).
-- Football data (competitions, teams, players, rounds, matches, points) is written only by
-- server-side sync jobs (service role). Members write only their own predictions, joker and season picks.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------- settings (private) ----------
create table private.app_settings (
  key   text primary key,
  value text not null
);
insert into private.app_settings (key, value) values
  ('invite_code', substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)),
  ('max_members', '30'),
  ('season_picks_lock_at', '2026-12-31T23:59:00+02:00');

-- ---------- people ----------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 20),
  color        text not null default '#C6F432' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now()
);

create or replace function private.is_member()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = (select auth.uid())); $$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = (select auth.uid()) and is_admin); $$;

-- ---------- football data ----------
create table public.competitions (
  id       integer primary key,          -- provider id
  code     text not null unique,         -- 'CL' | 'PL' | 'LALIGA'
  name_ar  text not null,
  logo_url text
);

create table public.teams (
  id        integer primary key,         -- provider id
  name_en   text not null,
  name_ar   text,
  short_ar  text,
  crest_url text,
  tracked   boolean not null default false
);

create table public.players (
  id      integer primary key,           -- provider id
  team_id integer not null references public.teams (id) on delete cascade,
  name    text not null
);
create index players_team_id_idx on public.players (team_id);

create table public.rounds (
  id        integer generated always as identity primary key,
  number    integer not null unique,
  kind      text not null check (kind in ('weekend', 'midweek')),
  starts_at timestamptz not null,
  ends_at   timestamptz not null,
  check (ends_at > starts_at)
);

create table public.matches (
  id                     bigint primary key,   -- provider fixture id
  competition_id         integer not null references public.competitions (id),
  round_id               integer references public.rounds (id),   -- null = not part of the game
  home_team_id           integer not null references public.teams (id),
  away_team_id           integer not null references public.teams (id),
  kickoff_at             timestamptz not null,
  status                 text not null default 'scheduled'
                         check (status in ('scheduled', 'live', 'finished', 'postponed', 'cancelled')),
  minute                 smallint,
  home_goals             smallint,
  away_goals             smallint,
  first_scorer_player_id integer references public.players (id),
  first_scorer_name      text,
  is_big_match           boolean not null default false,
  updated_at             timestamptz not null default now()
);
create index matches_round_id_idx on public.matches (round_id);
create index matches_kickoff_at_idx on public.matches (kickoff_at);
create index matches_competition_id_idx on public.matches (competition_id);
create index matches_home_team_id_idx on public.matches (home_team_id);
create index matches_away_team_id_idx on public.matches (away_team_id);
create index matches_first_scorer_idx on public.matches (first_scorer_player_id);

-- true while a game match can still be predicted
create or replace function private.match_open(p_match_id bigint)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.matches
    where id = p_match_id and round_id is not null and kickoff_at > now()
      and status = 'scheduled'
  );
$$;

create or replace function private.match_started(p_match_id bigint)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.matches where id = p_match_id and kickoff_at <= now()); $$;

-- ---------- member input ----------
create table public.predictions (
  user_id                uuid not null references public.profiles (id) on delete cascade,
  match_id               bigint not null references public.matches (id) on delete cascade,
  home_goals             smallint not null check (home_goals between 0 and 20),
  away_goals             smallint not null check (away_goals between 0 and 20),
  first_scorer_player_id integer references public.players (id),
  first_scorer_none      boolean not null default false,
  updated_at             timestamptz not null default now(),
  primary key (user_id, match_id),
  check (not (first_scorer_none and first_scorer_player_id is not null))
);
create index predictions_match_id_idx on public.predictions (match_id);
create index predictions_first_scorer_idx on public.predictions (first_scorer_player_id);

create table public.jokers (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  round_id integer not null references public.rounds (id) on delete cascade,
  match_id bigint not null references public.matches (id) on delete cascade,
  primary key (user_id, round_id)
);
create index jokers_round_id_idx on public.jokers (round_id);
create index jokers_match_id_idx on public.jokers (match_id);

create table public.season_picks (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  cl_team_id     integer references public.teams (id),
  pl_team_id     integer references public.teams (id),
  laliga_team_id integer references public.teams (id),
  updated_at     timestamptz not null default now()
);
create index season_picks_cl_idx on public.season_picks (cl_team_id);
create index season_picks_pl_idx on public.season_picks (pl_team_id);
create index season_picks_laliga_idx on public.season_picks (laliga_team_id);

create or replace function private.season_picks_open()
returns boolean language sql stable security definer set search_path = ''
as $$
  select now() < (select value::timestamptz from private.app_settings where key = 'season_picks_lock_at');
$$;

-- ---------- computed by the server ----------
create table public.match_points (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  match_id     bigint not null references public.matches (id) on delete cascade,
  score_points smallint not null,   -- 5 / 3 / 2 / 0, already doubled if joker
  scorer_points smallint not null,  -- 2 or 0
  exact        boolean not null,
  joker        boolean not null,
  predicted    boolean not null,    -- false = عادل سيميوني
  primary key (user_id, match_id)
);
create index match_points_match_id_idx on public.match_points (match_id);

-- 5 exact, 3 result + goal difference, 2 result, 0 wrong
create or replace function private.score_points(ph int, pa int, ah int, aa int)
returns int language sql immutable set search_path = ''
as $$
  select case
    when ph = ah and pa = aa then 5
    when sign(ph - pa) = sign(ah - aa) and (ph - pa) = (ah - aa) then 3
    when sign(ph - pa) = sign(ah - aa) then 2
    else 0
  end;
$$;

-- ---------- row-level security ----------
alter table public.profiles     enable row level security;
alter table public.competitions enable row level security;
alter table public.teams        enable row level security;
alter table public.players      enable row level security;
alter table public.rounds       enable row level security;
alter table public.matches      enable row level security;
alter table public.predictions  enable row level security;
alter table public.jokers       enable row level security;
alter table public.season_picks enable row level security;
alter table public.match_points enable row level security;

revoke all on all tables in schema public from anon;

-- members can read the shared data
create policy members_read on public.profiles     for select to authenticated using ((select private.is_member()));
create policy members_read on public.competitions for select to authenticated using ((select private.is_member()));
create policy members_read on public.teams        for select to authenticated using ((select private.is_member()));
create policy members_read on public.players      for select to authenticated using ((select private.is_member()));
create policy members_read on public.rounds       for select to authenticated using ((select private.is_member()));
create policy members_read on public.matches      for select to authenticated using ((select private.is_member()));
create policy members_read on public.match_points for select to authenticated using ((select private.is_member()));

-- profiles: a member edits only their own name and color
revoke update on public.profiles from authenticated;
grant update (display_name, color) on public.profiles to authenticated;
create policy own_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- predictions: own always; others only after kickoff; write only before kickoff
create policy read_predictions on public.predictions for select to authenticated
  using (user_id = (select auth.uid())
         or ((select private.is_member()) and private.match_started(match_id)));
create policy insert_own_open on public.predictions for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_member()) and private.match_open(match_id));
create policy update_own_open on public.predictions for update to authenticated
  using (user_id = (select auth.uid()) and private.match_open(match_id))
  with check (user_id = (select auth.uid()) and private.match_open(match_id));

-- joker: one per round, movable while both the old and the new match are still open
create policy read_jokers on public.jokers for select to authenticated
  using (user_id = (select auth.uid())
         or ((select private.is_member()) and private.match_started(match_id)));
create policy insert_own_open on public.jokers for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_member())
              and private.match_open(match_id)
              and exists (select 1 from public.matches m where m.id = match_id and m.round_id = jokers.round_id));
create policy update_own_open on public.jokers for update to authenticated
  using (user_id = (select auth.uid()) and private.match_open(match_id))
  with check (user_id = (select auth.uid()) and private.match_open(match_id)
              and exists (select 1 from public.matches m where m.id = match_id and m.round_id = jokers.round_id));
create policy delete_own_open on public.jokers for delete to authenticated
  using (user_id = (select auth.uid()) and private.match_open(match_id));

-- season picks: own always; others after the lock; write only before the lock
create policy read_season_picks on public.season_picks for select to authenticated
  using (user_id = (select auth.uid())
         or ((select private.is_member()) and not (select private.season_picks_open())));
create policy insert_own_open on public.season_picks for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_member()) and (select private.season_picks_open()));
create policy update_own_open on public.season_picks for update to authenticated
  using (user_id = (select auth.uid()) and (select private.season_picks_open()))
  with check (user_id = (select auth.uid()) and (select private.season_picks_open()));

-- ---------- functions the app calls ----------
-- join with the invite code (max 30 members)
create or replace function public.join_league(p_code text, p_name text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.profiles where id = v_uid) then return; end if;
  if p_code is distinct from (select value from private.app_settings where key = 'invite_code') then
    raise exception 'wrong invite';
  end if;
  if (select count(*) from public.profiles)
     >= (select value::int from private.app_settings where key = 'max_members') then
    raise exception 'league full';
  end if;
  insert into public.profiles (id, display_name) values (v_uid, left(trim(p_name), 20));
end;
$$;
revoke execute on function public.join_league(text, text) from public, anon;
grant execute on function public.join_league(text, text) to authenticated;

-- رأي الشلة: anonymous split for a match, visible once you predicted it or it kicked off
create or replace function public.match_opinion(p_match_id bigint)
returns table (home_pct int, draw_pct int, away_pct int, total int)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_member() then raise exception 'not a member'; end if;
  if not (private.match_started(p_match_id)
          or exists (select 1 from public.predictions
                     where match_id = p_match_id and user_id = auth.uid())) then
    raise exception 'predict first';
  end if;
  return query
  select
    coalesce(round(100.0 * count(*) filter (where p.home_goals > p.away_goals) / nullif(count(*), 0)), 0)::int,
    coalesce(round(100.0 * count(*) filter (where p.home_goals = p.away_goals) / nullif(count(*), 0)), 0)::int,
    coalesce(round(100.0 * count(*) filter (where p.home_goals < p.away_goals) / nullif(count(*), 0)), 0)::int,
    count(*)::int
  from public.predictions p
  where p.match_id = p_match_id;
end;
$$;
revoke execute on function public.match_opinion(bigint) from public, anon;
grant execute on function public.match_opinion(bigint) to authenticated;

-- "لسه ماتوقعوش": members missing at least one open prediction in a round (names only, no picks)
create or replace function public.missing_predictions(p_round_id integer)
returns table (user_id uuid, display_name text, color text, missing int)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_member() then raise exception 'not a member'; end if;
  return query
  select pr.id, pr.display_name, pr.color,
         count(m.id)::int
  from public.profiles pr
  cross join public.matches m
  left join public.predictions p on p.user_id = pr.id and p.match_id = m.id
  where m.round_id = p_round_id and m.kickoff_at > now() and p.match_id is null
  group by pr.id, pr.display_name, pr.color
  order by count(m.id) desc;
end;
$$;
revoke execute on function public.missing_predictions(integer) from public, anon;
grant execute on function public.missing_predictions(integer) to authenticated;

-- The private schema is not exposed through the API, so the app can't call these directly.
-- Signed-in users still need usage + execute so the row-level policies above can evaluate them.
revoke execute on all functions in schema private from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_member(), private.match_open(bigint),
  private.match_started(bigint), private.season_picks_open() to authenticated;
