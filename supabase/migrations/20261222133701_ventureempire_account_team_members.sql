
alter table ve_private.rooms add column if not exists room_id uuid not null default gen_random_uuid();
alter table ve_private.rooms add column if not exists invite_code text;
create unique index if not exists ve_rooms_room_id on ve_private.rooms(room_id);
create table if not exists ve_private.team_members (
 room_id uuid not null references ve_private.rooms(room_id) on delete cascade,
 member_id uuid not null,
 display_name text not null,
 joined_at timestamptz not null default now(),
 approved boolean not null default false,
 primary key(room_id,member_id)
);
create table if not exists ve_private.team_votes (
 room_id uuid not null,
 candidate uuid not null,
 voter uuid not null,
 primary key(room_id,candidate,voter),
 foreign key(room_id,candidate) references ve_private.team_members(room_id,member_id) on delete cascade,
 foreign key(room_id,voter) references ve_private.team_members(room_id,member_id) on delete cascade
);
alter table ve_private.team_members enable row level security;
alter table ve_private.team_votes enable row level security;
revoke all on ve_private.team_members,ve_private.team_votes from public,anon,authenticated;
create or replace function public.ve_team_member(
 p_member uuid,p_name text,p_action text,p_room uuid default null,p_code text default null,
 p_expected bigint default null,p_company jsonb default null,p_candidate uuid default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare r ve_private.rooms%rowtype; k bytea; m ve_private.team_members%rowtype; roster jsonb; pending jsonb; n text;
begin
 if p_member is null or p_name is null or p_action is null then raise exception 'Invalid identity'; end if;
 n := left(trim(p_name),40);
 if n='' then n:='Player '||left(p_member::text,8); end if;
 if p_action='list' then
  return jsonb_build_object('teams', coalesce((select jsonb_agg(jsonb_build_object('id',q.room_id,'name',q.company->>'name','approved',t.approved) order by q.touched desc) from ve_private.team_members t join ve_private.rooms q on q.room_id=t.room_id where t.member_id=p_member and q.touched>=now()-interval '90 days'),'[]'::jsonb));
 end if;
 if p_action in ('create','join') then
  if p_code is null or p_code !~ '^[0-9a-f]{32}$' then return jsonb_build_object('error','Invalid team code'); end if;
  k:=sha256(convert_to(p_code,'UTF8'));
  if p_action='create' then
   if (jsonb_typeof(p_company)='object' and jsonb_typeof(p_company->'name')='string' and jsonb_typeof(p_company->'week')='number' and jsonb_typeof(p_company->'products')='array' and octet_length(p_company::text)<=1500000) is not true then return jsonb_build_object('error','Invalid company'); end if;
   insert into ve_private.rooms(secret,company,invite_code) values(k,p_company,p_code) returning * into r;
   insert into ve_private.team_members(room_id,member_id,display_name,approved) values(r.room_id,p_member,n,true);
  else
   select * into r from ve_private.rooms where secret=k and touched>=now()-interval '90 days' for update;
   if not found then return jsonb_build_object('error','Team not found or expired'); end if;
   if r.invite_code is null then update ve_private.rooms set invite_code=p_code where room_id=r.room_id; end if;
   insert into ve_private.team_members(room_id,member_id,display_name,approved)
    values(r.room_id,p_member,n,not exists(select 1 from ve_private.team_members where room_id=r.room_id and approved))
    on conflict(room_id,member_id) do nothing;
  end if;
  select * into m from ve_private.team_members where room_id=r.room_id and member_id=p_member;
  return jsonb_build_object('id',r.room_id,'approved',m.approved);
 end if;
 if p_action not in ('fetch','save','approve','reject') then return jsonb_build_object('error','Invalid action'); end if;
 -- Room lock serialises save revisions and membership votes.
 select * into r from ve_private.rooms where room_id=p_room and touched>=now()-interval '90 days' for update;
 if not found then return jsonb_build_object('error','Team unavailable'); end if;
 select * into m from ve_private.team_members where room_id=p_room and member_id=p_member;
 if not found or not m.approved then return jsonb_build_object('error','Membership approval required'); end if;
 if p_action='save' then
  if (jsonb_typeof(p_company)='object' and jsonb_typeof(p_company->'name')='string' and jsonb_typeof(p_company->'week')='number' and jsonb_typeof(p_company->'products')='array' and octet_length(p_company::text)<=1500000) is not true then return jsonb_build_object('error','Invalid company'); end if;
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
    delete from ve_private.team_votes where room_id=p_room and candidate=p_candidate;
   end if;
  end if;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',t.member_id,'name',t.display_name,'joinedAt',t.joined_at) order by t.joined_at),'[]'::jsonb) into roster from ve_private.team_members t where t.room_id=p_room and t.approved;
 select coalesce(jsonb_agg(jsonb_build_object('id',t.member_id,'name',t.display_name,'voted',exists(select 1 from ve_private.team_votes v where v.room_id=p_room and v.candidate=t.member_id and v.voter=p_member)) order by t.joined_at),'[]'::jsonb) into pending from ve_private.team_members t where t.room_id=p_room and not t.approved;
 return jsonb_build_object('rev',r.rev,'company',case when p_expected is distinct from r.rev then r.company end,'members',roster,'pending',pending,'inviteCode',r.invite_code,'me',p_member);
end; $$;
revoke all on function public.ve_team_member(uuid,text,text,uuid,text,bigint,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.ve_team_member(uuid,text,text,uuid,text,bigint,jsonb,uuid) to service_role;
