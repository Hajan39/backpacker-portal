-- Trips planned together: members with a role, stops as rows with a version, a
-- history, links that end, and an emergency contact only the owner sees.
--
-- travel_plans stays the plan. participant_ids and itinerary move to tables of
-- their own and are empty from here on: both were readable by everybody on a
-- public plan. A new plan may still carry them; a trigger takes them apart.

create table public.travel_plan_members (
  plan_id uuid not null references public.travel_plans(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('editor', 'viewer')),
  joined_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);
create index travel_plan_members_user on public.travel_plan_members (user_id);

create table public.travel_plan_stops (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.travel_plans(id) on delete cascade,
  "position" integer not null,
  day date,
  title text not null check (char_length(title) between 1 and 200),
  place text check (char_length(place) between 1 and 200),
  note text check (char_length(note) between 1 and 5000),
  link text check (link ~ '^https?://[^\s]+$' and char_length(link) <= 500),
  cost numeric(10, 2) check (cost >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  check ((cost is null) = (currency is null))
);
create index travel_plan_stops_plan on public.travel_plan_stops (plan_id, "position");

-- Who did what. For the people on the plan.
create table public.travel_plan_changes (
  id bigint generated always as identity primary key,
  plan_id uuid not null references public.travel_plans(id) on delete cascade,
  actor_id uuid references public.users(id) on delete set null,
  action text not null check (action in ('stop_added', 'stop_changed', 'stop_moved',
    'stop_removed', 'plan_changed', 'member_added', 'member_role', 'member_removed',
    'member_joined', 'member_left')),
  subject text,
  fields text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index travel_plan_changes_plan on public.travel_plan_changes (plan_id, id desc);
create index travel_plan_changes_actor on public.travel_plan_changes (actor_id);

-- 'invite' lets a member join, 'share' lets anybody read. Only a hash is kept.
create table public.travel_plan_links (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.travel_plans(id) on delete cascade,
  kind text not null check (kind in ('invite', 'share')),
  role text check (role in ('editor', 'viewer')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check ((kind = 'invite') = (role is not null))
);
create index travel_plan_links_plan on public.travel_plan_links (plan_id);

create table public.trip_contacts (
  plan_id uuid primary key references public.travel_plans(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  phone text not null check (phone ~ '^[0-9+() ./-]{3,40}$'),
  note text check (char_length(note) between 1 and 300)
);

-- Without this a policy on plans would ask the members and the other way round.
create function private.my_plans() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.travel_plans p where p.owner_id = (select auth.uid())
  union all
  select m.plan_id from public.travel_plan_members m where m.user_id = (select auth.uid());
$$;
create function private.owned_plans() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.travel_plans p where p.owner_id = (select auth.uid());
$$;
revoke all on function private.my_plans(), private.owned_plans() from public;
grant execute on function private.my_plans(), private.owned_plans() to anon, authenticated;

alter table public.travel_plan_members enable row level security;
alter table public.travel_plan_stops enable row level security;
alter table public.travel_plan_changes enable row level security;
alter table public.travel_plan_links enable row level security;
alter table public.trip_contacts enable row level security;
revoke all on public.travel_plan_members, public.travel_plan_stops, public.travel_plan_changes,
  public.travel_plan_links, public.trip_contacts from public, anon, authenticated;
grant all on public.travel_plan_members, public.travel_plan_stops, public.travel_plan_changes,
  public.travel_plan_links, public.trip_contacts to service_role;
grant select on public.travel_plan_members, public.travel_plan_changes to authenticated;
grant select on public.travel_plan_stops to anon, authenticated;
grant select (id, plan_id, kind, role, expires_at, created_at)
  on public.travel_plan_links to authenticated;
grant select, insert, update, delete on public.trip_contacts to authenticated;

create policy travel_plan_members_select on public.travel_plan_members
  for select to authenticated using (plan_id in (select private.my_plans()));
create policy travel_plan_changes_select on public.travel_plan_changes
  for select to authenticated using (plan_id in (select private.my_plans()));
create policy travel_plan_links_select on public.travel_plan_links
  for select to authenticated using (plan_id in (select private.owned_plans()));
create policy trip_contacts_owner on public.trip_contacts
  for all to authenticated
  using (plan_id in (select private.owned_plans()))
  with check (plan_id in (select private.owned_plans()));
create policy travel_plan_stops_select on public.travel_plan_stops
  for select to anon, authenticated
  using (plan_id in (select private.my_plans())
         or plan_id in (select p.id from public.travel_plans p where p.visibility = 'PUBLIC'));

drop policy "Users can view their own travel plans" on public.travel_plans;
create policy "Users can view their own travel plans" on public.travel_plans
  -- The owner by the row itself: a plan being created is not in the table yet
  -- for the function, and the API returns it.
  for select using (owner_id = (select auth.uid()) or id in (select private.my_plans()));

create function private.plan_change(
  p_plan uuid, p_action text, p_subject text, p_fields text[] default '{}'
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.travel_plan_changes (plan_id, actor_id, action, subject, fields)
  values (p_plan, auth.uid(), p_action, left(p_subject, 200), p_fields);
  delete from public.travel_plan_changes c
  where c.plan_id = p_plan and c.id <= (
    select x.id from public.travel_plan_changes x where x.plan_id = p_plan
    order by x.id desc offset 300 limit 1);
end;
$$;

create function private.as_day(p_text text) returns date
language plpgsql immutable set search_path = '' as $$
begin
  return case when p_text ~ '^\d{4}-\d{2}-\d{2}$' then p_text::date end;
exception when others then
  return null;
end;
$$;

create function private.take_itinerary(p_plan uuid, p_items jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.travel_plan_stops (plan_id, "position", day, title, place, note)
  select p_plan, i.nr, private.as_day(i.item ->> 'date'),
    coalesce(nullif(left(btrim(i.item ->> 'title'), 200), ''),
             nullif(left(btrim(i.item ->> 'location'), 200), ''), '–'),
    nullif(left(btrim(i.item ->> 'location'), 200), ''),
    nullif(left(btrim(i.item ->> 'note'), 5000), '')
  from jsonb_array_elements(
    case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end
  ) with ordinality i(item, nr)
  where jsonb_typeof(i.item) = 'object';
$$;

-- Tells somebody that they are on a plan; ten a day from one owner.
create function private.tell_plan_member(p_plan uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  plan public.travel_plans;
begin
  select * into plan from public.travel_plans p where p.id = p_plan;
  if (select count(*) from public.member_notifications n
      where n.kind = 'plan_shared' and n.params ->> 'by' = plan.owner_id::text
        and n.created_at > now() - interval '1 day') < 10 then
    perform public.notify_member(p_user, 'plan:' || p_plan, 'plan_shared',
      jsonb_build_object('title', left(plan.title, 120), 'by', plan.owner_id),
      '/travel/' || p_plan);
  end if;
end;
$$;

-- What is there now moves over; nobody is told again.
insert into public.travel_plan_members (plan_id, user_id)
select p.id, u.id
from public.travel_plans p
join public.users u on u.id::text = any (p.participant_ids) and u.id <> p.owner_id;
select private.take_itinerary(p.id, p.itinerary) from public.travel_plans p;

drop trigger notify_plan_shared on public.travel_plans;
drop function public.notify_plan_shared();
alter table public.travel_plans disable trigger user;
update public.travel_plans set participant_ids = '{}', itinerary = '[]'
where participant_ids <> '{}' or itinerary <> '[]' or participant_ids is null or itinerary is null;
alter table public.travel_plans enable trigger user;

create or replace function public.guard_travel_plan_participants() returns trigger
language plpgsql security definer set search_path = 'public', 'pg_temp' as $$
begin
  new.participant_ids := coalesce(new.participant_ids, '{}');
  new.itinerary := coalesce(new.itinerary, '[]');
  if tg_op = 'UPDATE' then
    if new.participant_ids <> '{}' or new.itinerary <> '[]' then
      -- A page opened before the two moved. Better an error than a lost change.
      raise exception 'Load the page again' using errcode = 'PT409';
    end if;
    return new;
  end if;
  if jsonb_typeof(new.itinerary) <> 'array' or jsonb_array_length(new.itinerary) > 200 then
    raise exception 'Too many stops' using errcode = '54000';
  end if;
  new.participant_ids := array(
    select distinct u.id::text from public.users u
    where u.deleted_at is null and u.id <> new.owner_id
      and u.id::text = any (new.participant_ids::text[])
      and not public.members_blocked(u.id, new.owner_id)
    order by 1 limit 50
  );
  return new;
end;
$$;
drop trigger guard_travel_plan_participants on public.travel_plans;
create trigger guard_travel_plan_participants
  before insert or update of participant_ids, itinerary on public.travel_plans
  for each row execute function public.guard_travel_plan_participants();

create function private.split_new_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text;
begin
  perform private.take_itinerary(new.id, new.itinerary);
  foreach who in array new.participant_ids loop
    insert into public.travel_plan_members (plan_id, user_id) values (new.id, who::uuid);
    perform private.tell_plan_member(new.id, who::uuid);
  end loop;
  update public.travel_plans set participant_ids = '{}', itinerary = '[]' where id = new.id;
  return null;
end;
$$;
create trigger split_new_plan after insert on public.travel_plans
  for each row when (new.participant_ids <> '{}' or new.itinerary <> '[]')
  execute function private.split_new_plan();

create function private.log_plan_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  changed text[] := array(
    select n.key from jsonb_each(to_jsonb(new)) n
    where n.key in ('title', 'start_date', 'end_date', 'destinations', 'notes', 'visibility')
      and n.value is distinct from to_jsonb(old) -> n.key
    order by 1);
begin
  if changed <> '{}' then
    perform private.plan_change(new.id, 'plan_changed', new.title, changed);
  end if;
  return null;
end;
$$;
create trigger log_plan_change after update on public.travel_plans
  for each row execute function private.log_plan_change();

-- Locks the plan and says what the caller may do: owner, editor, viewer, null.
create function private.lock_plan(p_plan uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  select p.owner_id into owner from public.travel_plans p where p.id = p_plan for update;
  if owner = auth.uid() then
    return 'owner';
  end if;
  return (select m.role from public.travel_plan_members m
          where m.plan_id = p_plan and m.user_id = auth.uid());
end;
$$;

-- p_version is the one the member was looking at, null for a new stop. The id
-- of a new one comes from the page, so that sending it twice adds it once.
create function public.save_plan_stop(
  p_plan uuid, p_id uuid, p_version integer, p_title text,
  p_day date default null, p_place text default null, p_note text default null,
  p_link text default null, p_cost numeric default null, p_currency text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  old public.travel_plan_stops;
  new public.travel_plan_stops;
  spot integer;
begin
  if coalesce(private.lock_plan(p_plan), 'viewer') = 'viewer' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform public.count_write(auth.uid()::text, 'plan_stops', 200, 600);
  select * into old from public.travel_plan_stops s where s.id = p_id;
  if (p_version is null and old.id is not null)
     or (p_version is not null and (old.plan_id, old.version) is distinct from (p_plan, p_version)) then
    raise exception 'Somebody changed this meanwhile' using errcode = 'PT409';
  end if;
  if p_version is null and
     (select count(*) from public.travel_plan_stops s where s.plan_id = p_plan) >= 200 then
    raise exception 'Too many stops' using errcode = '54000';
  end if;
  new := row(p_id, p_plan, coalesce(old.position, 0), p_day, btrim(p_title),
    nullif(btrim(p_place), ''), nullif(btrim(p_note), ''), nullif(btrim(p_link), ''),
    p_cost, case when p_cost is not null then p_currency end,
    coalesce(old.version, 0) + 1, now())::public.travel_plan_stops;

  if old.id is null or (p_day is not null and p_day is distinct from old.day) then
    -- After the last stop of that day or an earlier one, or at the end.
    select coalesce(
      max(s.position) filter (where s.day <= p_day),
      min(s.position) filter (where s.day > p_day) - 1,
      max(s.position), 0) + 1
    into spot from public.travel_plan_stops s where s.plan_id = p_plan and s.id <> p_id;
    update public.travel_plan_stops s set "position" = s.position + 1
    where s.plan_id = p_plan and s.position >= spot and s.id <> p_id;
    new.position := spot;
  end if;

  if old.id is null then
    insert into public.travel_plan_stops select (new).*;
    perform private.plan_change(p_plan, 'stop_added', new.title);
  else
    update public.travel_plan_stops s
    set "position" = new.position, day = new.day, title = new.title, place = new.place,
        note = new.note, link = new.link, cost = new.cost, currency = new.currency,
        version = new.version, updated_at = new.updated_at
    where s.id = p_id;
    perform private.plan_change(p_plan, 'stop_changed', new.title, array(
      select n.key from jsonb_each(to_jsonb(new)) n
      where n.key in ('day', 'title', 'place', 'note', 'link', 'cost')
        and n.value is distinct from to_jsonb(old) -> n.key
      order by 1));
  end if;
end;
$$;

create function public.delete_plan_stop(p_id uuid, p_version integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  plan uuid := (select s.plan_id from public.travel_plan_stops s where s.id = p_id);
  gone text;
begin
  if coalesce(private.lock_plan(plan), 'viewer') = 'viewer' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  delete from public.travel_plan_stops s where s.id = p_id and s.version = p_version
  returning s.title into gone;
  if gone is null then
    raise exception 'Somebody changed this meanwhile' using errcode = 'PT409';
  end if;
  perform private.plan_change(plan, 'stop_removed', gone);
end;
$$;

create function public.move_plan_stop(p_id uuid, p_up boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  plan uuid := (select s.plan_id from public.travel_plan_stops s where s.id = p_id);
  this public.travel_plan_stops;
begin
  if coalesce(private.lock_plan(plan), 'viewer') = 'viewer' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform public.count_write(auth.uid()::text, 'plan_stops', 200, 600);
  select * into this from public.travel_plan_stops s where s.id = p_id;
  update public.travel_plan_stops s set "position" = n.nr
  from (
    -- One place up or down is a place and a half in the old order.
    select x.id, row_number() over (order by x.nr + case
      when x.id <> p_id then 0 when p_up then -1.5 else 1.5 end) as nr
    from (select y.id, row_number() over (order by y.position, y.id) as nr
          from public.travel_plan_stops y where y.plan_id = plan) x
  ) n
  where n.id = s.id;
  if this.position is distinct from
     (select s.position from public.travel_plan_stops s where s.id = p_id) then
    perform private.plan_change(plan, 'stop_moved', this.title);
  end if;
end;
$$;

-- A role adds or changes somebody, null takes them off.
create function public.set_plan_member(p_plan uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  before text;
  who text := (select coalesce(u.display_name, u.name) from public.users u
               where u.id = p_user and u.deleted_at is null);
begin
  if private.lock_plan(p_plan) is distinct from 'owner' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select m.role into before from public.travel_plan_members m
  where m.plan_id = p_plan and m.user_id = p_user;
  if p_role is null then
    if before is not null then
      delete from public.travel_plan_members m where m.plan_id = p_plan and m.user_id = p_user;
      perform private.plan_change(p_plan, 'member_removed', who);
    end if;
    return;
  end if;
  if before is null then
    if who is null or p_user = auth.uid() or public.members_blocked(p_user, auth.uid()) then
      raise exception 'Not found' using errcode = 'P0002';
    end if;
    if (select count(*) from public.travel_plan_members m where m.plan_id = p_plan) >= 50 then
      raise exception 'Too many members' using errcode = '54000';
    end if;
    perform public.count_write(auth.uid()::text, 'plan_members', 30, 60);
    insert into public.travel_plan_members (plan_id, user_id, role) values (p_plan, p_user, p_role);
    perform private.plan_change(p_plan, 'member_added', who, array[p_role]);
    perform private.tell_plan_member(p_plan, p_user);
  elsif before <> p_role then
    update public.travel_plan_members m set role = p_role
    where m.plan_id = p_plan and m.user_id = p_user;
    perform private.plan_change(p_plan, 'member_role', who, array[p_role]);
  end if;
end;
$$;

create or replace function public.leave_travel_plan(p_plan_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.travel_plan_members m
  where m.plan_id = p_plan_id and m.user_id = auth.uid();
  if found then
    perform private.plan_change(p_plan_id, 'member_left',
      (select coalesce(u.display_name, u.name) from public.users u where u.id = auth.uid()));
  end if;
end;
$$;

-- The secret is given out once and cannot be read again.
create function public.create_plan_link(
  p_plan uuid, p_kind text, p_days integer, p_role text default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  secret text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if private.lock_plan(p_plan) is distinct from 'owner' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if p_days is null or p_days not between 1 and 180 then
    raise exception 'Between a day and 180 days' using errcode = '23514';
  end if;
  delete from public.travel_plan_links l where l.plan_id = p_plan and l.expires_at < now();
  if (select count(*) from public.travel_plan_links l where l.plan_id = p_plan) >= 10 then
    raise exception 'Too many links' using errcode = '54000';
  end if;
  perform public.count_write(auth.uid()::text, 'plan_links', 20, 40);
  insert into public.travel_plan_links (plan_id, kind, role, token_hash, expires_at)
  values (p_plan, p_kind, p_role, encode(sha256(convert_to(secret, 'UTF8')), 'hex'),
          now() + make_interval(days => p_days));
  return secret;
end;
$$;

create function public.revoke_plan_link(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.travel_plan_links l
  using public.travel_plans p
  where l.id = p_id and p.id = l.plan_id and p.owner_id = auth.uid();
$$;

create function private.link_of(p_secret text, p_kind text) returns public.travel_plan_links
language sql stable security definer set search_path = '' as $$
  select l from public.travel_plan_links l
  where l.token_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex')
    and l.kind = p_kind and l.expires_at > now();
$$;

-- What somebody invited reads before they decide.
create function public.plan_invite(p_secret text)
returns table (plan_id uuid, title text, invited_by text, role text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, coalesce(u.display_name, u.name), l.role
  from private.link_of(p_secret, 'invite') l
  join public.travel_plans p on p.id = l.plan_id
  join public.users u on u.id = p.owner_id
  where auth.uid() is not null and not public.members_blocked(u.id, auth.uid());
$$;

create function public.accept_plan_invite(p_secret text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  link public.travel_plan_links := private.link_of(p_secret, 'invite');
  mine text;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  mine := private.lock_plan(link.plan_id);
  -- Asked again under the lock: it may have been revoked just now.
  link := private.link_of(p_secret, 'invite');
  if link.id is null or exists (
    select 1 from public.travel_plans p
    where p.id = link.plan_id and public.members_blocked(p.owner_id, me)) then
    raise exception 'Not valid any more' using errcode = 'P0002';
  end if;
  if mine is null then
    if (select count(*) from public.travel_plan_members m where m.plan_id = link.plan_id) >= 50 then
      raise exception 'Too many members' using errcode = '54000';
    end if;
    insert into public.travel_plan_members (plan_id, user_id, role) values (link.plan_id, me, link.role);
    perform private.plan_change(link.plan_id, 'member_joined',
      (select coalesce(u.display_name, u.name) from public.users u where u.id = me), array[link.role]);
  end if;
  return link.plan_id;
end;
$$;

-- For somebody the owner trusts, without an account. No members, costs, links
-- of the stops or emergency contact.
create function public.shared_trip(p_secret text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'title', p.title, 'by', coalesce(u.display_name, u.name),
    'start_date', p.start_date, 'end_date', p.end_date,
    'destinations', p.destinations, 'notes', p.notes,
    'expires_at', l.expires_at,
    'changed_at', greatest(p.updated_at, (select max(s.updated_at)
      from public.travel_plan_stops s where s.plan_id = p.id)),
    'stops', coalesce((select jsonb_agg(jsonb_build_object(
        'day', s.day, 'title', s.title, 'place', s.place, 'note', s.note)
        order by s.position, s.id)
      from public.travel_plan_stops s where s.plan_id = p.id), '[]'::jsonb))
  from private.link_of(p_secret, 'share') l
  join public.travel_plans p on p.id = l.plan_id
  join public.users u on u.id = p.owner_id and u.deleted_at is null;
$$;

CREATE OR REPLACE FUNCTION private.deals_with(p_member uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select (select auth.uid()) is not null and (
    exists (select 1 from public.conversations c
            join public.messages m on m.conversation_id = c.id and m.sender_id = p_member
            where c.participant_ids @> array[(select auth.uid())::text, p_member::text])
    or exists (select 1 from public.listing_offers o
               where (o.buyer_id = (select auth.uid()) and o.seller_id = p_member)
                  or (o.seller_id = (select auth.uid()) and o.buyer_id = p_member))
    or exists (select 1 from public.listing_transfers t
               where (t.buyer_id = (select auth.uid()) and t.seller_id = p_member)
                  or (t.seller_id = (select auth.uid()) and t.buyer_id = p_member))
    or exists (select 1 from public.ride_requests q
               join public.rides r on r.id = q.ride_id
               where (r.driver_id = (select auth.uid()) and q.member_id = p_member)
                  or (q.member_id = (select auth.uid()) and r.driver_id = p_member))
    or exists (select 1 from public.applications a
               join public.jobs j on j.id = a.job_id
               where (j.author_id = (select auth.uid()) and a.applicant_id = p_member)
                  or (a.applicant_id = (select auth.uid()) and j.author_id = p_member))
    or exists (select 1 from public.travel_plan_members m
               join public.travel_plans p on p.id = m.plan_id
               where p.owner_id = p_member and m.user_id = (select auth.uid()))
    or exists (select 1 from public.rentals r
               where (r.owner_id = (select auth.uid()) and r.borrower_id = p_member)
                  or (r.borrower_id = (select auth.uid()) and r.owner_id = p_member))
  );
$function$;

CREATE OR REPLACE FUNCTION private.export_more(me uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'profile_visibility', (select to_jsonb(v) from public.profile_visibility v
                           where v.user_id = me),
    -- Without the evidence, which belongs to somebody else.
    'reports', (select jsonb_agg(jsonb_build_object(
        'about', r.target_type, 'link', r.link, 'reason', r.reason,
        'details', r.details, 'created_at', r.created_at))
      from public.reports r where r.reporter_id = me),
    'employer_checks', (select jsonb_agg(to_jsonb(v) - 'name_key' - 'town_key')
      from public.employer_verifications v where v.member_id = me),
    'travel_plan_stops', (select jsonb_agg(to_jsonb(s)) from public.travel_plan_stops s
      join public.travel_plans p on p.id = s.plan_id where p.owner_id = me),
    'travel_plans_joined', (select jsonb_agg(jsonb_build_object(
        'plan_id', m.plan_id, 'role', m.role, 'joined_at', m.joined_at))
      from public.travel_plan_members m where m.user_id = me),
    'travel_plan_changes', (select jsonb_agg(jsonb_build_object(
        'plan_id', c.plan_id, 'action', c.action, 'subject', c.subject,
        'created_at', c.created_at))
      from public.travel_plan_changes c where c.actor_id = me),
    'travel_plan_links', (select jsonb_agg(to_jsonb(l) - 'token_hash')
      from public.travel_plan_links l
      join public.travel_plans p on p.id = l.plan_id where p.owner_id = me),
    'trip_contacts', (select jsonb_agg(to_jsonb(c)) from public.trip_contacts c
      join public.travel_plans p on p.id = c.plan_id where p.owner_id = me)
  );
$function$;

revoke all on function
  private.plan_change(uuid, text, text, text[]), private.as_day(text),
  private.take_itinerary(uuid, jsonb), private.tell_plan_member(uuid, uuid),
  private.split_new_plan(), private.log_plan_change(), private.lock_plan(uuid),
  private.link_of(text, text)
  from public, anon, authenticated;
revoke all on function
  public.save_plan_stop(uuid, uuid, integer, text, date, text, text, text, numeric, text),
  public.delete_plan_stop(uuid, integer), public.move_plan_stop(uuid, boolean),
  public.set_plan_member(uuid, uuid, text), public.create_plan_link(uuid, text, integer, text),
  public.revoke_plan_link(uuid), public.plan_invite(text), public.accept_plan_invite(text),
  public.shared_trip(text)
  from public, anon;
grant execute on function
  public.save_plan_stop(uuid, uuid, integer, text, date, text, text, text, numeric, text),
  public.delete_plan_stop(uuid, integer), public.move_plan_stop(uuid, boolean),
  public.set_plan_member(uuid, uuid, text), public.create_plan_link(uuid, text, integer, text),
  public.revoke_plan_link(uuid), public.plan_invite(text), public.accept_plan_invite(text),
  public.shared_trip(text)
  to authenticated;
grant execute on function public.shared_trip(text) to anon;
