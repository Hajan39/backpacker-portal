-- Saved searches: the marketplace alerts, now for lending, jobs and rides too,
-- with a name, a pause and changes. Same table, same notifications.

alter table public.listing_watches
  add column kind text not null default 'listing',
  add column name text,
  add column paused_at timestamptz,
  add column country text,
  add column perks text[] not null default '{}',
  add column duration text,
  add column to_place text,
  add column date_from date,
  add column date_to date,
  -- What was there before this moment is not new. Set by the server.
  add column armed_at timestamptz not null default now(),
  add column checked_at timestamptz not null default now();

alter table public.listing_watches
  drop constraint listing_watches_category_check,
  drop constraint listing_watches_something_check,
  add constraint listing_watches_kind_check
    check (kind in ('listing', 'rental', 'job', 'ride')),
  add constraint listing_watches_name_check
    check (name = btrim(name) and char_length(name) between 1 and 60),
  add constraint listing_watches_category_check check (
    case when kind = 'job' then char_length(category) between 1 and 60
    else category in ('vehicle', 'camping_gear', 'electronics', 'clothing',
      'tools', 'sports', 'books', 'other') end
  ),
  add constraint listing_watches_country_check check (country ~ '^[A-Z]{2}$'),
  add constraint listing_watches_perks_check check (
    cardinality(perks) <= 20 and char_length(array_to_string(perks, ',')) <= 400
    and array_position(perks, null) is null
  ),
  add constraint listing_watches_duration_check
    check (char_length(duration) between 1 and 40),
  add constraint listing_watches_to_place_check
    check (to_place = btrim(to_place) and char_length(to_place) between 1 and 100),
  add constraint listing_watches_dates_check check (date_from <= date_to),
  -- Every kind has its own fields and needs at least one of them.
  add constraint listing_watches_fields_check check (case kind
    when 'ride' then
      num_nonnulls(place, to_place) > 0
      and num_nonnulls(search, category, max_price, country, duration) = 0
      and perks = '{}'
    when 'job' then
      (num_nonnulls(search, category, place, country, duration) > 0 or perks <> '{}')
      and num_nonnulls(max_price, to_place, date_from, date_to) = 0
    else
      num_nonnulls(search, category, max_price, place) > 0
      and num_nonnulls(country, duration, to_place, date_from, date_to) = 0
      and perks = '{}'
  end);

drop index public.listing_watches_once;
create unique index listing_watches_once on public.listing_watches (
  owner_id, kind, lower(coalesce(search, '')), coalesce(category, ''),
  coalesce(max_price, 0), coalesce(currency, ''), lower(coalesce(place, '')),
  coalesce(country, ''), perks, coalesce(duration, ''),
  lower(coalesce(to_place, '')), coalesce(date_from, '-infinity'),
  coalesce(date_to, 'infinity')
);
create index listing_watches_kind on public.listing_watches (kind)
  where paused_at is null;

grant insert (kind, name, country, perks, duration, to_place, date_from, date_to)
  on public.listing_watches to authenticated;
grant update (name, paused_at, search, category, max_price, currency, place,
    country, perks, duration, to_place, date_from, date_to)
  on public.listing_watches to authenticated;
create policy listing_watches_update on public.listing_watches
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Jobs and rides that were reported; for things on the marketplace there is
-- listing_watch_hits. Without a foreign key: the two ids share one column.
create table public.watch_hits (
  watch_id uuid not null references public.listing_watches(id) on delete cascade,
  item_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (watch_id, item_id)
);
create index watch_hits_item on public.watch_hits (item_id);
alter table public.watch_hits enable row level security;
revoke all on public.watch_hits from public, anon, authenticated;
grant all on public.watch_hits to service_role;

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in ('offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter', 'counter_accepted', 'offer_accepted', 'offer_rejected', 'transfer_confirmed', 'transfer_completed', 'transfer_cancelled', 'message_new', 'application_new', 'application_status', 'plan_shared', 'job_expiring', 'job_closed', 'listing_match', 'ride_request', 'ride_accepted', 'ride_declined', 'ride_cancelled', 'ride_withdrawn', 'review_pending', 'report_new', 'rental_request', 'rental_changed', 'rental_approved', 'rental_declined', 'rental_cancelled', 'rental_expired', 'rental_active', 'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends', 'rental_overdue', 'rental_match', 'job_match', 'ride_match'));

