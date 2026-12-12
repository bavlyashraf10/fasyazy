-- Fasyazy 0002 — name + PIN login (no Supabase Auth), ESPN ids, RPC-only access, game logic.
-- The app talks to the database only through the public functions at the bottom (called with the
-- publishable key + a session token). Tables have row-level security on and no policies, so nothing
-- can read or write them directly except the server-side sync job (service role).

-- ---------- clean out the first draft (no data yet) ----------
drop function if exists public.join_league(text, text);
drop function if exists public.match_opinion(bigint);
drop function if exists public.missing_predictions(integer);
drop table if exists public.match_points, public.season_picks, public.jokers, public.predictions,
  public.matches, public.rounds, public.players, public.teams, public.competitions, public.profiles cascade;
drop function if exists private.is_member(), private.is_admin(), private.match_open(bigint),
  private.match_started(bigint), private.season_picks_open();
revoke usage on schema private from authenticated;

insert into private.app_settings (key, value) values
  ('game_start_at', now()::text),
  ('admin_code', substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)),
  ('season_end', '2027-05-30T23:59:00+02:00')
on conflict (key) do nothing;
update private.app_settings set value = '2026-12-19T23:59:00+02:00' where key = 'season_picks_lock_at';

create or replace function private.setting(p_key text)
returns text language sql stable security definer set search_path = ''
as $$ select value from private.app_settings where key = p_key; $$;

-- ---------- people ----------
create table public.members (
  id            uuid primary key default gen_random_uuid(),
  display_name  text not null check (char_length(btrim(display_name)) between 2 and 16),
  name_key      text generated always as (lower(btrim(display_name))) stored unique,
  pin_hash      text not null,
  color         text not null default '#C6F432' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_admin      boolean not null default false,
  failed_logins integer not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);

