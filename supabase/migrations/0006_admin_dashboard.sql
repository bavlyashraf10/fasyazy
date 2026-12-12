-- Fasyazy 0006 — admin dashboard: who joined how, who predicted the round / the season, recent activity,
-- and a few more controls (season-picks lock date, new invite link, sync now, co-admins).
-- The admin sees WHO did something, never WHAT they predicted before kickoff / the season lock.

create or replace function private.require_admin(p_token text)
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare v uuid := private.auth(p_token);
begin
  if not exists (select 1 from public.members where id = v and is_admin) then raise exception 'admin'; end if;
  return v;
end;
$$;

create or replace function public.admin_overview(p_token text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me uuid := private.require_admin(p_token);
  v_round integer;
begin
  select id into v_round from public.rounds where ends_at > now() order by starts_at limit 1;
  return jsonb_build_object(
    'invite', private.setting('invite_code'),
    'max', private.setting('max_members')::int,
    'lock', private.setting('season_picks_lock_at'),
    'round', case when v_round is null then null else jsonb_build_object(
      'id', v_round, 'number', private.round_number(v_round),
      'matches', (select coalesce(jsonb_agg(jsonb_build_object(
                    'id', m.id, 'kickoff', m.kickoff_at, 'status', m.status, 'open', private.match_open(m.id),
                    'home', private.team_json(m.home_team_id), 'away', private.team_json(m.away_team_id),
                    'done', (select coalesce(jsonb_agg(p.member_id), '[]'::jsonb) from public.predictions p where p.match_id = m.id))
                  order by m.kickoff_at), '[]'::jsonb)
                  from public.matches m where m.round_id = v_round)) end,
    'members', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', mb.id, 'name', mb.display_name, 'color', mb.color, 'admin', mb.is_admin,
        'joined', mb.created_at,
        'google', mb.google_sub is not null or mb.auth_user_id is not null,
        'pin', mb.pin_hash is not null,
        'season', (select (sp.cl_team_id is not null)::int + (sp.pl_team_id is not null)::int + (sp.laliga_team_id is not null)::int
                   from public.season_picks sp where sp.member_id = mb.id),
        'round_done', (select count(*) from public.predictions p join public.matches m on m.id = p.match_id
                       where p.member_id = mb.id and m.round_id = v_round),
        'joker', exists (select 1 from public.jokers j where j.member_id = mb.id and j.round_id = v_round),
        'preds', (select count(*) from public.predictions p where p.member_id = mb.id),
        'pts', coalesce((select sum(score_points + scorer_points) from public.match_points mp where mp.member_id = mb.id), 0),
        'seen', greatest((select max(created_at) from public.sessions s where s.member_id = mb.id),
                         (select max(updated_at) from public.predictions p where p.member_id = mb.id),
                         mb.created_at)
      ) order by mb.created_at), '[]'::jsonb) from public.members mb),
    'activity', (select coalesce(jsonb_agg(a order by (a ->> 'at')::timestamptz desc), '[]'::jsonb) from (
      select a from (
        select jsonb_build_object('m', p.member_id, 'at', p.updated_at, 'kind', 'pred',
                                  'home', private.team_json(m.home_team_id), 'away', private.team_json(m.away_team_id)) a
        from public.predictions p join public.matches m on m.id = p.match_id
        where p.updated_at > now() - interval '7 days'
        union all
        select jsonb_build_object('m', sp.member_id, 'at', sp.updated_at, 'kind', 'season', 'what', '')
        from public.season_picks sp where sp.updated_at > now() - interval '7 days'
        union all
        select jsonb_build_object('m', mb.id, 'at', mb.created_at, 'kind', 'join', 'what', '')
        from public.members mb where mb.created_at > now() - interval '7 days'
      ) u order by (a ->> 'at')::timestamptz desc limit 40) x)
  );
end;
$$;

create or replace function public.admin_set_lock(p_token text, p_at timestamptz)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_admin(p_token);
  if p_at < now() - interval '1 minute' then raise exception 'past'; end if;
  update private.app_settings set value = p_at::text where key = 'season_picks_lock_at';
end;
$$;

create or replace function public.admin_new_invite(p_token text)
returns text language plpgsql security definer set search_path = ''
as $$
declare v text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
begin
  perform private.require_admin(p_token);
  update private.app_settings set value = v where key = 'invite_code';
  return v;
end;
$$;

create or replace function public.admin_set_admin(p_token text, p_member uuid, p_on boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.require_admin(p_token);
begin
  if p_member = v_me then raise exception 'self'; end if;
  update public.members set is_admin = p_on where id = p_member;
end;
$$;

create or replace function public.admin_sync_now(p_token text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_admin(p_token);
  perform private.call_sync('fixtures');
  perform private.call_sync('live');
end;
$$;

revoke execute on function private.require_admin(text) from public, anon, authenticated;
revoke execute on function public.admin_overview(text), public.admin_set_lock(text, timestamptz), public.admin_new_invite(text),
  public.admin_set_admin(text, uuid, boolean), public.admin_sync_now(text) from public;
grant execute on function public.admin_overview(text), public.admin_set_lock(text, timestamptz), public.admin_new_invite(text),
  public.admin_set_admin(text, uuid, boolean), public.admin_sync_now(text) to anon, authenticated;