-- 20 instead of 10, now that there are four kinds.
create or replace function public.limit_listing_watches()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- A row in somebody else's name is left for the policy to refuse.
  if public.is_end_user_request() and new.owner_id is distinct from auth.uid() then
    return new;
  end if;
  -- One at a time per member, or parallel requests get past the count.
  perform pg_advisory_xact_lock(hashtextextended('listing_watches:' || new.owner_id, 0));
  if (select count(*) from public.listing_watches w where w.owner_id = new.owner_id) >= 20 then
    raise exception 'At most 20 alerts per member' using errcode = '54000';
  end if;
  return new;
end;
$$;

-- Another question, or the end of a pause, starts from now.
create function private.arm_watch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.perks := array(select distinct p from unnest(new.perks) p order by p);
  if new.paused_at is not null then
    new.paused_at := coalesce(old.paused_at, now());
  end if;
  if (new.search, new.category, new.max_price, new.currency, new.place, new.country,
      new.perks, new.duration, new.to_place, new.date_from, new.date_to)
     is distinct from
     (old.search, old.category, old.max_price, old.currency, old.place, old.country,
      old.perks, old.duration, old.to_place, old.date_from, old.date_to)
     or (old.paused_at is not null and new.paused_at is null) then
    new.armed_at := now();
    new.checked_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.arm_watch() from public, anon, authenticated;
create trigger arm_watch before insert or update on public.listing_watches
  for each row execute function private.arm_watch();

-- Things on the marketplace that fit: for sale, or to borrow.
drop function public.listing_watch_matches(uuid, uuid);
create function public.listing_watch_matches(p_listing uuid, p_watch uuid)
returns table (watch_id uuid, listing_id uuid, owner_id uuid, kind text,
  price numeric, currency text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with offered as (
    select 'listing' as kind, s.listing_id, s.price,
      coalesce(s.currency::text, 'CZK') as currency
    from public.listing_sales s
    join public.listings l on l.id = s.listing_id
    where s.status = 'active' and l.status = 'for_sale'
      and (p_listing is null or s.listing_id = p_listing)
    union all
    select 'rental', r.listing_id, r.price_per_day, r.currency
    from public.listing_rentals r
    where r.active and private.is_for_rent(r.listing_id)
      and (r.available_to is null or r.available_to >= public.earliest_today())
      and (p_listing is null or r.listing_id = p_listing)
  )
  select w.id, l.id, w.owner_id, o.kind, o.price, o.currency
  from offered o
  join public.listings l on l.id = o.listing_id
  join public.listing_watches w on w.kind = o.kind and w.owner_id <> l.owner_id
  where w.paused_at is null
    and (p_watch is null or w.id = p_watch)
    and (w.category is null or w.category = l.category)
    and (w.max_price is null or (o.currency = w.currency and o.price <= w.max_price))
    -- Every word, anywhere in the title or description.
    and (w.search is null or not exists (
      select 1 from regexp_split_to_table(lower(w.search), '\s+') word
      where strpos(lower(l.title || ' ' || coalesce(l.description, '')), word) = 0
    ))
    and (w.place is null or exists (
      select 1 from public.listing_locations p
      where p.listing_id = l.id
        and (strpos(lower(p.city), lower(w.place)) > 0
             or strpos(lower(p.country), lower(w.place)) > 0)
    ))
    and not public.members_blocked(w.owner_id, l.owner_id);
$$;
revoke all on function public.listing_watch_matches(uuid, uuid)
  from public, anon, authenticated;

-- Five a day, two of them from one member. Counted where deleting the thing
-- cannot take it back.
create function private.may_alert(p_user uuid, p_from uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) >= 5 or count(*) filter (where a.seller_id = p_from) >= 2
    from public.listing_alert_log a
    where a.user_id = p_user and a.created_at > now() - interval '1 day'
  ) then
    return false;
  end if;
  insert into public.listing_alert_log (user_id, seller_id) values (p_user, p_from);
  return true;
