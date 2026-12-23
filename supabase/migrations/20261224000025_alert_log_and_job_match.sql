-- 1. Alerts are counted where deleting a listing cannot take them back, or a
--    listing made and deleted again and again would write to people without end.
create table if not exists public.listing_alert_log (
  user_id uuid not null references public.users(id) on delete cascade,
  seller_id uuid references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists listing_alert_log_user
  on public.listing_alert_log (user_id, created_at);
create index if not exists listing_alert_log_seller
  on public.listing_alert_log (seller_id);
alter table public.listing_alert_log enable row level security;
revoke all on public.listing_alert_log from public, anon, authenticated;
grant all on public.listing_alert_log to service_role;

create or replace function public.report_listing_to_watches()
returns trigger
language plpgsql
security definer
set search_path = public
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
      where w.owner_id = hit.owner_id and h.listing_id = item
    ) then
      -- Five a day, two of them from one seller. What is over the limit is not
      -- marked as seen.
      continue when (
        select count(*) >= 5 or count(*) filter (where a.seller_id = seller) >= 2
        from public.listing_alert_log a
        where a.user_id = hit.owner_id and a.created_at > now() - interval '1 day'
      );
      insert into public.listing_alert_log (user_id, seller_id)
      values (hit.owner_id, seller);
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

-- 2. The rating of one business is not shown at another of the same name.
create or replace function public.employer_for_job(
  p_company text,
  p_country text default null,
  p_location text default null
) returns table (slug text, rating float8, review_count int)
language sql
stable
security definer
set search_path = public
as $$
  with named as (
    select p.slug, p.rating, p.review_count, e.town_key
    from public.employers e
    join public.public_employers p on p.id = e.id
    where e.name_key = public.employer_name_key(left(p_company, 100))
      and (p_country is null or e.country_code = upper(p_country))
  ), here as (
    select * from named n
    where position(' ' || n.town_key || ' ' in
      ' ' || public.employer_name_key(left(p_location, 200)) || ' ') > 0
  ), chosen as (
    select * from here
    union all
    -- An advert that names a place needs a review from that place.
    select * from named
    where p_country is not null
      and public.employer_name_key(left(p_location, 200)) = ''
  )
  select c.slug, c.rating, c.review_count from chosen c
  where (select count(*) from chosen) = 1;
$$;
revoke all on function public.employer_for_job(text, text, text) from public;
grant execute on function public.employer_for_job(text, text, text) to anon, authenticated;
