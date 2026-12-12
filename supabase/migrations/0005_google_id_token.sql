-- Fasyazy 0005 — Google sign-in without Supabase Auth.
-- The app gets a Google ID token from Google Identity Services (needs only the public Client ID);
-- the `google-auth` edge function verifies it against Google's keys and calls these service-only functions.
-- (0004's Supabase-Auth functions stay but are unused: the Supabase dashboard login wasn't available.)

alter table public.members add column google_sub text unique;
alter table public.members add column google_email text;

create or replace function public.svc_google_login(p_sub text, p_email text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  select id into v_id from public.members where google_sub = p_sub;
  if v_id is null then return jsonb_build_object('need_join', true); end if;
  update public.members set google_email = p_email where id = v_id;
  return jsonb_build_object('token', private.new_session(v_id));
end;
$$;

create or replace function public.svc_google_join(p_sub text, p_email text, p_invite text, p_name text,
                                                  p_color text default '#C6F432', p_admin text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_id uuid; v_name text := btrim(coalesce(p_name, ''));
begin
  select id into v_id from public.members where google_sub = p_sub;
  if v_id is not null then return jsonb_build_object('token', private.new_session(v_id)); end if;
  if p_invite is distinct from private.setting('invite_code') then raise exception 'invite'; end if;
  if char_length(v_name) not between 2 and 16 then raise exception 'name_format'; end if;
  if exists (select 1 from public.members where name_key = lower(v_name)) then raise exception 'name_taken'; end if;
  if (select count(*) from public.members) >= private.setting('max_members')::int then raise exception 'full'; end if;
  insert into public.members (display_name, pin_hash, color, is_admin, google_sub, google_email)
  values (v_name, null,
          case when coalesce(p_color, '') ~ '^#[0-9A-Fa-f]{6}$' then p_color else '#C6F432' end,
          p_admin is not null and p_admin = private.setting('admin_code'), p_sub, p_email)
  returning id into v_id;
  return jsonb_build_object('token', private.new_session(v_id));
end;
$$;

create or replace function public.svc_google_link(p_token text, p_sub text, p_email text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token);
begin
  if exists (select 1 from public.members where google_sub = p_sub and id <> v_me) then raise exception 'already_linked'; end if;
  update public.members set google_sub = p_sub, google_email = p_email where id = v_me;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.google_linked(p_token text)
returns boolean language sql stable security definer set search_path = ''
as $$ select google_sub is not null or auth_user_id is not null from public.members where id = private.auth(p_token); $$;

revoke execute on function public.svc_google_login(text, text), public.svc_google_join(text, text, text, text, text, text),
  public.svc_google_link(text, text, text) from public, anon, authenticated;
grant execute on function public.svc_google_login(text, text), public.svc_google_join(text, text, text, text, text, text),
  public.svc_google_link(text, text, text) to service_role;
