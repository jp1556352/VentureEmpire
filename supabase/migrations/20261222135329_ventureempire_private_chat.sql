create table ve_private.chat_channels(
 id uuid primary key default gen_random_uuid(), room_id uuid not null references ve_private.rooms(room_id) on delete cascade,
 title text not null check(char_length(title) between 1 and 50), created_by uuid not null, created_at timestamptz not null default now()
);
create index chat_channels_room on ve_private.chat_channels(room_id);
create table ve_private.chat_members(
 channel_id uuid not null references ve_private.chat_channels(id) on delete cascade,
 member_id uuid not null, invited_by uuid not null, state text not null check(state in ('pending','accepted','left')),
 joined_at timestamptz not null default now(), muted boolean not null default false, last_read bigint not null default 0,
 primary key(channel_id,member_id)
);
create index chat_members_user on ve_private.chat_members(member_id);
create table ve_private.chat_messages(
 id bigint generated always as identity primary key, channel_id uuid not null references ve_private.chat_channels(id) on delete cascade,
 sender uuid not null, sender_name text not null, body text not null check(char_length(body) between 1 and 500),
 sent_at timestamptz not null default clock_timestamp()
);
create index chat_messages_channel on ve_private.chat_messages(channel_id,id desc);
create index chat_messages_sender on ve_private.chat_messages(sender,sent_at desc);
create table ve_private.chat_blocks(
 blocker uuid not null, blocked uuid not null, primary key(blocker,blocked), check(blocker<>blocked)
);
create table ve_private.chat_reports(
 message_id bigint not null references ve_private.chat_messages(id) on delete cascade, reporter uuid not null,
 reason text not null check(reason in ('harassment','unsafe','spam','other')), reported_at timestamptz not null default now(),
 primary key(message_id,reporter)
);
alter table ve_private.chat_channels enable row level security;
alter table ve_private.chat_members enable row level security;
alter table ve_private.chat_messages enable row level security;
alter table ve_private.chat_blocks enable row level security;
alter table ve_private.chat_reports enable row level security;
revoke all on ve_private.chat_channels,ve_private.chat_members,ve_private.chat_messages,ve_private.chat_blocks,ve_private.chat_reports from public,anon,authenticated;
grant usage on schema ve_private to service_role;
grant select on ve_private.rooms,ve_private.team_members to service_role;
grant select,insert,update,delete on ve_private.chat_channels,ve_private.chat_members,ve_private.chat_messages,ve_private.chat_blocks,ve_private.chat_reports to service_role;
grant usage,select on sequence ve_private.chat_messages_id_seq to service_role;
create function public.ve_chat(p_member uuid,p_room uuid,p_action text,p_channel uuid default null,p_target uuid default null,p_text text default null,p_id bigint default null,p_flag boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare tm ve_private.team_members%rowtype; cm ve_private.chat_members%rowtype; ch ve_private.chat_channels%rowtype; msg ve_private.chat_messages%rowtype; result jsonb; msgs jsonb; newest bigint; selected uuid; changed boolean:=false;
begin
 select t.* into tm from ve_private.team_members t join ve_private.rooms r on r.room_id=t.room_id where t.room_id=p_room and t.member_id=p_member and t.approved and r.touched>=now()-interval '90 days';
 if not found then return jsonb_build_object('error','Approved team membership required'); end if;
 if p_action='authorize' then return jsonb_build_object('ok',true); end if;
 insert into ve_private.chat_channels(id,room_id,title,created_by) values(p_room,p_room,'Team chat',p_member) on conflict(id) do nothing;
 insert into ve_private.chat_members(channel_id,member_id,invited_by,state,joined_at) values(p_room,p_member,p_member,'accepted',tm.joined_at) on conflict do nothing;
 if p_action='create' then
  if char_length(trim(coalesce(p_text,''))) not between 1 and 50 then return jsonb_build_object('error','Enter a group name (1–50 characters)'); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_room::text,0));
  if (select count(*) from ve_private.chat_channels where room_id=p_room)>=30 then return jsonb_build_object('error','Team group limit reached'); end if;
  insert into ve_private.chat_channels(room_id,title,created_by) values(p_room,trim(p_text),p_member) returning id into selected;
  insert into ve_private.chat_members(channel_id,member_id,invited_by,state) values(selected,p_member,p_member,'accepted');
  changed:=true;
 elsif p_action in ('block','unblock') then
  if p_target=p_member or not exists(select 1 from ve_private.team_members where room_id=p_room and member_id=p_target and approved) then return jsonb_build_object('error','Invalid member'); end if;
  if p_action='block' then
   insert into ve_private.chat_blocks values(p_member,p_target) on conflict do nothing;
   delete from ve_private.chat_members m using ve_private.chat_channels c where c.id=m.channel_id and m.state='pending' and ((m.member_id=p_member and m.invited_by=p_target) or (m.member_id=p_target and m.invited_by=p_member));
  else delete from ve_private.chat_blocks where blocker=p_member and blocked=p_target;
  end if;
  changed:=true;
 elsif p_action<>'list' then
  select * into ch from ve_private.chat_channels where id=p_channel and room_id=p_room;
  if not found then return jsonb_build_object('error','Chat unavailable'); end if;
  select * into cm from ve_private.chat_members where channel_id=ch.id and member_id=p_member for update;
  if not found then return jsonb_build_object('error','Chat membership required'); end if;
  if p_action='accept' and cm.state='pending' then
   if exists(select 1 from ve_private.chat_blocks where (blocker=p_member and blocked=cm.invited_by) or (blocker=cm.invited_by and blocked=p_member)) then return jsonb_build_object('error','Invitation unavailable'); end if;
   update ve_private.chat_members set state='accepted',joined_at=clock_timestamp(),last_read=0 where channel_id=ch.id and member_id=p_member;
   selected:=ch.id; changed:=true;
  elsif p_action='leave' and cm.state in ('accepted','pending') then
   update ve_private.chat_members set state='left' where channel_id=ch.id and member_id=p_member; changed:=true;
  elsif p_action='rejoin' and ch.id=p_room and cm.state='left' then
   update ve_private.chat_members set state='accepted',joined_at=clock_timestamp(),last_read=0 where channel_id=ch.id and member_id=p_member; selected:=ch.id; changed:=true;
  elsif cm.state<>'accepted' then return jsonb_build_object('error','Accept the invitation first');
  elsif p_action='invite' then
   if ch.id=p_room or p_target=p_member or not exists(select 1 from ve_private.team_members where room_id=p_room and member_id=p_target and approved) or exists(select 1 from ve_private.chat_blocks where (blocker=p_member and blocked=p_target) or (blocker=p_target and blocked=p_member)) then return jsonb_build_object('error','Cannot invite this member'); end if;
   -- Leaving or declining cannot be overridden by another invitation.
   insert into ve_private.chat_members(channel_id,member_id,invited_by,state) values(ch.id,p_target,p_member,'pending') on conflict do nothing;
   if not found then return jsonb_build_object('error','Member already invited, joined, or declined'); end if;
   changed:=true;
  elsif p_action='send' then
   if char_length(trim(coalesce(p_text,''))) not between 1 and 500 then return jsonb_build_object('error','Messages must be 1–500 characters'); end if;
   perform pg_advisory_xact_lock(hashtextextended(p_member::text,1));
   if (select count(*) from ve_private.chat_messages where sender=p_member and sent_at>clock_timestamp()-interval '10 seconds')>=6 or (select count(*) from ve_private.chat_messages where sender=p_member and sent_at>clock_timestamp()-interval '5 minutes')>=60 then return jsonb_build_object('error','Slow down before sending another message'); end if;
   insert into ve_private.chat_messages(channel_id,sender,sender_name,body) values(ch.id,p_member,tm.display_name,trim(p_text)); changed:=true;
  elsif p_action='mute' then
   update ve_private.chat_members set muted=coalesce(p_flag,false) where channel_id=ch.id and member_id=p_member;
  elsif p_action in ('read','report') then
   select * into msg from ve_private.chat_messages where id=p_id and channel_id=ch.id and sent_at>=greatest(tm.joined_at,cm.joined_at) and not exists(select 1 from ve_private.chat_blocks b where (b.blocker=p_member and b.blocked=sender) or (b.blocker=sender and b.blocked=p_member));
   if not found then return jsonb_build_object('error','Message unavailable'); end if;
   if p_action='read' then
    update ve_private.chat_members set last_read=greatest(last_read,p_id) where channel_id=ch.id and member_id=p_member;
   else
    if msg.sender=p_member or coalesce(p_text,'') not in ('harassment','unsafe','spam','other') then return jsonb_build_object('error','Invalid report'); end if;
    insert into ve_private.chat_reports(message_id,reporter,reason) values(msg.id,p_member,p_text) on conflict do nothing;
   end if;
  elsif p_action<>'history' then return jsonb_build_object('error','Invalid action');
  end if;
 end if;
 if changed then perform realtime.send('{}'::jsonb,'changed','ve-chat:'||p_room::text,true); end if;
 selected:=coalesce(selected,p_channel,p_room);
 select m.* into cm from ve_private.chat_members m join ve_private.chat_channels c on c.id=m.channel_id where m.channel_id=selected and m.member_id=p_member and c.room_id=p_room and m.state='accepted';
 if not found then selected:=null; end if;
 if selected is not null then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.id),'[]'::jsonb),max(q.id) into msgs,newest from (
    select m.id,m.sender,m.sender_name as name,m.body,m.sent_at from ve_private.chat_messages m where m.channel_id=selected and m.sent_at>=greatest(tm.joined_at,cm.joined_at)
    and not exists(select 1 from ve_private.chat_blocks b where (b.blocker=p_member and b.blocked=m.sender) or (b.blocker=m.sender and b.blocked=p_member)) order by m.id desc limit 100
  ) q;
 end if;
 select jsonb_build_object('me',p_member,'selected',selected,'messages',coalesce(msgs,'[]'::jsonb),'latest',newest,
 'channels',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'state',m.state,'muted',m.muted,'unread',case when m.state='accepted' then (select count(*) from ve_private.chat_messages x where x.channel_id=c.id and x.id>m.last_read and x.sender<>p_member and x.sent_at>=greatest(tm.joined_at,m.joined_at) and not exists(select 1 from ve_private.chat_blocks b where (b.blocker=p_member and b.blocked=x.sender) or (b.blocker=x.sender and b.blocked=p_member))) else 0 end,'members',coalesce((select jsonb_agg(jsonb_build_object('id',u.member_id,'name',u.display_name,'state',mm.state)) from ve_private.chat_members mm join ve_private.team_members u on u.member_id=mm.member_id and u.room_id=p_room and u.approved where mm.channel_id=c.id and mm.state in ('accepted','pending') and m.state='accepted'),'[]'::jsonb)) order by c.created_at) from ve_private.chat_channels c join ve_private.chat_members m on m.channel_id=c.id where c.room_id=p_room and m.member_id=p_member and (m.state<>'left' or c.id=p_room) and (m.state<>'pending' or not exists(select 1 from ve_private.chat_blocks b where (b.blocker=p_member and b.blocked=m.invited_by) or (b.blocker=m.invited_by and b.blocked=p_member)))),'[]'::jsonb),
 'blocked',coalesce((select jsonb_agg(blocked) from ve_private.chat_blocks where blocker=p_member),'[]'::jsonb)) into result;
 return result;
end; $$;
revoke all on function public.ve_chat(uuid,uuid,text,uuid,uuid,text,bigint,boolean) from public,anon,authenticated;
grant execute on function public.ve_chat(uuid,uuid,text,uuid,uuid,text,bigint,boolean) to service_role;
