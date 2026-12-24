-- Follow-ups to the rentals and to the review of functions that run with
-- the rights of their owner (docs/security-definer-functions.md).

-- ---------------------------------------------------------------- currencies

-- The same list as src/assets/Common-Currency.json; a unit test compares them.
create function private.is_currency(p_code text) returns boolean
language sql immutable set search_path = '' as $$
  select p_code = any (array[
    'AED', 'AFN', 'ALL', 'AMD', 'ARS', 'AUD', 'AZN', 'BAM', 'BDT', 'BGN', 'BHD', 'BIF',
    'BND', 'BOB', 'BRL', 'BWP', 'BYN', 'BZD', 'CAD', 'CDF', 'CHF', 'CLP', 'CNY', 'COP',
    'CRC', 'CVE', 'CZK', 'DJF', 'DKK', 'DOP', 'DZD', 'EEK', 'EGP', 'ERN', 'ETB', 'EUR',
    'GBP', 'GEL', 'GHS', 'GNF', 'GTQ', 'HKD', 'HNL', 'HRK', 'HUF', 'IDR', 'ILS', 'INR',
    'IQD', 'IRR', 'ISK', 'JMD', 'JOD', 'JPY', 'KES', 'KHR', 'KMF', 'KRW', 'KWD', 'KZT',
    'LBP', 'LKR', 'LTL', 'LVL', 'LYD', 'MAD', 'MDL', 'MGA', 'MKD', 'MMK', 'MOP', 'MUR',
    'MXN', 'MYR', 'MZN', 'NAD', 'NGN', 'NIO', 'NOK', 'NPR', 'NZD', 'OMR', 'PAB', 'PEN',
    'PHP', 'PKR', 'PLN', 'PYG', 'QAR', 'RON', 'RSD', 'RUB', 'RWF', 'SAR', 'SDG', 'SEK',
    'SGD', 'SOS', 'SYP', 'THB', 'TND', 'TOP', 'TRY', 'TTD', 'TWD', 'TZS', 'UAH', 'UGX',
    'USD', 'UYU', 'UZS', 'VEF', 'VND', 'XAF', 'XOF', 'YER', 'ZAR', 'ZMK', 'ZWL'
  ]);
$$;
revoke all on function private.is_currency(text) from public;

-- Requests copy the currency of the offer, so this is the only way in. Rows
-- that are already there are left alone until somebody saves them again.
create function private.clean_rental_offer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.currency := upper(btrim(new.currency));
  if private.is_currency(new.currency) is not true then
    raise exception 'rental_offer' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.clean_rental_offer() from public;
create trigger clean_rental_offer before insert or update of currency
  on public.listing_rentals
  for each row execute function private.clean_rental_offer();

-- ---------------------------------------------------------------- data export

create or replace function public.export_my_data() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    set search_path = public, pg_temp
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
    -- The whole story of my rentals. Who did what is said without the id of the
    -- other person, which is in "rentals" already.
    'rental_events', (select jsonb_agg((to_jsonb(v) - 'actor_id') || jsonb_build_object(
        'by', case when v.actor_id = me then 'me'
                   when v.actor_id is null then 'site or former member'
                   else 'other' end) order by v.id)
      from rental_events v
      where v.actor_id = me or exists (select 1 from rentals r
        where r.id = v.rental_id and me in (r.owner_id, r.borrower_id))),
    'rental_photos', (select jsonb_agg(o.name order by o.name) from storage.objects o
      where o.bucket_id = 'rental-photos' and o.name like '%/%-' || me || '-%')
  );
end;
$$;

-- ---------------------------------------------------------------- photos

-- Storage believes what the sender says about a file. Photos of rentals now
-- come only from api/rental-photo, which draws them again; members cannot write
-- to the bucket themselves, not even through a signed upload link.
drop policy rental_photos_add on storage.objects;
drop policy rental_photos_only_add on storage.objects;
create policy rental_photos_only_add on storage.objects as restrictive
  for insert to anon, authenticated
  with check (bucket_id is distinct from 'rental-photos');

