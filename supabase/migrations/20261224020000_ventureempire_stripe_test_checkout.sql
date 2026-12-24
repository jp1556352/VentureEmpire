create table if not exists ve_private.expansion_stripe_test_events (
    event_id text primary key check (event_id ~ '^evt_[A-Za-z0-9]+$'),
    checkout_session_id text not null unique check (checkout_session_id ~ '^cs_test_[A-Za-z0-9]+$'),
    payment_intent_id text not null unique check (payment_intent_id ~ '^pi_[A-Za-z0-9]+$'),
    member_id uuid not null,
    pack_id text not null references ve_private.expansion_packs(pack_id),
    amount_minor integer not null check (amount_minor > 0),
    currency text not null check (currency = 'gbp'),
    processed_at timestamptz not null default now(),
    test_mode boolean not null default true check (test_mode)
);

alter table ve_private.expansion_stripe_test_events enable row level security;
revoke all on ve_private.expansion_stripe_test_events from public, anon, authenticated;
grant select, insert on ve_private.expansion_stripe_test_events to service_role;

create or replace function public.ve_expansion_checkout_price(p_pack_id text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
    result jsonb;
begin
    select jsonb_build_object(
        'pack_id', p.pack_id,
        'name', p.name,
        'price_minor', p.price_minor,
        'currency', p.currency,
        'purchase_type', p.purchase_type
    )
      into result
      from ve_private.expansion_packs p
     where p.pack_id = p_pack_id
       and p.purchase_type = 'one_time';

    if result is null then
        raise exception 'Expansion pack not found';
    end if;
    return result;
end;
$function$;

revoke all on function public.ve_expansion_checkout_price(text) from public, anon, authenticated;
grant execute on function public.ve_expansion_checkout_price(text) to service_role;

create or replace function public.ve_expansion_record_test_purchase(
    p_event_id text,
    p_member uuid,
    p_pack_id text,
    p_checkout_session_id text,
    p_payment_intent_id text,
    p_amount_minor integer,
    p_currency text
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
    expected_price integer;
    inserted integer;
begin
    if p_member is null
       or p_event_id !~ '^evt_[A-Za-z0-9]+$'
       or p_checkout_session_id !~ '^cs_test_[A-Za-z0-9]+$'
       or p_payment_intent_id !~ '^pi_[A-Za-z0-9]+$'
       or lower(p_currency) <> 'gbp' then
        raise exception 'Invalid test purchase';
    end if;

    select p.price_minor
      into expected_price
      from ve_private.expansion_packs p
     where p.pack_id = p_pack_id
       and p.purchase_type = 'one_time';

    if expected_price is null or p_amount_minor <> expected_price then
        raise exception 'Test purchase amount does not match catalog';
    end if;

    insert into ve_private.expansion_stripe_test_events
        (event_id, checkout_session_id, payment_intent_id, member_id, pack_id, amount_minor, currency)
    values
        (p_event_id, p_checkout_session_id, p_payment_intent_id, p_member, p_pack_id, p_amount_minor, lower(p_currency))
    on conflict do nothing;

    get diagnostics inserted = row_count;
    if inserted = 0 then
        return false;
    end if;

    insert into ve_private.expansion_test_grants (member_id, pack_id, expires_at, reason)
    values (p_member, p_pack_id, now() + interval '24 hours',
        'Stripe test payment ' || p_checkout_session_id);

    return true;
end;
$function$;

revoke all on function public.ve_expansion_record_test_purchase(text, uuid, text, text, text, integer, text)
    from public, anon, authenticated;
grant execute on function public.ve_expansion_record_test_purchase(text, uuid, text, text, text, integer, text)
    to service_role;