create table public.sessions (
  token_hash text primary key,
  member_id  uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index sessions_member_id_idx on public.sessions (member_id);

-- ---------- football data (ESPN ids) ----------
create table public.competitions (
  slug     text primary key,            -- 'uefa.champions' | 'eng.1' | 'esp.1'
  name_ar  text not null,
  short_ar text not null,
  logo_url text,
  sort     smallint not null default 0
);
insert into public.competitions (slug, name_ar, short_ar, logo_url, sort) values
  ('uefa.champions', 'دوري الأبطال', 'الأبطال', 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png', 1),
  ('eng.1', 'الدوري الإنجليزي', 'البريميرليج', 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png', 2),
  ('esp.1', 'الدوري الإسباني', 'الليجا', 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png', 3);

create table public.teams (
  id         integer primary key,
  name_en    text not null,
  short_en   text,
  abbr       text,
  name_ar    text,
  short_ar   text,
  crest_url  text,
  color      text,
  tracked    boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.teams (id, name_en, abbr, name_ar, short_ar, crest_url, color, tracked) values
  (83,  'Barcelona',         'BAR', 'برشلونة',        'برشلونة', 'https://a.espncdn.com/i/teamlogos/soccer/500/83.png',  '#3D7BFF', true),
  (86,  'Real Madrid',       'RMA', 'ريال مدريد',     'الريال',  'https://a.espncdn.com/i/teamlogos/soccer/500/86.png',  '#FFFFFF', true),
  (363, 'Chelsea',           'CHE', 'تشيلسي',         'تشيلسي',  'https://a.espncdn.com/i/teamlogos/soccer/500/363.png', '#4C8DFF', true),
  (360, 'Manchester United', 'MAN', 'مانشستر يونايتد', 'يونايتد', 'https://a.espncdn.com/i/teamlogos/soccer/500/360.png', '#FF4D3D', true),
  (382, 'Manchester City',   'MNC', 'مانشستر سيتي',   'السيتي',  'https://a.espncdn.com/i/teamlogos/soccer/500/382.png', '#6CABDD', true),
  (359, 'Arsenal',           'ARS', 'أرسنال',         'أرسنال',  'https://a.espncdn.com/i/teamlogos/soccer/500/359.png', '#FF3B3B', true),
  (364, 'Liverpool',         'LIV', 'ليفربول',        'ليفربول', 'https://a.espncdn.com/i/teamlogos/soccer/500/364.png', '#FF3B5C', true);

create table public.team_comps (
  team_id integer not null references public.teams (id) on delete cascade,
  comp    text not null references public.competitions (slug) on delete cascade,
  primary key (comp, team_id)
);
create index team_comps_team_id_idx on public.team_comps (team_id);

create table public.players (
  id         integer primary key,
  team_id    integer not null references public.teams (id) on delete cascade,
  name       text not null,
  position   text,
  jersey     text,
  updated_at timestamptz not null default now()
);
create index players_team_id_idx on public.players (team_id);

create table public.rounds (
  id        integer generated always as identity primary key,
  kind      text not null check (kind in ('weekend', 'midweek')),
  starts_at timestamptz not null unique,
  ends_at   timestamptz not null,
  check (ends_at > starts_at)
);

create table public.matches (
  id                bigint primary key,
  comp              text not null references public.competitions (slug),
  round_id          integer references public.rounds (id) on delete set null,
  home_team_id      integer not null references public.teams (id),
  away_team_id      integer not null references public.teams (id),
  kickoff_at        timestamptz not null,
  status            text not null default 'scheduled'
                    check (status in ('scheduled', 'live', 'finished', 'postponed', 'cancelled')),
  clock             text,
  home_goals        smallint,
  away_goals        smallint,
  first_scorer_id   integer,            -- first goal that is not an own goal
  first_scorer_name text,
  is_big_match      boolean not null default false,
  scored_at         timestamptz,
  updated_at        timestamptz not null default now()
);
create index matches_round_id_idx on public.matches (round_id);
create index matches_kickoff_at_idx on public.matches (kickoff_at);
create index matches_comp_idx on public.matches (comp);
create index matches_home_team_id_idx on public.matches (home_team_id);
create index matches_away_team_id_idx on public.matches (away_team_id);

create table public.predictions (
  member_id   uuid not null references public.members (id) on delete cascade,
  match_id    bigint not null references public.matches (id) on delete cascade,
  home_goals  smallint not null check (home_goals between 0 and 20),
  away_goals  smallint not null check (away_goals between 0 and 20),
  scorer_id   integer,
  scorer_name text,
  scorer_none boolean not null default false,
  updated_at  timestamptz not null default now(),
  primary key (member_id, match_id),
  check (not (scorer_none and scorer_id is not null))
);
create index predictions_match_id_idx on public.predictions (match_id);

create table public.jokers (
  member_id uuid not null references public.members (id) on delete cascade,
  round_id  integer not null references public.rounds (id) on delete cascade,
  match_id  bigint not null references public.matches (id) on delete cascade,
  primary key (member_id, round_id)
);
create index jokers_round_id_idx on public.jokers (round_id);
create index jokers_match_id_idx on public.jokers (match_id);

create table public.season_picks (
  member_id      uuid primary key references public.members (id) on delete cascade,
  cl_team_id     integer references public.teams (id),
  pl_team_id     integer references public.teams (id),
  laliga_team_id integer references public.teams (id),
  updated_at     timestamptz not null default now()
);
create index season_picks_cl_idx on public.season_picks (cl_team_id);
create index season_picks_pl_idx on public.season_picks (pl_team_id);
create index season_picks_laliga_idx on public.season_picks (laliga_team_id);

create table public.season_results (   -- filled at the end of the season
  comp    text primary key references public.competitions (slug),
  team_id integer not null references public.teams (id)
);
create index season_results_team_id_idx on public.season_results (team_id);

create table public.match_points (
  member_id     uuid not null references public.members (id) on delete cascade,
  match_id      bigint not null references public.matches (id) on delete cascade,
  score_points  smallint not null,   -- 5/3/2/0, doubled with the joker
  scorer_points smallint not null,   -- 2 or 0
  exact         boolean not null,
  joker         boolean not null,
  predicted     boolean not null,    -- false = عادل سيميوني
  primary key (member_id, match_id)
);
create index match_points_match_id_idx on public.match_points (match_id);

-- nothing is reachable directly
do $$
declare t text;
begin
  foreach t in array array['members','sessions','competitions','teams','team_comps','players','rounds',
                           'matches','predictions','jokers','season_picks','season_results','match_points']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------- core logic (private) ----------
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

create or replace function private.auth(p_token text)
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare v uuid;
begin
  select member_id into v from public.sessions
   where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if v is null then raise exception 'session' using errcode = 'P0001'; end if;
  return v;
end;
$$;

create or replace function private.new_session(p_member uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare v text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  insert into public.sessions (token_hash, member_id)
  values (encode(extensions.digest(v, 'sha256'), 'hex'), p_member);
  return v;
end;
$$;

-- weekend round = Friday..Monday, midweek round = Tuesday..Thursday (Cairo time)
create or replace function private.round_window(ts timestamptz, out kind text, out starts_at timestamptz, out ends_at timestamptz)
language plpgsql stable set search_path = ''
as $$
declare
  d   date := (ts at time zone 'Africa/Cairo')::date;
  dow int  := extract(isodow from (ts at time zone 'Africa/Cairo'));
  s   date;
begin
  if dow between 2 and 4 then
    kind := 'midweek'; s := d - (dow - 2);
    starts_at := s::timestamp at time zone 'Africa/Cairo';
    ends_at   := (s + 3)::timestamp at time zone 'Africa/Cairo';
  else
    kind := 'weekend'; s := d - ((dow + 2) % 7);
    starts_at := s::timestamp at time zone 'Africa/Cairo';
    ends_at   := (s + 4)::timestamp at time zone 'Africa/Cairo';
  end if;
end;
$$;

create or replace function private.game_windows()
returns table (match_id bigint, kind text, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select m.id, w.kind, w.starts_at, w.ends_at
  from public.matches m
  join public.teams h on h.id = m.home_team_id
  join public.teams a on a.id = m.away_team_id
  cross join lateral private.round_window(m.kickoff_at) w
  where m.kickoff_at >= private.setting('game_start_at')::timestamptz
    and m.status <> 'cancelled'
    and (h.tracked or a.tracked or m.is_big_match);
$$;

create or replace function private.sync_rounds()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.rounds (kind, starts_at, ends_at)
  select distinct g.kind, g.starts_at, g.ends_at from private.game_windows() g
  on conflict (starts_at) do nothing;

  update public.matches m set round_id = r.id
  from private.game_windows() g join public.rounds r on r.starts_at = g.starts_at
  where m.id = g.match_id and m.round_id is distinct from r.id;

  update public.matches m set round_id = null
  where m.round_id is not null and not exists (select 1 from private.game_windows() g where g.match_id = m.id);

  delete from public.rounds r where not exists (select 1 from public.matches m where m.round_id = r.id);
end;
$$;

create or replace function private.round_number(p_round integer)
returns integer language sql stable security definer set search_path = ''
as $$ select count(*)::int from public.rounds r where r.starts_at <= (select starts_at from public.rounds where id = p_round); $$;

create or replace function private.match_open(p_match bigint)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.matches
                 where id = p_match and round_id is not null and status = 'scheduled' and kickoff_at > now());
$$;

create or replace function private.round_done(p_round integer)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.matches where round_id = p_round)
     and not exists (select 1 from public.matches where round_id = p_round and status in ('scheduled', 'live'));
$$;

-- recompute one finished match's points (safe to run again)
create or replace function private.score_match(p_match bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.match_points where match_id = p_match;
  insert into public.match_points (member_id, match_id, score_points, scorer_points, exact, joker, predicted)
  select mb.id, m.id,
    case when pr.member_id is null then 0
         else private.score_points(pr.home_goals, pr.away_goals, m.home_goals, m.away_goals)
              * case when j.match_id is not null then 2 else 1 end end,
    case when pr.member_id is null then 0
         when pr.scorer_none and m.first_scorer_id is null and (m.home_goals + m.away_goals) = 0 then 2
         when pr.scorer_id is not null and pr.scorer_id = m.first_scorer_id then 2
         else 0 end,
    coalesce(pr.home_goals = m.home_goals and pr.away_goals = m.away_goals, false),
    pr.member_id is not null and j.match_id is not null,
    pr.member_id is not null
  from public.matches m
  cross join public.members mb
  left join public.predictions pr on pr.member_id = mb.id and pr.match_id = m.id
  left join public.jokers j on j.member_id = mb.id and j.match_id = m.id
  where m.id = p_match and m.status = 'finished' and m.round_id is not null
    and m.home_goals is not null and mb.created_at < m.kickoff_at;
  update public.matches set scored_at = now() where id = p_match;
end;
$$;

-- per-member totals for one round
create or replace function private.round_table(p_round integer)
returns table (member_id uuid, total int, exact int, predicted int, missed int, joker_hit int)
language sql stable security definer set search_path = ''
as $$
  select mp.member_id,
         sum(mp.score_points + mp.scorer_points)::int,
         count(*) filter (where mp.exact)::int,
         count(*) filter (where mp.predicted)::int,
         count(*) filter (where not mp.predicted)::int,
         count(*) filter (where mp.joker and mp.score_points > 0)::int
  from public.match_points mp
  join public.matches m on m.id = mp.match_id
  where m.round_id = p_round
  group by mp.member_id;
$$;

-- titles of one round: fahl, naeb, abugesa, simeone
create or replace function private.round_titles(p_round integer)
returns table (member_id uuid, title text)
language sql stable security definer set search_path = ''
as $$
  with t as (select * from private.round_table(p_round)),
  p as (select * from t where predicted > 0),
  top as (select max(total) v from p),
  second as (select max(total) v from p where total < (select v from top)),
  bottom as (select min(total) v from p)
  select member_id, 'fahl' from p where total = (select v from top) and (select v from top) > 0
  union all
  select member_id, 'naeb' from p where total = (select v from second) and (select v from top) > 0
  union all
  select member_id, 'abugesa' from p
   where total = (select v from bottom) and (select count(*) from p) >= 3
     and (select v from bottom) < (select v from top)
     and total is distinct from (select v from second)
  union all
  select member_id, 'simeone' from t where missed = (select max(missed) from t) and missed > 0;
$$;

create or replace function private.team_json(p_team integer)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', id, 'name', coalesce(name_ar, name_en), 'short', coalesce(short_ar, short_en, name_en),
                            'en', name_en, 'abbr', abbr, 'crest', crest_url, 'color', color, 'tracked', tracked)
  from public.teams where id = p_team;
$$;

create or replace function private.opinion(p_match bigint)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'h', coalesce(round(100.0 * count(*) filter (where home_goals > away_goals) / nullif(count(*), 0)), 0),
    'd', coalesce(round(100.0 * count(*) filter (where home_goals = away_goals) / nullif(count(*), 0)), 0),
    'a', coalesce(round(100.0 * count(*) filter (where home_goals < away_goals) / nullif(count(*), 0)), 0),
    'n', count(*))
  from public.predictions where match_id = p_match;
$$;

-- every match of a round, as the given member sees it
create or replace function private.round_matches(p_round integer, p_me uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(x order by kickoff_at, id), '[]'::jsonb) from (
    select m.id, m.kickoff_at,
      jsonb_build_object(
        'id', m.id, 'comp', m.comp, 'kickoff', m.kickoff_at, 'status', m.status, 'clock', m.clock,
        'hg', m.home_goals, 'ag', m.away_goals, 'big', m.is_big_match, 'scorer', m.first_scorer_name,
        'open', private.match_open(m.id),
        'home', private.team_json(m.home_team_id), 'away', private.team_json(m.away_team_id),
        'my', (select jsonb_build_object('h', p.home_goals, 'a', p.away_goals, 'sid', p.scorer_id,
                                         'sname', p.scorer_name, 'none', p.scorer_none)
               from public.predictions p where p.match_id = m.id and p.member_id = p_me),
        'mypts', (select jsonb_build_object('s', mp.score_points, 'g', mp.scorer_points, 'exact', mp.exact, 'joker', mp.joker)
                  from public.match_points mp where mp.match_id = m.id and mp.member_id = p_me),
        'opinion', case when m.kickoff_at <= now()
                         or exists (select 1 from public.predictions p where p.match_id = m.id and p.member_id = p_me)
                        then private.opinion(m.id) end,
        'picks', case when m.kickoff_at <= now() then (
            select coalesce(jsonb_agg(jsonb_build_object(
                     'm', mb.id, 'h', p.home_goals, 'a', p.away_goals, 'sname', p.scorer_name, 'none', p.scorer_none,
                     'pts', mp.score_points + mp.scorer_points, 'exact', mp.exact,
                     'joker', exists (select 1 from public.jokers j where j.member_id = mb.id and j.match_id = m.id))
                   order by coalesce(mp.score_points + mp.scorer_points, -1) desc, mb.display_name), '[]'::jsonb)
            from public.members mb
            left join public.predictions p on p.member_id = mb.id and p.match_id = m.id
            left join public.match_points mp on mp.member_id = mb.id and mp.match_id = m.id
            where mb.created_at < m.kickoff_at) end
      ) as x
    from public.matches m
    where m.round_id = p_round
  ) s;
$$;

create or replace function private.round_json(p_round integer, p_me uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when r.id is null then null else jsonb_build_object(
    'id', r.id, 'number', private.round_number(r.id), 'kind', r.kind,
    'starts', r.starts_at, 'ends', r.ends_at, 'done', private.round_done(r.id),
    'matches', private.round_matches(r.id, p_me),
    'joker', (select match_id from public.jokers where member_id = p_me and round_id = r.id),
    'table', (select coalesce(jsonb_agg(jsonb_build_object('m', t.member_id, 'pts', t.total, 'exact', t.exact,
                                                           'pred', t.predicted, 'missed', t.missed)
                                        order by t.total desc), '[]'::jsonb)
              from private.round_table(r.id) t),
    'titles', (select coalesce(jsonb_agg(jsonb_build_object('m', member_id, 't', title)), '[]'::jsonb)
               from private.round_titles(r.id)),
    'missing', (select coalesce(jsonb_agg(jsonb_build_object('m', q.id, 'n', q.n) order by q.n desc), '[]'::jsonb)
                from (select mb.id, count(*)::int n
                      from public.members mb
                      join public.matches m on m.round_id = r.id and private.match_open(m.id)
                      where not exists (select 1 from public.predictions p where p.member_id = mb.id and p.match_id = m.id)
                      group by mb.id) q)
  ) end
  from (select * from public.rounds where id = p_round) r
  right join (select 1) one on true;
$$;

-- ---------- functions the app calls ----------
create or replace function public.join_league(p_invite text, p_name text, p_pin text, p_color text default '#C6F432', p_admin text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_id uuid; v_name text := btrim(coalesce(p_name, ''));
begin
  if p_invite is distinct from private.setting('invite_code') then raise exception 'invite'; end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then raise exception 'pin_format'; end if;
  if char_length(v_name) not between 2 and 16 then raise exception 'name_format'; end if;
  if exists (select 1 from public.members where name_key = lower(v_name)) then raise exception 'name_taken'; end if;
  if (select count(*) from public.members) >= private.setting('max_members')::int then raise exception 'full'; end if;
  insert into public.members (display_name, pin_hash, color, is_admin)
  values (v_name, extensions.crypt(p_pin, extensions.gen_salt('bf')),
          case when coalesce(p_color, '') ~ '^#[0-9A-Fa-f]{6}$' then p_color else '#C6F432' end,
          p_admin is not null and p_admin = private.setting('admin_code'))
  returning id into v_id;
  return jsonb_build_object('token', private.new_session(v_id));
end;
$$;

create or replace function public.login(p_name text, p_pin text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare m public.members%rowtype;
begin
  select * into m from public.members where name_key = lower(btrim(coalesce(p_name, '')));
  if m.id is null then return jsonb_build_object('error', 'wrong'); end if;
  if m.locked_until is not null and m.locked_until > now() then return jsonb_build_object('error', 'locked'); end if;
  if m.pin_hash <> extensions.crypt(coalesce(p_pin, ''), m.pin_hash) then
    update public.members
       set failed_logins = failed_logins + 1,
           locked_until = case when failed_logins + 1 >= 8 then now() + interval '10 minutes' end
     where id = m.id;
    return jsonb_build_object('error', 'wrong');
  end if;
  update public.members set failed_logins = 0, locked_until = null where id = m.id;
  return jsonb_build_object('token', private.new_session(m.id));
end;
$$;

create or replace function public.logout(p_token text)
returns void language sql security definer set search_path = ''
as $$ delete from public.sessions where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex'); $$;

create or replace function public.get_state(p_token text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me uuid := private.auth(p_token);
  v_admin boolean;
  v_cur integer;
  v_prev integer;
  v_last_scored integer;
  v_open boolean := now() < private.setting('season_picks_lock_at')::timestamptz;
  v jsonb;
begin
  select is_admin into v_admin from public.members where id = v_me;
  select id into v_cur from public.rounds where ends_at > now() order by starts_at limit 1;
  if v_cur is null then select id into v_cur from public.rounds order by starts_at desc limit 1; end if;
  select r.id into v_prev from public.rounds r
   where r.id is distinct from v_cur and r.starts_at < coalesce((select starts_at from public.rounds where id = v_cur), now())
   order by r.starts_at desc limit 1;
  select m.round_id into v_last_scored from public.matches m where m.scored_at is not null
   order by m.kickoff_at desc limit 1;

  v := jsonb_build_object(
    'now', now(),
    'me', (select jsonb_build_object('id', id, 'name', display_name, 'color', color, 'admin', is_admin)
           from public.members where id = v_me),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', display_name, 'color', color)
                                          order by created_at), '[]'::jsonb) from public.members),
    'comps', (select jsonb_object_agg(slug, jsonb_build_object('name', name_ar, 'short', short_ar, 'logo', logo_url))
              from public.competitions),
    'round', private.round_json(v_cur, v_me),
    'prev', private.round_json(v_prev, v_me),
    'season', (
      with pts as (
        select mb.id, mb.created_at,
          coalesce((select sum(mp.score_points + mp.scorer_points) from public.match_points mp where mp.member_id = mb.id), 0)
          + coalesce((select sum(case sr.comp when 'uefa.champions' then 30 else 20 end)
                      from public.season_picks sp join public.season_results sr
                        on (sr.comp = 'uefa.champions' and sr.team_id = sp.cl_team_id)
                        or (sr.comp = 'eng.1' and sr.team_id = sp.pl_team_id)
                        or (sr.comp = 'esp.1' and sr.team_id = sp.laliga_team_id)
                      where sp.member_id = mb.id), 0) as total,
          coalesce((select sum(mp.score_points + mp.scorer_points) from public.match_points mp
                    join public.matches m on m.id = mp.match_id
                    where mp.member_id = mb.id and m.round_id is distinct from v_last_scored), 0) as before
        from public.members mb
      )
      select coalesce(jsonb_agg(jsonb_build_object('m', id, 'pts', total,
               'rank', rnk, 'prev', prnk) order by total desc, created_at), '[]'::jsonb)
      from (select *, rank() over (order by total desc) rnk, rank() over (order by before desc) prnk from pts) q),
    'cabinet', (
      with done as (select id from public.rounds r where private.round_done(r.id)),
      t as (select rt.member_id, rt.title from done d cross join lateral private.round_titles(d.id) rt),
      e as (select mp.member_id, count(*) filter (where mp.exact) ex,
                   count(*) filter (where mp.joker and mp.score_points > 0) jk
            from public.match_points mp group by mp.member_id)
      select coalesce(jsonb_object_agg(mb.id, jsonb_build_object(
               'fahl', (select count(*) from t where t.member_id = mb.id and t.title = 'fahl'),
               'naeb', (select count(*) from t where t.member_id = mb.id and t.title = 'naeb'),
               'abugesa', (select count(*) from t where t.member_id = mb.id and t.title = 'abugesa'),
               'simeone', (select count(*) from t where t.member_id = mb.id and t.title = 'simeone'),
               'exact', coalesce((select ex from e where e.member_id = mb.id), 0),
               'joker', coalesce((select jk from e where e.member_id = mb.id), 0))), '{}'::jsonb)
      from public.members mb),
    'picks', jsonb_build_object(
      'open', v_open,
      'lock', private.setting('season_picks_lock_at'),
      'end', private.setting('season_end'),
      'mine', (select jsonb_build_object('cl', cl_team_id, 'pl', pl_team_id, 'laliga', laliga_team_id)
               from public.season_picks where member_id = v_me),
      'all', case when v_open then null else (
               select coalesce(jsonb_agg(jsonb_build_object('m', member_id, 'cl', cl_team_id, 'pl', pl_team_id,
                                                            'laliga', laliga_team_id)), '[]'::jsonb)
               from public.season_picks) end,
      'results', (select coalesce(jsonb_object_agg(comp, team_id), '{}'::jsonb) from public.season_results),
      'options', (select coalesce(jsonb_object_agg(comp, teams), '{}'::jsonb) from (
                    select tc.comp, jsonb_agg(private.team_json(tc.team_id) order by t.tracked desc, t.name_en) teams
                    from public.team_comps tc join public.teams t on t.id = tc.team_id group by tc.comp) o)),
    'admin', case when v_admin then jsonb_build_object(
      'invite', private.setting('invite_code'),
      'candidates', (
        select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'kickoff', m.kickoff_at, 'big', m.is_big_match,
                                                     'home', private.team_json(m.home_team_id),
                                                     'away', private.team_json(m.away_team_id)) order by m.kickoff_at), '[]'::jsonb)
        from public.matches m
        join public.teams h on h.id = m.home_team_id
        join public.teams a on a.id = m.away_team_id
        where m.comp = 'uefa.champions' and not h.tracked and not a.tracked
          and m.kickoff_at > now() and m.kickoff_at < now() + interval '10 days')) end
  );
  return v;
end;
$$;

create or replace function public.get_round(p_token text, p_round integer)
returns jsonb language sql stable security definer set search_path = ''
as $$ select private.round_json(p_round, private.auth(p_token)); $$;

create or replace function public.list_rounds(p_token text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'number', private.round_number(id), 'kind', kind,
                                               'starts', starts_at, 'done', private.round_done(id)) order by starts_at), '[]'::jsonb)
  from public.rounds where private.auth(p_token) is not null;
