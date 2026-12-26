-- Shared teams must never store developer-only or test-privilege markers.
create or replace function ve_private.ve_team_payload_allowed(p_value jsonb)
returns boolean
language plpgsql
immutable
set search_path to ''
as $function$
declare
    forbidden constant text[] := array[
        'developertest', 'developer_test', 'developer', 'developertools', 'developer_tools',
        'developerpacks', 'developer_packs', 'developeraccess', 'developer_access',
        'developerprivileges', 'developer_privileges', 'developertoken', 'developer_token',
        'masteraccess', 'master_access', 'testfunds', 'test_funds', 'testcash', 'test_cash',
        'testaccess', 'test_access', 'testcompany', 'test_company', 'testmode', 'test_mode',
        'istest', 'is_test', 'isdeveloper', 'is_developer', 'ownedpacks', 'owned_packs',
        'entitlements', 'expansionaccess', 'expansion_access', 'expansionentitlements',
        'expansion_entitlements', 'privileged', 'privileges', 'admin', '__proto__', 'constructor', 'prototype',
        'developermode', 'developer_mode', 'testgrant', 'test_grant', 'testgrants', 'test_grants'
    ];
    k text;
    v jsonb;
begin
    case jsonb_typeof(p_value)
        when 'object' then
            for k, v in select e.key, e.value from jsonb_each(p_value) as e loop
                if lower(k) = any(forbidden) then
                    return false;
                end if;
                if not ve_private.ve_team_payload_allowed(v) then
                    return false;
                end if;
            end loop;
            return true;
        when 'array' then
            for v in select t.elem from jsonb_array_elements(p_value) as t(elem) loop
                if not ve_private.ve_team_payload_allowed(v) then
                    return false;
                end if;
            end loop;
            return true;
        else
            return true;
    end case;
end;
$function$;

revoke all on function ve_private.ve_team_payload_allowed(jsonb) from public, anon, authenticated;
grant execute on function ve_private.ve_team_payload_allowed(jsonb) to service_role;

