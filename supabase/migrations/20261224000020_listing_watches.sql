-- Marketplace alerts: "tell me when a van under 5000 NZD turns up in Auckland".

create table if not exists public.listing_watches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  search text,
  category text,
  max_price numeric,
  currency text,
  place text,
  created_at timestamptz not null default now(),
  -- When it last reported a listing.
  last_used_at timestamptz,
  constraint listing_watches_search_check
    check (search = btrim(search) and char_length(search) between 1 and 100),
  constraint listing_watches_place_check
    check (place = btrim(place) and char_length(place) between 1 and 100),
  constraint listing_watches_category_check check (category in (
    'vehicle', 'camping_gear', 'electronics', 'clothing', 'tools', 'sports',
    'books', 'other'
  )),
  constraint listing_watches_price_check
    check (max_price > 0 and max_price <= 1000000000000),
  constraint listing_watches_currency_check check (
    (max_price is null) = (currency is null) and currency ~ '^[A-Z]{3}$'
  ),
  constraint listing_watches_something_check
    check (num_nonnulls(search, category, max_price, place) > 0)
);
create unique index if not exists listing_watches_once on public.listing_watches (
  owner_id, lower(coalesce(search, '')), coalesce(category, ''),
  coalesce(max_price, 0), coalesce(currency, ''), lower(coalesce(place, ''))
);

-- What each watch has seen already, so nothing is reported twice.
create table if not exists public.listing_watch_hits (
  watch_id uuid not null references public.listing_watches(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (watch_id, listing_id)
);
create index if not exists listing_watch_hits_listing
  on public.listing_watch_hits (listing_id);

alter table public.listing_watches enable row level security;
alter table public.listing_watch_hits enable row level security;
revoke all on public.listing_watches from public, anon, authenticated;
revoke all on public.listing_watch_hits from public, anon, authenticated;
grant select, delete on public.listing_watches to authenticated;
grant insert (owner_id, search, category, max_price, currency, place)
  on public.listing_watches to authenticated;
grant all on public.listing_watches, public.listing_watch_hits to service_role;

drop policy if exists listing_watches_select on public.listing_watches;
create policy listing_watches_select on public.listing_watches
  for select to authenticated using (owner_id = auth.uid());
drop policy if exists listing_watches_insert on public.listing_watches;
create policy listing_watches_insert on public.listing_watches
  for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists listing_watches_delete on public.listing_watches;
create policy listing_watches_delete on public.listing_watches
  for delete to authenticated using (owner_id = auth.uid());

drop trigger if exists server_sets_created_at on public.listing_watches;
create trigger server_sets_created_at
  before insert or update on public.listing_watches
  for each row execute function public.server_sets_created_at();

create or replace function public.limit_listing_watches()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- A row in somebody else's name is left for the policy to refuse.
  if public.is_end_user_request() and new.owner_id is distinct from auth.uid() then
    return new;
  end if;
  -- One at a time per member, or parallel requests get past the count.
  perform pg_advisory_xact_lock(hashtextextended('listing_watches:' || new.owner_id, 0));
  if (select count(*) from public.listing_watches w where w.owner_id = new.owner_id) >= 10 then
    raise exception 'At most 10 alerts per member' using errcode = '54000';
  end if;
  return new;
end;
$$;
revoke all on function public.limit_listing_watches() from public, anon, authenticated;
drop trigger if exists limit_listing_watches on public.listing_watches;
create trigger limit_listing_watches
  before insert on public.listing_watches
  for each row execute function public.limit_listing_watches();

-- Listings on sale that fit a watch: of one listing, or for one watch.
create or replace function public.listing_watch_matches(p_listing uuid, p_watch uuid)
returns table (watch_id uuid, listing_id uuid, owner_id uuid, price numeric, currency text)
language sql
stable
security definer
set search_path = public
as $$
  select w.id, l.id, w.owner_id, s.price, coalesce(s.currency::text, 'CZK')
  from public.listings l
  join public.listing_sales s on s.listing_id = l.id and s.status = 'active'
  join public.listing_watches w on w.owner_id <> l.owner_id
  where l.status = 'for_sale'
    and (p_listing is null or l.id = p_listing)
    and (p_watch is null or w.id = p_watch)
    and (w.category is null or w.category = l.category)
    and (w.max_price is null
         or (coalesce(s.currency::text, 'CZK') = w.currency and s.price <= w.max_price))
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

-- The app writes a listing, its price and its place in separate requests, so
-- every one of them asks again whether something fits now.
create or replace function public.report_listing_to_watches()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  item uuid;
  hit record;
begin
  if tg_table_name = 'listings' then
    item := new.id;
  else
    item := new.listing_id;
  end if;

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
      where w.owner_id = hit.owner_id and h.listing_id = item
    ) then
      -- Five a day. What is over the limit is not marked as seen.
      continue when (
        select count(*) from public.member_notifications n
        where n.user_id = hit.owner_id and n.kind = 'listing_match'
          and n.created_at > now() - interval '1 day'
      ) >= 5;
      perform public.notify_member(hit.owner_id, 'watch:' || item, 'listing_match',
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
revoke all on function public.report_listing_to_watches()
  from public, anon, authenticated;

drop trigger if exists report_to_watches on public.listings;
create trigger report_to_watches
  after insert or update of status, title, description, category on public.listings
  for each row execute function public.report_listing_to_watches();
drop trigger if exists report_to_watches on public.listing_sales;
create trigger report_to_watches
  after insert or update of price, currency, status on public.listing_sales
  for each row execute function public.report_listing_to_watches();
drop trigger if exists report_to_watches on public.listing_locations;
create trigger report_to_watches
  after insert or update of city, country on public.listing_locations
  for each row execute function public.report_listing_to_watches();

-- A watch is about new things: what fits on the day it is made counts as seen.
create or replace function public.remember_current_listings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.listing_watch_hits (watch_id, listing_id)
  select m.watch_id, m.listing_id
  from public.listing_watch_matches(null, new.id) m
  on conflict do nothing;
  return null;
exception when others then
  raise warning 'remember_current_listings: %', sqlerrm;
  return null;
end;
$$;
revoke all on function public.remember_current_listings()
  from public, anon, authenticated;
drop trigger if exists remember_current_listings on public.listing_watches;
create trigger remember_current_listings
  after insert on public.listing_watches
  for each row execute function public.remember_current_listings();

-- A listing that is deleted again (also when saving it failed half way) takes
-- its unread alerts with it.
create or replace function public.forget_listing_alerts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.member_notifications n
  using public.listing_watch_hits h
  join public.listing_watches w on w.id = h.watch_id
  where h.listing_id = old.id
    and n.user_id = w.owner_id and n.subject = 'watch:' || old.id
    and n.read_at is null;
  return old;
exception when others then
  raise warning 'forget_listing_alerts: %', sqlerrm;
  return old;
end;
$$;
revoke all on function public.forget_listing_alerts()
  from public, anon, authenticated;
drop trigger if exists forget_listing_alerts on public.listings;
create trigger forget_listing_alerts
  before delete on public.listings
  for each row execute function public.forget_listing_alerts();