end;
$$;
revoke all on function private.may_alert(uuid, uuid) from public, anon, authenticated;

create or replace function public.report_listing_to_watches()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item uuid;
  seller uuid;
  hit record;
begin
  if tg_table_name = 'listings' then
    item := new.id;
  else
    item := new.listing_id;
  end if;

  select l.owner_id into seller from public.listings l where l.id = item;

  for hit in
    select * from public.listing_watch_matches(item, null) m
    where not exists (
      select 1 from public.listing_watch_hits h
      where h.watch_id = m.watch_id and h.listing_id = m.listing_id
    )
    order by m.owner_id, m.watch_id
  loop
    perform pg_advisory_xact_lock(hashtextextended('listing_watches:' || hit.owner_id, 0));
    -- Another watch of the same member may have reported it already.
    if not exists (
      select 1 from public.listing_watch_hits h
      join public.listing_watches w on w.id = h.watch_id
      where w.owner_id = hit.owner_id and w.kind = hit.kind and h.listing_id = item
    ) then
      -- What is over the limit is not marked as seen.
      continue when not private.may_alert(hit.owner_id, seller);
      perform public.notify_member(hit.owner_id,
        case hit.kind when 'rental' then 'watch_rental:' else 'watch:' end || item,
        hit.kind || '_match',
        public.listing_params(item, hit.price, hit.currency),
        '/marketplace/listings/' || item);
    end if;
    insert into public.listing_watch_hits (watch_id, listing_id)
    values (hit.watch_id, item) on conflict do nothing;
    update public.listing_watches set last_used_at = now() where id = hit.watch_id;
  end loop;
  return null;
exception when others then
  -- Creating or selling a listing must not fail because of an alert.
  raise warning 'report_listing_to_watches: %', sqlerrm;
  return null;
end;
$$;
create trigger report_to_watches
  after insert or update of active, price_per_day, currency, available_to
  on public.listing_rentals
  for each row execute function public.report_listing_to_watches();

drop trigger remember_current_listings on public.listing_watches;
create trigger remember_current_listings
  after insert or update of paused_at, search, category, max_price, currency, place
  on public.listing_watches
  for each row when (new.kind in ('listing', 'rental') and new.paused_at is null)
  execute function public.remember_current_listings();

-- An unread alert goes with the thing: deleted, sold or no longer lent.
create or replace function public.forget_listing_alerts()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item uuid;
  gone text[] := '{}';
begin
  if tg_table_name = 'listing_rentals' then
    item := new.listing_id;
  else
    item := old.id;
  end if;
  if tg_op = 'DELETE' then
    gone := array['watch:' || item, 'watch_rental:' || item];
  else
    if not exists (select 1 from public.listings l
                   where l.id = item and l.status = 'for_sale') then
      gone := gone || ('watch:' || item);
    end if;
    if not private.is_for_rent(item) then
      gone := gone || ('watch_rental:' || item);
    end if;
  end if;
  delete from public.member_notifications n
  using public.listing_watch_hits h
  join public.listing_watches w on w.id = h.watch_id
  where h.listing_id = item
    and n.user_id = w.owner_id and n.subject = any (gone)
    and n.read_at is null;
  return case when tg_op = 'DELETE' then old else new end;
exception when others then
  raise warning 'forget_listing_alerts: %', sqlerrm;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger forget_ended_alerts
  after update of status on public.listings
  for each row when (old.status is distinct from new.status)
  execute function public.forget_listing_alerts();
