-- Developer permissions are resolved only by trusted Edge Functions using the
-- service role. Signed-in browser clients must never read developer_access directly.
do $migration$
begin
    if to_regclass('public.developer_access') is not null then
        execute 'alter table public.developer_access enable row level security';
        execute 'drop policy if exists "Read own permissions" on public.developer_access';
        execute 'revoke all on public.developer_access from public, anon, authenticated';
        execute 'grant select on public.developer_access to service_role';
    end if;
end;
$migration$;
