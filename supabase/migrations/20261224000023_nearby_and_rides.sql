-- =====================================================================
-- Who is nearby, and shared rides
-- =====================================================================

-- The date that has not ended yet anywhere on earth. Dates of stays and rides
-- are local to the place, so nothing counts as past before it is past there.
create or replace function public.earliest_today()
returns date
language sql
stable
set search_path = public
as $$
  select ((now() at time zone 'UTC') - interval '12 hours')::date;
$$;
revoke all on function public.earliest_today() from public, anon;
grant execute on function public.earliest_today() to authenticated, service_role;

-- "  Taupō " and "taupo" are the same town. Kept in step with townKey() in
-- src/utils/town-key.ts.
create or replace function public.town_key(p_town text)
returns text
language sql
immutable
set search_path = public
as $$
  select translate(
    regexp_replace(
      regexp_replace(
        lower(normalize(btrim(p_town), NFD)), '[\u0300-\u036f]', '', 'g'),
      '\s+', ' ', 'g'),
    'łøđ', 'lod');
$$;
revoke all on function public.town_key(text) from public, anon;
grant execute on function public.town_key(text) to authenticated, service_role;

-- =====================================================================
-- Stays
-- =====================================================================
create table if not exists public.member_stays (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.users(id) on delete cascade,
  town text not null check (char_length(btrim(town)) between 2 and 80),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  from_date date not null,
  to_date date not null,
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  check (to_date >= from_date),
  check (to_date <= (from_date + interval '12 months')::date)
);
create index if not exists member_stays_member
  on public.member_stays (member_id, to_date);
create index if not exists member_stays_place
  on public.member_stays (country_code, public.town_key(town), to_date);
alter table public.member_stays enable row level security;
revoke all on public.member_stays from public, anon, authenticated;
grant select, delete on public.member_stays to authenticated;
grant insert (member_id, town, country_code, from_date, to_date, note)
  on public.member_stays to authenticated;
grant update (town, country_code, from_date, to_date, note)
  on public.member_stays to authenticated;
grant all on public.member_stays to service_role;

-- Members read only their own rows. Others come through people_nearby().
drop policy if exists member_stays_select on public.member_stays;
create policy member_stays_select on public.member_stays
  for select to authenticated using (member_id = auth.uid());
drop policy if exists member_stays_insert on public.member_stays;
create policy member_stays_insert on public.member_stays
  for insert to authenticated with check (member_id = auth.uid());
drop policy if exists member_stays_update on public.member_stays;
create policy member_stays_update on public.member_stays
  for update to authenticated
  using (member_id = auth.uid()) with check (member_id = auth.uid());
drop policy if exists member_stays_delete on public.member_stays;
create policy member_stays_delete on public.member_stays
  for delete to authenticated using (member_id = auth.uid());

-- How often somebody said where they are. A stay of one's own is the key to
-- the others in that town, so it must not be moved from town to town at will.
-- Deleting a stay does not give the attempt back.
create table if not exists public.member_stay_log (
  member_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists member_stay_log_member
  on public.member_stay_log (member_id, created_at);
alter table public.member_stay_log enable row level security;
revoke all on public.member_stay_log from public, anon, authenticated;
grant all on public.member_stay_log to service_role;

create or replace function public.guard_member_stays()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare moved boolean;
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  -- Checked here too, so that the limits below never speak about somebody else.
  if new.member_id is distinct from auth.uid() then
    raise exception 'Not your stay' using errcode = '42501';
  end if;
  new.town := btrim(new.town);
  new.note := nullif(btrim(new.note), '');
  if new.to_date < public.earliest_today() then
    raise exception 'stay_past' using errcode = '23514';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('stay:' || new.member_id, 0));
  if (select count(*) from public.member_stays s
      where s.member_id = new.member_id and s.id <> new.id
        and s.to_date >= public.earliest_today()) >= 5 then
    raise exception 'stay_limit' using errcode = '23514';
  end if;
  if tg_op = 'INSERT' then
    moved := true;
  else
    moved := (public.town_key(new.town), new.country_code, new.from_date, new.to_date)
      is distinct from
      (public.town_key(old.town), old.country_code, old.from_date, old.to_date);
  end if;
  if moved then
    delete from public.member_stay_log l
    where l.member_id = new.member_id and l.created_at < now() - interval '1 day';
    if (select count(*) from public.member_stay_log l
        where l.member_id = new.member_id) >= 20 then
      raise exception 'stay_rate' using errcode = '23514';
    end if;
    insert into public.member_stay_log (member_id) values (new.member_id);
  end if;
  return new;