create trigger forget_ended_alerts
  after update of active on public.listing_rentals
  for each row when (old.active and not new.active)
  execute function public.forget_listing_alerts();

-- Rides: told at once, like things on the marketplace.
create function private.report_ride_to_watches()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  hit record;
begin
  if new.cancelled_at is not null or new.departure_date < public.earliest_today() then
    return null;
  end if;
  for hit in
    select w.id, w.owner_id from public.listing_watches w
    where w.kind = 'ride' and w.paused_at is null and w.owner_id <> new.driver_id
      and (w.place is null or strpos(new.from_key, public.town_key(w.place)) > 0)
      and (w.to_place is null or strpos(new.to_key, public.town_key(w.to_place)) > 0)
      and (w.date_from is null or new.departure_date >= w.date_from)
      and (w.date_to is null or new.departure_date <= w.date_to)
      and not public.members_blocked(w.owner_id, new.driver_id)
      and not exists (select 1 from public.watch_hits h
                      where h.watch_id = w.id and h.item_id = new.id)
    order by w.owner_id, w.id
  loop
    perform pg_advisory_xact_lock(hashtextextended('listing_watches:' || hit.owner_id, 0));
    if not exists (
      select 1 from public.watch_hits h
      join public.listing_watches w on w.id = h.watch_id
      where w.owner_id = hit.owner_id and h.item_id = new.id
    ) then
      continue when not private.may_alert(hit.owner_id, new.driver_id);
      perform public.notify_member(hit.owner_id, 'watch_ride:' || new.id, 'ride_match',
        public.ride_params(new.from_town, new.to_town), '/rides/' || new.id);
    end if;
    insert into public.watch_hits (watch_id, item_id)
    values (hit.id, new.id) on conflict do nothing;
    update public.listing_watches set last_used_at = now() where id = hit.id;
  end loop;
  return null;
exception when others then
  raise warning 'report_ride_to_watches: %', sqlerrm;
  return null;
end;
$$;
revoke all on function private.report_ride_to_watches() from public, anon, authenticated;
create trigger report_to_watches
  after insert or update of from_town, to_town, departure_date on public.rides
  for each row execute function private.report_ride_to_watches();

create function private.forget_ride_alerts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.member_notifications n
  using public.watch_hits h
  join public.listing_watches w on w.id = h.watch_id
  where h.item_id = old.id and n.user_id = w.owner_id
    and n.subject = 'watch_ride:' || old.id and n.read_at is null;
  return case when tg_op = 'DELETE' then old else new end;
exception when others then
  raise warning 'forget_ride_alerts: %', sqlerrm;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function private.forget_ride_alerts() from public, anon, authenticated;
create trigger forget_cancelled_alerts after update of cancelled_at on public.rides
  for each row when (old.cancelled_at is null and new.cancelled_at is not null)
  execute function private.forget_ride_alerts();
create trigger forget_alerts before delete on public.rides
  for each row execute function private.forget_ride_alerts();

-- Jobs come by the hundred, so they are looked through once a day and one
-- search gives one notification.
alter table public.jobs add column relevant_at timestamptz not null default now();
comment on column public.jobs.relevant_at is
  'When it was new, or last changed in something people search by. Set by a trigger.';
create index jobs_relevant on public.jobs (relevant_at) where listed;

create function private.job_became_relevant()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT'
     or (new.title, new.location, new.country, new.category, new.duration, new.perks,
         new.listed)
        is distinct from
        (old.title, old.location, old.country, old.category, old.duration, old.perks,
         old.listed) then
    new.relevant_at := now();
  else
    new.relevant_at := old.relevant_at;
  end if;
  return new;
end;
$$;
revoke all on function private.job_became_relevant() from public, anon, authenticated;
-- The name puts it after jobs_derive_fields, which fills in the country and perks.
create trigger jobs_relevant before insert or update on public.jobs
  for each row execute function private.job_became_relevant();