CREATE OR REPLACE FUNCTION public.ve_team_member(p_member uuid, p_name text, p_action text, p_room uuid DEFAULT NULL::uuid, p_code text DEFAULT NULL::text, p_expected bigint DEFAULT NULL::bigint, p_company jsonb DEFAULT NULL::jsonb, p_candidate uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r ve_private.rooms%rowtype; k bytea; m ve_private.team_members%rowtype; roster jsonb; pending jsonb; n text; current_poll uuid; joined_member uuid; requires_unanimous constant boolean := false; vote jsonb;
begin
 if p_member is null or p_name is null or p_action is null then raise exception 'Invalid identity'; end if;
 n := left(trim(p_name),40);
 if n='' then n:='Player '||left(p_member::text,8); end if;
 if p_action='list' then
  return jsonb_build_object('teams', coalesce((select jsonb_agg(jsonb_build_object('id',q.room_id,'name',q.company->>'name','approved',t.approved,'deleteVote',case when t.approved and d.id is not null then jsonb_build_object('id',d.id,'voted',exists(select 1 from ve_private.company_delete_ballots b where b.poll_id=d.id and b.member_id=p_member),'unanimous',requires_unanimous) end) order by q.touched desc) from ve_private.team_members t join ve_private.rooms q on q.room_id=t.room_id left join ve_private.company_delete_polls d on d.room_id=q.room_id where q.deleted_at is null and t.member_id=p_member and q.touched>=now()-interval '90 days'),'[]'::jsonb));
 end if;
 if p_action in ('create','join') then
  if p_code is null or p_code !~ '^[0-9a-f]{32}$' then return jsonb_build_object('error','Invalid team code'); end if;
  k:=sha256(convert_to(p_code,'UTF8'));
  if p_action='create' then
   if (jsonb_typeof(p_company)='object' and jsonb_typeof(p_company->'name')='string' and jsonb_typeof(p_company->'week')='number' and jsonb_typeof(p_company->'products')='array' and octet_length(p_company::text)<=1500000) is not true then return jsonb_build_object('error','Invalid company'); end if;
   if ve_private.ve_team_payload_allowed(p_company) is not true then return jsonb_build_object('error','Invalid company'); end if;
   -- New teams start with 60k in HQ. Never apply this to existing games.
   p_company:=jsonb_set(jsonb_set(p_company,'{money}','60000'::jsonb),'{sharedMoney}','0'::jsonb);
   p_company:=jsonb_set(p_company,'{finances}',jsonb_build_object('revenue',0,'expenses',0,'weekExpenses',0,'trimmed',false,'transactions',jsonb_build_array(jsonb_build_object('date','Week 1','description','Starting shared company capital','amount',60000))));
   insert into ve_private.rooms(secret,company,invite_code) values(k,p_company,p_code) returning * into r;
   insert into ve_private.team_members(room_id,member_id,display_name,approved) values(r.room_id,p_member,n,true);
  else
   select * into r from ve_private.rooms where secret=k and deleted_at is null and touched>=now()-interval '90 days' for update;
   if not found then return jsonb_build_object('error','Team not found or expired'); end if;
   if r.invite_code is null then update ve_private.rooms set invite_code=p_code where room_id=r.room_id; end if;
   -- Possession of the private invitation plus verified account establishes membership.
   insert into ve_private.team_members(room_id,member_id,display_name,approved)
    values(r.room_id,p_member,n,true)
    on conflict(room_id,member_id) do update set approved=true,joined_at=now(),display_name=excluded.display_name
    where not ve_private.team_members.approved
    returning member_id into joined_member;
   if joined_member is not null then
    -- Room lock and unique membership prevent duplicate capital on repeat use.
    update ve_private.rooms set company=jsonb_set(company,'{sharedMoney}',to_jsonb(coalesce((company->>'sharedMoney')::numeric,0)+15000)),rev=rev+1,touched=now() where room_id=r.room_id returning * into r;
    delete from ve_private.team_votes where room_id=r.room_id and candidate=p_member;
   end if;
  end if;
  select * into m from ve_private.team_members where room_id=r.room_id and member_id=p_member;
  return jsonb_build_object('id',r.room_id,'approved',m.approved);
 end if;
 if p_action not in ('fetch','save','approve','reject','delete_start','delete_yes','delete_no') then return jsonb_build_object('error','Invalid action'); end if;
 -- Room lock serialises save revisions and membership votes.
 select * into r from ve_private.rooms where room_id=p_room and touched>=now()-interval '90 days' for update;
 if not found then return jsonb_build_object('error','Team unavailable'); end if;
 select * into m from ve_private.team_members where room_id=p_room and member_id=p_member;
 if found and r.deleted_at is not null then return jsonb_build_object('error','Shared company deleted'); end if;
 if not found or not m.approved then return jsonb_build_object('error','Membership approval required'); end if;
 if p_action='delete_start' then
   insert into ve_private.company_delete_polls(room_id) values(p_room) on conflict(room_id) do nothing;
 elsif p_action in ('delete_yes','delete_no') then
   select id into current_poll from ve_private.company_delete_polls where room_id=p_room;
   if current_poll is null or p_candidate is distinct from current_poll then return jsonb_build_object('error','Vote is no longer open'); end if;
   insert into ve_private.company_delete_ballots(poll_id,member_id,yes) values(current_poll,p_member,p_action='delete_yes') on conflict do nothing;
   if ((not requires_unanimous) and exists(select 1 from ve_private.company_delete_ballots b where b.poll_id=current_poll and b.yes))
    or (requires_unanimous and not exists(select 1 from ve_private.team_members t where t.room_id=p_room and t.approved and not exists(select 1 from ve_private.company_delete_ballots b where b.poll_id=current_poll and b.member_id=t.member_id and b.yes))) then
     -- Clear game data, retain private moderation records and disable chat membership.
     update ve_private.rooms set company='{}'::jsonb,deleted_at=now(),invite_code=null,rev=rev+1 where room_id=p_room;
     update ve_private.team_members set approved=false where room_id=p_room;
     delete from ve_private.company_delete_polls where room_id=p_room;
     return jsonb_build_object('deleted',true);
   elsif (requires_unanimous and exists(select 1 from ve_private.company_delete_ballots b where b.poll_id=current_poll and not b.yes))
    or not exists(select 1 from ve_private.team_members t where t.room_id=p_room and t.approved and not exists(select 1 from ve_private.company_delete_ballots b where b.poll_id=current_poll and b.member_id=t.member_id)) then
     delete from ve_private.company_delete_polls where room_id=p_room;
   end if;
 elsif p_action='save' then
  if (jsonb_typeof(p_company)='object' and jsonb_typeof(p_company->'name')='string' and jsonb_typeof(p_company->'week')='number' and jsonb_typeof(p_company->'products')='array' and octet_length(p_company::text)<=1500000) is not true then return jsonb_build_object('error','Invalid company'); end if;
  if ve_private.ve_team_payload_allowed(p_company) is not true then return jsonb_build_object('error','Invalid company'); end if;
  if p_expected=r.rev then
   update ve_private.rooms set rev=rev+1,company=p_company,touched=now() where room_id=p_room returning * into r;
   p_expected:=r.rev;
  end if;
 elsif p_action in ('approve','reject') then
  if not exists(select 1 from ve_private.team_members where room_id=p_room and member_id=p_candidate and not approved) then return jsonb_build_object('error','Request already resolved'); end if;
  if p_action='reject' then
   delete from ve_private.team_members where room_id=p_room and member_id=p_candidate and not approved;
  else
   insert into ve_private.team_votes(room_id,candidate,voter) values(p_room,p_candidate,p_member) on conflict do nothing;
   if not exists(select 1 from ve_private.team_members t where t.room_id=p_room and t.approved and not exists(select 1 from ve_private.team_votes v where v.room_id=p_room and v.candidate=p_candidate and v.voter=t.member_id)) then
    update ve_private.team_members set approved=true,joined_at=now() where room_id=p_room and member_id=p_candidate;
    update ve_private.rooms set company=jsonb_set(company,'{sharedMoney}',to_jsonb(coalesce((company->>'sharedMoney')::numeric,0)+15000)),rev=rev+1,touched=now() where room_id=p_room returning * into r;
    delete from ve_private.team_votes where room_id=p_room and candidate=p_candidate;
   end if;
  end if;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',t.member_id,'name',t.display_name,'joinedAt',t.joined_at) order by t.joined_at),'[]'::jsonb) into roster from ve_private.team_members t where t.room_id=p_room and t.approved;
 select coalesce(jsonb_agg(jsonb_build_object('id',t.member_id,'name',t.display_name,'voted',exists(select 1 from ve_private.team_votes v where v.room_id=p_room and v.candidate=t.member_id and v.voter=p_member)) order by t.joined_at),'[]'::jsonb) into pending from ve_private.team_members t where t.room_id=p_room and not t.approved;
 select jsonb_build_object('id',d.id,'voted',exists(select 1 from ve_private.company_delete_ballots b where b.poll_id=d.id and b.member_id=p_member),'unanimous',requires_unanimous) into vote from ve_private.company_delete_polls d where d.room_id=p_room;
 return jsonb_build_object('deleteVote',vote,'rev',r.rev,'company',case when p_expected is distinct from r.rev then r.company end,'members',roster,'pending',pending,'inviteCode',r.invite_code,'me',p_member);
end; $function$
;
revoke all on function public.ve_team_member(uuid,text,text,uuid,text,bigint,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.ve_team_member(uuid,text,text,uuid,text,bigint,jsonb,uuid) to service_role;