end;
$$;
revoke all on function public.guard_member_stays() from public, anon, authenticated;
drop trigger if exists guard_member_stays on public.member_stays;
create trigger guard_member_stays
  before insert or update on public.member_stays
  for each row execute function public.guard_member_stays();
drop trigger if exists server_sets_created_at on public.member_stays;
create trigger server_sets_created_at
  before insert or update on public.member_stays
  for each row execute function public.server_sets_created_at();

-- The people whose stay in a town overlaps both the dates asked for and a
-- current stay of the caller in that town. Without such a stay: nothing.
create or replace function public.people_nearby(
  p_town text, p_country text, p_from date, p_to date
)
returns table (
  stay_id uuid, member_id uuid, name text, picture text,
  from_date date, to_date date, note text
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, u.id,
    coalesce(nullif(u.display_name, ''), split_part(u.name, '@', 1)),
    u.profile_picture, s.from_date, s.to_date, s.note
  from public.member_stays s
  join public.users u on u.id = s.member_id
  where s.country_code = p_country
    and public.town_key(s.town) = public.town_key(p_town)
    and s.member_id <> auth.uid()
    and s.to_date >= public.earliest_today()
    and s.from_date <= p_to and s.to_date >= p_from
    and exists (
      select 1 from public.member_stays mine
      where mine.member_id = auth.uid()
        and mine.country_code = s.country_code
        and public.town_key(mine.town) = public.town_key(s.town)
        and mine.to_date >= public.earliest_today()
        and mine.from_date <= least(s.to_date, p_to)
        and mine.to_date >= greatest(s.from_date, p_from)
    )
    and u.is_visible_in_community is true
    and u.deleted_at is null
    and not public.members_blocked(u.id, auth.uid())
    -- Who hides from the others does not get to watch them.
    and exists (select 1 from public.users me
                where me.id = auth.uid() and me.is_visible_in_community is true
                  and me.deleted_at is null)
  order by s.from_date, s.id
  limit 50;
$$;
revoke all on function public.people_nearby(text, text, date, date) from public, anon;
grant execute on function public.people_nearby(text, text, date, date) to authenticated;

-- =====================================================================
-- Rides
-- =====================================================================

-- A share of the fuel, not a fare. The amounts differ so much between
-- currencies that one number cannot serve all. Kept in step with
-- contributionCap() in src/services/rides/contribution.ts.
create or replace function public.ride_contribution_cap(p_currency text)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case
    when p_currency in ('USD', 'EUR', 'GBP', 'CHF', 'AUD', 'NZD', 'CAD', 'SGD')
      then 500
    when p_currency in ('CZK', 'DKK', 'NOK', 'SEK', 'PLN', 'HKD', 'CNY', 'ZAR',
                        'BRL', 'MXN', 'TRY', 'THB', 'ILS', 'MYR', 'AED', 'SAR')
      then 5000
    when p_currency in ('VND', 'IDR', 'IRR', 'LAK', 'KHR', 'UZS', 'PYG', 'GNF',
                        'LBP', 'SLL', 'MMK', 'COP')
      then 5000000
    else 100000
  end::numeric;
$$;
revoke all on function public.ride_contribution_cap(text) from public, anon;
grant execute on function public.ride_contribution_cap(text) to authenticated, service_role;

create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.users(id) on delete cascade,
  from_town text not null check (char_length(btrim(from_town)) between 2 and 80),
  to_town text not null check (char_length(btrim(to_town)) between 2 and 80),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  departure_date date not null,
  departure_time time not null,
  seats smallint not null check (seats between 1 and 8),
  -- Kept by the database from the accepted requests.
  seats_taken smallint not null default 0,
  contribution numeric(10, 2),
  currency text check (currency ~ '^[A-Z]{3}$'),
  note text check (char_length(note) <= 500),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  from_key text generated always as (public.town_key(from_town)) stored,
  to_key text generated always as (public.town_key(to_town)) stored,
  constraint rides_seats_taken_check check (seats_taken between 0 and seats),
  constraint rides_contribution_check check (
    contribution is null or contribution = 0
    or (contribution > 0 and currency is not null
        and contribution <= public.ride_contribution_cap(currency))
  )
);
create index if not exists rides_upcoming
  on public.rides (departure_date, departure_time) where cancelled_at is null;
create index if not exists rides_driver on public.rides (driver_id, departure_date);

create table if not exists public.ride_requests (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.rides(id) on delete cascade,
  member_id uuid not null references public.users(id) on delete cascade,
  seats smallint not null check (seats between 1 and 8),
  message text check (char_length(message) <= 500),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (ride_id, member_id)
);
create index if not exists ride_requests_member
  on public.ride_requests (member_id, created_at);

