create table public.venturely_saves (
    user_id uuid primary key references auth.users (id) on delete cascade,
    company jsonb not null check (jsonb_typeof(company) = 'object'),
    revision uuid not null default gen_random_uuid(),
    updated_at timestamptz not null default now()
);

alter table public.venturely_saves enable row level security;

revoke all on public.venturely_saves from public, anon, authenticated;
grant select, insert, update on public.venturely_saves to authenticated;

create policy "Read own Venturely save"
    on public.venturely_saves for select to authenticated
    using ((select auth.uid()) = user_id);

create policy "Create own Venturely save"
    on public.venturely_saves for insert to authenticated
    with check ((select auth.uid()) = user_id);

create policy "Update own Venturely save"
    on public.venturely_saves for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
