-- Developer permission records are read-only for signed-in, non-anonymous accounts.
alter policy "Read own permissions" on public.developer_access
 to authenticated
 using ((select auth.uid()) = user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false') <> 'true');
revoke all on public.developer_access from public, anon;
revoke insert, update, delete, truncate, references, trigger on public.developer_access from authenticated;
grant select on public.developer_access to authenticated;
