-- Members lend and rent their own things to each other.
--
-- The thing itself stays one row in "listings". Around it:
--   listing_rentals  the terms of lending, at most one row for a listing
--   rentals          requests and what became of them, with the agreed terms
--   rental_periods   days that are taken, by a rental or by the owner
--   rental_events    who did what and when; nobody can edit it
--
-- Days are plain dates at the place of the handover, first and last included.
-- As a half-open range that is [first_day, last_day + 1), so a loan for one day
-- also ends after it starts.
--
-- Members never write to these tables, except for days blocked for own use.
-- Every other change is a function below that asks auth.uid() who is calling,
-- locks the listing first and checks everything again.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------- tables

create table public.listing_rentals (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  active boolean not null default false,
  price_per_day numeric(10,2) not null default 0
    check (price_per_day >= 0 and price_per_day <= 100000),
  deposit numeric(10,2) not null default 0
    check (deposit >= 0 and deposit <= 1000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  min_days smallint not null default 1 check (min_days >= 1),
  max_days smallint not null default 30 check (max_days <= 90),
  available_from date,
  available_to date,
  conditions text check (char_length(conditions) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (min_days <= max_days),
  check (available_from <= available_to)
);

create table public.rentals (
  id uuid primary key default gen_random_uuid(),
  -- The history outlives the listing and the accounts.
  listing_id uuid references public.listings (id) on delete set null,
  owner_id uuid references public.users (id) on delete set null,
  borrower_id uuid references public.users (id) on delete set null,
  title text not null,
  first_day date not null,
  last_day date not null,
  -- Agreed when the request was made; later changes of the offer do not count.
  price_per_day numeric(10,2) not null check (price_per_day >= 0),
  deposit numeric(10,2) not null check (deposit >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  conditions text,
  total_price numeric(12,2) not null
    generated always as (price_per_day * (last_day - first_day + 1)) stored,
  status text not null default 'pending' check (status in
    ('pending', 'approved', 'rejected', 'cancelled', 'expired',
     'active', 'returned', 'completed')),
  status_since timestamptz not null default now(),
  message text check (char_length(message) <= 500),
  -- Where and when to meet. Written with the approval, erased at the end.
  handover_note text check (char_length(handover_note) <= 500),
  created_at timestamptz not null default now(),
  check (last_day >= first_day),
  check (owner_id <> borrower_id)
);
create index listing_rentals_active on public.listing_rentals (listing_id) where active;
create index rentals_owner on public.rentals (owner_id, created_at desc);
create index rentals_borrower on public.rentals (borrower_id, created_at desc);
create index rentals_listing on public.rentals (listing_id, status);
-- One open question about one thing, and a thing is with one person at a time.
create unique index rentals_one_request on public.rentals (listing_id, borrower_id)
  where status = 'pending';
create unique index rentals_one_out on public.rentals (listing_id)
  where status = 'active';

create table public.rental_periods (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  first_day date not null,
  last_day date not null,
  -- Null: the owner keeps the days for themselves.
  rental_id uuid unique references public.rentals (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (last_day >= first_day),
  -- The rule behind everything else: no day of a thing is taken twice, whatever
  -- happens at the same moment.
  constraint rental_periods_no_overlap exclude using gist (
    listing_id with =, daterange(first_day, last_day, '[]') with &&
  )
);

create table public.rental_events (
  id bigint generated always as identity primary key,
  -- No foreign keys: the record stays when the thing or the rental is gone.
  rental_id uuid,
  listing_id uuid,
  -- Null: the site itself, or an account that no longer exists.
  actor_id uuid references public.users (id) on delete set null,
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);
create index rental_events_rental on public.rental_events (rental_id, id);
create index rental_events_listing on public.rental_events (listing_id, id);
create index rental_events_actor on public.rental_events (actor_id);

-- ---------------------------------------------------------------- access

alter table public.listing_rentals enable row level security;
alter table public.rentals enable row level security;
alter table public.rental_periods enable row level security;
alter table public.rental_events enable row level security;

revoke all on public.listing_rentals, public.rentals, public.rental_periods,
  public.rental_events from public, anon, authenticated;
grant all on public.listing_rentals, public.rentals, public.rental_periods,
  public.rental_events to service_role;
grant select on public.listing_rentals to anon, authenticated;
grant select on public.rentals, public.rental_periods, public.rental_events
  to authenticated;
grant insert (listing_id, first_day, last_day), delete
  on public.rental_periods to authenticated;

-- Policies of "listings" may not read "listing_rentals" directly: its policies
-- read "listings" again and Postgres refuses the circle.
create function private.is_for_rent(p_listing uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listing_rentals r
    join public.listings l on l.id = r.listing_id
    where r.listing_id = p_listing and r.active
      and l.status::text in ('owned', 'for_sale')
      and l.category::text <> 'vehicle'
  );
$$;
revoke all on function private.is_for_rent(uuid) from public;
grant execute on function private.is_for_rent(uuid) to anon, authenticated, service_role;

-- What is offered for rent is as public as what is offered for sale.
-- The ids are read once per query, not once per row.
create function private.offered_for_rent() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select r.listing_id from public.listing_rentals r where r.active;
$$;
revoke all on function private.offered_for_rent() from public;
grant execute on function private.offered_for_rent() to anon, authenticated, service_role;
create policy listings_select_for_rent on public.listings
  for select using (
    status in ('owned', 'for_sale') and category <> 'vehicle'
    and id in (select private.offered_for_rent())
  );

create policy listing_rentals_select on public.listing_rentals
  for select using (
    private.is_for_rent(listing_id)
    or exists (select 1 from public.listings l
               where l.id = listing_id and l.owner_id = (select auth.uid()))
  );

create policy rentals_select on public.rentals
  for select to authenticated using (
    (select auth.uid()) in (owner_id, borrower_id)
  );

-- Everybody else gets the taken days, and nothing but the days, from
-- rental_busy_days().
create policy rental_periods_select on public.rental_periods
  for select to authenticated using (
    exists (select 1 from public.listings l
            where l.id = listing_id and l.owner_id = (select auth.uid()))
  );
create policy rental_periods_insert on public.rental_periods
  for insert to authenticated with check (
    rental_id is null
    and exists (select 1 from public.listings l
                where l.id = listing_id and l.owner_id = (select auth.uid()))
  );
create policy rental_periods_delete on public.rental_periods
  for delete to authenticated using (
    rental_id is null
    and exists (select 1 from public.listings l
                where l.id = listing_id and l.owner_id = (select auth.uid()))
  );

create policy rental_events_select on public.rental_events
  for select to authenticated using (
    exists (select 1 from public.rentals r
            where r.id = rental_id
              and (select auth.uid()) in (r.owner_id, r.borrower_id))
  );

-- ---------------------------------------------------------------- helpers

create function private.log_rental(
  p_rental uuid, p_listing uuid, p_action text, p_details jsonb default null
) returns void
language sql security definer set search_path = '' as $$
  insert into public.rental_events (rental_id, listing_id, actor_id, action, details)
  values (p_rental, p_listing,
    (select u.id from public.users u where u.id = auth.uid()), p_action, p_details);
$$;
revoke all on function private.log_rental(uuid, uuid, text, jsonb) from public;

create function private.tell_about_rental(p_user uuid, p_rental uuid, p_kind text, p_title text)
returns void
language sql security definer set search_path = '' as $$
  select public.notify_member(p_user, 'rental:' || p_rental, p_kind,
    jsonb_build_object('title', left(p_title, 120)), '/me/rentals/' || p_rental);
$$;
revoke all on function private.tell_about_rental(uuid, uuid, text, text) from public;

/** The latest date anywhere on earth; earliest_today() is the other end. */
create function private.latest_today() returns date
language sql stable set search_path = '' as $$
  select ((now() at time zone 'UTC') + interval '14 hours')::date;
$$;
revoke all on function private.latest_today() from public;

/** Back early: the remaining days can be had again. */
create function private.free_rest(p_rental uuid) returns void
language sql security definer set search_path = '' as $$
  update public.rental_periods p
  set last_day = greatest(p.first_day, private.latest_today())
  where p.rental_id = p_rental
    and p.last_day > greatest(p.first_day, private.latest_today());
$$;
revoke all on function private.free_rest(uuid) from public;

/** Moves a rental that ends without a handover and frees its days. */
create function private.drop_rental(
  p_rental uuid, p_status text, p_kind text, p_tell uuid[], p_reason text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  gone public.rentals;
  member uuid;
begin
  update public.rentals
  set status = p_status, status_since = now(), handover_note = null
  where id = p_rental and status in ('pending', 'approved')
  returning * into gone;
  if gone.id is null then
    return;
  end if;
  delete from public.rental_periods where rental_id = p_rental;
  perform private.log_rental(p_rental, gone.listing_id, p_status,
    case when p_reason is not null then jsonb_build_object('reason', p_reason) end);
  foreach member in array array_remove(p_tell, null) loop
    perform private.tell_about_rental(member, p_rental, p_kind, gone.title);
  end loop;
end;
$$;
revoke all on function private.drop_rental(uuid, text, text, uuid[], text) from public;

/** Says no to everybody still waiting, all of them or for some days only. */
create function private.decline_waiting(
  p_listing uuid, p_reason text, p_first date default null, p_last date default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare waiting record;
begin
  for waiting in
    select r.id, r.borrower_id from public.rentals r
    where r.listing_id = p_listing and r.status = 'pending'
      and (p_first is null or (r.first_day <= p_last and r.last_day >= p_first))
    order by r.id
  loop
    perform private.drop_rental(waiting.id, 'rejected', 'rental_declined',
      array[waiting.borrower_id], p_reason);
  end loop;
end;
$$;
revoke all on function private.decline_waiting(uuid, text, date, date) from public;

/** An account that exists, is not deleted and is not banned. */
create function private.member_can_deal(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.users u
    left join auth.users a on a.id = u.id
    where u.id = p_user and u.deleted_at is null
      and (a.banned_until is null or a.banned_until < now())
  );
$$;
revoke all on function private.member_can_deal(uuid) from public;

/**
 * Whether these days can be had right now, for exactly these terms. The caller
 * holds the lock on the listing. The terms come from the borrower's screen and
 * are only compared, never stored.
 */
create function private.check_rental(
  p_item public.listings, p_borrower uuid, p_first date, p_last date,
  p_price numeric, p_deposit numeric, p_currency text
) returns public.listing_rentals
language plpgsql stable security definer set search_path = '' as $$
declare offer public.listing_rentals;
begin
  select * into offer from public.listing_rentals r where r.listing_id = p_item.id;
  -- A block between two members looks like an offer that ended: nobody is told.
  if p_item.id is null or offer.active is not true
     or p_item.status::text not in ('owned', 'for_sale')
     or p_item.category::text = 'vehicle'
     or not private.member_can_deal(p_item.owner_id)
     or not private.member_can_deal(p_borrower)
     or public.members_blocked(p_item.owner_id, p_borrower) then
    raise exception 'rental_closed' using errcode = '23514';
  end if;
  if p_item.owner_id = p_borrower then
    raise exception 'rental_own' using errcode = '23514';
  end if;
  if p_first is null or p_last is null or p_last < p_first
     or not isfinite(p_first) or not isfinite(p_last)
     or p_first < public.earliest_today()
     or p_last > public.earliest_today() + 366
     or p_first < offer.available_from or p_last > offer.available_to then
    raise exception 'rental_dates' using errcode = '23514';
  end if;
  if p_last - p_first + 1 not between offer.min_days and offer.max_days then
    raise exception 'rental_length' using errcode = '23514';
  end if;
  if (p_price, p_deposit, p_currency)
     is distinct from (offer.price_per_day, offer.deposit, offer.currency) then
    raise exception 'rental_terms' using errcode = '23514';
  end if;
  if exists (select 1 from public.rental_periods p
             where p.listing_id = p_item.id
               and p.first_day <= p_last and p.last_day >= p_first) then
    raise exception 'rental_taken' using errcode = '23514';
  end if;
  return offer;
end;
$$;
revoke all on function private.check_rental(public.listings, uuid, date, date, numeric, numeric, text)
  from public;

-- ---------------------------------------------------------------- the owner's offer

create function public.set_rental_offer(
  p_listing uuid, p_active boolean, p_price_per_day numeric, p_deposit numeric,
  p_currency text, p_min_days integer, p_max_days integer,
  p_available_from date default null, p_available_to date default null,
  p_conditions text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  item public.listings;
  was_active boolean;
begin
  select * into item from public.listings l
  where l.id = p_listing and l.owner_id = auth.uid()
  for no key update;
  if item.id is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if p_active is null or p_price_per_day is null or p_deposit is null
     or p_price_per_day <> round(p_price_per_day, 2) or p_deposit <> round(p_deposit, 2)
     or p_min_days is null or p_max_days is null
     or p_min_days < 1 or p_max_days > 90 or p_min_days > p_max_days
     or not isfinite(p_available_from) or not isfinite(p_available_to)
     or p_available_from > p_available_to then
    raise exception 'rental_offer' using errcode = '23514';
  end if;
  if p_active and item.category::text = 'vehicle' then
    raise exception 'rental_vehicle' using errcode = '23514';
  end if;
  if p_active and item.status::text not in ('owned', 'for_sale') then
    raise exception 'rental_closed' using errcode = '23514';
  end if;
  perform public.count_write(auth.uid()::text, 'listing_rentals', 30, 100);

  select r.active into was_active from public.listing_rentals r where r.listing_id = p_listing;
  -- The place comes with a bought thing, but it is where the seller was. An
  -- offer makes it public, so it goes; the new owner can fill in their own.
  if p_active and was_active is not true then
    delete from public.listing_locations p
    where p.listing_id = p_listing and p.created_at < (
      select max(t.completed_at) from public.listing_transfers t
      where t.listing_id = p_listing and t.buyer_id = auth.uid() and t.status = 'completed');
  end if;
  insert into public.listing_rentals as r
    (listing_id, active, price_per_day, deposit, currency, min_days, max_days,
     available_from, available_to, conditions)
  values
    (p_listing, p_active, p_price_per_day, p_deposit, p_currency, p_min_days, p_max_days,
     p_available_from, p_available_to, nullif(btrim(p_conditions), ''))
  on conflict (listing_id) do update
  set active = excluded.active, price_per_day = excluded.price_per_day,
      deposit = excluded.deposit, currency = excluded.currency,
      min_days = excluded.min_days, max_days = excluded.max_days,
      available_from = excluded.available_from, available_to = excluded.available_to,
      conditions = excluded.conditions, updated_at = now();

  perform private.log_rental(null, p_listing,
    case when p_active and was_active is not true then 'offer_on'
         when not p_active and was_active then 'offer_off'
         else 'offer_changed' end,
    jsonb_build_object('price_per_day', p_price_per_day, 'deposit', p_deposit,
      'currency', p_currency));
  -- What is approved stays agreed; who only asked gets an answer.
  if not p_active then
    perform private.decline_waiting(p_listing, 'offer_off');
  end if;
end;
$$;

/** Days nobody can have any more. Not whose they are or why. */
create function public.rental_busy_days(p_listing uuid)
returns table (first_day date, last_day date)
language sql stable security definer set search_path = '' as $$
  select p.first_day, p.last_day from public.rental_periods p
  where p.listing_id = p_listing
    and p.last_day >= public.earliest_today()
    and (private.is_for_rent(p_listing)
         or exists (select 1 from public.listings l
                    where l.id = p_listing and l.owner_id = auth.uid()))
  order by p.first_day;
$$;

create function private.guard_rental_periods() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Rentals come from answer_rental(), which has the lock already.
  if new.rental_id is not null then
    return new;
  end if;
  perform 1 from public.listings l
  where l.id = new.listing_id
    and (l.owner_id = auth.uid() or not public.is_end_user_request())
  for no key update;
  if not found then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if new.last_day < public.earliest_today()
     or new.last_day > public.earliest_today() + 731 then
    raise exception 'rental_dates' using errcode = '23514';
  end if;
  if (select count(*) from public.rental_periods p
      where p.listing_id = new.listing_id and p.rental_id is null
        and p.last_day >= public.earliest_today()) >= 100 then
    raise exception 'rental_limit' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_rental_periods() from public;
create trigger guard_rental_periods before insert on public.rental_periods
  for each row execute function private.guard_rental_periods();
create trigger limit_writes after insert on public.rental_periods
  for each row when (new.rental_id is null)
  execute function public.limit_writes('60', '200');

-- ---------------------------------------------------------------- the borrower

create function public.request_rental(
  p_listing uuid, p_first_day date, p_last_day date,
  p_price_per_day numeric, p_deposit numeric, p_currency text,
  p_message text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  item public.listings;
  offer public.listing_rentals;
  made uuid;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into item from public.listings l where l.id = p_listing for no key update;
  offer := private.check_rental(item, me, p_first_day, p_last_day,
    p_price_per_day, p_deposit, p_currency);

  -- A second click, or a second tab, is the same request.
  select r.id into made from public.rentals r
  where r.listing_id = p_listing and r.borrower_id = me and r.status = 'pending'
    and r.first_day = p_first_day and r.last_day = p_last_day
    and (r.price_per_day, r.deposit, r.currency)
        = (offer.price_per_day, offer.deposit, offer.currency);
  if made is not null then
    return made;
  end if;
  if exists (select 1 from public.rentals r
             where r.listing_id = p_listing and r.borrower_id = me
               and r.status = 'pending') then
    raise exception 'rental_waiting' using errcode = '23514';
  end if;
  -- Also counts and locks, so two requests at once cannot both be the last one.
  perform public.count_write(me::text, 'rentals', 10, 30);
  if (select count(*) from public.rentals r
      where r.borrower_id = me and r.status = 'pending') >= 10
     or (select count(*) from public.rentals r
         where r.borrower_id = me and r.owner_id = item.owner_id
           and r.created_at > now() - interval '1 day') >= 5 then
    raise exception 'rental_limit' using errcode = '23514';
  end if;

  insert into public.rentals
    (listing_id, owner_id, borrower_id, title, first_day, last_day,
     price_per_day, deposit, currency, conditions, message)
  values
    (item.id, item.owner_id, me, item.title, p_first_day, p_last_day,
     offer.price_per_day, offer.deposit, offer.currency, offer.conditions,
     nullif(btrim(p_message), ''))
  returning id into made;
  perform private.log_rental(made, item.id, 'requested',
    jsonb_build_object('first_day', p_first_day, 'last_day', p_last_day,
      'price_per_day', offer.price_per_day, 'deposit', offer.deposit,
      'currency', offer.currency));
  perform private.tell_about_rental(item.owner_id, made, 'rental_request', item.title);
  return made;
end;
$$;

/** Only while nobody has answered. Days, price and terms are checked anew. */
create function public.change_rental_days(
  p_rental uuid, p_first_day date, p_last_day date,
  p_price_per_day numeric, p_deposit numeric, p_currency text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  item public.listings;
  offer public.listing_rentals;
  request public.rentals;
begin
  select l.* into item from public.listings l
  join public.rentals r on r.listing_id = l.id
  where r.id = p_rental and r.borrower_id = me
  for no key update of l;
  select * into request from public.rentals r
  where r.id = p_rental and r.borrower_id = me for update;
  if request.id is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if request.status <> 'pending' then
    raise exception 'rental_answered' using errcode = '23514';
  end if;
  offer := private.check_rental(item, me, p_first_day, p_last_day,
    p_price_per_day, p_deposit, p_currency);
  if (request.first_day, request.last_day, request.price_per_day, request.deposit,
      request.currency, request.conditions)
     is not distinct from
     (p_first_day, p_last_day, offer.price_per_day, offer.deposit,
      offer.currency, offer.conditions) then
    return;
  end if;
  perform public.count_write(me::text, 'rentals', 10, 30);
  update public.rentals
  set first_day = p_first_day, last_day = p_last_day,
      price_per_day = offer.price_per_day, deposit = offer.deposit,
      currency = offer.currency, conditions = offer.conditions
  where id = p_rental;
  perform private.log_rental(p_rental, item.id, 'days_changed',
    jsonb_build_object('first_day', p_first_day, 'last_day', p_last_day,
      'price_per_day', offer.price_per_day, 'deposit', offer.deposit,
      'currency', offer.currency));
  perform private.tell_about_rental(item.owner_id, p_rental, 'rental_changed', item.title);
end;
$$;

-- ---------------------------------------------------------------- both sides

/**
 * The owner's answer. Days, price and deposit are the ones on the owner's
 * screen: if the borrower has changed the request in the meantime, nothing is
 * approved.
 */
create function public.answer_rental(
  p_rental uuid, p_accept boolean, p_first_day date, p_last_day date,
  p_price_per_day numeric, p_deposit numeric, p_currency text,
  p_handover_note text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  item public.listings;
  request public.rentals;
begin
  if p_accept is null then
    raise exception 'Accept or decline' using errcode = '22023';
  end if;
  -- The listing is always locked first, as in accept_offer().
  select l.* into item from public.listings l
  join public.rentals r on r.listing_id = l.id
  where r.id = p_rental and r.owner_id = me
  for no key update of l;
  select * into request from public.rentals r
  where r.id = p_rental and r.owner_id = me for update;
  if request.id is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if request.status <> 'pending' then
    raise exception 'rental_answered' using errcode = '23514';
  end if;

  if not p_accept then
    perform private.drop_rental(p_rental, 'rejected', 'rental_declined',
      array[request.borrower_id]);
    return;
  end if;

  if (request.first_day, request.last_day, request.price_per_day, request.deposit,
      request.currency)
     is distinct from
     (p_first_day, p_last_day, p_price_per_day, p_deposit, p_currency) then
    raise exception 'rental_terms' using errcode = '23514';
  end if;
  if item.id is null or item.owner_id is distinct from me
     or not private.is_for_rent(item.id)
     or not private.member_can_deal(me)
     or not private.member_can_deal(request.borrower_id)
     or public.members_blocked(me, request.borrower_id) then
    raise exception 'rental_closed' using errcode = '23514';
  end if;
  if request.first_day < public.earliest_today() then
    raise exception 'rental_dates' using errcode = '23514';
  end if;
  begin
    insert into public.rental_periods (listing_id, first_day, last_day, rental_id)
    values (item.id, request.first_day, request.last_day, p_rental);
  exception when exclusion_violation then
    raise exception 'rental_taken' using errcode = '23514';
  end;
  update public.rentals
  set status = 'approved', status_since = now(),
      handover_note = nullif(btrim(p_handover_note), '')
  where id = p_rental;
  perform private.log_rental(p_rental, item.id, 'approved');
  perform private.tell_about_rental(request.borrower_id, p_rental, 'rental_approved', request.title);
  perform private.decline_waiting(item.id, 'days_taken', request.first_day, request.last_day);
end;
$$;

/** The borrower at any time before the handover, the owner once approved. */
create function public.cancel_rental(p_rental uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  rental public.rentals;
begin
  perform 1 from public.listings l
  join public.rentals r on r.listing_id = l.id
  where r.id = p_rental and me in (r.owner_id, r.borrower_id)
  for no key update of l;
  select * into rental from public.rentals r
  where r.id = p_rental and me in (r.owner_id, r.borrower_id) for update;
  if rental.id is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if not (rental.status = 'approved'
          or (rental.status = 'pending' and rental.borrower_id = me)) then
    raise exception 'rental_answered' using errcode = '23514';
  end if;
  perform private.drop_rental(p_rental, 'cancelled', 'rental_cancelled',
    array[case when me = rental.owner_id then rental.borrower_id else rental.owner_id end]);
end;
$$;

/** Where and when to meet; the borrower sees it from the approval on. */
create function public.set_rental_handover(p_rental uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  rental public.rentals;
  note text := nullif(btrim(p_note), '');
begin
  select * into rental from public.rentals r
  where r.id = p_rental and r.owner_id = auth.uid() and r.status in ('approved', 'active')
  for update;
  if rental.id is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if rental.handover_note is not distinct from note then
    return;
  end if;
  perform public.count_write(auth.uid()::text, 'rental_handover', 20, 60);
  update public.rentals set handover_note = note where id = p_rental;
  perform private.log_rental(p_rental, rental.listing_id, 'handover_note');
end;
$$;

/**
 * approved -> active     the owner has handed the thing over
 * active   -> returned   the borrower has given it back
 * returned -> completed  the owner has it; from "active" this records both
 */
create function public.advance_rental(p_rental uuid, p_to text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  rental public.rentals;
  today date := private.latest_today();
begin
  perform 1 from public.listings l
  join public.rentals r on r.listing_id = l.id
  where r.id = p_rental and me in (r.owner_id, r.borrower_id)
  for no key update of l;
  select * into rental from public.rentals r
  where r.id = p_rental and me in (r.owner_id, r.borrower_id) for update;
  if rental.id is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;

  if p_to = 'active' and rental.status = 'approved' and me = rental.owner_id then
    if rental.first_day > today then
      raise exception 'rental_early' using errcode = '23514';
    end if;
    begin
      update public.rentals set status = 'active', status_since = now() where id = p_rental;
    exception when unique_violation then
      raise exception 'rental_still_out' using errcode = '23514';
    end;
    perform private.log_rental(p_rental, rental.listing_id, 'active');
    perform private.tell_about_rental(rental.borrower_id, p_rental, 'rental_active', rental.title);
  elsif p_to = 'returned' and rental.status = 'active' and me = rental.borrower_id then
    update public.rentals set status = 'returned', status_since = now() where id = p_rental;
    perform private.log_rental(p_rental, rental.listing_id, 'returned');
    perform private.tell_about_rental(rental.owner_id, p_rental, 'rental_returned', rental.title);
  elsif p_to = 'completed' and rental.status in ('active', 'returned') and me = rental.owner_id then
    if rental.status = 'active' then
      perform private.log_rental(p_rental, rental.listing_id, 'returned');
    end if;
    update public.rentals
    set status = 'completed', status_since = now(), handover_note = null
    where id = p_rental;
    perform private.free_rest(p_rental);
    perform private.log_rental(p_rental, rental.listing_id, 'completed');
    perform private.tell_about_rental(rental.borrower_id, p_rental, 'rental_completed', rental.title);
  elsif rental.status = p_to then
    -- The same click again.
    return;
  else
    raise exception 'rental_state' using errcode = '23514';
  end if;
end;
$$;

-- ---------------------------------------------------------------- selling, deleting

/** A thing somebody counts on, or has at home, cannot be sold or deleted. */
create function private.rentals_before_listing_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rental record;
begin
  if tg_op = 'DELETE' then
    for rental in
      select r.id, r.borrower_id from public.rentals r
      where r.listing_id = old.id and r.status in ('pending', 'approved') order by r.id
    loop
      perform private.drop_rental(rental.id, 'cancelled', 'rental_cancelled',
        array[rental.borrower_id], 'item_deleted');
    end loop;
    return old;
  end if;
  if new.status::text in ('pending_transfer', 'sold', 'deleted')
     and new.status is distinct from old.status
     and exists (select 1 from public.rentals r
                 where r.listing_id = new.id
                   and r.status in ('approved', 'active', 'returned')) then
    raise exception 'rental_open' using errcode = '23514';
  end if;
  if new.category::text = 'vehicle' and new.category is distinct from old.category then
    if private.is_for_rent(new.id) then
      raise exception 'rental_vehicle' using errcode = '23514';
    end if;
    if exists (select 1 from public.rentals r
               where r.listing_id = new.id
                 and r.status in ('approved', 'active', 'returned')) then
      raise exception 'rental_open' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.rentals_before_listing_change() from public;
create trigger rentals_before_listing_change
  before delete or update of status, category on public.listings
  for each row execute function private.rentals_before_listing_change();

create function private.rentals_after_listing_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.listing_rentals r where r.listing_id = new.id)
     and not exists (select 1 from public.rental_periods p where p.listing_id = new.id) then
    return null;
  end if;
  if new.owner_id is distinct from old.owner_id then
    -- The new owner starts from nothing: no terms and no days.
    perform private.decline_waiting(new.id, 'item_sold');
    delete from public.listing_rentals where listing_id = new.id;
    delete from public.rental_periods where listing_id = new.id;
    perform private.log_rental(null, new.id, 'item_transferred');
  elsif new.status is distinct from old.status then
    if new.status::text in ('sold', 'deleted') then
      perform private.decline_waiting(new.id, 'item_' || new.status);
      update public.listing_rentals set active = false, updated_at = now()
      where listing_id = new.id;
    end if;
    perform private.log_rental(null, new.id, 'item_' || new.status);
  end if;
  return null;
end;
$$;
revoke all on function private.rentals_after_listing_change() from public;
create trigger rentals_after_listing_change
  after update of status, owner_id on public.listings
  for each row execute function private.rentals_after_listing_change();

create or replace function public.listings_keep_history() returns trigger
language plpgsql security definer set search_path = 'public' as $$
begin
  if public.is_end_user_request() and (
    exists (select 1 from public.listing_transfers t where t.listing_id = old.id)
    or exists (select 1 from public.listing_offers o where o.listing_id = old.id)
    or exists (select 1 from public.rentals r where r.listing_id = old.id)
  ) then
    raise exception 'A listing with offers cannot be erased' using errcode = '42501';
  end if;
  return old;
end;
$$;

/** Whoever deletes the account, nobody keeps waiting for a person who is gone. */
create function private.rentals_of_deleted_member() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rental record;
begin
  for rental in
    select r.id, r.listing_id, r.status, r.title,
      case when r.owner_id = old.id then r.borrower_id else r.owner_id end as other
    from public.rentals r
    where old.id in (r.owner_id, r.borrower_id)
      and r.status in ('pending', 'approved', 'active', 'returned')
    order by r.id
  loop
    if rental.status in ('pending', 'approved') then
      perform private.drop_rental(rental.id, 'cancelled', 'rental_cancelled',
        array[rental.other], 'account_deleted');
    else
      update public.rentals set status = 'completed', status_since = now()
      where id = rental.id;
      perform private.free_rest(rental.id);
      perform private.log_rental(rental.id, rental.listing_id, 'completed',
        '{"reason": "account_deleted"}');
    end if;
  end loop;
  -- The other side keeps what was lent, when and for how much. When they are
  -- gone too, nobody needs it.
  delete from public.rentals r
  where old.id in (r.owner_id, r.borrower_id) and (r.owner_id is null or r.borrower_id is null);
  update public.rentals set message = null, handover_note = null
  where old.id in (owner_id, borrower_id) and (message is not null or handover_note is not null);
  return old;
end;
$$;
revoke all on function private.rentals_of_deleted_member() from public;
create trigger rentals_of_deleted_member before delete on public.users
  for each row execute function private.rentals_of_deleted_member();

-- ---------------------------------------------------------------- once a day

/** Reminders, and an end for what both sides forgot. For the daily workflow. */
create function public.run_rental_schedule() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  rental record;
  member uuid;
  today date := public.earliest_today();
  done integer := 0;
begin
  for rental in
    select r.id, r.listing_id, r.owner_id, r.borrower_id, r.status
    from public.rentals r
    where (r.status = 'pending' and r.first_day < today)
       or (r.status = 'approved' and r.last_day < today)
       or (r.status = 'returned' and r.status_since < now() - interval '7 days')
    order by r.id
  loop
    -- Same order of locks as everywhere; whoever was faster wins.
    perform 1 from public.listings l where l.id = rental.listing_id for no key update;
    if rental.status = 'returned' then
      update public.rentals set status = 'completed', status_since = now(), handover_note = null
      where id = rental.id and status = 'returned';
      if found then
        perform private.log_rental(rental.id, rental.listing_id, 'completed',
          '{"reason": "no_answer"}');
      end if;
    else
      perform private.drop_rental(rental.id, 'expired', 'rental_expired',
        array[rental.owner_id, rental.borrower_id], 'no_answer');
    end if;
    done := done + 1;
  end loop;

  for rental in
    select r.id, r.title, r.owner_id, r.borrower_id,
      case when r.status = 'approved' then 'rental_starts'
           when r.last_day < today then 'rental_overdue'
           else 'rental_ends' end as kind
    from public.rentals r
    where (r.status = 'approved' and r.first_day between today and today + 2)
       or (r.status = 'active' and r.last_day <= today + 2)
  loop
    foreach member in array array_remove(array[rental.owner_id, rental.borrower_id], null) loop
      if not exists (select 1 from public.member_notifications n
                     where n.user_id = member and n.subject = rental.kind || ':' || rental.id) then
        perform public.notify_member(member, rental.kind || ':' || rental.id, rental.kind,
          jsonb_build_object('title', left(rental.title, 120)), '/me/rentals/' || rental.id);
        done := done + 1;
      end if;
    end loop;
  end loop;
  return done;
end;
$$;

-- ---------------------------------------------------------------- who may call what

revoke all on function
  public.set_rental_offer(uuid, boolean, numeric, numeric, text, integer, integer, date, date, text),
  public.rental_busy_days(uuid),
  public.request_rental(uuid, date, date, numeric, numeric, text, text),
  public.change_rental_days(uuid, date, date, numeric, numeric, text),
  public.answer_rental(uuid, boolean, date, date, numeric, numeric, text, text),
  public.cancel_rental(uuid),
  public.set_rental_handover(uuid, text),
  public.advance_rental(uuid, text),
  public.run_rental_schedule()
from public, anon, authenticated;
grant execute on function public.rental_busy_days(uuid) to anon, authenticated;
grant execute on function
  public.set_rental_offer(uuid, boolean, numeric, numeric, text, integer, integer, date, date, text),
  public.request_rental(uuid, date, date, numeric, numeric, text, text),
  public.change_rental_days(uuid, date, date, numeric, numeric, text),
  public.answer_rental(uuid, boolean, date, date, numeric, numeric, text, text),
  public.cancel_rental(uuid),
  public.set_rental_handover(uuid, text),
  public.advance_rental(uuid, text)
to authenticated;
grant execute on function public.run_rental_schedule() to service_role;

-- ---------------------------------------------------------------- notifications

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared',
    'job_expiring', 'job_closed', 'listing_match',
    'ride_request', 'ride_accepted', 'ride_declined', 'ride_cancelled',
    'ride_withdrawn', 'review_pending',
    'rental_request', 'rental_changed', 'rental_approved', 'rental_declined',
    'rental_cancelled', 'rental_expired', 'rental_active', 'rental_returned',
    'rental_completed', 'rental_starts', 'rental_ends', 'rental_overdue'
  ));

-- ---------------------------------------------------------------- account

-- As before, except for the rentals.
create or replace function public.delete_my_account() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  me uuid := auth.uid();
  talk record;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  -- Somebody's thing is with somebody else: settle that first.
  if exists (select 1 from rentals r
             where me in (r.owner_id, r.borrower_id) and r.status in ('active', 'returned')) then
    raise exception 'rental_open' using errcode = '23514';
  end if;
  -- The write guards limit what a member may touch. From here on this is the
  -- system cleaning up after them, until the end of this transaction.
  perform set_config('request.jwt.claims', '', true),
          set_config('request.jwt.claim.role', '', true);

  -- Give an item in the middle of a handover back to its seller.
  update listing_transfers set status = 'cancelled'
  where status::text = 'pending' and me in (buyer_id, seller_id);
  -- Their photos are gone, also from things they have sold.
  update listings
  set photos = array(select p from unnest(photos) p where position(me || '/' in p) = 0)
  where owner_id <> me and array_to_string(photos, ' ') like '%' || me || '/%';

  update travel_plans set participant_ids = array_remove(participant_ids, me::text)
  where me::text = any (participant_ids);
  delete from contact_submissions where user_id = me;
  delete from newsletter_subscribers n
  where n.user_id = me
     or lower(n.email) = (select lower(a.email) from auth.users a
                          where a.id = me and a.email_confirmed_at is not null);

  -- Everything else hangs on these two rows.
  delete from users where id = me;
  delete from auth.users where id = me;

  delete from conversations c
  where me::text = any (c.participant_ids::text[])
    and not exists (select 1 from messages m where m.conversation_id = c.id);
  for talk in
    select c.id, m.text, m.sender_id, m.created_at
    from conversations c
    cross join lateral (
      select * from messages x where x.conversation_id = c.id
      order by x.created_at desc limit 1
    ) m
    where c.last_message_sender_id = me
  loop
    update conversations
    set last_message = talk.text, last_message_sender_id = talk.sender_id,
        last_message_at = talk.created_at
    where id = talk.id;
  end loop;
end;
$$;

create or replace function public.export_my_data() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(u) from users u where u.id = me),
    'settings', (select to_jsonb(s) from user_settings s where s.user_id = me),
    'privacy_settings', (select to_jsonb(p) from privacy_settings p where p.user_id = me),
    'newsletter', (select jsonb_agg(to_jsonb(n) - 'unsubscribe_token')
                   from newsletter_subscribers n where n.user_id = me),
    'listings', (select jsonb_agg(to_jsonb(l) || jsonb_build_object(
        'sales', (select jsonb_agg(to_jsonb(x)) from listing_sales x where x.listing_id = l.id),
        'locations', (select jsonb_agg(to_jsonb(x)) from listing_locations x where x.listing_id = l.id),
        'vehicle', (select jsonb_agg(to_jsonb(x)) from listing_vehicle_details x where x.listing_id = l.id)))
      from listings l where l.owner_id = me),
    'offers_made', (select jsonb_agg(to_jsonb(o)) from listing_offers o where o.buyer_id = me),
    'handovers', (select jsonb_agg(case when t.buyer_id = me then to_jsonb(t)
                                        else to_jsonb(t) - 'buyer_email' end)
                  from listing_transfers t where me in (t.buyer_id, t.seller_id)),
    'jobs', (select jsonb_agg(to_jsonb(j)) from jobs j where j.author_id = me),
    'applications', (select jsonb_agg(to_jsonb(a)) from applications a where a.applicant_id = me),
    'messages_sent', (select jsonb_agg(to_jsonb(m) order by m.created_at)
                      from messages m where m.sender_id = me),
    'travel_plans', (select jsonb_agg(to_jsonb(p)) from travel_plans p where p.owner_id = me),
    'travel_logs', (select jsonb_agg(to_jsonb(g)) from travel_logs g where g.user_id = me),
    'reviews_written', (select jsonb_agg(to_jsonb(r)) from reviews r where r.reviewer_id = me),
    'reviews_received', (select jsonb_agg(to_jsonb(r)) from reviews r where r.reviewed_id = me),
    'favorites', (select jsonb_agg(to_jsonb(f)) from user_favorites f where f.user_id = me),
    'feedback', (select jsonb_agg(to_jsonb(f)) from feedback f where f.user_id = me),
    'feedback_comments', (select jsonb_agg(to_jsonb(c)) from feedback_comments c where c.user_id = me),
    'contact_messages', (select jsonb_agg(to_jsonb(c)) from contact_submissions c where c.user_id = me)
  ) || jsonb_build_object(
    'marketplace_alerts', (select jsonb_agg(to_jsonb(w)) from listing_watches w where w.owner_id = me),
    'stays', (select jsonb_agg(to_jsonb(s)) from member_stays s where s.member_id = me),
    'rides', (select jsonb_agg(to_jsonb(r)) from rides r where r.driver_id = me),
    'ride_requests', (select jsonb_agg(to_jsonb(q)) from ride_requests q where q.member_id = me),
    'employer_reviews', (select jsonb_agg(to_jsonb(r) || jsonb_build_object(
        'employer', (select e.name from employers e where e.id = r.employer_id)))
      from employer_reviews r where r.author_id = me),
    'rental_offers', (select jsonb_agg(to_jsonb(o)) from listing_rentals o
      join listings l on l.id = o.listing_id where l.owner_id = me),
    'rental_blocked_days', (select jsonb_agg(to_jsonb(p)) from rental_periods p
      join listings l on l.id = p.listing_id where l.owner_id = me and p.rental_id is null),
    'rentals', (select jsonb_agg(to_jsonb(r)) from rentals r where me in (r.owner_id, r.borrower_id)),
    'rental_actions', (select jsonb_agg(to_jsonb(v)) from rental_events v where v.actor_id = me)
  );
end;
$$;