create table private.rental_photo_slots (
  name text primary key,
  created_at timestamptz not null default now()
);
alter table private.rental_photo_slots enable row level security;
revoke all on private.rental_photo_slots from public, anon, authenticated;

create or replace function private.rental_photo(p_name text, p_action text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  part text[] := regexp_match(p_name,
    '^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/(handover|return)-([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$');
  state text;
begin
  if me is null or part is null then
    return false;
  end if;
  select r.status into state from public.rentals r
  where r.id = part[1]::uuid and me in (r.owner_id, r.borrower_id);
  if state is null then
    return false;
  end if;
  if p_action = 'read' then
    return true;
  end if;
  -- Not while they may still be needed to settle the return.
  return p_action = 'delete' and part[3] = me::text
    and state not in ('active', 'returned');
end;
$$;

/**
 * Whether the caller may add a photo, and under which name. The place is kept
 * for ten minutes, so uploads at the same time cannot exceed the limit.
 */
create function public.reserve_rental_photo(p_rental uuid, p_stage text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  state text;
  start text := p_rental || '/' || p_stage || '-' || me || '-';
  made text;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select r.status into state from public.rentals r
  where r.id = p_rental and me in (r.owner_id, r.borrower_id) for update;
  if state is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if not coalesce(state = any (case p_stage
      when 'handover' then array['approved', 'active']
      when 'return' then array['active', 'returned'] end), false) then
    raise exception 'rental_state' using errcode = '23514';
  end if;
  perform public.count_write(me::text, 'rental_photos', 60, 120);
  delete from private.rental_photo_slots s where s.created_at < now() - interval '10 minutes';
  if (select count(*) from (
        select o.name from storage.objects o
        where o.bucket_id = 'rental-photos' and o.name like start || '%'
        union
        select s.name from private.rental_photo_slots s where s.name like start || '%'
      ) taken) >= 10 then
    raise exception 'rental_limit' using errcode = '23514';
  end if;
  made := start || gen_random_uuid() || '.jpg';
  insert into private.rental_photo_slots (name) values (made);
  return made;
end;
$$;
revoke all on function public.reserve_rental_photo(uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_rental_photo(uuid, text) to authenticated;

-- ---------------------------------------------------------------- review

-- A hidden member is known only through something they did themselves. An empty
-- conversation or a plan can be made by anybody who has kept their id.
create or replace function private.deals_with(p_member uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $function$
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
    or exists (select 1 from public.travel_plans p
               where p.owner_id = p_member
                 and (select auth.uid())::text = any (p.participant_ids))
    or exists (select 1 from public.rentals r
               where (r.owner_id = (select auth.uid()) and r.borrower_id = p_member)
                  or (r.borrower_id = (select auth.uid()) and r.owner_id = p_member))
  );
$function$;

-- The badge on a profile is as public as the profile itself.
create or replace function public.get_referral_count(uid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int
  from public.referrals r
  join public.users u on u.id = r.referrer_id
  where r.referrer_id = uid and u.deleted_at is null
    and (u.is_visible_in_community is true or u.id = (select auth.uid())
         or private.deals_with(u.id));
$$;

-- Who withdrew an application no longer wants to be contacted about it.
create or replace function public.get_applicant_contacts(p_job_id uuid)
returns table (applicant_id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select a.applicant_id, u.email
  from public.applications a
  join public.jobs j on j.id = a.job_id
  join public.users u on u.id = a.applicant_id
  where a.job_id = p_job_id and j.author_id = (select auth.uid())
    and upper(a.status::text) <> 'WITHDRAWN';
$$;

-- Postgres looks for tables among the temporary ones first unless they are
-- named last. Members cannot create any over the API; this makes it certain
-- that it would not matter.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    where p.prosecdef and p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
      and p.proconfig && array['search_path=public', 'search_path="public"']
      and not exists (select 1 from pg_catalog.pg_depend d
                      where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('alter function %s set search_path = public, pg_temp', f);
  end loop;
end;
$$;
