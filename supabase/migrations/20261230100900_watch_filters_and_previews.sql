-- Saved searches follow all filters of the marketplace, now the lowest price and
-- the condition too, and the e-mail about a match shows what was found.
-- Back: drop private.match_preview, put back claim_notifications from
-- 20261230100000 and the functions, checks and index from 20261225110000, then
-- drop the two columns.

alter table public.listing_watches
  add column min_price numeric,
  add column condition text;

alter table public.listing_watches
  drop constraint listing_watches_currency_check,
  drop constraint listing_watches_fields_check,
  add constraint listing_watches_min_price_check
    check (min_price > 0 and min_price <= 1000000000000 and min_price <= coalesce(max_price, min_price)),
  add constraint listing_watches_condition_check
    check (condition in ('new', 'excellent', 'good', 'fair', 'poor')),
  add constraint listing_watches_currency_check check (
    (num_nonnulls(min_price, max_price) = 0) = (currency is null) and currency ~ '^[A-Z]{3}$'
  ),
  add constraint listing_watches_fields_check check (case kind
    when 'ride' then
      num_nonnulls(place, to_place) > 0
      and num_nonnulls(search, category, min_price, max_price, condition, country, duration) = 0
      and perks = '{}'
    when 'job' then
      (num_nonnulls(search, category, place, country, duration) > 0 or perks <> '{}')
      and num_nonnulls(min_price, max_price, condition, to_place, date_from, date_to) = 0
    else
      num_nonnulls(search, category, min_price, max_price, condition, place) > 0
      and num_nonnulls(country, duration, to_place, date_from, date_to) = 0
      and perks = '{}'
  end);

drop index public.listing_watches_once;
create unique index listing_watches_once on public.listing_watches (
  owner_id, kind, lower(coalesce(search, '')), coalesce(category, ''),
  coalesce(max_price, 0), coalesce(currency, ''), lower(coalesce(place, '')),
  coalesce(country, ''), perks, coalesce(duration, ''),
  lower(coalesce(to_place, '')), coalesce(date_from, '-infinity'),
  coalesce(date_to, 'infinity'), coalesce(min_price, 0), coalesce(condition, '')
);

grant insert (min_price, condition), update (min_price, condition)
  on public.listing_watches to authenticated;

-- Another question, or the end of a pause, starts from now.
create or replace function private.arm_watch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.perks := array(select distinct p from unnest(new.perks) p order by p);
  if new.paused_at is not null then
    new.paused_at := coalesce(old.paused_at, now());
  end if;
  if (new.search, new.category, new.min_price, new.max_price, new.currency, new.condition,
      new.place, new.country, new.perks, new.duration, new.to_place, new.date_from, new.date_to)
     is distinct from
     (old.search, old.category, old.min_price, old.max_price, old.currency, old.condition,
      old.place, old.country, old.perks, old.duration, old.to_place, old.date_from, old.date_to)
     or (old.paused_at is not null and new.paused_at is null) then
    new.armed_at := now();
    new.checked_at := now();
  end if;
  return new;
end;
$$;

drop trigger remember_current_listings on public.listing_watches;
create trigger remember_current_listings
  after insert or update of paused_at, search, category, min_price, max_price,
    currency, condition, place
  on public.listing_watches
  for each row when (new.kind in ('listing', 'rental') and new.paused_at is null)
  execute function public.remember_current_listings();

drop trigger report_to_watches on public.listings;
create trigger report_to_watches
  after insert or update of status, title, description, category, condition on public.listings
  for each row execute function public.report_listing_to_watches();

create or replace function public.listing_watch_matches(p_listing uuid, p_watch uuid)
returns table (watch_id uuid, listing_id uuid, owner_id uuid, kind text,
  price numeric, currency text)
language sql
stable
security definer
set search_path = ''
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
    and (w.condition is null or w.condition = l.condition)
    and (w.currency is null or (o.currency = w.currency
      and o.price between coalesce(w.min_price, 0) and coalesce(w.max_price, o.price)))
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