$$;

create or replace function public.save_prediction(p_token text, p_match bigint, p_home int, p_away int,
                                                  p_scorer int default null, p_none boolean default false)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token); v_name text;
begin
  if not private.match_open(p_match) then raise exception 'locked'; end if;
  if p_home not between 0 and 20 or p_away not between 0 and 20 then raise exception 'score'; end if;
  if p_scorer is not null then
    select pl.name into v_name from public.players pl join public.matches m on m.id = p_match
     where pl.id = p_scorer and pl.team_id in (m.home_team_id, m.away_team_id);
    if v_name is null then raise exception 'scorer'; end if;
  end if;
  insert into public.predictions (member_id, match_id, home_goals, away_goals, scorer_id, scorer_name, scorer_none, updated_at)
  values (v_me, p_match, p_home, p_away, p_scorer, v_name, coalesce(p_none, false) and p_scorer is null, now())
  on conflict (member_id, match_id) do update
    set home_goals = excluded.home_goals, away_goals = excluded.away_goals, scorer_id = excluded.scorer_id,
        scorer_name = excluded.scorer_name, scorer_none = excluded.scorer_none, updated_at = now();
  return private.opinion(p_match);
end;
$$;

create or replace function public.set_joker(p_token text, p_round integer, p_match bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token); v_old bigint;
begin
  select match_id into v_old from public.jokers where member_id = v_me and round_id = p_round;
  if v_old is not null and v_old is distinct from p_match and not private.match_open(v_old) then
    raise exception 'joker_locked';
  end if;
  if p_match is null then
    delete from public.jokers where member_id = v_me and round_id = p_round;
    return;
  end if;
  if not private.match_open(p_match)
     or not exists (select 1 from public.matches where id = p_match and round_id = p_round) then
    raise exception 'locked';
  end if;
  insert into public.jokers (member_id, round_id, match_id) values (v_me, p_round, p_match)
  on conflict (member_id, round_id) do update set match_id = excluded.match_id;
