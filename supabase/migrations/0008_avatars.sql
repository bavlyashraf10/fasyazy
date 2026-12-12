-- Fasyazy 0008 — profile photos.
-- Photos live in the public Storage bucket "avatars"; only the `avatar` edge function writes there.
-- A member can set their own photo; an admin can set anyone's.

alter table public.members add column if not exists avatar_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 300000, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 300000, allowed_mime_types = array['image/jpeg', 'image/webp'];

-- who may change whose photo: yourself, or anyone if you are an admin. Returns the member id or raises.
create or replace function public.svc_avatar_target(p_token text, p_member uuid)
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare v_me uuid := private.auth(p_token);
begin
  if p_member is null or p_member = v_me then return v_me; end if;
  if not exists (select 1 from public.members where id = v_me and is_admin) then raise exception 'admin'; end if;
  if not exists (select 1 from public.members where id = p_member) then raise exception 'member'; end if;
  return p_member;
end;
$$;

create or replace function public.svc_set_avatar(p_member uuid, p_url text)
returns text language plpgsql security definer set search_path = ''
as $$
declare v_old text;
begin
  select avatar_url into v_old from public.members where id = p_member;
  update public.members set avatar_url = p_url where id = p_member;
  return v_old;
end;
$$;

revoke execute on function public.svc_avatar_target(text, uuid), public.svc_set_avatar(uuid, text) from public, anon, authenticated;
grant execute on function public.svc_avatar_target(text, uuid), public.svc_set_avatar(uuid, text) to service_role;

-- include the photo in get_state (me + members)
do $do$
declare d text := pg_get_functiondef('public.get_state(text)'::regprocedure);
begin
  d := replace(d, $a$'me', (select jsonb_build_object('id', id, 'name', display_name, 'color', color, 'admin', is_admin)$a$,
                  $a$'me', (select jsonb_build_object('id', id, 'name', display_name, 'color', color, 'admin', is_admin, 'avatar', avatar_url)$a$);
  d := replace(d, $a$jsonb_build_object('id', id, 'name', display_name, 'color', color)
$a$, $a$jsonb_build_object('id', id, 'name', display_name, 'color', color, 'avatar', avatar_url)
$a$);
  if position('avatar_url' in d) = 0 then raise exception 'get_state patch failed'; end if;
  execute d;
end;
$do$;
