-- Fasyazy 0004 — sign in with Google (Supabase Auth), keeping name + PIN as a backup way in.
-- A Google account is linked to one member (members.auth_user_id). After Google sign-in the app swaps the
-- Supabase session for the usual Fasyazy session token, so every other function stays the same.

alter table public.members add column auth_user_id uuid unique references auth.users (id) on delete set null;
alter table public.members alter column pin_hash drop not null;

-- after Google sign-in: the member's token, or a request to join
create or replace function public.google_session()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'session'; end if;
  select id into v_id from public.members where auth_user_id = v_uid;
  if v_id is not null then return jsonb_build_object('token', private.new_session(v_id)); end if;
  return jsonb_build_object('need_join', true,
    'name', (select left(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', ''), 16)
             from auth.users where id = v_uid));
end;
$$;

create or replace function public.join_league_google(p_invite text, p_name text, p_color text default '#C6F432', p_admin text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_name text := btrim(coalesce(p_name, ''));
begin
  if v_uid is null then raise exception 'session'; end if;
  select id into v_id from public.members where auth_user_id = v_uid;
  if v_id is not null then return jsonb_build_object('token', private.new_session(v_id)); end if;
  if p_invite is distinct from private.setting('invite_code') then raise exception 'invite'; end if;
  if char_length(v_name) not between 2 and 16 then raise exception 'name_format'; end if;
  if exists (select 1 from public.members where name_key = lower(v_name)) then raise exception 'name_taken'; end if;
  if (select count(*) from public.members) >= private.setting('max_members')::int then raise exception 'full'; end if;
  insert into public.members (display_name, pin_hash, color, is_admin, auth_user_id)
  values (v_name, null,
          case when coalesce(p_color, '') ~ '^#[0-9A-Fa-f]{6}$' then p_color else '#C6F432' end,
          p_admin is not null and p_admin = private.setting('admin_code'), v_uid)
  returning id into v_id;
  return jsonb_build_object('token', private.new_session(v_id));
end;
$$;

-- link the signed-in Google account to an existing (PIN) member
create or replace function public.link_google(p_token text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token); v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'session'; end if;
  if exists (select 1 from public.members where auth_user_id = v_uid and id <> v_me) then raise exception 'already_linked'; end if;
  update public.members set auth_user_id = v_uid where id = v_me;
end;
$$;

create or replace function public.google_linked(p_token text)
returns boolean language sql stable security definer set search_path = ''
as $$ select auth_user_id is not null from public.members where id = private.auth(p_token); $$;

-- a Google-only member has no PIN
create or replace function public.login(p_name text, p_pin text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare m public.members%rowtype;
begin
  select * into m from public.members where name_key = lower(btrim(coalesce(p_name, '')));
  if m.id is null or m.pin_hash is null then return jsonb_build_object('error', 'wrong'); end if;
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

revoke execute on function public.google_session(), public.join_league_google(text, text, text, text),
  public.link_google(text), public.google_linked(text) from public, anon;
grant execute on function public.google_session(), public.join_league_google(text, text, text, text),
  public.link_google(text) to authenticated;
grant execute on function public.google_linked(text) to anon, authenticated;