end;
$$;

create or replace function public.get_squads(p_token text, p_match bigint)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', pl.id, 'name', pl.name, 'pos', pl.position,
                                               'no', pl.jersey, 'team', pl.team_id)
                  order by pl.team_id = m.home_team_id desc,
                           case pl.position when 'F' then 1 when 'M' then 2 when 'D' then 3 else 4 end, pl.name), '[]'::jsonb)
  from public.matches m
  join public.players pl on pl.team_id in (m.home_team_id, m.away_team_id)
  where m.id = p_match and private.auth(p_token) is not null and coalesce(pl.position, '') <> 'G';
$$;

create or replace function public.save_season_picks(p_token text, p_cl int, p_pl int, p_laliga int)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token);
begin
  if now() >= private.setting('season_picks_lock_at')::timestamptz then raise exception 'locked'; end if;
  if (p_cl is not null and not exists (select 1 from public.team_comps where comp = 'uefa.champions' and team_id = p_cl))
     or (p_pl is not null and not exists (select 1 from public.team_comps where comp = 'eng.1' and team_id = p_pl))
     or (p_laliga is not null and not exists (select 1 from public.team_comps where comp = 'esp.1' and team_id = p_laliga)) then
    raise exception 'team';
  end if;
  insert into public.season_picks (member_id, cl_team_id, pl_team_id, laliga_team_id, updated_at)
  values (v_me, p_cl, p_pl, p_laliga, now())
  on conflict (member_id) do update set cl_team_id = excluded.cl_team_id, pl_team_id = excluded.pl_team_id,
    laliga_team_id = excluded.laliga_team_id, updated_at = now();
