-- Fasyazy 0003 — scheduled sync from ESPN through the `sync` edge function.
-- The cron secret itself is stored in private.app_settings ('cron_secret') outside version control.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create or replace function public.svc_cron_ok(p_secret text)
returns boolean language sql stable security definer set search_path = ''
as $$ select p_secret is not null and p_secret <> '' and p_secret = private.setting('cron_secret'); $$;
revoke execute on function public.svc_cron_ok(text) from public, anon, authenticated;
grant execute on function public.svc_cron_ok(text) to service_role;

create or replace function private.call_sync(p_mode text)
returns bigint language sql security definer set search_path = ''
as $$
  select net.http_post(
    url := 'https://utmvffpqagfhwfgcsvvn.supabase.co/functions/v1/sync?mode=' || p_mode,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', private.setting('cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000);
$$;

-- only wake the live sync when a match is (about to be) on
create or replace function private.maybe_sync_live()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.matches
             where status in ('scheduled', 'live')
               and kickoff_at < now() + interval '5 minutes'
               and kickoff_at > now() - interval '5 hours') then
    perform private.call_sync('live');
  end if;
end;
$$;
revoke execute on all functions in schema private from public, anon, authenticated;

select cron.schedule('fasyazy-fixtures', '7 */3 * * *', $$select private.call_sync('fixtures')$$);
select cron.schedule('fasyazy-live', '*/2 * * * *', $$select private.maybe_sync_live()$$);