-- What an e-mail about a match shows. Read when it is sent, not when it was
-- found: the photos and the place of an advert are saved after its price, and
-- what was hidden in between must not go out. Null for every other kind.
create function private.match_preview(p_note public.member_notifications)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  item uuid := substring(p_note.subject from '^watch[a-z_]*:([0-9a-f-]{36})$')::uuid;
begin
  if p_note.kind in ('listing_match', 'rental_match') then
    return (
      select jsonb_strip_nulls(jsonb_build_object(
        'photo', l.photos[1],
        'condition', l.condition,
        'place', (select concat_ws(', ', nullif(p.city, ''), nullif(p.country, ''))
                  from public.listing_locations p where p.listing_id = l.id
                  order by p.is_primary desc nulls last limit 1),
        'text', left(l.description, 400),
        'watch', (select w.name from public.listing_watch_hits h
                  join public.listing_watches w on w.id = h.watch_id
                  where h.listing_id = l.id and w.owner_id = p_note.user_id
                    and w.kind || '_match' = p_note.kind
                  order by h.created_at desc, w.id limit 1)))
      from public.listings l where l.id = item and l.status = 'for_sale');
  elsif p_note.kind = 'ride_match' then
    return (
      select jsonb_strip_nulls(jsonb_build_object(
        'date', r.departure_date,
        'time', to_char(r.departure_time, 'HH24:MI'),
        'text', left(r.note, 400),
        'watch', (select w.name from public.watch_hits h
                  join public.listing_watches w on w.id = h.watch_id
                  where h.item_id = r.id and w.owner_id = p_note.user_id
                  order by h.created_at desc, w.id limit 1)))
      from public.rides r where r.id = item and r.cancelled_at is null);
  elsif p_note.kind = 'job_match' then
    return jsonb_build_object('jobs', (
      select coalesce(jsonb_agg(to_jsonb(newest) - 'found'), '[]')
      from (
        select j.id, left(j.title, 120) as title, j.company, j.location, h.created_at as found
        from public.watch_hits h join public.jobs j on j.id = h.item_id
        where h.watch_id = item and j.listed and j.closed_at is null
        order by h.created_at desc, j.relevant_at desc, j.id
        -- No more than were announced; the others the member knows already.
        limit least((p_note.params ->> 'total')::integer, 5)
      ) newest));
  end if;
  return null;
exception when others then
  -- The e-mail goes out without it.
  raise warning 'match_preview: %', sqlerrm;
  return null;
end;
$$;
revoke all on function private.match_preview(public.member_notifications)
  from public, anon, authenticated;

drop function public.claim_notifications(integer, uuid, boolean);

create function public.claim_notifications(
  p_limit integer default 50,
  p_user_id uuid default null,
  p_fresh_only boolean default false
)
returns table (
  id uuid,
  kind text,
  params jsonb,
  link text,
  email text,
  language text,
  unsubscribe_token uuid,
  endpoints text[],
  preview jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed uuid[];
begin
  with ranked as (
    select n.id, n.user_id,
      row_number() over (partition by n.user_id order by n.created_at, n.id) as place
    from public.member_notifications n
    where n.delivered_at is null
      and n.read_at is null
      and n.attempts < case when p_fresh_only then 1 else 3 end
      and n.created_at > pg_catalog.now() - interval '3 days'
      and (p_user_id is null or n.user_id = p_user_id)
  ), waiting as (
    select n.id
    from public.member_notifications n
    where n.delivered_at is null
      and n.id in (
        select r.id
        from ranked r
        where r.place + (
          select count(*)
          from public.member_notifications d
          where d.user_id = r.user_id
            and d.delivered_at > pg_catalog.now() - interval '1 day'
        ) <= 20
      )
    order by n.created_at
    limit least(greatest(p_limit, 1), 100)
    for update skip locked
  ), done as (
    update public.member_notifications n
    set delivered_at = pg_catalog.now(), attempts = n.attempts + 1
    from waiting w
    where n.id = w.id
    returning n.id
  )
  select pg_catalog.array_agg(done.id) into claimed from done;

  insert into public.member_contact (user_id)
  select distinct n.user_id
  from public.member_notifications n
  where n.id = any (claimed)
  on conflict do nothing;

  return query
  select n.id, n.kind, n.params, n.link,
    case when (s.notifications ->> 'email') is distinct from 'false'
         then account.email::text end,
    c.language, c.unsubscribe_token,
    array(
      select p.endpoint
      from public.push_subscriptions p
      where p.user_id = n.user_id
    ),
    private.match_preview(n)
  from public.member_notifications n
  join public.users u on u.id = n.user_id and u.deleted_at is null
  join public.member_contact c on c.user_id = n.user_id
  left join auth.users account
    on account.id = n.user_id and account.email_confirmed_at is not null
  left join public.user_settings s on s.user_id = n.user_id
  where n.id = any (claimed);
end;
$$;

revoke all on function public.claim_notifications(integer, uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.claim_notifications(integer, uuid, boolean)
  to service_role;
