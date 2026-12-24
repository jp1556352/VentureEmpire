create schema if not exists ve_private;
revoke all on schema ve_private from public, anon, authenticated;
grant usage on schema ve_private to service_role;

create table if not exists ve_private.expansion_packs (
    pack_id text primary key check (pack_id ~ '^[a-z0-9-]+$'),
    name text not null,
    price_minor integer not null check (price_minor >= 0),
    currency text not null check (currency = 'GBP'),
    purchase_type text not null check (purchase_type = 'one_time'),
    availability text not null check (availability in ('planned', 'available'))
);

insert into ve_private.expansion_packs
    (pack_id, name, price_minor, currency, purchase_type, availability)
values
    ('europe', 'Europe', 199, 'GBP', 'one_time', 'planned'),
    ('asia', 'Asia', 199, 'GBP', 'one_time', 'planned'),
    ('north-america', 'North America', 199, 'GBP', 'one_time', 'planned'),
    ('south-america', 'South America', 199, 'GBP', 'one_time', 'planned'),
    ('africa', 'Africa', 199, 'GBP', 'one_time', 'planned'),
    ('oceania', 'Oceania', 199, 'GBP', 'one_time', 'planned'),
    ('antarctica', 'Antarctica', 299, 'GBP', 'one_time', 'planned'),
    ('careers', 'Careers', 500, 'GBP', 'one_time', 'planned'),
    ('industrial-revolution', 'Industrial Revolution', 700, 'GBP', 'one_time', 'planned'),
    ('corporate-empire', 'Corporate Empire', 500, 'GBP', 'one_time', 'planned'),
    ('financial-district', 'Financial District', 199, 'GBP', 'one_time', 'planned')
on conflict (pack_id) do update set
    name = excluded.name,
    price_minor = excluded.price_minor,
    currency = excluded.currency,
    purchase_type = excluded.purchase_type;

create table if not exists ve_private.expansion_ownerships (
    member_id uuid not null,
    pack_id text not null references ve_private.expansion_packs(pack_id),
    acquired_at timestamptz not null default now(),
    source text not null check (source = 'verified_purchase'),
    primary key (member_id, pack_id)
);

create table if not exists ve_private.expansion_test_grants (
    member_id uuid not null,
    pack_id text not null references ve_private.expansion_packs(pack_id),
    granted_at timestamptz not null default now(),
    expires_at timestamptz not null,
    reason text not null default 'development testing',
    primary key (member_id, pack_id, granted_at),
    check (expires_at > granted_at)
);

alter table ve_private.expansion_packs enable row level security;
alter table ve_private.expansion_ownerships enable row level security;
alter table ve_private.expansion_test_grants enable row level security;
revoke all on ve_private.expansion_packs, ve_private.expansion_ownerships,
    ve_private.expansion_test_grants from public, anon, authenticated;
grant select on ve_private.expansion_packs, ve_private.expansion_ownerships,
    ve_private.expansion_test_grants to service_role;
grant insert, update, delete on ve_private.expansion_packs,
    ve_private.expansion_ownerships, ve_private.expansion_test_grants to service_role;

create or replace function public.ve_expansion_access(p_member uuid, p_include_test boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
    owned jsonb;
    test_access jsonb;
begin
    if p_member is null then
        raise exception 'Verified member required';
    end if;

    select coalesce(jsonb_agg(o.pack_id order by o.pack_id), '[]'::jsonb)
      into owned
      from ve_private.expansion_ownerships o
      join ve_private.expansion_packs p on p.pack_id = o.pack_id
     where o.member_id = p_member;

    select coalesce(jsonb_agg(distinct g.pack_id order by g.pack_id), '[]'::jsonb)
      into test_access
      from ve_private.expansion_test_grants g
      join ve_private.expansion_packs p on p.pack_id = g.pack_id
     where p_include_test
       and g.member_id = p_member
       and g.granted_at <= now()
       and g.expires_at > now();

    return jsonb_build_object('owned', owned, 'test', test_access);
end;
$function$;

revoke all on function public.ve_expansion_access(uuid, boolean) from public, anon, authenticated;
grant execute on function public.ve_expansion_access(uuid, boolean) to service_role;