end;
$$;

create or replace function public.update_profile(p_token text, p_name text, p_color text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token); v_name text := btrim(coalesce(p_name, ''));
begin
  if char_length(v_name) not between 2 and 16 then raise exception 'name_format'; end if;
  if exists (select 1 from public.members where name_key = lower(v_name) and id <> v_me) then raise exception 'name_taken'; end if;
  if coalesce(p_color, '') !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'color'; end if;
  update public.members set display_name = v_name, color = p_color where id = v_me;
end;
$$;

create or replace function public.admin_set_big(p_token text, p_match bigint, p_on boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token);
begin
  if not exists (select 1 from public.members where id = v_me and is_admin) then raise exception 'admin'; end if;
  update public.matches set is_big_match = p_on
   where id = p_match and comp = 'uefa.champions' and kickoff_at > now();
  perform private.sync_rounds();
end;
$$;

create or replace function public.admin_reset_pin(p_token text, p_member uuid, p_pin text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token);
begin
  if not exists (select 1 from public.members where id = v_me and is_admin) then raise exception 'admin'; end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then raise exception 'pin_format'; end if;
  update public.members set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')),
                            failed_logins = 0, locked_until = null
   where id = p_member;
  delete from public.sessions where member_id = p_member;
end;
$$;

create or replace function public.admin_remove_member(p_token text, p_member uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token);
begin
  if not exists (select 1 from public.members where id = v_me and is_admin) then raise exception 'admin'; end if;
  if p_member = v_me then raise exception 'self'; end if;
  delete from public.members where id = p_member;
end;
$$;

-- called by the sync job only (service role)
create or replace function public.svc_after_sync(p_finished bigint[] default '{}')
returns void language plpgsql security definer set search_path = ''
as $$
declare v bigint;
begin
  perform private.sync_rounds();
  foreach v in array coalesce(p_finished, '{}') loop
    perform private.score_match(v);
  end loop;
  -- also catch anything finished but never scored
  for v in select id from public.matches where status = 'finished' and round_id is not null
           and home_goals is not null and scored_at is null loop
    perform private.score_match(v);
  end loop;
end;
$$;

-- ---------- permissions ----------
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.join_league(text, text, text, text, text), public.login(text, text), public.logout(text),
  public.get_state(text), public.get_round(text, integer), public.list_rounds(text),
  public.save_prediction(text, bigint, int, int, int, boolean), public.set_joker(text, integer, bigint),
  public.get_squads(text, bigint), public.save_season_picks(text, int, int, int),
  public.update_profile(text, text, text), public.admin_set_big(text, bigint, boolean),
  public.admin_reset_pin(text, uuid, text), public.admin_remove_member(text, uuid)
to anon, authenticated;
grant execute on function public.svc_after_sync(bigint[]) to service_role;