-- Definer functions, so that the policies of the two tables do not ask each
-- other for ever.
create or replace function public.ride_visible(p_ride uuid, p_driver uuid, p_date date)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_driver = auth.uid()
    or exists (
      select 1 from public.ride_requests q
      where q.ride_id = p_ride and q.member_id = auth.uid() and q.status = 'accepted'
    )
    or (
      p_date >= public.earliest_today()
      and not public.members_blocked(p_driver, auth.uid())
      and exists (select 1 from public.users u
                  where u.id = p_driver and u.deleted_at is null)
    );
$$;
revoke all on function public.ride_visible(uuid, uuid, date) from public, anon;
grant execute on function public.ride_visible(uuid, uuid, date) to authenticated;

create or replace function public.drives_ride(p_ride uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.rides r where r.id = p_ride and r.driver_id = auth.uid()
  );
$$;
revoke all on function public.drives_ride(uuid) from public, anon;
grant execute on function public.drives_ride(uuid) to authenticated;

alter table public.rides enable row level security;
revoke all on public.rides from public, anon, authenticated;
grant select on public.rides to authenticated;
grant insert (driver_id, from_town, to_town, country_code, departure_date,
  departure_time, seats, contribution, currency, note)
  on public.rides to authenticated;
grant update (from_town, to_town, country_code, departure_date, departure_time,
  seats, contribution, currency, note, cancelled_at)
  on public.rides to authenticated;
grant all on public.rides to service_role;

drop policy if exists rides_select on public.rides;
create policy rides_select on public.rides
  for select to authenticated
  using (driver_id = auth.uid()
         or public.ride_visible(id, driver_id, departure_date));
drop policy if exists rides_insert on public.rides;
create policy rides_insert on public.rides
  for insert to authenticated with check (driver_id = auth.uid());
drop policy if exists rides_update on public.rides;
create policy rides_update on public.rides
  for update to authenticated
  using (driver_id = auth.uid()) with check (driver_id = auth.uid());

alter table public.ride_requests enable row level security;
revoke all on public.ride_requests from public, anon, authenticated;
grant select on public.ride_requests to authenticated;
grant insert (ride_id, member_id, seats, message)
  on public.ride_requests to authenticated;
grant all on public.ride_requests to service_role;

drop policy if exists ride_requests_select on public.ride_requests;
create policy ride_requests_select on public.ride_requests
  for select to authenticated
  using (member_id = auth.uid() or public.drives_ride(ride_id));
drop policy if exists ride_requests_insert on public.ride_requests;
create policy ride_requests_insert on public.ride_requests
  for insert to authenticated with check (member_id = auth.uid());

create or replace function public.guard_rides()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Depth 2 is the count of taken seats, kept by a trigger of the requests.
  if not public.is_end_user_request() or pg_trigger_depth() > 1 then
    return new;
  end if;
  if new.driver_id is distinct from auth.uid() then
    raise exception 'Not your ride' using errcode = '42501';
  end if;
  new.from_town := btrim(new.from_town);
  new.to_town := btrim(new.to_town);
  new.note := nullif(btrim(new.note), '');

  if tg_op = 'UPDATE' then
    if old.cancelled_at is not null
       or old.departure_date < public.earliest_today() then
      raise exception 'ride_closed' using errcode = '23514';
    end if;
    if new.cancelled_at is not null then
      new.cancelled_at := now();
    end if;
    if exists (select 1 from public.ride_requests q
               where q.ride_id = old.id and q.status in ('pending', 'accepted'))
       and ((new.from_town, new.to_town, new.country_code, new.departure_date,
             new.departure_time, new.contribution, new.currency)
            is distinct from
            (old.from_town, old.to_town, old.country_code, old.departure_date,
             old.departure_time, old.contribution, old.currency)
            or new.seats < old.seats) then
      raise exception 'ride_locked' using errcode = '23514';
    end if;
  end if;

  if (tg_op = 'INSERT' or new.departure_date is distinct from old.departure_date)
     and (new.departure_date < public.earliest_today()
          or new.departure_date > public.earliest_today() + 366) then
    raise exception 'ride_date' using errcode = '23514';
  end if;

  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended('ride:' || new.driver_id, 0));
    if (select count(*) from public.rides r
        where r.driver_id = new.driver_id and r.cancelled_at is null
          and r.departure_date >= public.earliest_today()) >= 10 then
      raise exception 'ride_limit' using errcode = '23514';
    end if;
    -- Cancelling and offering again must not go on for ever.
    if (select count(*) from public.rides r
        where r.driver_id = new.driver_id
          and r.created_at > now() - interval '1 day') >= 20 then
      raise exception 'ride_rate' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_rides() from public, anon, authenticated;