create function private.url_part(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(encode(convert_to(p_text, 'UTF8'), 'hex'), '(..)', '%\1', 'g');
$$;
revoke all on function private.url_part(text) from public, anon, authenticated;

create function public.report_jobs_to_watches()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  watch public.listing_watches;
  started timestamptz := now();
  found_now integer;
  told integer := 0;
begin
  -- Two runs at once would count the same jobs twice.
  perform pg_advisory_xact_lock(hashtextextended('report_jobs_to_watches', 0));
  for watch in
    select w.* from public.listing_watches w
    join public.users u on u.id = w.owner_id and u.deleted_at is null
    where w.kind = 'job' and w.paused_at is null and w.checked_at < started
    order by w.id
  loop
    begin
      with fresh as (
        insert into public.watch_hits (watch_id, item_id)
        select watch.id, j.id from public.jobs j
        -- An hour back for what was being saved during the last run.
        where j.relevant_at > greatest(watch.armed_at, watch.checked_at - interval '1 hour')
          and j.listed and j.closed_at is null
          and (j.valid_until is null or j.valid_until >= public.earliest_today())
          and j.author_id <> watch.owner_id
          and (watch.country is null or j.country = watch.country)
          and j.perks @> watch.perks
          and (watch.duration is null or j.duration = watch.duration)
          and (watch.category is null
               or strpos(lower(j.category), lower(watch.category)) > 0)
          and (watch.place is null or strpos(lower(j.location), lower(watch.place)) > 0)
          and (watch.search is null
               or strpos(lower(j.title), lower(watch.search)) > 0
               or strpos(lower(j.location), lower(watch.search)) > 0
               or strpos(lower(j.company), lower(watch.search)) > 0
               or strpos(lower(j.description), lower(watch.search)) > 0)
          and not public.members_blocked(watch.owner_id, j.author_id)
        on conflict do nothing
        returning 1
      )
      select count(*) into found_now from fresh;

      if found_now > 0 then
        perform public.notify_member(watch.owner_id, 'watch_jobs:' || watch.id, 'job_match',
          jsonb_build_object(
            'title', coalesce(watch.name, watch.search, watch.place, watch.category,
                              watch.country, watch.duration, watch.perks[1]),
            -- Together with what the member has not opened yet.
            'total', found_now + coalesce((
              select (n.params ->> 'total')::integer from public.member_notifications n
              where n.user_id = watch.owner_id and n.read_at is null
                and n.subject = 'watch_jobs:' || watch.id), 0)
          ),
          '/marketplace/jobs?' || concat_ws('&',
            'q=' || private.url_part(watch.search),
            'category=' || private.url_part(watch.category),
            'location=' || private.url_part(watch.place),
            'country=' || watch.country,
            'duration=' || private.url_part(watch.duration),
            'perks=' || private.url_part(nullif(array_to_string(watch.perks, ','), ''))));
        told := told + 1;
      end if;
      update public.listing_watches
      set checked_at = started,
          last_used_at = case when found_now > 0 then started else last_used_at end
      where id = watch.id;
    exception when others then
      -- The next run tries this one again.
      raise warning 'report_jobs_to_watches %: %', watch.id, sqlerrm;
    end;
  end loop;

  -- Rides that have left are no news any more.
  delete from public.member_notifications n
  using public.watch_hits h
  join public.listing_watches w on w.id = h.watch_id
  join public.rides r on r.id = h.item_id
  where r.departure_date < public.earliest_today()
    and n.user_id = w.owner_id and n.subject = 'watch_ride:' || r.id
    and n.read_at is null;
  delete from public.watch_hits where created_at < now() - interval '1 year';
  return told;
end;
$$;
revoke all on function public.report_jobs_to_watches() from public, anon, authenticated;
grant execute on function public.report_jobs_to_watches() to service_role;