drop trigger if exists guard_rides on public.rides;
create trigger guard_rides
  before insert or update on public.rides
  for each row execute function public.guard_rides();
drop trigger if exists server_sets_created_at on public.rides;
create trigger server_sets_created_at
  before insert or update on public.rides
  for each row execute function public.server_sets_created_at();

create or replace function public.ride_params(p_from text, p_to text)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_build_object('title', p_from || ' → ' || p_to);
$$;
revoke all on function public.ride_params(text, text) from public, anon, authenticated;

-- Tells the passengers when a ride is cancelled, also when it disappears
-- because its driver deletes the account.
create or replace function public.notify_ride_cancelled()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ride public.rides := old;
  passenger uuid;
  target text := case when tg_op = 'DELETE' then '/rides' else '/rides/' || old.id end;
begin
  if ride.departure_date >= public.earliest_today()
     and (tg_op = 'UPDATE' or ride.cancelled_at is null) then
    for passenger in
      select q.member_id from public.ride_requests q
      where q.ride_id = ride.id and q.status in ('pending', 'accepted')
    loop
      perform public.notify_member(passenger, 'ride:' || ride.id, 'ride_cancelled',
        public.ride_params(ride.from_town, ride.to_town), target);
    end loop;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function public.notify_ride_cancelled() from public, anon, authenticated;
drop trigger if exists notify_ride_cancelled on public.rides;
create trigger notify_ride_cancelled
  after update of cancelled_at on public.rides
  for each row when (old.cancelled_at is null and new.cancelled_at is not null)
  execute function public.notify_ride_cancelled();
drop trigger if exists notify_ride_deleted on public.rides;
create trigger notify_ride_deleted
  before delete on public.rides
  for each row execute function public.notify_ride_cancelled();

create or replace function public.guard_ride_requests()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare ride public.rides;
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  -- First of all: the answers below must not tell anything about other members.
  if new.member_id is distinct from auth.uid() then
    raise exception 'Not your request' using errcode = '42501';
  end if;
  new.status := 'pending';
  new.message := nullif(btrim(new.message), '');

  select * into ride from public.rides r where r.id = new.ride_id for update;
  -- A block is answered like a closed ride: the other side is never told.
  if ride.id is null or ride.cancelled_at is not null
     or ride.departure_date < public.earliest_today()
     or public.members_blocked(ride.driver_id, new.member_id) then
    raise exception 'ride_closed' using errcode = '23514';
  end if;
  if ride.driver_id = new.member_id then
    raise exception 'ride_own' using errcode = '23514';
  end if;
  if ride.seats_taken + new.seats > ride.seats then
    raise exception 'ride_full' using errcode = '23514';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ride_request:' || new.member_id, 0));
  if (select count(*) from public.ride_requests q
      where q.member_id = new.member_id
        and q.created_at > now() - interval '1 day') >= 20 then
    raise exception 'request_limit' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_ride_requests() from public, anon, authenticated;
drop trigger if exists guard_ride_requests on public.ride_requests;
create trigger guard_ride_requests
  before insert on public.ride_requests
  for each row execute function public.guard_ride_requests();
drop trigger if exists server_sets_created_at on public.ride_requests;
create trigger server_sets_created_at
  before insert or update on public.ride_requests
  for each row execute function public.server_sets_created_at();

create or replace function public.notify_ride_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare ride public.rides;
begin
  select * into ride from public.rides r where r.id = new.ride_id;
  perform public.notify_member(ride.driver_id,
    'ride_request:' || new.ride_id || ':' || new.member_id, 'ride_request',
    public.ride_params(ride.from_town, ride.to_town), '/rides/' || ride.id);
  return null;
end;
$$;
revoke all on function public.notify_ride_request() from public, anon, authenticated;
drop trigger if exists notify_ride_request on public.ride_requests;
create trigger notify_ride_request
  after insert on public.ride_requests
  for each row execute function public.notify_ride_request();

-- Also frees the seats of a passenger who deletes the account.
create or replace function public.count_ride_seats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare target uuid := case when tg_op = 'DELETE' then old.ride_id else new.ride_id end;
begin
  update public.rides r
  set seats_taken = (select coalesce(sum(q.seats), 0) from public.ride_requests q
                     where q.ride_id = target and q.status = 'accepted')
  where r.id = target;
  return null;
end;
$$;
revoke all on function public.count_ride_seats() from public, anon, authenticated;
drop trigger if exists count_ride_seats on public.ride_requests;
create trigger count_ride_seats
  after insert or update of status or delete on public.ride_requests
  for each row execute function public.count_ride_seats();

create or replace function public.answer_ride_request(p_request_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ride public.rides;
  request public.ride_requests;
begin
  if p_accept is null then
    raise exception 'Accept or decline' using errcode = '22023';
  end if;
  -- The ride is locked first, so two answers cannot both take the last seat.
  select r.* into ride from public.rides r
  join public.ride_requests q on q.ride_id = r.id
  where q.id = p_request_id and r.driver_id = auth.uid()
  for update of r;
  if ride.id is null then
    raise exception 'Request not found' using errcode = '42501';
  end if;
  if ride.cancelled_at is not null or ride.departure_date < public.earliest_today() then
    raise exception 'ride_closed' using errcode = '23514';
  end if;
  select * into request from public.ride_requests q
  where q.id = p_request_id for update;
  if request.status is distinct from 'pending' then
    raise exception 'request_answered' using errcode = '23514';
  end if;
  if p_accept then
    if public.members_blocked(ride.driver_id, request.member_id) then
      raise exception 'ride_closed' using errcode = '23514';
    end if;
    if ride.seats_taken + request.seats > ride.seats then
      raise exception 'ride_full' using errcode = '23514';
    end if;
  end if;
  update public.ride_requests
  set status = case when p_accept then 'accepted' else 'declined' end
  where id = request.id;
  perform public.notify_member(request.member_id, 'ride:' || ride.id,
    case when p_accept then 'ride_accepted' else 'ride_declined' end,
    public.ride_params(ride.from_town, ride.to_town), '/rides/' || ride.id);
end;
$$;
revoke all on function public.answer_ride_request(uuid, boolean) from public, anon;
grant execute on function public.answer_ride_request(uuid, boolean) to authenticated;

create or replace function public.withdraw_ride_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ride public.rides;
  had_seat boolean;
begin
  select r.* into ride from public.rides r
  join public.ride_requests q on q.ride_id = r.id
  where q.id = p_request_id and q.member_id = auth.uid()
  for update of r;
  if ride.id is null then
    raise exception 'Request not found' using errcode = '42501';
  end if;
  if ride.departure_date < public.earliest_today() then
    raise exception 'ride_closed' using errcode = '23514';
  end if;
  select q.status = 'accepted' into had_seat
  from public.ride_requests q where q.id = p_request_id;
  update public.ride_requests set status = 'withdrawn'
  where id = p_request_id and status in ('pending', 'accepted');
  if not found then
    raise exception 'request_answered' using errcode = '23514';
  end if;
  -- Or the driver waits for somebody who is not coming.
  if had_seat and ride.cancelled_at is null then
    perform public.notify_member(ride.driver_id,
      'ride_request:' || ride.id || ':' || auth.uid(), 'ride_withdrawn',
      public.ride_params(ride.from_town, ride.to_town), '/rides/' || ride.id);
  end if;
end;
$$;
revoke all on function public.withdraw_ride_request(uuid) from public, anon;
grant execute on function public.withdraw_ride_request(uuid) to authenticated;

-- Names and pictures for the rides on screen: the driver of a ride the caller
-- can see, and for the driver those who asked. Also of members who hide their
-- profile, since they chose to travel together.
create or replace function public.ride_people(p_ride_ids uuid[])
returns table (ride_id uuid, member_id uuid, name text, picture text)
language sql
stable
security definer
set search_path = public
as $$
  with asked as (
    select r.* from public.rides r
    where r.id = any (p_ride_ids[1:100])
  )
  select p.ride_id, u.id,
    coalesce(nullif(u.display_name, ''), split_part(u.name, '@', 1)),
    u.profile_picture
  from (
    select a.id as ride_id, a.driver_id as member_id from asked a
    where public.ride_visible(a.id, a.driver_id, a.departure_date)
    union
    select a.id, q.member_id from asked a
    join public.ride_requests q on q.ride_id = a.id
    where a.driver_id = auth.uid()
  ) p
  join public.users u on u.id = p.member_id and u.deleted_at is null;
$$;
revoke all on function public.ride_people(uuid[]) from public, anon;
grant execute on function public.ride_people(uuid[]) to authenticated;

alter table public.member_notifications
  drop constraint if exists member_notifications_kind_check;
alter table public.member_notifications
  add constraint member_notifications_kind_check check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared',
    'job_expiring', 'job_closed',
    'listing_match', 'ride_request', 'ride_accepted', 'ride_declined',
    'ride_cancelled', 'review_pending', 'ride_withdrawn'
  ));
