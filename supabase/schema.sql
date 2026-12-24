-- The live schema (public and private) without data, after migration
-- 20261224000037_accept_only_with_handover.sql. For reading and for building a
-- new database; never run it against production. See README, Backup and restore.

--
-- PostgreSQL database dump
--



SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: private; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA private;


--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: can_manage_group_members(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.can_manage_group_members(p_group_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = p_group_id
      AND (
        g.owner_id = (SELECT auth.uid())
        OR private.is_group_admin(p_group_id)
      )
  );
$$;


--
-- Name: is_group_admin(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.is_group_admin(p_group_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = p_group_id
      AND gm.user_id = (SELECT auth.uid())
      AND gm.role = 'ADMIN'
  );
$$;


--
-- Name: is_group_member(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.is_group_member(p_group_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = p_group_id
      AND gm.user_id = (SELECT auth.uid())
  );
$$;


--
-- Name: is_group_public(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.is_group_public(p_group_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = p_group_id
      AND g.is_public IS TRUE
  );
$$;


--
-- Name: accept_offer(uuid, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.accept_offer(p_offer_id uuid, p_price numeric, p_currency text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  target uuid;
  item record;
  offer record;
  agreed numeric;
  transfer uuid;
begin
  select o.listing_id into target
  from public.listing_offers o
  where o.id = p_offer_id and caller in (o.buyer_id, o.seller_id);
  if target is null then
    raise exception 'Offer not found' using errcode = '42501';
  end if;

  -- Listing first: two offers on one item cannot be accepted at once.
  select l.id, l.owner_id, l.status::text as status into item
  from public.listings l where l.id = target for update;
  select o.* into offer
  from public.listing_offers o where o.id = p_offer_id for update;

  if item.status is distinct from 'for_sale' or offer.status::text <> 'pending' then
    raise exception 'This offer is no longer open' using errcode = '23514';
  end if;

  if caller = item.owner_id then
    agreed := offer.offered_price;
  elsif caller = offer.buyer_id and offer.counter_price is not null then
    agreed := offer.counter_price;
  else
    raise exception 'Only the seller can accept this offer' using errcode = '42501';
  end if;
  if p_price is distinct from agreed
     or (p_currency is not null and p_currency is distinct from offer.currency::text) then
    raise exception 'The price has changed in the meantime' using errcode = '23514';
  end if;

  update public.listing_offers
  set status = 'accepted', offered_price = agreed
  where id = p_offer_id;

  -- Buyer, price and e-mail are filled in from the offer by the guard.
  insert into public.listing_transfers
    (listing_id, offer_id, seller_id, buyer_id, buyer_email, final_price, currency)
  values
    (target, p_offer_id, item.owner_id, offer.buyer_id, '', agreed, offer.currency)
  returning id into transfer;
  return transfer;
end;
$$;


--
-- Name: answer_ride_request(uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.answer_ride_request(p_request_id uuid, p_accept boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: applications_need_open_job(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.applications_need_open_job() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request() and exists (
    select 1 from public.jobs j
    where j.id = new.job_id
      and (j.closed_at is not null or j.valid_until < current_date)
  ) then
    raise exception 'This job is no longer open' using errcode = '23514';
  end if;
  return new;
end;
$$;


--
-- Name: applications_stay_withdrawn(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.applications_stay_withdrawn() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request()
     and upper(old.status) = 'WITHDRAWN'
     and new.status is distinct from old.status
     and auth.uid() is distinct from old.applicant_id then
    raise exception 'This application was withdrawn' using errcode = '42501';
  end if;
  return new;
end;
$$;


--
-- Name: apply_listing_transfer(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.apply_listing_transfer() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    if new.status::text = 'pending' then
      update public.listings
      set status = 'pending_transfer'
      where id = new.listing_id and status::text = 'for_sale';
    end if;
    return new;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status::text = 'completed' then
    -- The buyer becomes the owner of an item that is no longer on sale.
    update public.listings
    set owner_id = new.buyer_id, status = 'owned'
    where id = new.listing_id;

    update public.listing_sales
    set status = 'sold'
    where listing_id = new.listing_id and status::text = 'active';

    update public.listing_offers
    set status = 'rejected'
    where listing_id = new.listing_id
      and status::text = 'pending'
      and id is distinct from new.offer_id;
  elsif new.status::text = 'cancelled' then
    update public.listings
    set status = 'for_sale'
    where id = new.listing_id and status::text = 'pending_transfer';

    -- The deal is off, so the buyer can make a new offer.
    update public.listing_offers
    set status = 'cancelled'
    where id = new.offer_id and status::text = 'accepted';
  end if;

  return new;
end;
$$;


--
-- Name: approved_employer_reviews(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.approved_employer_reviews() RETURNS TABLE(id uuid, employer_slug text, worked_from date, worked_to date, role text, rating_pay smallint, rating_conditions smallint, rating_accommodation smallint, would_return boolean, text text, employer_reply text, approved_at timestamp with time zone, author_name text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select
    r.id, e.slug, r.worked_from, r.worked_to, r.role,
    r.rating_pay, r.rating_conditions, r.rating_accommodation, r.would_return,
    r.text, r.employer_reply, r.approved_at,
    case when r.show_name and u.deleted_at is null
      then coalesce(nullif(u.display_name, ''), u.name) end
  from public.employer_reviews r
  join public.employers e on e.id = r.employer_id
  join public.users u on u.id = r.author_id
  where r.status = 'approved';
$$;


--
-- Name: approved_employers(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.approved_employers() RETURNS TABLE(id uuid, slug text, name text, town text, country_code text, kind text, review_count integer, rating double precision, rating_pay double precision, rating_conditions double precision, rating_accommodation double precision, would_return_count integer, updated_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select
    e.id, e.slug, e.name, e.town, e.country_code, e.kind,
    count(*)::int,
    round(avg(
      (r.rating_pay + r.rating_conditions + coalesce(r.rating_accommodation, 0))::numeric
      / (2 + (r.rating_accommodation is not null)::int)
    ), 1)::float8,
    round(avg(r.rating_pay), 1)::float8,
    round(avg(r.rating_conditions), 1)::float8,
    round(avg(r.rating_accommodation), 1)::float8,
    (count(*) filter (where r.would_return))::int,
    max(r.approved_at)
  from public.employers e
  join public.employer_reviews r on r.employer_id = e.id and r.status = 'approved'
  group by e.id;
$$;


--
-- Name: claim_newsletter_confirmation(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.claim_newsletter_confirmation(p_email text) RETURNS uuid
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  update public.newsletter_subscribers
  set confirm_sent_at = now()
  where lower(email) = lower(btrim(p_email))
    and confirmed_at is null and unsubscribed_at is null
    and (confirm_sent_at is null or confirm_sent_at < now() - interval '1 day')
  returning unsubscribe_token;
$$;


--
-- Name: claim_notifications(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.claim_notifications(p_limit integer DEFAULT 50) RETURNS TABLE(id uuid, kind text, params jsonb, link text, email text, language text, unsubscribe_token uuid, endpoints text[])
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare claimed uuid[];
begin
  with ranked as (
    select n.id, n.user_id,
      row_number() over (partition by n.user_id order by n.created_at, n.id) as place
    from public.member_notifications n
    where n.delivered_at is null and n.read_at is null and n.attempts < 3
      and n.created_at > now() - interval '3 days'
  ), waiting as (
    select n.id from public.member_notifications n
    where n.delivered_at is null
      and n.id in (
        select r.id from ranked r
        -- Nobody gets more than 20 a day, whatever the other side does.
        where r.place + (select count(*) from public.member_notifications d
                         where d.user_id = r.user_id
                           and d.delivered_at > now() - interval '1 day') <= 20
      )
    order by n.created_at
    limit least(greatest(p_limit, 1), 100)
    for update skip locked
  ), done as (
    update public.member_notifications n
    set delivered_at = now(), attempts = n.attempts + 1
    from waiting w where n.id = w.id
    returning n.id
  )
  select array_agg(done.id) into claimed from done;

  insert into public.member_contact (user_id)
  select distinct n.user_id from public.member_notifications n
  where n.id = any (claimed)
  on conflict do nothing;

  return query
  select n.id, n.kind, n.params, n.link,
    case when (s.notifications ->> 'email') is distinct from 'false'
         then account.email::text end,
    c.language, c.unsubscribe_token,
    array(select p.endpoint from public.push_subscriptions p where p.user_id = n.user_id)
  from public.member_notifications n
  join public.users u on u.id = n.user_id and u.deleted_at is null
  join public.member_contact c on c.user_id = n.user_id
  left join auth.users account
    on account.id = n.user_id and account.email_confirmed_at is not null
  left join public.user_settings s on s.user_id = n.user_id
  where n.id = any (claimed);
end;
$$;


--
-- Name: clean_alert_filters(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.clean_alert_filters(p jsonb) RETURNS jsonb
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  select case when jsonb_typeof(p) = 'object' then (
    select jsonb_object_agg(e.key, left(btrim(e.value #>> '{}'), 100))
    from jsonb_each(p) e
    where e.key in ('q', 'country', 'category', 'location', 'perks')
      and jsonb_typeof(e.value) = 'string'
      and btrim(e.value #>> '{}') <> ''
  ) end;
$$;


--
-- Name: close_offers_of_deleted_listing(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.close_offers_of_deleted_listing() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  update public.listing_offers
  set status = 'rejected'
  where listing_id = new.id and status::text = 'pending';
  return null;
end;
$$;


--
-- Name: conversation_follows_messages(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.conversation_follows_messages() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  update public.conversations c
  set last_message = new.text,
      last_message_sender_id = new.sender_id,
      last_message_at = new.created_at,
      unread_by = array_remove(c.participant_ids, new.sender_id::text)
  where c.id = new.conversation_id;
  return null;
end;
$$;


--
-- Name: count_ride_seats(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.count_ride_seats() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare target uuid := case when tg_op = 'DELETE' then old.ride_id else new.ride_id end;
begin
  update public.rides r
  set seats_taken = (select coalesce(sum(q.seats), 0) from public.ride_requests q
                     where q.ride_id = target and q.status = 'accepted')
  where r.id = target;
  return null;
end;
$$;


--
-- Name: count_write(text, text, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.count_write(p_writer text, p_action text, p_per_hour integer, p_per_day integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  hour_count integer;
  day_count integer;
begin
  -- Two requests at once must not both be the last one allowed.
  perform pg_advisory_xact_lock(hashtextextended(p_writer || ':' || p_action, 0));
  delete from public.write_log w
  where w.writer = p_writer and w.created_at < now() - interval '1 day';
  select count(*) filter (where w.created_at > now() - interval '1 hour'), count(*)
    into hour_count, day_count
  from public.write_log w
  where w.writer = p_writer and w.action = p_action;
  if hour_count >= p_per_hour or day_count >= p_per_day then
    raise exception 'too_many_writes' using errcode = 'PT429';
  end if;
  insert into public.write_log (writer, action) values (p_writer, p_action);
end;
$$;


--
-- Name: delete_my_account(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_my_account() RETURNS void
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


--
-- Name: delete_push_subscription(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_push_subscription(p_endpoint text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  delete from public.push_subscriptions
  where endpoint = p_endpoint and user_id = auth.uid();
$$;


--
-- Name: derive_job_fields(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.derive_job_fields() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    new.country := coalesce(new.country, public.job_country(new.location, new.apply_url));
  elsif new.country is not distinct from old.country
    and (new.location is distinct from old.location or new.apply_url is distinct from old.apply_url)
  then
    new.country := public.job_country(new.location, new.apply_url);
  end if;

  new.perks := public.job_perks(new.title, new.description);
  if new.source is null then
    -- A member ticked the box themselves; keep the two in step.
    if new.accommodation and not ('accommodation' = any (new.perks)) then
      new.perks := new.perks || 'accommodation'::text;
    elsif new.accommodation is false then
      new.perks := array_remove(new.perks, 'accommodation');
    end if;
  else
    new.accommodation := 'accommodation' = any (new.perks);
  end if;
  return new;
end;
$$;


--
-- Name: drives_ride(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.drives_ride(p_ride uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.rides r where r.id = p_ride and r.driver_id = auth.uid()
  );
$$;


--
-- Name: earliest_today(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.earliest_today() RETURNS date
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select ((now() at time zone 'UTC') - interval '12 hours')::date;
$$;


--
-- Name: employer_for_job(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.employer_for_job(p_company text, p_country text DEFAULT NULL::text, p_location text DEFAULT NULL::text) RETURNS TABLE(slug text, rating double precision, review_count integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: employer_name_key(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.employer_name_key(value text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $_$
  select btrim(regexp_replace(
    translate(lower(normalize(coalesce(value, ''), NFKC)), '''’‘`´', ''),
    '[[:space:].,;:!?"“”„«»()\[\]{}<>&/\\|_+*#%@=~^$-]+', ' ', 'g'));
$_$;


--
-- Name: employer_without_reviews_goes(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.employer_without_reviews_goes() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  -- The lock makes a review being written at this moment visible below.
  perform 1 from public.employers e where e.id = old.employer_id for update;
  delete from public.employers e
  where e.id = old.employer_id
    and not exists (select 1 from public.employer_reviews r where r.employer_id = e.id);
  return null;
end;
$$;


--
-- Name: export_my_data(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.export_my_data() RETURNS jsonb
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
      from employer_reviews r where r.author_id = me)
  );
end;
$$;


--
-- Name: forget_listing_alerts(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.forget_listing_alerts() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: forget_old_writes(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.forget_old_writes() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if random() < 0.02 then
    delete from public.write_log where ctid = any (array(
      select w.ctid from public.write_log w
      where w.created_at < now() - interval '1 day'
      for update skip locked));
  end if;
  return null;
end;
$$;


--
-- Name: forget_writes_of_member(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.forget_writes_of_member() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  delete from public.write_log where writer = old.id::text;
  return null;
end;
$$;


--
-- Name: get_applicant_contacts(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_applicant_contacts(p_job_id uuid) RETURNS TABLE(applicant_id uuid, email text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select a.applicant_id, u.email
  from public.applications a
  join public.jobs j on j.id = a.job_id
  join public.users u on u.id = a.applicant_id
  where a.job_id = p_job_id and j.author_id = auth.uid();
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    profile_data jsonb DEFAULT '{}'::jsonb,
    is_visible_in_community boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    display_name text,
    first_name text,
    last_name text,
    bio text,
    location text,
    nationality text,
    date_of_birth date,
    profile_picture text,
    role text DEFAULT 'USER'::text,
    travel_experience text DEFAULT 'beginner'::text,
    last_login timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    CONSTRAINT users_role_check CHECK ((role = ANY (ARRAY['USER'::text, 'ADMIN'::text, 'MODERATOR'::text]))),
    CONSTRAINT users_travel_experience_check CHECK ((travel_experience = ANY (ARRAY['beginner'::text, 'intermediate'::text, 'advanced'::text, 'expert'::text])))
);


--
-- Name: get_my_profile(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_my_profile() RETURNS SETOF public.users
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select * from public.users where id = auth.uid();
$$;


--
-- Name: get_public_profiles(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_public_profiles(result_limit integer DEFAULT 24) RETURNS SETOF public.users
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select (public.public_user_row(u)).*
  from (
    select * from public.users
    where is_visible_in_community is true and deleted_at is null
    order by created_at desc nulls last
    limit least(greatest(coalesce(result_limit, 24), 1), 500)
  ) u;
$$;


--
-- Name: get_referral_count(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_referral_count(uid uuid) RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select count(*)::int
  from public.referrals
  where referrer_id = uid;
$$;


--
-- Name: get_user_profile(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_user_profile(p_user_id uuid) RETURNS SETOF public.users
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select (public.public_user_row(u)).*
  from public.users u
  where u.id = p_user_id and u.deleted_at is null;
$$;


--
-- Name: get_user_rating(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_user_rating(user_uuid uuid) RETURNS TABLE(average_rating numeric, review_count bigint)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ROUND(AVG(r.rating)::numeric, 2) as average_rating,
    COUNT(r.id) as review_count
  FROM public.reviews r
  WHERE r.reviewed_id = user_uuid;
END;
$$;


--
-- Name: guard_applications_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_applications_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  job_author uuid;
  old_status text;
  new_status text;
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.applicant_id is distinct from caller then
      raise exception 'You can only apply as yourself' using errcode = '42501';
    end if;
    -- Keep whatever casing the client uses for the initial state.
    if new.status is not null and upper(new.status::text) <> 'PENDING' then
      raise exception 'A new application starts as pending'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.job_id is distinct from old.job_id
     or new.applicant_id is distinct from old.applicant_id then
    raise exception 'An application cannot be moved to another job or person'
      using errcode = '42501';
  end if;

  select j.author_id into job_author from public.jobs j where j.id = old.job_id;
  old_status := upper(coalesce(old.status::text, 'PENDING'));
  new_status := upper(coalesce(new.status::text, 'PENDING'));

  if caller = old.applicant_id then
    -- The applicant may edit, withdraw, or apply again after withdrawing.
    if new_status <> old_status
       and not (new_status = 'WITHDRAWN'
                or (old_status = 'WITHDRAWN' and new_status = 'PENDING')) then
      raise exception 'Only the employer can accept or reject an application'
        using errcode = '42501';
    end if;
  elsif caller = job_author then
    if new.cover_letter is distinct from old.cover_letter
       or new.resume_url is distinct from old.resume_url then
      raise exception 'The employer cannot edit an application'
        using errcode = '42501';
    end if;
    if new_status = 'WITHDRAWN' and old_status <> 'WITHDRAWN' then
      raise exception 'Only the applicant can withdraw an application'
        using errcode = '42501';
    end if;
  else
    raise exception 'Only the applicant or the employer can change an application'
      using errcode = '42501';
  end if;

  return new;
end;
$$;


--
-- Name: guard_conversations_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_conversations_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  -- Depth 2 is the trigger above.
  if not public.is_end_user_request() or pg_trigger_depth() > 1 then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not (auth.uid()::text = any (new.participant_ids::text[])) then
      raise exception 'You can only start a conversation you take part in'
        using errcode = '42501';
    end if;
    new.last_message := '';
    new.last_message_sender_id := null;
    new.last_message_at := now();
    new.unread_by := '{}';
    return new;
  end if;

  if new.participant_ids is distinct from old.participant_ids then
    raise exception 'The participants of a conversation cannot be changed'
      using errcode = '42501';
  end if;
  -- Members may only mark it as read for themselves. Anything else is put
  -- back quietly: open tabs with the previous version still send it.
  if not (auth.uid()::text = any (coalesce(new.unread_by, '{}'))) then
    old.unread_by := array_remove(old.unread_by, auth.uid()::text);
  end if;
  old.updated_at := new.updated_at;
  return old;
end;
$$;


--
-- Name: guard_listing_offers_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_listing_offers_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  listing_owner uuid;
  listing_status text;
  caller uuid := auth.uid();
  terms_changed boolean;
begin
  select l.owner_id, l.status::text into listing_owner, listing_status
  from public.listings l
  where l.id = new.listing_id;

  if tg_op = 'INSERT' then
    new.seller_id := listing_owner;
  end if;

  -- Changes made by the transfer trigger are already authorised.
  if not public.is_end_user_request() or pg_trigger_depth() > 1 then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.buyer_id is distinct from caller then
      raise exception 'An offer can only be made by the signed-in user'
        using errcode = '42501';
    end if;
    if listing_owner is null then
      raise exception 'Listing not found' using errcode = '23503';
    end if;
    if listing_owner = caller then
      raise exception 'You cannot make an offer on your own listing'
        using errcode = '42501';
    end if;
    if listing_status is distinct from 'for_sale' then
      raise exception 'This listing is not for sale' using errcode = '23514';
    end if;
    if new.offered_price is null or new.offered_price <= 0 then
      raise exception 'The offered price must be greater than zero'
        using errcode = '23514';
    end if;
    new.status := 'pending';
    new.counter_price := null;
    new.counter_message := null;
    new.counter_at := null;
    return new;
  end if;

  if new.listing_id is distinct from old.listing_id
     or new.buyer_id is distinct from old.buyer_id
     or new.seller_id is distinct from old.seller_id then
    raise exception 'An offer cannot be moved to another listing or person'
      using errcode = '42501';
  end if;

  terms_changed := new.offered_price is distinct from old.offered_price
    or new.currency is distinct from old.currency
    or new.message is distinct from old.message;

  if caller = old.buyer_id then
    -- The buyer may accept exactly the price the seller asked for, revise a
    -- pending offer or withdraw it. Nothing else.
    if new.status::text = 'accepted' and old.status::text = 'pending'
       and old.counter_price is not null
       and new.offered_price = old.counter_price
       and new.currency is not distinct from old.currency
       and new.message is not distinct from old.message then
      new.counter_price := old.counter_price;
      new.counter_message := old.counter_message;
      new.counter_at := old.counter_at;
      return new;
    end if;
    if new.status is distinct from old.status
       and not (old.status::text = 'pending'
                and new.status::text in ('withdrawn', 'cancelled')) then
      raise exception 'Only the seller can accept or reject an offer'
        using errcode = '42501';
    end if;
    if terms_changed and old.status::text is distinct from 'pending' then
      raise exception 'An offer can only be changed while it is pending'
        using errcode = '42501';
    end if;
    if new.offered_price is null or new.offered_price <= 0 then
      raise exception 'The offered price must be greater than zero'
        using errcode = '23514';
    end if;
    -- A new price answers the seller's one; otherwise it stays as it was.
    new.counter_price := case when terms_changed then null else old.counter_price end;
    new.counter_message := case when terms_changed then null else old.counter_message end;
    new.counter_at := case when terms_changed then null else old.counter_at end;
  elsif caller = old.seller_id and caller = listing_owner then
    -- The seller decides on the offer but never edits its terms.
    if terms_changed then
      raise exception 'The seller cannot change the terms of an offer'
        using errcode = '42501';
    end if;
    if new.status is distinct from old.status
       and not (old.status::text = 'pending'
                and new.status::text in ('accepted', 'rejected')) then
      raise exception 'Only a pending offer can be accepted or rejected'
        using errcode = '42501';
    end if;
    if new.counter_price is distinct from old.counter_price
       or new.counter_message is distinct from old.counter_message then
      if old.status::text is distinct from 'pending'
         or listing_status is distinct from 'for_sale'
         or new.counter_price is null then
        raise exception 'Another price can only be suggested for a pending offer'
          using errcode = '42501';
      end if;
      new.counter_at := now();
    else
      new.counter_at := old.counter_at;
    end if;
  else
    raise exception 'Only the buyer or the seller can change an offer'
      using errcode = '42501';
  end if;

  return new;
end;
$$;


--
-- Name: guard_listing_transfers_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_listing_transfers_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  listing_owner uuid;
  offer record;
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    select l.owner_id into listing_owner
    from public.listings l where l.id = new.listing_id;

    select o.id, o.listing_id, o.buyer_id, o.offered_price, o.currency,
           o.status::text as status, o.counter_price
    into offer
    from public.listing_offers o
    where o.id = new.offer_id;

    if new.seller_id is distinct from listing_owner
       or not (caller = listing_owner
               or (caller = offer.buyer_id
                   and offer.counter_price is not null
                   and offer.counter_price = offer.offered_price)) then
      raise exception 'Only the owner of the listing can start a transfer'
        using errcode = '42501';
    end if;

    if offer.id is null
       or offer.listing_id is distinct from new.listing_id
       or offer.status is distinct from 'accepted' then
      raise exception 'A transfer needs an accepted offer on this listing'
        using errcode = '23514';
    end if;

    if exists (
      select 1 from public.listing_transfers t
      where t.listing_id = new.listing_id and t.status::text = 'pending'
    ) then
      raise exception 'This listing already has a transfer in progress'
        using errcode = '23505';
    end if;

    -- Terms come from the accepted offer, never from the request.
    new.buyer_id := offer.buyer_id;
    new.final_price := offer.offered_price;
    new.currency := coalesce(offer.currency, new.currency);
    new.buyer_email := coalesce(
      (select u.email from public.users u where u.id = offer.buyer_id),
      ''
    );
    new.status := 'pending';
    new.buyer_confirmed := false;
    new.seller_confirmed := false;
    new.completed_at := null;
    return new;
  end if;

  if caller is distinct from old.buyer_id
     and caller is distinct from old.seller_id then
    raise exception 'Only the buyer or the seller can change a transfer'
      using errcode = '42501';
  end if;

  -- A finished transfer is final. Repeating its current state is harmless.
  if old.status::text is distinct from 'pending' then
    if new.status is distinct from old.status then
      raise exception 'This transfer is already %', old.status
        using errcode = '42501';
    end if;
    return old;
  end if;

  if new.listing_id is distinct from old.listing_id
     or new.seller_id is distinct from old.seller_id
     or new.buyer_id is distinct from old.buyer_id
     or new.offer_id is distinct from old.offer_id
     or new.final_price is distinct from old.final_price
     or new.currency is distinct from old.currency
     or new.buyer_email is distinct from old.buyer_email then
    raise exception 'The parties and terms of a transfer cannot be changed'
      using errcode = '42501';
  end if;

  -- Each side can only give its own confirmation, and cannot take it back.
  if new.buyer_confirmed is distinct from old.buyer_confirmed
     and (caller is distinct from old.buyer_id
          or new.buyer_confirmed is not true) then
    raise exception 'Only the buyer can confirm for the buyer'
      using errcode = '42501';
  end if;
  if new.seller_confirmed is distinct from old.seller_confirmed
     and (caller is distinct from old.seller_id
          or new.seller_confirmed is not true) then
    raise exception 'Only the seller can confirm for the seller'
      using errcode = '42501';
  end if;

  if new.status::text = 'cancelled' then
    new.completed_at := null;
    return new;
  end if;

  if new.status::text not in ('pending', 'completed') then
    raise exception 'Unknown transfer status %', new.status
      using errcode = '23514';
  end if;

  -- Completion is a consequence of both confirmations, not a request.
  if new.buyer_confirmed is true and new.seller_confirmed is true then
    new.status := 'completed';
    new.completed_at := now();
  elsif new.status::text = 'completed' then
    raise exception 'Both parties must confirm before the transfer completes'
      using errcode = '42501';
  else
    new.completed_at := null;
  end if;

  return new;
end;
$$;


--
-- Name: guard_listings_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_listings_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.owner_id is distinct from auth.uid() then
      raise exception 'A listing can only be created for the signed-in user'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- pg_trigger_depth() > 1 means the change comes from the transfer trigger,
  -- which is the only legitimate way ownership changes hands.
  if pg_trigger_depth() < 2 then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Ownership changes only when a transfer is completed'
        using errcode = '42501';
    end if;
    if new.status is distinct from old.status
       and new.status::text <> 'pending_transfer'
       and exists (select 1 from public.listing_transfers t
                   where t.listing_id = new.id and t.status::text = 'pending') then
      raise exception 'Cancel the transfer in progress first'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;


--
-- Name: guard_member_stays(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_member_stays() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: guard_messages_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_messages_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.sender_id is distinct from auth.uid() then
      raise exception 'A message can only be sent as the signed-in user'
        using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.conversations c
      where c.id = new.conversation_id
        and auth.uid()::text = any (c.participant_ids::text[])
    ) then
      raise exception 'You are not part of this conversation'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.conversation_id is distinct from old.conversation_id
     or new.sender_id is distinct from old.sender_id then
    raise exception 'A message cannot be moved or reassigned'
      using errcode = '42501';
  end if;

  -- Other participants may mark a message as read, nothing more.
  if auth.uid() is distinct from old.sender_id
     and (new.text is distinct from old.text
          or to_jsonb(new.attachments) is distinct from to_jsonb(old.attachments)
          or new.created_at is distinct from old.created_at) then
    raise exception 'Only the sender can edit a message'
      using errcode = '42501';
  end if;

  return new;
end;
$$;


--
-- Name: guard_offer_acceptance(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_offer_acceptance() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('anon', 'authenticated') then
    raise exception 'Accept an offer with accept_offer()' using errcode = '42501';
  end if;
  return new;
end;
$$;


--
-- Name: guard_reviews_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_reviews_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.reviewer_id is distinct from auth.uid() then
      raise exception 'A review can only be written by the signed-in user'
        using errcode = '42501';
    end if;
    if new.reviewed_id = new.reviewer_id then
      raise exception 'You cannot review yourself' using errcode = '42501';
    end if;
    if not (
      (new.context_type = 'LISTING' and exists (
        select 1 from public.listing_transfers t
        where t.listing_id = new.context_id and t.status::text = 'completed'
          and ((t.buyer_id = new.reviewer_id and t.seller_id = new.reviewed_id)
               or (t.seller_id = new.reviewer_id and t.buyer_id = new.reviewed_id))
      ))
      or (new.context_type = 'JOB' and exists (
        select 1 from public.applications a
        join public.jobs j on j.id = a.job_id
        where a.job_id = new.context_id and a.status = 'ACCEPTED'
          and ((a.applicant_id = new.reviewer_id and j.author_id = new.reviewed_id)
               or (j.author_id = new.reviewer_id and a.applicant_id = new.reviewed_id))
      ))
    ) then
      raise exception 'You can only review somebody you made a deal with'
        using errcode = '42501';
    end if;
    if char_length(coalesce(new.comment, '')) > 1000 then
      raise exception 'The comment is too long' using errcode = '23514';
    end if;
    return new;
  end if;

  if new.reviewer_id is distinct from old.reviewer_id
     or new.reviewed_id is distinct from old.reviewed_id
     or new.context_id is distinct from old.context_id
     or new.context_type is distinct from old.context_type then
    raise exception 'A review cannot be reassigned' using errcode = '42501';
  end if;

  return new;
end;
$$;


--
-- Name: guard_ride_requests(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_ride_requests() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: guard_rides(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_rides() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: guard_travel_plan_participants(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_travel_plan_participants() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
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


--
-- Name: guard_users_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_users_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  caller_is_admin boolean;
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.id is distinct from auth.uid() then
      raise exception 'A profile can only be created for the signed-in user'
        using errcode = '42501';
    end if;
    -- Nobody starts with elevated rights.
    if new.role is not null and upper(new.role::text) <> 'USER' then
      raise exception 'A new profile cannot request an elevated role'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'The profile id cannot be changed' using errcode = '42501';
  end if;

  if new.role is distinct from old.role then
    select exists (
      select 1 from public.users u
      where u.id = auth.uid() and upper(u.role::text) = 'ADMIN'
    ) into caller_is_admin;
    if not caller_is_admin or old.id = auth.uid() then
      raise exception 'Only an administrator can change another user''s role'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  INSERT INTO public.users (id, email, name, created_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.created_at
  );
  RETURN NEW;
END;
$$;


--
-- Name: handle_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


--
-- Name: import_job(text, text, jsonb, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.import_job(p_external_id text, p_source text, p_job jsonb, p_raw jsonb) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_job_id uuid;
  v_status text;
begin
  -- Serialise concurrent imports of the same item.
  perform pg_advisory_xact_lock(
    hashtextextended(p_source || ':' || p_external_id, 0)
  );

  select job_id, status into v_job_id, v_status
  from public.imported_jobs
  where external_id = p_external_id and source = p_source
  for update;

  if v_job_id is not null then
    update public.jobs set valid_until = current_date + 30 where id = v_job_id;
    update public.imported_jobs set last_seen_at = now()
    where external_id = p_external_id and source = p_source;
    return v_job_id;
  end if;

  -- Removed by a person: stays removed.
  if v_status = 'skipped' then
    return null;
  end if;

  insert into public.jobs (
    author_id, title, company, location, description, category, duration,
    employment_type, accommodation, salary, salary_amount, salary_currency,
    salary_frequency, tags, apply_url, latitude, longitude, source, valid_until
  )
  select
    r.author_id, r.title, r.company, r.location, r.description, r.category,
    r.duration, r.employment_type, r.accommodation, r.salary, r.salary_amount,
    r.salary_currency, r.salary_frequency, r.tags, r.apply_url, r.latitude,
    r.longitude, p_source, current_date + 30
  from jsonb_populate_record(null::public.jobs, p_job) r
  returning id into v_job_id;

  insert into public.imported_jobs (
    external_id, source, job_id, title, company, location, description,
    raw_data, status, error_message, last_seen_at
  ) values (
    p_external_id, p_source, v_job_id, p_job ->> 'title', p_job ->> 'company',
    p_job ->> 'location', p_job ->> 'description', p_raw, 'imported', null, now()
  )
  on conflict (external_id, source) do update set
    job_id = excluded.job_id,
    title = excluded.title,
    company = excluded.company,
    location = excluded.location,
    description = excluded.description,
    raw_data = excluded.raw_data,
    status = excluded.status,
    error_message = null,
    last_seen_at = excluded.last_seen_at;

  return v_job_id;
end;
$$;


--
-- Name: is_admin(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_admin(user_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT
    (SELECT auth.uid()) IS NOT NULL
    AND user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role = 'ADMIN'
    );
$$;


--
-- Name: is_end_user_request(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_end_user_request() RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  ) in ('authenticated', 'anon');
$$;


--
-- Name: job_country(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.job_country(p_location text, p_apply_url text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'public'
    AS $_$
declare
  v_host text := lower(substring(coalesce(p_apply_url, '') from '^https?://([^/?#]+)'));
  v_loc text := lower(coalesce(p_location, ''));
  v_code text;
begin
  -- Country-specific job boards say where the job is.
  v_code := case
    when v_host ~ '(^|\.)adzuna\.com\.au$' then 'AU'
    when v_host ~ '(^|\.)adzuna\.co\.nz$' then 'NZ'
    when v_host ~ '(^|\.)adzuna\.ca$' then 'CA'
    when v_host ~ '(^|\.)adzuna\.co\.uk$' then 'GB'
    when v_host ~ '(^|\.)adzuna\.co\.za$' then 'ZA'
    when v_host ~ '(^|\.)adzuna\.com$' then 'US'
    when v_host ~ '(^|\.)adzuna\.(at|ch|de|es|fr|it|nl|pl|be)$'
      then upper(substring(v_host from '([a-z]{2})$'))
    when v_host ~ '(^|\.)backpackerboard\.co\.nz$' then 'NZ'
  end;
  if v_code is not null then
    return v_code;
  end if;

  select c.code into v_code
  from (values
    ('AU', 'australia|queensland|new south wales|tasmania|sydney|melbourne|brisbane|perth|cairns|darwin'),
    ('NZ', 'new zealand|aotearoa|auckland|queenstown|wellington|christchurch'),
    ('CA', 'canada|british columbia|ontario|alberta|quebec|québec|vancouver|toronto|whistler|banff'),
    ('GB', 'united kingdom|great britain|england|scotland|wales|northern ireland|uk|london|edinburgh'),
    ('US', 'united states|usa|us|u\.s\.a?\.?|alaska|california|colorado|florida|montana|utah|wyoming|new york'),
    ('IE', 'ireland|dublin'),
    ('ZA', 'south africa|cape town'),
    ('JP', 'japan|tokyo|niseko|hokkaido'),
    ('TH', 'thailand|bangkok|phuket'),
    ('VN', 'vietnam|hanoi'),
    ('ID', 'indonesia|bali'),
    ('PH', 'philippines'),
    ('KH', 'cambodia'),
    ('KR', 'south korea|korea|seoul'),
    ('CN', 'china'),
    ('TW', 'taiwan'),
    ('IN', 'india'),
    ('LK', 'sri lanka'),
    ('NP', 'nepal'),
    ('MX', 'mexico'),
    ('CR', 'costa rica'),
    ('PE', 'peru'),
    ('CO', 'colombia'),
    ('AR', 'argentina'),
    ('CL', 'chile'),
    ('BR', 'brazil'),
    ('ES', 'spain|barcelona|madrid|mallorca|ibiza|tenerife'),
    ('PT', 'portugal|lisbon|porto'),
    ('FR', 'france|paris'),
    ('DE', 'germany|berlin|munich'),
    ('AT', 'austria|vienna|tyrol'),
    ('CH', 'switzerland|zurich'),
    ('IT', 'italy|rome|milan'),
    ('GR', 'greece|crete'),
    ('HR', 'croatia'),
    ('CY', 'cyprus'),
    ('MT', 'malta'),
    ('NL', 'netherlands|holland|amsterdam'),
    ('BE', 'belgium'),
    ('NO', 'norway'),
    ('SE', 'sweden'),
    ('FI', 'finland'),
    ('DK', 'denmark'),
    ('IS', 'iceland'),
    ('CZ', 'czech republic|czechia|prague|česko|praha'),
    ('SK', 'slovakia|slovensko|bratislava'),
    ('PL', 'poland'),
    ('BG', 'bulgaria'),
    ('TR', 'turkey|türkiye'),
    ('MA', 'morocco'),
    ('IL', 'israel'),
    ('AE', 'united arab emirates|dubai')
  ) as c(code, pattern)
  -- The country usually comes last: "Perth, Scotland" is not in Australia.
  cross join lateral (
    select max(m.pos) as pos
    from (
      select length(v_loc) - length(substring(v_loc from '.*(\m(?:' || c.pattern || ')\M.*)$')) as pos
    ) m
  ) p
  where p.pos is not null
  order by p.pos desc
  limit 1;

  return v_code;
end;
$_$;


--
-- Name: job_facets(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.job_facets() RETURNS TABLE(facet text, value text, jobs bigint)
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  with open_jobs as (
    select j.country, j.category, j.perks from public.jobs j
    where j.listed and (j.valid_until is null or j.valid_until >= current_date)
  )
  select 'country', o.country, count(*) from open_jobs o
  where o.country is not null group by o.country
  union all
  select 'category', o.category, count(*) from open_jobs o group by o.category
  union all
  select 'perk', p.perk, count(*) from open_jobs o, unnest(o.perks) as p(perk)
  group by p.perk;
$$;


--
-- Name: job_perks(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.job_perks(p_title text, p_description text) RETURNS text[]
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'public'
    AS $$
declare
  t text := lower(coalesce(p_title, ''));
  x text := lower(coalesce(p_title, '') || ' . ' || coalesce(p_description, ''));
  r text[] := '{}';
begin
  if x ~ '\m(accommodation|accomodation|accom|housing|lodging)( is| are| will be| can be)? (also )?(provided|included|available|supplied|offered)\M'
    or x ~ '\m(free|staff|on-?site|subsidi[sz]ed|employee|low-?cost|shared) (accommodation|accomodation|accom|housing|lodging)\M'
    or x ~ '\m(live-in|room (and|&) board|housing available|payment: accommodation)\M'
  then
    if x !~ '\m(no|not|without) (staff |on-?site )?(accommodation|accomodation|accom|housing)\M'
      and x !~ '\m(accommodation|accomodation|accom|housing) (is )?not (provided|included|available)\M'
    then
      r := r || 'accommodation'::text;
    end if;
  end if;
  if x ~ '\m(meals?|food)( is| are)? (provided|included)\M'
    or x ~ '\m(free|staff|subsidi[sz]ed|employee|complimentary) (meals?|food)\M'
    or x ~ '\mroom (and|&) board\M'
  then
    r := r || 'meals'::text;
  end if;
  if x ~ '\mno (prior |previous |farm |hospitality )?(work )?experience( is)?( required| necessary| needed|,|\.|!|\)| -)'
    or x ~ '\mexperience (is )?not (required|necessary|needed|essential)\M'
    or x ~ '\m(full|all|on-the-job|paid) training (is |will be )?(provided|given|supplied)\M'
  then
    r := r || 'no_experience'::text;
  end if;
  if x ~ '\m(seasonal|harvest|(summer|winter|ski|picking|snow|peak|festive) season|season (20)?2[5-9])\M' then
    r := r || 'seasonal'::text;
  end if;
  if x ~ '\m(working[- ]holiday(?!s and )|backpackers?|whv|88 days|(417|462) visa|(second|2nd|third|3rd)[- ]year visa)\M' then
    r := r || 'working_holiday'::text;
  end if;
  if x ~ '\m(visa sponsorship|sponsorship (is )?(available|offered|provided)|sponsor(ed)? (work )?visas?|lmia (approved|available)|visa (support|assistance) (is )?(available|provided|offered))\M'
    and x !~ '\m(no|not|unable|cannot|can''t|without|don''t|doesn''t)\M[^.]{0,50}\msponsor'
    and x !~ '\msponsorship (is )?(not|unavailable)\M'
  then
    r := r || 'visa_sponsorship'::text;
  end if;
  if x ~ '\m(immediate start|start(ing)? (immediately|asap|now|this week)|immediately available)\M' then
    r := r || 'immediate_start'::text;
  end if;
  if t ~ '\m(ski|snowboard|snow ?sports?|snowmak(er|ing)|chairlift|lift (operator|attendant)|groomer)\M'
    or x ~ '\m(ski (resort|area|field|hill|lodge|season|school)|snowboard|chairlift)\M'
  then
    r := r || 'ski'::text;
  end if;
  if t ~ '\msummer\M'
    or x ~ '\m(summer (season|camp|job|work|role|position|staff)|(this|for the|over) summer)\M'
  then
    r := r || 'summer'::text;
  end if;
  return r;
end;
$$;


--
-- Name: jobs_keep_applications(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.jobs_keep_applications() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request()
     and exists (select 1 from public.applications a where a.job_id = old.id) then
    raise exception 'A job with applications can only be closed' using errcode = '42501';
  end if;
  return old;
end;
$$;


--
-- Name: jobs_stay_closed(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.jobs_stay_closed() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request() then
    raise exception 'This job was removed' using errcode = '42501';
  end if;
  return new;
end;
$$;


--
-- Name: leave_travel_plan(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.leave_travel_plan(p_plan_id uuid) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  update public.travel_plans
  set participant_ids = array_remove(participant_ids, auth.uid()::text)
  where id = p_plan_id and auth.uid()::text = any (participant_ids);
$$;


--
-- Name: limit_contact_submissions(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.limit_contact_submissions() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  headers jsonb;
  address text;
begin
  if not public.is_end_user_request() then
    return null;
  end if;
  if new.user_id is not null and new.user_id is distinct from auth.uid() then
    raise exception 'Not in the name of somebody else' using errcode = '42501';
  end if;
  if length(new.name) > 200 or length(new.email) > 320
     or length(new.subject) > 300 or length(new.message) > 10000 then
    raise exception 'The message is too long' using errcode = '22001';
  end if;
  headers := nullif(current_setting('request.headers', true), '')::jsonb;
  -- Set by the network in front of the API; the sender cannot choose it.
  address := coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-real-ip');
  if auth.uid() is not null then
    perform public.count_write(auth.uid()::text, 'contact', 5, 10);
  elsif address is not null then
    perform public.count_write('guest:' || md5(address), 'contact', 5, 10);
  end if;
  -- And all guests together, for whoever changes addresses.
  if auth.uid() is null then
    perform public.count_write('guests', 'contact', 60, 200);
  end if;
  return null;
end;
$$;


--
-- Name: limit_listing_watches(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.limit_listing_watches() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: limit_writes(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.limit_writes() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request() and auth.uid() is not null
     and not public.is_admin(auth.uid()) then
    perform public.count_write(
      auth.uid()::text, tg_table_name, tg_argv[0]::integer, tg_argv[1]::integer);
  end if;
  return null;
end;
$$;


--
-- Name: listing_params(uuid, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.listing_params(p_listing uuid, p_price numeric, p_currency text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select jsonb_strip_nulls(jsonb_build_object(
    'title', left(l.title, 120), 'price', p_price, 'currency', p_currency
  ))
  from public.listings l where l.id = p_listing;
$$;


--
-- Name: listing_watch_matches(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.listing_watch_matches(p_listing uuid, p_watch uuid) RETURNS TABLE(watch_id uuid, listing_id uuid, owner_id uuid, price numeric, currency text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: listings_keep_history(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.listings_keep_history() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request() and (
    exists (select 1 from public.listing_transfers t where t.listing_id = old.id)
    or exists (select 1 from public.listing_offers o where o.listing_id = old.id)
  ) then
    raise exception 'A listing with offers cannot be erased' using errcode = '42501';
  end if;
  return old;
end;
$$;


--
-- Name: mark_import_removed(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mark_import_removed() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if auth.uid() is not null then
    update public.imported_jobs
    set status = 'skipped', error_message = 'Removed by a user'
    where job_id = old.id;
  end if;
  return old;
end;
$$;


--
-- Name: mark_messages_read(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mark_messages_read(p_conversation_id text, p_user_id text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_user_id text := auth.uid()::text;
  v_conversation_id uuid;
BEGIN
  IF v_user_id IS NULL OR p_user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Not authorized' USING errcode = '42501';
  END IF;

  BEGIN
    v_conversation_id := p_conversation_id::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Invalid conversation' USING errcode = '22023';
  END;

  IF NOT EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = v_conversation_id
      AND v_user_id = ANY(c.participant_ids)
  ) THEN
    RAISE EXCEPTION 'You are not part of this conversation' USING errcode = '42501';
  END IF;

  UPDATE public.messages m
  SET read_by = array_append(coalesce(m.read_by, ARRAY[]::text[]), v_user_id)
  WHERE m.conversation_id = v_conversation_id
    AND NOT (v_user_id = ANY(coalesce(m.read_by, ARRAY[]::text[])));

  UPDATE public.conversations c
  SET unread_by = array_remove(c.unread_by, v_user_id)
  WHERE c.id = v_conversation_id
    AND v_user_id = ANY(coalesce(c.unread_by, ARRAY[]::text[]));
END;
$$;


--
-- Name: FUNCTION mark_messages_read(p_conversation_id text, p_user_id text); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.mark_messages_read(p_conversation_id text, p_user_id text) IS 'Marks all messages in a conversation as read for a user';


--
-- Name: mark_messages_read(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mark_messages_read(p_conversation_id uuid, p_user_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare me text := auth.uid()::text;
begin
  if p_user_id is distinct from auth.uid() or not exists (
    select 1 from conversations c
    where c.id = p_conversation_id and me = any (c.participant_ids)
  ) then
    raise exception 'You are not part of this conversation' using errcode = '42501';
  end if;
  update messages set read_by = array_append(coalesce(read_by, '{}'), me)
  where conversation_id = p_conversation_id
    and not (me = any (coalesce(read_by, '{}')));
  update conversations set unread_by = array_remove(unread_by, me)
  where id = p_conversation_id and me = any (unread_by);
end;
$$;


--
-- Name: mark_offer_read_by_buyer(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mark_offer_read_by_buyer(p_offer_id uuid, p_buyer_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  IF auth.uid() IS NULL OR p_buyer_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Not authorized' USING errcode = '42501';
  END IF;

  UPDATE public.listing_offers
  SET read_by_buyer = TRUE
  WHERE id = p_offer_id
    AND buyer_id = auth.uid();
END;
$$;


--
-- Name: mark_offer_read_by_seller(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mark_offer_read_by_seller(p_offer_id uuid, p_seller_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  IF auth.uid() IS NULL OR p_seller_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Not authorized' USING errcode = '42501';
  END IF;

  UPDATE public.listing_offers
  SET read_by_seller = TRUE
  WHERE id = p_offer_id
    AND seller_id = auth.uid();
END;
$$;


--
-- Name: match_employers(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.match_employers(p_name text, p_country text DEFAULT NULL::text) RETURNS TABLE(slug text, name text, town text, country_code text, kind text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select e.slug, e.name, e.town, e.country_code, e.kind
  from public.employers e
  where auth.uid() is not null
    and char_length(public.employer_name_key(left(p_name, 100))) >= 2
    and position(public.employer_name_key(left(p_name, 100)) in e.name_key) > 0
    and (coalesce(p_country, '') = '' or e.country_code = upper(p_country))
    and exists (
      select 1 from public.employer_reviews r
      where r.employer_id = e.id
        and (r.status = 'approved' or r.author_id = auth.uid())
    )
  order by e.name_key, e.town_key
  limit 6;
$$;


--
-- Name: members_blocked(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.members_blocked(a uuid, b uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.member_blocks m
    where (m.blocker_id = a and m.blocked_id = b)
       or (m.blocker_id = b and m.blocked_id = a)
  );
$$;


--
-- Name: moderate_employer_review(uuid, timestamp with time zone, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.moderate_employer_review(p_review_id uuid, p_seen timestamp with time zone, p_status text, p_reason text DEFAULT NULL::text, p_reply text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not coalesce(public.is_admin(auth.uid()), false) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('approved', 'rejected') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  if p_status = 'rejected' and btrim(coalesce(p_reason, '')) = '' then
    raise exception 'A rejection needs a reason' using errcode = '23514';
  end if;
  update public.employer_reviews r set
    status = p_status,
    moderator_reason = case when p_status = 'rejected' then btrim(p_reason) end,
    employer_reply = nullif(btrim(p_reply, E' \t\r\n'), ''),
    approved_at = case when p_status = 'approved' then coalesce(r.approved_at, now()) end
  where r.id = p_review_id and r.updated_at = p_seen;
  if not found then
    raise exception 'The review was changed or removed, load it again' using errcode = 'P0002';
  end if;
end;
$$;


--
-- Name: my_blocked_members(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_blocked_members() RETURNS TABLE(id uuid, name text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select u.id, coalesce(nullif(u.display_name, ''), u.name)
  from public.member_blocks m join public.users u on u.id = m.blocked_id
  where m.blocker_id = auth.uid()
  order by m.created_at desc;
$$;


--
-- Name: notify_application(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_application() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  job record;
  subject text := 'application:' || new.id;
  params jsonb;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return null;
  end if;
  select j.id, j.author_id, left(j.title, 120) as title into job
  from public.jobs j where j.id = new.job_id;
  params := jsonb_build_object('title', job.title);
  if upper(new.status) = 'PENDING' then
    if tg_op = 'INSERT' or auth.uid() = new.applicant_id then
      perform public.notify_member(job.author_id, subject, 'application_new', params,
        '/me/jobs/' || job.id);
      return null;
    end if;
  end if;
  if tg_op = 'UPDATE' and auth.uid() is distinct from new.applicant_id then
    perform public.notify_member(new.applicant_id, subject, 'application_status', params,
      '/me/applications');
  end if;
  return null;
end;
$$;


--
-- Name: notify_member(uuid, text, text, jsonb, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_member(p_user uuid, p_subject text, p_kind text, p_params jsonb, p_link text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  insert into public.member_notifications as n (user_id, subject, kind, params, link)
  select u.id, p_subject, p_kind, coalesce(p_params, '{}'::jsonb), p_link
  from public.users u
  where u.id = p_user and u.deleted_at is null
  on conflict (user_id, subject) where read_at is null do update
  set kind = excluded.kind,
      params = excluded.params,
      link = excluded.link,
      created_at = now(),
      delivered_at = case when (n.kind, n.params) = (excluded.kind, excluded.params)
                          then n.delivered_at end,
      attempts = case when (n.kind, n.params) = (excluded.kind, excluded.params)
                      then n.attempts else 0 end;
exception when others then
  -- A sale or a message must not fail because of its notification.
  raise warning 'notify_member %: %', p_kind, sqlerrm;
end;
$$;


--
-- Name: notify_message(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_message() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare member record;
begin
  for member in
    select u.id from public.conversations c
    join public.users u on u.id::text = any (c.participant_ids::text[])
    where c.id = new.conversation_id and u.id <> new.sender_id
  loop
    perform public.notify_member(member.id, 'conversation:' || new.conversation_id,
      'message_new', null, '/me/messages?convId=' || new.conversation_id);
  end loop;
  return null;
end;
$$;


--
-- Name: notify_offer_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_offer_change() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  subject text := 'offer:' || new.id;
  to_seller text := '/me/listings/' || new.listing_id;
  to_buyer text := '/marketplace/listings/' || new.listing_id;
  offered jsonb := public.listing_params(new.listing_id, new.offered_price, new.currency);
begin
  if tg_op = 'INSERT' then
    perform public.notify_member(new.seller_id, subject, 'offer_new', offered, to_seller);
  elsif new.status is distinct from old.status then
    if new.status::text = 'accepted' then
      if auth.uid() = new.buyer_id then
        perform public.notify_member(new.seller_id, subject, 'counter_accepted', offered, to_seller);
      else
        perform public.notify_member(new.buyer_id, subject, 'offer_accepted', offered, to_buyer);
      end if;
    elsif new.status::text = 'rejected' then
      perform public.notify_member(new.buyer_id, subject, 'offer_rejected', offered,
        '/me/listings?tab=offers');
    elsif old.status::text = 'pending' then
      perform public.notify_member(new.seller_id, subject, 'offer_withdrawn', offered, to_seller);
    end if;
  elsif new.status::text = 'pending' then
    if new.counter_price is not null and new.counter_at is distinct from old.counter_at then
      perform public.notify_member(new.buyer_id, subject, 'offer_counter',
        public.listing_params(new.listing_id, new.counter_price, new.currency), to_buyer);
    elsif new.offered_price is distinct from old.offered_price
       or new.currency is distinct from old.currency then
      perform public.notify_member(new.seller_id, subject, 'offer_changed', offered, to_seller);
    end if;
  end if;
  return null;
end;
$$;


--
-- Name: notify_plan_shared(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_plan_shared() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  member text;
  sent integer;
begin
  select count(*) into sent from public.member_notifications n
  where n.kind = 'plan_shared' and n.params ->> 'by' = new.owner_id::text
    and n.created_at > now() - interval '1 day';
  foreach member in array coalesce(new.participant_ids::text[], '{}')
  loop
    if tg_op = 'INSERT' or not (member = any (coalesce(old.participant_ids::text[], '{}'))) then
      exit when sent >= 10;
      sent := sent + 1;
      perform public.notify_member(member::uuid, 'plan:' || new.id, 'plan_shared',
        jsonb_build_object('title', left(new.title, 120), 'by', new.owner_id),
        '/travel/' || new.id);
    end if;
  end loop;
  return null;
end;
$$;


--
-- Name: notify_ride_cancelled(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_ride_cancelled() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: notify_ride_request(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_ride_request() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare ride public.rides;
begin
  select * into ride from public.rides r where r.id = new.ride_id;
  perform public.notify_member(ride.driver_id,
    'ride_request:' || new.ride_id || ':' || new.member_id, 'ride_request',
    public.ride_params(ride.from_town, ride.to_town), '/rides/' || ride.id);
  return null;
end;
$$;


--
-- Name: notify_transfer_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_transfer_change() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  subject text := 'transfer:' || new.id;
  params jsonb := public.listing_params(new.listing_id, new.final_price, new.currency);
  item text := new.listing_id::text;
  change text;
begin
  if new.status is distinct from old.status
     and new.status::text in ('completed', 'cancelled') then
    change := 'transfer_' || new.status;
    if auth.uid() is distinct from new.seller_id then
      -- After the sale the seller can no longer open the listing.
      perform public.notify_member(new.seller_id, subject, change, params,
        case when new.status::text = 'completed' then '/me/listings'
             else '/me/listings/' || item end);
    end if;
    if auth.uid() is distinct from new.buyer_id then
      perform public.notify_member(new.buyer_id, subject, change, params,
        case when new.status::text = 'completed' then '/me/listings/' || item
             else '/marketplace/listings/' || item end);
    end if;
  elsif new.seller_confirmed is true and old.seller_confirmed is not true then
    perform public.notify_member(new.buyer_id, subject, 'transfer_confirmed', params,
      '/marketplace/listings/' || item);
  elsif new.buyer_confirmed is true and old.buyer_confirmed is not true then
    perform public.notify_member(new.seller_id, subject, 'transfer_confirmed', params,
      '/me/listings/' || item);
  end if;
  return null;
end;
$$;


--
-- Name: people_nearby(text, text, date, date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.people_nearby(p_town text, p_country text, p_from date, p_to date) RETURNS TABLE(stay_id uuid, member_id uuid, name text, picture text, from_date date, to_date date, note text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: public_user_row(public.users); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.public_user_row(u public.users) RETURNS public.users
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select jsonb_populate_record(
    null::public.users,
    case
      when u.is_visible_in_community is true then
        (to_jsonb(u) - 'date_of_birth' - 'last_login')
          || jsonb_build_object(
               'email', '',
               'name', case when u.name like '%@%'
                            then split_part(u.name, '@', 1) else u.name end
             )
      else
        -- Hidden from the community: a name and a picture, nothing else.
        jsonb_build_object(
          'id', u.id,
          'email', '',
          'name', case when coalesce(u.display_name, u.name) like '%@%'
                       then split_part(coalesce(u.display_name, u.name), '@', 1)
                       else coalesce(u.display_name, u.name) end,
          'display_name', u.display_name,
          'profile_picture', u.profile_picture,
          'role', u.role,
          'is_visible_in_community', false,
          'created_at', u.created_at
        )
    end
  );
$$;


--
-- Name: refuse_blocked_contact(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.refuse_blocked_contact() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  me uuid := auth.uid();
  others uuid[];
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  if tg_table_name = 'messages' then
    select array_agg(p::uuid) into others
    from public.conversations c, unnest(c.participant_ids::text[]) p
    where c.id = new.conversation_id;
  elsif tg_table_name = 'conversations' then
    others := new.participant_ids::text[]::uuid[];
  elsif tg_table_name = 'listing_offers' then
    others := array[new.buyer_id]
      || array(select l.owner_id from public.listings l where l.id = new.listing_id);
  elsif tg_table_name = 'applications' then
    others := array(select j.author_id from public.jobs j where j.id = new.job_id);
  end if;
  if exists (
    select 1 from unnest(others) o where o <> me and public.members_blocked(me, o)
  ) then
    raise exception 'You cannot contact this member' using errcode = '42501';
  end if;
  return new;
end;
$$;


--
-- Name: remember_current_listings(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.remember_current_listings() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: remind_expiring_jobs(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.remind_expiring_jobs() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  job record;
  reminded integer := 0;
begin
  for job in
    select j.id, j.author_id, left(j.title, 120) as title,
      'job_expiring:' || j.id || ':' || j.valid_until as subject
    from public.jobs j
    where j.source is null and j.author_id is not null
      and j.valid_until between current_date and current_date + 5
  loop
    if not exists (
      select 1 from public.member_notifications n
      where n.user_id = job.author_id and n.subject = job.subject
    ) then
      perform public.notify_member(job.author_id, job.subject, 'job_expiring',
        jsonb_build_object('title', job.title), '/me/jobs');
      reminded := reminded + 1;
    end if;
  end loop;
  return reminded;
end;
$$;


--
-- Name: remove_job(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.remove_job(p_job_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  job record;
  applicant uuid;
begin
  select j.id, j.author_id, j.closed_at, left(j.title, 120) as title into job
  from public.jobs j
  where j.id = p_job_id and (
    j.author_id = auth.uid()
    or exists (select 1 from public.users u
               where u.id = auth.uid() and upper(u.role::text) = 'ADMIN')
  )
  for update;
  if job.id is null then
    raise exception 'Job not found' using errcode = '42501';
  end if;

  if not exists (select 1 from public.applications a where a.job_id = job.id) then
    delete from public.jobs j where j.id = job.id;
    return;
  end if;
  if job.closed_at is not null then
    return;
  end if;
  -- The date takes the ad off every public list.
  update public.jobs j
  set closed_at = now(), valid_until = current_date - 1
  where j.id = job.id;
  for applicant in
    select a.applicant_id from public.applications a
    where a.job_id = job.id and upper(a.status) = 'PENDING'
  loop
    perform public.notify_member(applicant, 'job_closed:' || job.id, 'job_closed',
      jsonb_build_object('title', job.title), '/me/applications');
  end loop;
end;
$$;


--
-- Name: report_listing_to_watches(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.report_listing_to_watches() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: reviews_need_context(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reviews_need_context() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request()
     and (new.context_type is null or new.context_id is null) then
    raise exception 'You can only review somebody you made a deal with'
      using errcode = '42501';
  end if;
  return new;
end;
$$;


--
-- Name: ride_contribution_cap(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ride_contribution_cap(p_currency text) RETURNS numeric
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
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


--
-- Name: ride_params(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ride_params(p_from text, p_to text) RETURNS jsonb
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  select jsonb_build_object('title', p_from || ' → ' || p_to);
$$;


--
-- Name: ride_people(uuid[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ride_people(p_ride_ids uuid[]) RETURNS TABLE(ride_id uuid, member_id uuid, name text, picture text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: ride_visible(uuid, uuid, date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ride_visible(p_ride uuid, p_driver uuid, p_date date) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: save_employer_review(date, date, text, integer, integer, boolean, text, integer, boolean, uuid, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.save_employer_review(p_worked_from date, p_worked_to date, p_role text, p_rating_pay integer, p_rating_conditions integer, p_would_return boolean, p_text text, p_rating_accommodation integer DEFAULT NULL::integer, p_show_name boolean DEFAULT false, p_review_id uuid DEFAULT NULL::uuid, p_employer_slug text DEFAULT NULL::text, p_name text DEFAULT NULL::text, p_town text DEFAULT NULL::text, p_country text DEFAULT NULL::text, p_kind text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  me uuid := auth.uid();
  v_role text := btrim(regexp_replace(p_role, '[[:space:]]+', ' ', 'g'));
  v_text text := btrim(p_text, E' \t\r\n');
  v_name text := btrim(regexp_replace(p_name, '[[:space:]]+', ' ', 'g'));
  v_town text := btrim(regexp_replace(p_town, '[[:space:]]+', ' ', 'g'));
  v_country text := upper(btrim(p_country));
  v_employer uuid;
  v_id uuid;
  v_slug text;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_worked_from is null or p_worked_from < date '2000-01-01'
     or p_worked_to > current_date + 1 then
    raise exception 'Impossible dates' using errcode = '23514';
  end if;

  if p_review_id is not null then
    update public.employer_reviews r set
      worked_from = p_worked_from, worked_to = p_worked_to, role = v_role,
      rating_pay = p_rating_pay, rating_conditions = p_rating_conditions,
      rating_accommodation = p_rating_accommodation, would_return = p_would_return,
      text = v_text, show_name = coalesce(p_show_name, false),
      status = 'pending', moderator_reason = null, approved_at = null,
      updated_at = clock_timestamp()
    where r.id = p_review_id and r.author_id = me;
    if not found then
      raise exception 'Review not found' using errcode = '42501';
    end if;
    return p_review_id;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('employer_review:' || me, 0));
  delete from public.employer_review_log l
  where l.author_id = me and l.created_at <= now() - interval '1 day';
  if (select count(*) from public.employer_review_log l where l.author_id = me) >= 5 then
    raise exception 'Too many reviews today' using errcode = '54000';
  end if;

  if p_employer_slug is not null then
    select e.id into v_employer from public.employers e
    where e.slug = p_employer_slug for update;
    if v_employer is null then
      raise exception 'Employer not found' using errcode = 'P0002';
    end if;
  else
    -- Latin letters and digits for the address; the suffix keeps it unique.
    v_slug := btrim(left(regexp_replace(translate(lower(v_name || ' ' || v_town),
        'áàâäãåāąčćçďéèêëěēęíìîïīłňñńóòôöõøōřśšşťúùûüůūýÿžźżğ',
        'aaaaaaaacccdeeeeeeeiiiiilnnnooooooorssstuuuuuuyyzzzg'),
      '[^a-z0-9]+', '-', 'g'), 60), '-');
    v_slug := coalesce(nullif(v_slug, ''), 'employer') || '-'
      || left(replace(gen_random_uuid()::text, '-', ''), 8);
    insert into public.employers (name, town, country_code, kind, slug, created_by)
    values (v_name, v_town, v_country, p_kind, v_slug, me)
    on conflict (name_key, town_key, country_code) do nothing;
    select e.id into v_employer from public.employers e
    where e.name_key = public.employer_name_key(v_name)
      and e.town_key = public.employer_name_key(v_town)
      and e.country_code = v_country
    for update;
  end if;

  insert into public.employer_reviews (employer_id, author_id, worked_from, worked_to,
    role, rating_pay, rating_conditions, rating_accommodation, would_return, text, show_name)
  values (v_employer, me, p_worked_from, p_worked_to, v_role, p_rating_pay,
    p_rating_conditions, p_rating_accommodation, p_would_return, v_text,
    coalesce(p_show_name, false))
  returning id into v_id;
  insert into public.employer_review_log (author_id) values (me);
  return v_id;
end;
$$;


--
-- Name: save_push_subscription(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.save_push_subscription(p_endpoint text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  -- The server calls this address, so only real push services are accepted.
  if char_length(p_endpoint) > 1000 or p_endpoint !~
    '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/[!-~]+$' then
    raise exception 'Unknown push service' using errcode = '23514';
  end if;
  insert into public.push_subscriptions (endpoint, user_id)
  values (p_endpoint, auth.uid())
  on conflict (endpoint) do update set user_id = excluded.user_id;
  -- Ten devices are plenty; the oldest make room.
  delete from public.push_subscriptions p
  where p.user_id = auth.uid() and p.endpoint not in (
    select q.endpoint from public.push_subscriptions q
    where q.user_id = auth.uid() order by q.created_at desc limit 10
  );
end;
$_$;


--
-- Name: search_users(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.search_users(search_term text, result_limit integer DEFAULT 20) RETURNS SETOF public.users
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select (public.public_user_row(u)).*
  from (
    select * from public.users
    where is_visible_in_community is true
      and deleted_at is null
      and length(btrim(coalesce(search_term, ''))) >= 2
      and (
        -- Never matches on email, so the search cannot be used to test
        -- whether an address is registered.
        coalesce(display_name, '') ilike '%' || btrim(search_term) || '%'
        or (name not like '%@%' and name ilike '%' || btrim(search_term) || '%')
        or coalesce(first_name, '') ilike '%' || btrim(search_term) || '%'
        or coalesce(last_name, '') ilike '%' || btrim(search_term) || '%'
        or coalesce(location, '') ilike '%' || btrim(search_term) || '%'
        or coalesce(nationality, '') ilike '%' || btrim(search_term) || '%'
      )
    order by created_at desc nulls last
    limit least(greatest(coalesce(result_limit, 20), 1), 100)
  ) u;
$$;


--
-- Name: server_sets_created_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.server_sets_created_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if public.is_end_user_request() then
    new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
  end if;
  return new;
end;
$$;


--
-- Name: stop_notification_emails(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.stop_notification_emails(p_token uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare member uuid;
begin
  select c.user_id into member from public.member_contact c
  where c.unsubscribe_token = p_token;
  if member is null then
    return false;
  end if;
  insert into public.user_settings (user_id, notifications)
  values (member, '{"email": false, "push": false, "marketing": false}'::jsonb)
  on conflict (user_id) do update
  set notifications = coalesce(public.user_settings.notifications, '{}'::jsonb)
    || '{"email": false}'::jsonb;
  return true;
end;
$$;


--
-- Name: subscribe_newsletter(text, text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.subscribe_newsletter(p_email text, p_source text DEFAULT NULL::text, p_filters jsonb DEFAULT NULL::jsonb) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare
  v_email text := lower(btrim(p_email));
  v_filters jsonb := public.clean_alert_filters(p_filters);
  -- A member's own verified address needs no second confirmation.
  v_confirmed timestamptz := (
    select now() from auth.users a
    where a.id = auth.uid() and a.email_confirmed_at is not null
      and lower(a.email) = lower(btrim(p_email))
  );
  v_row public.newsletter_subscribers;
begin
  if v_email is null
    or char_length(v_email) > 254
    or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  insert into public.newsletter_subscribers (email, source, user_id, filters, confirmed_at)
  values (
    v_email,
    left(p_source, 100),
    (select u.id from public.users u where u.id = auth.uid()),
    v_filters,
    v_confirmed
  )
  on conflict do nothing;
  if found then
    return case when v_confirmed is null then 'confirm' else 'subscribed' end;
  end if;

  select * into v_row from public.newsletter_subscribers n where lower(n.email) = v_email;
  if v_row.unsubscribed_at is not null or v_row.confirmed_at is null then
    update public.newsletter_subscribers n
    set unsubscribed_at = null, filters = v_filters, confirmed_at = v_confirmed
    where n.id = v_row.id;
    return case when v_confirmed is null then 'confirm' else 'resubscribed' end;
  end if;

  if v_filters is not null and v_row.user_id = auth.uid() then
    update public.newsletter_subscribers n set filters = v_filters where n.id = v_row.id;
    return 'subscribed';
  end if;
  return 'already';
end;
$_$;


--
-- Name: tell_admins_about_review(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tell_admins_about_review() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  perform public.notify_member(u.id, 'employer_reviews', 'review_pending',
    '{}'::jsonb, '/admin/employer-reviews')
  from public.users u
  where u.role = 'ADMIN' and u.deleted_at is null;
  return null;
exception when others then
  raise warning 'tell_admins_about_review: %', sqlerrm;
  return null;
end;
$$;


--
-- Name: town_key(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.town_key(p_town text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  select translate(
    regexp_replace(
      regexp_replace(
        lower(normalize(btrim(p_town), NFD)), '[\u0300-\u036f]', '', 'g'),
      '\s+', ' ', 'g'),
    'łøđ', 'lod');
$$;


--
-- Name: update_contact_submissions_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_contact_submissions_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


--
-- Name: update_feedback_comments_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_feedback_comments_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;


--
-- Name: update_imported_jobs_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_imported_jobs_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


--
-- Name: update_listing_offers_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_listing_offers_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


--
-- Name: update_user_settings_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_user_settings_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


--
-- Name: users_follow_account(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.users_follow_account() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare account record;
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.email is not distinct from old.email then
    return new;
  end if;
  select a.id, a.email into account from auth.users a where a.id = new.id;
  if account.id is null then
    raise exception 'This account no longer exists' using errcode = '42501';
  end if;
  new.email := coalesce(account.email, '');
  return new;
end;
$$;


--
-- Name: users_name_is_no_address(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.users_name_is_no_address() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  new.name := split_part(new.name, '@', 1);
  new.display_name := split_part(new.display_name, '@', 1);
  return new;
end;
$$;


--
-- Name: validate_conversation_topic_ref(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_conversation_topic_ref() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF NEW.topic_ref_type IS NULL OR NEW.topic_ref_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.topic_ref_type = 'JOB' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.jobs WHERE id = NEW.topic_ref_id
    ) THEN
      RAISE EXCEPTION 'Invalid job reference: job with id % does not exist', NEW.topic_ref_id;
    END IF;
  END IF;

  IF NEW.topic_ref_type = 'LISTING' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.listings WHERE id = NEW.topic_ref_id
    ) THEN
      RAISE EXCEPTION 'Invalid listing reference: listing with id % does not exist', NEW.topic_ref_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: withdraw_ride_request(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.withdraw_ride_request(p_request_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.applications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id uuid NOT NULL,
    applicant_id uuid NOT NULL,
    status text DEFAULT 'PENDING'::text,
    cover_letter text,
    resume_url text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT applications_status_check CHECK ((status = ANY (ARRAY['PENDING'::text, 'ACCEPTED'::text, 'REJECTED'::text, 'WITHDRAWN'::text])))
);


--
-- Name: contact_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contact_submissions (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    subject text NOT NULL,
    message text NOT NULL,
    status text DEFAULT 'pending'::text,
    user_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT contact_submissions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'read'::text, 'responded'::text])))
);


--
-- Name: conversations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conversations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    type text NOT NULL,
    topic_ref_type text,
    topic_ref_id uuid,
    participant_ids text[] NOT NULL,
    last_message text DEFAULT ''::text,
    last_message_sender_id uuid,
    last_message_at timestamp with time zone DEFAULT now(),
    unread_by text[] DEFAULT '{}'::text[],
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT conversations_participant_ids_check CHECK ((array_length(participant_ids, 1) = 2)),
    CONSTRAINT conversations_topic_consistency_check CHECK ((((topic_ref_type IS NULL) AND (topic_ref_id IS NULL)) OR ((topic_ref_type IS NOT NULL) AND (topic_ref_id IS NOT NULL)))),
    CONSTRAINT conversations_topic_ref_type_check CHECK (((topic_ref_type IS NULL) OR (topic_ref_type = ANY (ARRAY['JOB'::text, 'LISTING'::text])))),
    CONSTRAINT conversations_topic_required_check CHECK (((type = 'USER'::text) OR ((topic_ref_type IS NOT NULL) AND (topic_ref_id IS NOT NULL)))),
    CONSTRAINT conversations_type_check CHECK ((type = ANY (ARRAY['USER'::text, 'JOB'::text, 'LISTING'::text]))),
    CONSTRAINT conversations_user_no_topic_check CHECK (((type <> 'USER'::text) OR ((topic_ref_type IS NULL) AND (topic_ref_id IS NULL))))
);


--
-- Name: cookie_policies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cookie_policies (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    category character varying(50) NOT NULL,
    name character varying(100) NOT NULL,
    description text NOT NULL,
    required boolean DEFAULT false NOT NULL,
    expiry character varying(50) NOT NULL,
    cookies jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT cookie_policies_category_check CHECK (((category)::text = ANY ((ARRAY['essential'::character varying, 'functional'::character varying, 'analytics'::character varying, 'marketing'::character varying, 'third_party'::character varying])::text[])))
);


--
-- Name: TABLE cookie_policies; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cookie_policies IS 'Cookie policy definitions and categories';


--
-- Name: data_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.data_requests (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    request_type character varying(50) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    requested_at timestamp with time zone DEFAULT now(),
    completed_at timestamp with time zone,
    description text,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT data_requests_request_type_check CHECK (((request_type)::text = ANY ((ARRAY['data_export'::character varying, 'data_deletion'::character varying, 'data_correction'::character varying, 'consent_withdrawal'::character varying, 'data_portability'::character varying])::text[]))),
    CONSTRAINT data_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'completed'::character varying, 'rejected'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: TABLE data_requests; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.data_requests IS 'Tracks GDPR data requests (export, deletion, etc.)';


--
-- Name: employer_review_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employer_review_log (
    author_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: employer_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employer_reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employer_id uuid NOT NULL,
    author_id uuid NOT NULL,
    worked_from date NOT NULL,
    worked_to date NOT NULL,
    role text NOT NULL,
    rating_pay smallint NOT NULL,
    rating_conditions smallint NOT NULL,
    rating_accommodation smallint,
    would_return boolean NOT NULL,
    text text NOT NULL,
    show_name boolean DEFAULT false NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    moderator_reason text,
    employer_reply text,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT employer_reviews_check CHECK ((worked_to >= worked_from)),
    CONSTRAINT employer_reviews_employer_reply_check CHECK ((char_length(employer_reply) <= 1000)),
    CONSTRAINT employer_reviews_moderator_reason_check CHECK ((char_length(moderator_reason) <= 500)),
    CONSTRAINT employer_reviews_rating_accommodation_check CHECK (((rating_accommodation >= 1) AND (rating_accommodation <= 5))),
    CONSTRAINT employer_reviews_rating_conditions_check CHECK (((rating_conditions >= 1) AND (rating_conditions <= 5))),
    CONSTRAINT employer_reviews_rating_pay_check CHECK (((rating_pay >= 1) AND (rating_pay <= 5))),
    CONSTRAINT employer_reviews_role_check CHECK (((char_length(role) >= 2) AND (char_length(role) <= 80))),
    CONSTRAINT employer_reviews_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text]))),
    CONSTRAINT employer_reviews_text_check CHECK (((char_length(text) >= 30) AND (char_length(text) <= 2000))),
    CONSTRAINT employer_reviews_worked_from_check CHECK ((EXTRACT(day FROM worked_from) = (1)::numeric)),
    CONSTRAINT employer_reviews_worked_to_check CHECK ((EXTRACT(day FROM worked_to) = (1)::numeric))
);


--
-- Name: employers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    town text NOT NULL,
    country_code text NOT NULL,
    kind text NOT NULL,
    slug text NOT NULL,
    name_key text GENERATED ALWAYS AS (public.employer_name_key(name)) STORED,
    town_key text GENERATED ALWAYS AS (public.employer_name_key(town)) STORED,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT employers_country_code_check CHECK ((country_code ~ '^[A-Z]{2}$'::text)),
    CONSTRAINT employers_kind_check CHECK ((kind = ANY (ARRAY['farm'::text, 'hostel'::text, 'hospitality'::text, 'ski'::text, 'other'::text]))),
    CONSTRAINT employers_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 100))),
    CONSTRAINT employers_name_key_check CHECK ((name_key <> ''::text)),
    CONSTRAINT employers_slug_check CHECK ((char_length(slug) <= 80)),
    CONSTRAINT employers_town_check CHECK (((char_length(town) >= 1) AND (char_length(town) <= 80))),
    CONSTRAINT employers_town_key_check CHECK ((town_key <> ''::text))
);


--
-- Name: feedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feedback (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type text NOT NULL,
    category text,
    title text NOT NULL,
    description text NOT NULL,
    priority text DEFAULT 'MEDIUM'::text,
    status text DEFAULT 'OPEN'::text,
    attachments jsonb DEFAULT '[]'::jsonb,
    user_agent text,
    url text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: feedback_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feedback_comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    feedback_id uuid NOT NULL,
    user_id uuid NOT NULL,
    text text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT feedback_comments_text_length CHECK (((char_length(text) >= 1) AND (char_length(text) <= 2000)))
);


--
-- Name: TABLE feedback_comments; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.feedback_comments IS 'Comments on feedback submissions';


--
-- Name: COLUMN feedback_comments.feedback_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.feedback_comments.feedback_id IS 'Reference to the feedback being commented on';


--
-- Name: COLUMN feedback_comments.user_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.feedback_comments.user_id IS 'User who created the comment';


--
-- Name: COLUMN feedback_comments.text; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.feedback_comments.text IS 'Comment text (1-2000 characters)';


--
-- Name: feedback_votes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feedback_votes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    feedback_id uuid NOT NULL,
    user_id uuid NOT NULL,
    vote_type text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT feedback_votes_vote_type_check CHECK ((vote_type = ANY (ARRAY['upvote'::text, 'downvote'::text])))
);


--
-- Name: TABLE feedback_votes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.feedback_votes IS 'Upvotes and downvotes on feedback submissions';


--
-- Name: COLUMN feedback_votes.feedback_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.feedback_votes.feedback_id IS 'Reference to the feedback being voted on';


--
-- Name: COLUMN feedback_votes.user_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.feedback_votes.user_id IS 'User who cast the vote';


--
-- Name: COLUMN feedback_votes.vote_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.feedback_votes.vote_type IS 'Type of vote: upvote or downvote';


--
-- Name: gdpr_config; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gdpr_config (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    enable_cookie_banner boolean DEFAULT true NOT NULL,
    enable_privacy_settings boolean DEFAULT true NOT NULL,
    enable_data_requests boolean DEFAULT true NOT NULL,
    enable_consent_management boolean DEFAULT true NOT NULL,
    require_explicit_consent boolean DEFAULT true NOT NULL,
    enable_analytics boolean DEFAULT false NOT NULL,
    enable_marketing boolean DEFAULT false NOT NULL,
    cookie_expiry_days integer DEFAULT 365 NOT NULL,
    privacy_policy_url text,
    terms_of_service_url text,
    contact_email text NOT NULL,
    data_protection_officer text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: TABLE gdpr_config; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.gdpr_config IS 'Global GDPR configuration settings';


--
-- Name: gdpr_consents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gdpr_consents (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    consent_type character varying(50) NOT NULL,
    consent_version character varying(20) DEFAULT '1.0'::character varying NOT NULL,
    granted boolean DEFAULT false NOT NULL,
    granted_at timestamp with time zone,
    revoked_at timestamp with time zone,
    ip_address inet,
    user_agent text,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT gdpr_consents_consent_type_check CHECK (((consent_type)::text = ANY ((ARRAY['essential'::character varying, 'functional'::character varying, 'analytics'::character varying, 'marketing'::character varying, 'third_party'::character varying, 'data_processing'::character varying, 'communication'::character varying, 'cookies'::character varying, 'privacy_policy'::character varying, 'terms_of_service'::character varying])::text[])))
);


--
-- Name: TABLE gdpr_consents; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.gdpr_consents IS 'Stores user consent records for GDPR compliance';


--
-- Name: geocode_cache; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.geocode_cache (
    query text NOT NULL,
    latitude double precision,
    longitude double precision,
    found boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: group_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.group_members (
    group_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role text DEFAULT 'MEMBER'::text,
    joined_at timestamp with time zone DEFAULT now(),
    CONSTRAINT group_members_role_check CHECK ((role = ANY (ARRAY['OWNER'::text, 'ADMIN'::text, 'MEMBER'::text])))
);


--
-- Name: groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.groups (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    owner_id uuid NOT NULL,
    is_public boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: imported_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.imported_jobs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    external_id text NOT NULL,
    source text DEFAULT 'backpackerboard'::text NOT NULL,
    job_id uuid,
    title text NOT NULL,
    company text,
    location text,
    description text,
    raw_data jsonb NOT NULL,
    imported_at timestamp with time zone DEFAULT now(),
    status text DEFAULT 'pending'::text NOT NULL,
    error_message text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    last_seen_at timestamp with time zone,
    CONSTRAINT imported_jobs_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'imported'::text, 'failed'::text, 'skipped'::text])))
);


--
-- Name: TABLE imported_jobs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.imported_jobs IS 'Tracks jobs imported from external sources like BackpackerBoard';


--
-- Name: COLUMN imported_jobs.external_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.imported_jobs.external_id IS 'Unique identifier from the source website';


--
-- Name: COLUMN imported_jobs.source; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.imported_jobs.source IS 'Source website identifier (e.g., backpackerboard)';


--
-- Name: COLUMN imported_jobs.job_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.imported_jobs.job_id IS 'Reference to the created job in our system (if imported)';


--
-- Name: COLUMN imported_jobs.raw_data; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.imported_jobs.raw_data IS 'Original scraped data in JSON format';


--
-- Name: COLUMN imported_jobs.status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.imported_jobs.status IS 'Import status: pending, imported, failed, or skipped';


--
-- Name: jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jobs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    author_id uuid NOT NULL,
    title text NOT NULL,
    location text NOT NULL,
    company text NOT NULL,
    salary numeric NOT NULL,
    description text NOT NULL,
    category text NOT NULL,
    duration text NOT NULL,
    accommodation boolean DEFAULT false,
    tags text[] DEFAULT '{}'::text[],
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    salary_amount numeric,
    salary_currency text,
    salary_frequency text,
    latitude double precision,
    longitude double precision,
    valid_until date,
    employment_type text,
    apply_url text,
    source text,
    country text,
    perks text[] DEFAULT '{}'::text[] NOT NULL,
    listed boolean DEFAULT true NOT NULL,
    closed_at timestamp with time zone,
    CONSTRAINT jobs_country_format CHECK (((country IS NULL) OR (country ~ '^[A-Z]{2}$'::text)))
);


--
-- Name: COLUMN jobs.valid_until; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.jobs.valid_until IS 'Optional expiry date set by the poster. NULL = no explicit expiry.';


--
-- Name: COLUMN jobs.employment_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.jobs.employment_type IS 'Work-hours type: FULL_TIME or PART_TIME. NULL = unspecified. Distinct from duration (contract length).';


--
-- Name: COLUMN jobs.apply_url; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.jobs.apply_url IS 'External URL where candidates apply (original posting). Null for jobs posted by users, who are contacted in-app.';


--
-- Name: COLUMN jobs.source; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.jobs.source IS 'Importer source (adzuna, remoteok, coolworks, ...) for attribution. NULL for jobs posted by members.';


--
-- Name: COLUMN jobs.closed_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.jobs.closed_at IS 'The author removed the ad. It stays for its applicants until the cleanup.';


--
-- Name: listing_alert_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_alert_log (
    user_id uuid NOT NULL,
    seller_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: listing_locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_locations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    listing_id uuid NOT NULL,
    country character varying(100),
    city character varying(100),
    latitude numeric(10,8),
    longitude numeric(11,8),
    is_primary boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: listing_offers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_offers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    listing_id uuid NOT NULL,
    buyer_id uuid NOT NULL,
    offered_price numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'CZK'::character varying,
    message text,
    status character varying(50) DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    read_by_buyer boolean DEFAULT true,
    read_by_seller boolean DEFAULT false,
    seller_id uuid,
    counter_price numeric,
    counter_message text,
    counter_at timestamp with time zone,
    CONSTRAINT listing_offers_counter_check CHECK ((((counter_price IS NULL) OR ((counter_price > (0)::numeric) AND (counter_price < (1000000000)::numeric))) AND ((counter_message IS NULL) OR (char_length(counter_message) <= 1000))))
);


--
-- Name: listing_sales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_sales (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    listing_id uuid NOT NULL,
    price numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'CZK'::character varying,
    is_top boolean DEFAULT false,
    top_until timestamp with time zone,
    status character varying(50) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: listing_transfer_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_transfer_notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    transfer_id uuid NOT NULL,
    user_id uuid NOT NULL,
    type character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: listing_transfers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_transfers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    listing_id uuid NOT NULL,
    offer_id uuid,
    seller_id uuid NOT NULL,
    buyer_id uuid NOT NULL,
    buyer_email character varying(255) NOT NULL,
    final_price numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'CZK'::character varying,
    buyer_confirmed boolean DEFAULT false,
    seller_confirmed boolean DEFAULT false,
    status character varying(50) DEFAULT 'pending'::character varying,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: listing_vehicle_details; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_vehicle_details (
    listing_id uuid NOT NULL,
    make character varying(100) NOT NULL,
    model character varying(100) NOT NULL,
    year integer NOT NULL,
    mileage_km integer,
    vin character varying(17),
    inspection_valid_until date,
    inspection_notes text,
    equipment text[],
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: listing_watch_hits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_watch_hits (
    watch_id uuid NOT NULL,
    listing_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: listing_watches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_watches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL,
    search text,
    category text,
    max_price numeric,
    currency text,
    place text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_used_at timestamp with time zone,
    CONSTRAINT listing_watches_category_check CHECK ((category = ANY (ARRAY['vehicle'::text, 'camping_gear'::text, 'electronics'::text, 'clothing'::text, 'tools'::text, 'sports'::text, 'books'::text, 'other'::text]))),
    CONSTRAINT listing_watches_currency_check CHECK ((((max_price IS NULL) = (currency IS NULL)) AND (currency ~ '^[A-Z]{3}$'::text))),
    CONSTRAINT listing_watches_place_check CHECK (((place = btrim(place)) AND ((char_length(place) >= 1) AND (char_length(place) <= 100)))),
    CONSTRAINT listing_watches_price_check CHECK (((max_price > (0)::numeric) AND (max_price <= ('1000000000000'::bigint)::numeric))),
    CONSTRAINT listing_watches_search_check CHECK (((search = btrim(search)) AND ((char_length(search) >= 1) AND (char_length(search) <= 100)))),
    CONSTRAINT listing_watches_something_check CHECK ((num_nonnulls(search, category, max_price, place) > 0))
);


--
-- Name: listings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    category character varying(50) NOT NULL,
    condition character varying(50),
    photos text[],
    status character varying(50) DEFAULT 'owned'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: member_blocks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member_blocks (
    blocker_id uuid NOT NULL,
    blocked_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT member_blocks_check CHECK ((blocker_id <> blocked_id))
);


--
-- Name: member_contact; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member_contact (
    user_id uuid NOT NULL,
    language text DEFAULT 'en'::text NOT NULL,
    unsubscribe_token uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT member_contact_language_check CHECK ((language ~ '^[a-z]{2}$'::text))
);


--
-- Name: member_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member_notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    subject text NOT NULL,
    kind text NOT NULL,
    params jsonb DEFAULT '{}'::jsonb NOT NULL,
    link text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    read_at timestamp with time zone,
    delivered_at timestamp with time zone,
    attempts smallint DEFAULT 0 NOT NULL,
    CONSTRAINT member_notifications_kind_check CHECK ((kind = ANY (ARRAY['offer_new'::text, 'offer_changed'::text, 'offer_withdrawn'::text, 'offer_counter'::text, 'counter_accepted'::text, 'offer_accepted'::text, 'offer_rejected'::text, 'transfer_confirmed'::text, 'transfer_completed'::text, 'transfer_cancelled'::text, 'message_new'::text, 'application_new'::text, 'application_status'::text, 'plan_shared'::text, 'job_expiring'::text, 'job_closed'::text, 'listing_match'::text, 'ride_request'::text, 'ride_accepted'::text, 'ride_declined'::text, 'ride_cancelled'::text, 'review_pending'::text, 'ride_withdrawn'::text]))),
    CONSTRAINT member_notifications_link_check CHECK (((link ~~ '/%'::text) AND (link !~~ '//%'::text)))
);


--
-- Name: member_stay_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member_stay_log (
    member_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: member_stays; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member_stays (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    town text NOT NULL,
    country_code text NOT NULL,
    from_date date NOT NULL,
    to_date date NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT member_stays_check CHECK ((to_date >= from_date)),
    CONSTRAINT member_stays_check1 CHECK ((to_date <= ((from_date + '1 year'::interval))::date)),
    CONSTRAINT member_stays_country_code_check CHECK ((country_code ~ '^[A-Z]{2}$'::text)),
    CONSTRAINT member_stays_note_check CHECK ((char_length(note) <= 300)),
    CONSTRAINT member_stays_town_check CHECK (((char_length(btrim(town)) >= 2) AND (char_length(btrim(town)) <= 80)))
);


--
-- Name: messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    conversation_id uuid NOT NULL,
    sender_id uuid NOT NULL,
    text text NOT NULL,
    read_by text[] DEFAULT '{}'::text[],
    attachments jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: newsletter_subscribers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.newsletter_subscribers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    source text,
    user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    unsubscribe_token uuid DEFAULT gen_random_uuid() NOT NULL,
    unsubscribed_at timestamp with time zone,
    last_alert_sent_at timestamp with time zone,
    filters jsonb,
    confirmed_at timestamp with time zone,
    confirm_sent_at timestamp with time zone
);


--
-- Name: privacy_policy_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.privacy_policy_versions (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    version character varying(20) NOT NULL,
    effective_date timestamp with time zone NOT NULL,
    last_updated timestamp with time zone DEFAULT now(),
    sections jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: TABLE privacy_policy_versions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.privacy_policy_versions IS 'Privacy policy versions and content';


--
-- Name: privacy_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.privacy_settings (
    user_id uuid NOT NULL,
    allow_analytics boolean DEFAULT false NOT NULL,
    allow_marketing boolean DEFAULT false NOT NULL,
    allow_third_party boolean DEFAULT false NOT NULL,
    allow_data_processing boolean DEFAULT false NOT NULL,
    allow_communications boolean DEFAULT false NOT NULL,
    allow_cookies boolean DEFAULT false NOT NULL,
    last_updated timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: TABLE privacy_settings; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.privacy_settings IS 'Stores user privacy preferences and settings';


--
-- Name: public_employer_reviews; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.public_employer_reviews WITH (security_invoker='on') AS
 SELECT id,
    employer_slug,
    worked_from,
    worked_to,
    role,
    rating_pay,
    rating_conditions,
    rating_accommodation,
    would_return,
    text,
    employer_reply,
    approved_at,
    author_name
   FROM public.approved_employer_reviews() approved_employer_reviews(id, employer_slug, worked_from, worked_to, role, rating_pay, rating_conditions, rating_accommodation, would_return, text, employer_reply, approved_at, author_name);


--
-- Name: public_employers; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.public_employers WITH (security_invoker='on') AS
 SELECT id,
    slug,
    name,
    town,
    country_code,
    kind,
    review_count,
    rating,
    rating_pay,
    rating_conditions,
    rating_accommodation,
    would_return_count,
    updated_at
   FROM public.approved_employers() approved_employers(id, slug, name, town, country_code, kind, review_count, rating, rating_pay, rating_conditions, rating_accommodation, would_return_count, updated_at);


--
-- Name: push_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_subscriptions (
    endpoint text NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: referrals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.referrals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    referrer_id uuid NOT NULL,
    referred_user_id uuid NOT NULL,
    code text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    reviewer_id uuid NOT NULL,
    reviewed_id uuid NOT NULL,
    rating integer NOT NULL,
    comment text,
    context_type text,
    context_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT no_self_review CHECK ((reviewer_id <> reviewed_id)),
    CONSTRAINT reviews_context_type_check CHECK ((context_type = ANY (ARRAY['JOB'::text, 'LISTING'::text, 'OTHER'::text]))),
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: ride_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ride_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ride_id uuid NOT NULL,
    member_id uuid NOT NULL,
    seats smallint NOT NULL,
    message text,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ride_requests_message_check CHECK ((char_length(message) <= 500)),
    CONSTRAINT ride_requests_seats_check CHECK (((seats >= 1) AND (seats <= 8))),
    CONSTRAINT ride_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'withdrawn'::text])))
);


--
-- Name: rides; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rides (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    driver_id uuid NOT NULL,
    from_town text NOT NULL,
    to_town text NOT NULL,
    country_code text NOT NULL,
    departure_date date NOT NULL,
    departure_time time without time zone NOT NULL,
    seats smallint NOT NULL,
    seats_taken smallint DEFAULT 0 NOT NULL,
    contribution numeric(10,2),
    currency text,
    note text,
    cancelled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    from_key text GENERATED ALWAYS AS (public.town_key(from_town)) STORED,
    to_key text GENERATED ALWAYS AS (public.town_key(to_town)) STORED,
    CONSTRAINT rides_contribution_check CHECK (((contribution IS NULL) OR (contribution = (0)::numeric) OR ((contribution > (0)::numeric) AND (currency IS NOT NULL) AND (contribution <= public.ride_contribution_cap(currency))))),
    CONSTRAINT rides_country_code_check CHECK ((country_code ~ '^[A-Z]{2}$'::text)),
    CONSTRAINT rides_currency_check CHECK ((currency ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT rides_from_town_check CHECK (((char_length(btrim(from_town)) >= 2) AND (char_length(btrim(from_town)) <= 80))),
    CONSTRAINT rides_note_check CHECK ((char_length(note) <= 500)),
    CONSTRAINT rides_seats_check CHECK (((seats >= 1) AND (seats <= 8))),
    CONSTRAINT rides_seats_taken_check CHECK (((seats_taken >= 0) AND (seats_taken <= seats))),
    CONSTRAINT rides_to_town_check CHECK (((char_length(btrim(to_town)) >= 2) AND (char_length(btrim(to_town)) <= 80)))
);


--
-- Name: travel_log_reactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.travel_log_reactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    log_id uuid NOT NULL,
    user_id uuid NOT NULL,
    emoji text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT travel_log_reactions_emoji_check CHECK ((emoji = ANY (ARRAY['👍'::text, '❤️'::text, '😄'::text, '🌍'::text])))
);


--
-- Name: travel_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.travel_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    title text NOT NULL,
    content text,
    photos text[] DEFAULT '{}'::text[],
    location text,
    visibility text DEFAULT 'PRIVATE'::text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT travel_logs_visibility_check CHECK ((visibility = ANY (ARRAY['PRIVATE'::text, 'PUBLIC'::text])))
);


--
-- Name: travel_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.travel_plans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL,
    title text NOT NULL,
    start_date date,
    end_date date,
    destinations text[] DEFAULT '{}'::text[],
    notes text,
    visibility text DEFAULT 'PRIVATE'::text,
    participant_ids text[] DEFAULT '{}'::text[],
    itinerary jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT travel_plans_visibility_check CHECK ((visibility = ANY (ARRAY['PRIVATE'::text, 'PUBLIC'::text])))
);


--
-- Name: user_favorites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_favorites (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    item_type text NOT NULL,
    item_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT user_favorites_item_type_check CHECK ((item_type = ANY (ARRAY['listing'::text, 'job'::text])))
);


--
-- Name: user_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_settings (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid,
    notifications jsonb DEFAULT '{"push": false, "email": true, "marketing": false}'::jsonb,
    privacy jsonb DEFAULT '{"showEmail": false, "showLocation": true, "profileVisibility": "public"}'::jsonb,
    preferences jsonb DEFAULT '{"theme": "system", "language": "en"}'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: write_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.write_log (
    writer text NOT NULL,
    action text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: applications applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_pkey PRIMARY KEY (id);


--
-- Name: contact_submissions contact_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contact_submissions
    ADD CONSTRAINT contact_submissions_pkey PRIMARY KEY (id);


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);


--
-- Name: cookie_policies cookie_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cookie_policies
    ADD CONSTRAINT cookie_policies_pkey PRIMARY KEY (id);


--
-- Name: data_requests data_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.data_requests
    ADD CONSTRAINT data_requests_pkey PRIMARY KEY (id);


--
-- Name: employer_reviews employer_reviews_employer_id_author_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employer_reviews
    ADD CONSTRAINT employer_reviews_employer_id_author_id_key UNIQUE (employer_id, author_id);


--
-- Name: employer_reviews employer_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employer_reviews
    ADD CONSTRAINT employer_reviews_pkey PRIMARY KEY (id);


--
-- Name: employers employers_name_key_town_key_country_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employers
    ADD CONSTRAINT employers_name_key_town_key_country_code_key UNIQUE (name_key, town_key, country_code);


--
-- Name: employers employers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employers
    ADD CONSTRAINT employers_pkey PRIMARY KEY (id);


--
-- Name: employers employers_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employers
    ADD CONSTRAINT employers_slug_key UNIQUE (slug);


--
-- Name: feedback feedback_category_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.feedback
    ADD CONSTRAINT feedback_category_check CHECK ((lower(category) = ANY (ARRAY['ui-ux'::text, 'performance'::text, 'functionality'::text, 'mobile'::text, 'accessibility'::text, 'internationalization'::text, 'security'::text, 'documentation'::text, 'other'::text]))) NOT VALID;


--
-- Name: feedback_comments feedback_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_comments
    ADD CONSTRAINT feedback_comments_pkey PRIMARY KEY (id);


--
-- Name: feedback feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_pkey PRIMARY KEY (id);


--
-- Name: feedback feedback_priority_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.feedback
    ADD CONSTRAINT feedback_priority_check CHECK ((lower(priority) = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text, 'critical'::text]))) NOT VALID;


--
-- Name: feedback feedback_status_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.feedback
    ADD CONSTRAINT feedback_status_check CHECK ((lower(status) = ANY (ARRAY['open'::text, 'submitted'::text, 'under-review'::text, 'under_review'::text, 'planned'::text, 'in-progress'::text, 'in_progress'::text, 'testing'::text, 'completed'::text, 'rejected'::text, 'duplicate'::text, 'resolved'::text, 'closed'::text]))) NOT VALID;


--
-- Name: feedback feedback_type_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.feedback
    ADD CONSTRAINT feedback_type_check CHECK ((lower(type) = ANY (ARRAY['bug'::text, 'feature'::text, 'improvement'::text, 'question'::text, 'other'::text]))) NOT VALID;


--
-- Name: feedback_votes feedback_votes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_votes
    ADD CONSTRAINT feedback_votes_pkey PRIMARY KEY (id);


--
-- Name: feedback_votes feedback_votes_user_feedback_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_votes
    ADD CONSTRAINT feedback_votes_user_feedback_unique UNIQUE (feedback_id, user_id);


--
-- Name: gdpr_config gdpr_config_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gdpr_config
    ADD CONSTRAINT gdpr_config_pkey PRIMARY KEY (id);


--
-- Name: gdpr_consents gdpr_consents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gdpr_consents
    ADD CONSTRAINT gdpr_consents_pkey PRIMARY KEY (id);


--
-- Name: geocode_cache geocode_cache_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geocode_cache
    ADD CONSTRAINT geocode_cache_pkey PRIMARY KEY (query);


--
-- Name: group_members group_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_pkey PRIMARY KEY (group_id, user_id);


--
-- Name: groups groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_pkey PRIMARY KEY (id);


--
-- Name: imported_jobs imported_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imported_jobs
    ADD CONSTRAINT imported_jobs_pkey PRIMARY KEY (id);


--
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- Name: listing_locations listing_locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_locations
    ADD CONSTRAINT listing_locations_pkey PRIMARY KEY (id);


--
-- Name: listing_offers listing_offers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_offers
    ADD CONSTRAINT listing_offers_pkey PRIMARY KEY (id);


--
-- Name: listing_sales listing_sales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_sales
    ADD CONSTRAINT listing_sales_pkey PRIMARY KEY (id);


--
-- Name: listing_transfer_notifications listing_transfer_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfer_notifications
    ADD CONSTRAINT listing_transfer_notifications_pkey PRIMARY KEY (id);


--
-- Name: listing_transfers listing_transfers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfers
    ADD CONSTRAINT listing_transfers_pkey PRIMARY KEY (id);


--
-- Name: listing_vehicle_details listing_vehicle_details_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_vehicle_details
    ADD CONSTRAINT listing_vehicle_details_pkey PRIMARY KEY (listing_id);


--
-- Name: listing_watch_hits listing_watch_hits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_watch_hits
    ADD CONSTRAINT listing_watch_hits_pkey PRIMARY KEY (watch_id, listing_id);


--
-- Name: listing_watches listing_watches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_watches
    ADD CONSTRAINT listing_watches_pkey PRIMARY KEY (id);


--
-- Name: listings listings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_pkey PRIMARY KEY (id);


--
-- Name: member_blocks member_blocks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_blocks
    ADD CONSTRAINT member_blocks_pkey PRIMARY KEY (blocker_id, blocked_id);


--
-- Name: member_contact member_contact_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_contact
    ADD CONSTRAINT member_contact_pkey PRIMARY KEY (user_id);


--
-- Name: member_contact member_contact_unsubscribe_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_contact
    ADD CONSTRAINT member_contact_unsubscribe_token_key UNIQUE (unsubscribe_token);


--
-- Name: member_notifications member_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_notifications
    ADD CONSTRAINT member_notifications_pkey PRIMARY KEY (id);


--
-- Name: member_stays member_stays_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_stays
    ADD CONSTRAINT member_stays_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: newsletter_subscribers newsletter_subscribers_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_email_key UNIQUE (email);


--
-- Name: newsletter_subscribers newsletter_subscribers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_pkey PRIMARY KEY (id);


--
-- Name: privacy_policy_versions privacy_policy_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.privacy_policy_versions
    ADD CONSTRAINT privacy_policy_versions_pkey PRIMARY KEY (id);


--
-- Name: privacy_policy_versions privacy_policy_versions_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.privacy_policy_versions
    ADD CONSTRAINT privacy_policy_versions_version_key UNIQUE (version);


--
-- Name: privacy_settings privacy_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.privacy_settings
    ADD CONSTRAINT privacy_settings_pkey PRIMARY KEY (user_id);


--
-- Name: push_subscriptions push_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (endpoint);


--
-- Name: referrals referrals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_pkey PRIMARY KEY (id);


--
-- Name: referrals referrals_referred_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_referred_user_id_key UNIQUE (referred_user_id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: ride_requests ride_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ride_requests
    ADD CONSTRAINT ride_requests_pkey PRIMARY KEY (id);


--
-- Name: ride_requests ride_requests_ride_id_member_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ride_requests
    ADD CONSTRAINT ride_requests_ride_id_member_id_key UNIQUE (ride_id, member_id);


--
-- Name: rides rides_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rides
    ADD CONSTRAINT rides_pkey PRIMARY KEY (id);


--
-- Name: travel_log_reactions travel_log_reactions_log_id_user_id_emoji_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_log_reactions
    ADD CONSTRAINT travel_log_reactions_log_id_user_id_emoji_key UNIQUE (log_id, user_id, emoji);


--
-- Name: travel_log_reactions travel_log_reactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_log_reactions
    ADD CONSTRAINT travel_log_reactions_pkey PRIMARY KEY (id);


--
-- Name: travel_logs travel_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_logs
    ADD CONSTRAINT travel_logs_pkey PRIMARY KEY (id);


--
-- Name: travel_plans travel_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_plans
    ADD CONSTRAINT travel_plans_pkey PRIMARY KEY (id);


--
-- Name: applications unique_application_per_job; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT unique_application_per_job UNIQUE (job_id, applicant_id);


--
-- Name: imported_jobs unique_external_job; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imported_jobs
    ADD CONSTRAINT unique_external_job UNIQUE (external_id, source);


--
-- Name: reviews unique_review_per_context; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT unique_review_per_context UNIQUE (reviewer_id, reviewed_id, context_type, context_id);


--
-- Name: user_favorites user_favorites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_favorites
    ADD CONSTRAINT user_favorites_pkey PRIMARY KEY (id);


--
-- Name: user_favorites user_favorites_user_id_item_type_item_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_favorites
    ADD CONSTRAINT user_favorites_user_id_item_type_item_id_key UNIQUE (user_id, item_type, item_id);


--
-- Name: user_settings user_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_settings
    ADD CONSTRAINT user_settings_pkey PRIMARY KEY (id);


--
-- Name: user_settings user_settings_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_settings
    ADD CONSTRAINT user_settings_user_id_key UNIQUE (user_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: employer_review_log_author; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX employer_review_log_author ON public.employer_review_log USING btree (author_id, created_at);


--
-- Name: employer_reviews_author; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX employer_reviews_author ON public.employer_reviews USING btree (author_id);


--
-- Name: employer_reviews_queue; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX employer_reviews_queue ON public.employer_reviews USING btree (status, updated_at);


--
-- Name: idx_applications_applicant_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_applications_applicant_id ON public.applications USING btree (applicant_id);


--
-- Name: idx_applications_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_applications_created_at ON public.applications USING btree (created_at DESC);


--
-- Name: idx_applications_job_applicant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_applications_job_applicant ON public.applications USING btree (job_id, applicant_id);


--
-- Name: idx_applications_job_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_applications_job_id ON public.applications USING btree (job_id);


--
-- Name: idx_applications_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_applications_status ON public.applications USING btree (status);


--
-- Name: idx_contact_submissions_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_contact_submissions_created_at ON public.contact_submissions USING btree (created_at DESC);


--
-- Name: idx_contact_submissions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_contact_submissions_status ON public.contact_submissions USING btree (status);


--
-- Name: idx_contact_submissions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_contact_submissions_user_id ON public.contact_submissions USING btree (user_id);


--
-- Name: idx_conversations_last_message_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversations_last_message_at ON public.conversations USING btree (last_message_at DESC);


--
-- Name: idx_conversations_participant_ids; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversations_participant_ids ON public.conversations USING gin (participant_ids);


--
-- Name: idx_conversations_participant_recent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversations_participant_recent ON public.conversations USING btree (last_message_at DESC NULLS LAST) WHERE (participant_ids IS NOT NULL);


--
-- Name: idx_conversations_topic_ref; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversations_topic_ref ON public.conversations USING btree (topic_ref_type, topic_ref_id) WHERE ((topic_ref_type IS NOT NULL) AND (topic_ref_id IS NOT NULL));


--
-- Name: idx_conversations_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversations_type ON public.conversations USING btree (type);


--
-- Name: idx_conversations_unread_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversations_unread_by ON public.conversations USING gin (unread_by);


--
-- Name: idx_data_requests_request_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_data_requests_request_type ON public.data_requests USING btree (request_type);


--
-- Name: idx_data_requests_requested_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_data_requests_requested_at ON public.data_requests USING btree (requested_at);


--
-- Name: idx_data_requests_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_data_requests_status ON public.data_requests USING btree (status);


--
-- Name: idx_data_requests_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_data_requests_user_id ON public.data_requests USING btree (user_id);


--
-- Name: idx_employers_created_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_employers_created_by ON public.employers USING btree (created_by);


--
-- Name: idx_feedback_comments_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_comments_created_at ON public.feedback_comments USING btree (created_at DESC);


--
-- Name: idx_feedback_comments_feedback_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_comments_feedback_id ON public.feedback_comments USING btree (feedback_id);


--
-- Name: idx_feedback_comments_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_comments_user_id ON public.feedback_comments USING btree (user_id);


--
-- Name: idx_feedback_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_created_at ON public.feedback USING btree (created_at DESC);


--
-- Name: idx_feedback_priority; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_priority ON public.feedback USING btree (priority);


--
-- Name: idx_feedback_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_status ON public.feedback USING btree (status);


--
-- Name: idx_feedback_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_type ON public.feedback USING btree (type);


--
-- Name: idx_feedback_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_user_id ON public.feedback USING btree (user_id);


--
-- Name: idx_feedback_votes_feedback_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_votes_feedback_id ON public.feedback_votes USING btree (feedback_id);


--
-- Name: idx_feedback_votes_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_votes_user_id ON public.feedback_votes USING btree (user_id);


--
-- Name: idx_feedback_votes_vote_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_feedback_votes_vote_type ON public.feedback_votes USING btree (vote_type);


--
-- Name: idx_gdpr_consents_consent_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gdpr_consents_consent_type ON public.gdpr_consents USING btree (consent_type);


--
-- Name: idx_gdpr_consents_granted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gdpr_consents_granted ON public.gdpr_consents USING btree (granted);


--
-- Name: idx_gdpr_consents_granted_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gdpr_consents_granted_at ON public.gdpr_consents USING btree (granted_at);


--
-- Name: idx_gdpr_consents_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gdpr_consents_user_id ON public.gdpr_consents USING btree (user_id);


--
-- Name: idx_group_members_group_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_group_members_group_id ON public.group_members USING btree (group_id);


--
-- Name: idx_group_members_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_group_members_role ON public.group_members USING btree (role);


--
-- Name: idx_group_members_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_group_members_user_id ON public.group_members USING btree (user_id);


--
-- Name: idx_groups_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_groups_created_at ON public.groups USING btree (created_at DESC);


--
-- Name: idx_groups_is_public; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_groups_is_public ON public.groups USING btree (is_public);


--
-- Name: idx_groups_name_gin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_groups_name_gin ON public.groups USING gin (to_tsvector('simple'::regconfig, COALESCE(name, ''::text)));


--
-- Name: idx_groups_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_groups_owner_id ON public.groups USING btree (owner_id);


--
-- Name: idx_imported_jobs_external_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_imported_jobs_external_id ON public.imported_jobs USING btree (external_id);


--
-- Name: idx_imported_jobs_imported_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_imported_jobs_imported_at ON public.imported_jobs USING btree (imported_at DESC);


--
-- Name: idx_imported_jobs_job_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_imported_jobs_job_id ON public.imported_jobs USING btree (job_id);


--
-- Name: idx_imported_jobs_source; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_imported_jobs_source ON public.imported_jobs USING btree (source);


--
-- Name: idx_imported_jobs_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_imported_jobs_status ON public.imported_jobs USING btree (status);


--
-- Name: idx_jobs_accommodation; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jobs_accommodation ON public.jobs USING btree (accommodation);


--
-- Name: idx_jobs_author_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jobs_author_id ON public.jobs USING btree (author_id);


--
-- Name: idx_jobs_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jobs_category ON public.jobs USING btree (category);


--
-- Name: idx_jobs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jobs_created_at ON public.jobs USING btree (created_at DESC);


--
-- Name: idx_jobs_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jobs_location ON public.jobs USING btree (location);


--
-- Name: idx_listing_locations_listing_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_locations_listing_id ON public.listing_locations USING btree (listing_id);


--
-- Name: idx_listing_offers_buyer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_offers_buyer_id ON public.listing_offers USING btree (buyer_id);


--
-- Name: idx_listing_offers_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_offers_created_at ON public.listing_offers USING btree (created_at DESC);


--
-- Name: idx_listing_offers_listing_buyer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_offers_listing_buyer ON public.listing_offers USING btree (listing_id, buyer_id) WHERE ((status)::text = 'pending'::text);


--
-- Name: idx_listing_offers_listing_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_offers_listing_id ON public.listing_offers USING btree (listing_id);


--
-- Name: idx_listing_offers_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_offers_status ON public.listing_offers USING btree (status);


--
-- Name: idx_listing_sales_listing_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_sales_listing_id ON public.listing_sales USING btree (listing_id);


--
-- Name: idx_listing_sales_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_sales_status ON public.listing_sales USING btree (status);


--
-- Name: idx_listing_transfer_notifications_transfer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_transfer_notifications_transfer_id ON public.listing_transfer_notifications USING btree (transfer_id);


--
-- Name: idx_listing_transfer_notifications_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_transfer_notifications_user_id ON public.listing_transfer_notifications USING btree (user_id);


--
-- Name: idx_listing_transfers_buyer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_transfers_buyer_id ON public.listing_transfers USING btree (buyer_id);


--
-- Name: idx_listing_transfers_listing_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_transfers_listing_id ON public.listing_transfers USING btree (listing_id);


--
-- Name: idx_listing_transfers_offer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_transfers_offer_id ON public.listing_transfers USING btree (offer_id);


--
-- Name: idx_listing_transfers_seller_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_transfers_seller_id ON public.listing_transfers USING btree (seller_id);


--
-- Name: idx_listing_transfers_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listing_transfers_status ON public.listing_transfers USING btree (status);


--
-- Name: idx_listings_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listings_category ON public.listings USING btree (category);


--
-- Name: idx_listings_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listings_owner_id ON public.listings USING btree (owner_id);


--
-- Name: idx_listings_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listings_status ON public.listings USING btree (status);


--
-- Name: idx_messages_conversation_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_conversation_created ON public.messages USING btree (conversation_id, created_at DESC);


--
-- Name: idx_messages_conversation_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_conversation_id ON public.messages USING btree (conversation_id);


--
-- Name: idx_messages_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_created_at ON public.messages USING btree (created_at DESC);


--
-- Name: idx_messages_read_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_read_by ON public.messages USING gin (read_by);


--
-- Name: idx_messages_sender_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);


--
-- Name: idx_messages_unread; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_unread ON public.messages USING btree (conversation_id) WHERE (read_by IS NOT NULL);


--
-- Name: idx_newsletter_subscribers_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_newsletter_subscribers_user_id ON public.newsletter_subscribers USING btree (user_id);


--
-- Name: idx_privacy_settings_last_updated; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_privacy_settings_last_updated ON public.privacy_settings USING btree (last_updated);


--
-- Name: idx_reviews_context; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reviews_context ON public.reviews USING btree (context_type, context_id);


--
-- Name: idx_reviews_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reviews_created_at ON public.reviews USING btree (created_at DESC);


--
-- Name: idx_reviews_rating; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reviews_rating ON public.reviews USING btree (rating);


--
-- Name: idx_reviews_reviewed_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reviews_reviewed_id ON public.reviews USING btree (reviewed_id);


--
-- Name: idx_reviews_reviewer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reviews_reviewer_id ON public.reviews USING btree (reviewer_id);


--
-- Name: idx_travel_logs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_logs_created_at ON public.travel_logs USING btree (created_at DESC);


--
-- Name: idx_travel_logs_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_logs_location ON public.travel_logs USING btree (location);


--
-- Name: idx_travel_logs_title_gin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_logs_title_gin ON public.travel_logs USING gin (to_tsvector('simple'::regconfig, COALESCE(title, ''::text)));


--
-- Name: idx_travel_logs_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_logs_user_id ON public.travel_logs USING btree (user_id);


--
-- Name: idx_travel_logs_visibility; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_logs_visibility ON public.travel_logs USING btree (visibility);


--
-- Name: idx_travel_plans_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_plans_created_at ON public.travel_plans USING btree (created_at DESC);


--
-- Name: idx_travel_plans_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_plans_owner_id ON public.travel_plans USING btree (owner_id);


--
-- Name: idx_travel_plans_start_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_plans_start_date ON public.travel_plans USING btree (start_date);


--
-- Name: idx_travel_plans_visibility; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_travel_plans_visibility ON public.travel_plans USING btree (visibility);


--
-- Name: idx_user_settings_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_settings_created_at ON public.user_settings USING btree (created_at);


--
-- Name: idx_user_settings_notifications_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_settings_notifications_email ON public.user_settings USING gin (((notifications -> 'email'::text)));


--
-- Name: idx_user_settings_privacy_visibility; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_settings_privacy_visibility ON public.user_settings USING gin (((privacy -> 'profileVisibility'::text)));


--
-- Name: idx_user_settings_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_settings_user_id ON public.user_settings USING btree (user_id);


--
-- Name: idx_users_bio_gin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_bio_gin ON public.users USING gin (to_tsvector('simple'::regconfig, COALESCE(bio, ''::text)));


--
-- Name: idx_users_display_name_gin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_display_name_gin ON public.users USING gin (to_tsvector('simple'::regconfig, COALESCE(display_name, ''::text)));


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_location ON public.users USING btree (location);


--
-- Name: idx_users_profile_data_gin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_profile_data_gin ON public.users USING gin (profile_data);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: idx_users_visible_community; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_visible_community ON public.users USING btree (is_visible_in_community) WHERE (deleted_at IS NULL);


--
-- Name: idx_users_visible_deleted; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_visible_deleted ON public.users USING btree (is_visible_in_community, deleted_at);


--
-- Name: jobs_coords_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX jobs_coords_idx ON public.jobs USING btree (latitude, longitude) WHERE ((latitude IS NOT NULL) AND (longitude IS NOT NULL));


--
-- Name: jobs_listed_country_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX jobs_listed_country_idx ON public.jobs USING btree (country, category) WHERE listed;


--
-- Name: jobs_listed_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX jobs_listed_created_idx ON public.jobs USING btree (created_at DESC) WHERE listed;


--
-- Name: jobs_perks_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX jobs_perks_idx ON public.jobs USING gin (perks);


--
-- Name: listing_alert_log_seller; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX listing_alert_log_seller ON public.listing_alert_log USING btree (seller_id);


--
-- Name: listing_alert_log_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX listing_alert_log_user ON public.listing_alert_log USING btree (user_id, created_at);


--
-- Name: listing_offers_seller_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX listing_offers_seller_idx ON public.listing_offers USING btree (seller_id);


--
-- Name: listing_sales_one_active; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX listing_sales_one_active ON public.listing_sales USING btree (listing_id) WHERE ((status)::text = 'active'::text);


--
-- Name: listing_transfers_one_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX listing_transfers_one_pending ON public.listing_transfers USING btree (listing_id) WHERE ((status)::text = 'pending'::text);


--
-- Name: listing_watch_hits_listing; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX listing_watch_hits_listing ON public.listing_watch_hits USING btree (listing_id);


--
-- Name: listing_watches_once; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX listing_watches_once ON public.listing_watches USING btree (owner_id, lower(COALESCE(search, ''::text)), COALESCE(category, ''::text), COALESCE(max_price, (0)::numeric), COALESCE(currency, ''::text), lower(COALESCE(place, ''::text)));


--
-- Name: member_blocks_blocked; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX member_blocks_blocked ON public.member_blocks USING btree (blocked_id);


--
-- Name: member_notifications_list; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX member_notifications_list ON public.member_notifications USING btree (user_id, created_at DESC);


--
-- Name: member_notifications_plan_sender; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX member_notifications_plan_sender ON public.member_notifications USING btree (((params ->> 'by'::text)), created_at) WHERE (kind = 'plan_shared'::text);


--
-- Name: member_notifications_unread_subject; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX member_notifications_unread_subject ON public.member_notifications USING btree (user_id, subject) WHERE (read_at IS NULL);


--
-- Name: member_notifications_waiting; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX member_notifications_waiting ON public.member_notifications USING btree (created_at) WHERE ((delivered_at IS NULL) AND (read_at IS NULL));


--
-- Name: member_stay_log_member; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX member_stay_log_member ON public.member_stay_log USING btree (member_id, created_at);


--
-- Name: member_stays_member; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX member_stays_member ON public.member_stays USING btree (member_id, to_date);


--
-- Name: member_stays_place; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX member_stays_place ON public.member_stays USING btree (country_code, public.town_key(town), to_date);


--
-- Name: newsletter_subscribers_address; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX newsletter_subscribers_address ON public.newsletter_subscribers USING btree (lower(email));


--
-- Name: newsletter_unsubscribe_token_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX newsletter_unsubscribe_token_idx ON public.newsletter_subscribers USING btree (unsubscribe_token);


--
-- Name: push_subscriptions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX push_subscriptions_user ON public.push_subscriptions USING btree (user_id);


--
-- Name: referrals_referrer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX referrals_referrer_idx ON public.referrals USING btree (referrer_id);


--
-- Name: ride_requests_member; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ride_requests_member ON public.ride_requests USING btree (member_id, created_at);


--
-- Name: rides_driver; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX rides_driver ON public.rides USING btree (driver_id, departure_date);


--
-- Name: rides_upcoming; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX rides_upcoming ON public.rides USING btree (departure_date, departure_time) WHERE (cancelled_at IS NULL);


--
-- Name: travel_log_reactions_log_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX travel_log_reactions_log_id_idx ON public.travel_log_reactions USING btree (log_id);


--
-- Name: travel_log_reactions_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX travel_log_reactions_user_id_idx ON public.travel_log_reactions USING btree (user_id);


--
-- Name: user_favorites_item_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_favorites_item_idx ON public.user_favorites USING btree (item_type, item_id);


--
-- Name: user_favorites_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_favorites_user_id_idx ON public.user_favorites USING btree (user_id);


--
-- Name: write_log_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX write_log_created_at ON public.write_log USING btree (created_at);


--
-- Name: write_log_writer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX write_log_writer ON public.write_log USING btree (writer, action, created_at);


--
-- Name: applications applications_need_open_job; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER applications_need_open_job BEFORE INSERT ON public.applications FOR EACH ROW EXECUTE FUNCTION public.applications_need_open_job();


--
-- Name: applications applications_stay_withdrawn; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER applications_stay_withdrawn BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.applications_stay_withdrawn();


--
-- Name: listing_transfers apply_listing_transfer; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER apply_listing_transfer AFTER INSERT OR UPDATE ON public.listing_transfers FOR EACH ROW EXECUTE FUNCTION public.apply_listing_transfer();


--
-- Name: listings close_offers_of_deleted_listing; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER close_offers_of_deleted_listing AFTER UPDATE OF status ON public.listings FOR EACH ROW WHEN ((((new.status)::text = 'deleted'::text) AND ((old.status)::text IS DISTINCT FROM 'deleted'::text))) EXECUTE FUNCTION public.close_offers_of_deleted_listing();


--
-- Name: messages conversation_follows_messages; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER conversation_follows_messages AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.conversation_follows_messages();


--
-- Name: ride_requests count_ride_seats; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER count_ride_seats AFTER INSERT OR DELETE OR UPDATE OF status ON public.ride_requests FOR EACH ROW EXECUTE FUNCTION public.count_ride_seats();


--
-- Name: employer_reviews employer_without_reviews_goes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER employer_without_reviews_goes AFTER DELETE ON public.employer_reviews FOR EACH ROW EXECUTE FUNCTION public.employer_without_reviews_goes();


--
-- Name: listings forget_listing_alerts; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER forget_listing_alerts BEFORE DELETE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.forget_listing_alerts();


--
-- Name: write_log forget_old_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER forget_old_writes AFTER INSERT ON public.write_log FOR EACH STATEMENT EXECUTE FUNCTION public.forget_old_writes();


--
-- Name: users forget_writes_of_member; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER forget_writes_of_member AFTER DELETE ON public.users FOR EACH ROW EXECUTE FUNCTION public.forget_writes_of_member();


--
-- Name: applications guard_applications_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_applications_write BEFORE INSERT OR UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.guard_applications_write();


--
-- Name: conversations guard_conversations_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_conversations_write BEFORE INSERT OR UPDATE ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.guard_conversations_write();


--
-- Name: listing_offers guard_listing_offers_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_listing_offers_write BEFORE INSERT OR UPDATE ON public.listing_offers FOR EACH ROW EXECUTE FUNCTION public.guard_listing_offers_write();


--
-- Name: listing_transfers guard_listing_transfers_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_listing_transfers_write BEFORE INSERT OR UPDATE ON public.listing_transfers FOR EACH ROW EXECUTE FUNCTION public.guard_listing_transfers_write();


--
-- Name: listings guard_listings_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_listings_write BEFORE INSERT OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.guard_listings_write();


--
-- Name: member_stays guard_member_stays; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_member_stays BEFORE INSERT OR UPDATE ON public.member_stays FOR EACH ROW EXECUTE FUNCTION public.guard_member_stays();


--
-- Name: messages guard_messages_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_messages_write BEFORE INSERT OR UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION public.guard_messages_write();


--
-- Name: listing_offers guard_offer_acceptance; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_offer_acceptance BEFORE UPDATE OF status ON public.listing_offers FOR EACH ROW WHEN ((((new.status)::text = 'accepted'::text) AND ((old.status)::text IS DISTINCT FROM 'accepted'::text))) EXECUTE FUNCTION public.guard_offer_acceptance();


--
-- Name: reviews guard_reviews_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_reviews_write BEFORE INSERT OR UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.guard_reviews_write();


--
-- Name: ride_requests guard_ride_requests; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_ride_requests BEFORE INSERT ON public.ride_requests FOR EACH ROW EXECUTE FUNCTION public.guard_ride_requests();


--
-- Name: rides guard_rides; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_rides BEFORE INSERT OR UPDATE ON public.rides FOR EACH ROW EXECUTE FUNCTION public.guard_rides();


--
-- Name: travel_plans guard_travel_plan_participants; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_travel_plan_participants BEFORE INSERT OR UPDATE OF participant_ids, visibility ON public.travel_plans FOR EACH ROW EXECUTE FUNCTION public.guard_travel_plan_participants();


--
-- Name: users guard_users_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_users_write BEFORE INSERT OR UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.guard_users_write();


--
-- Name: jobs jobs_derive_fields; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER jobs_derive_fields BEFORE INSERT OR UPDATE OF title, description, location, apply_url, accommodation, country, source, perks ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.derive_job_fields();


--
-- Name: jobs jobs_keep_applications; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER jobs_keep_applications BEFORE DELETE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.jobs_keep_applications();


--
-- Name: jobs jobs_mark_import_removed; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER jobs_mark_import_removed BEFORE DELETE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.mark_import_removed();


--
-- Name: jobs jobs_stay_closed; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER jobs_stay_closed BEFORE UPDATE ON public.jobs FOR EACH ROW WHEN ((old.closed_at IS NOT NULL)) EXECUTE FUNCTION public.jobs_stay_closed();


--
-- Name: contact_submissions limit_contact_submissions; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_contact_submissions AFTER INSERT ON public.contact_submissions FOR EACH ROW EXECUTE FUNCTION public.limit_contact_submissions();


--
-- Name: listing_watches limit_listing_watches; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_listing_watches BEFORE INSERT ON public.listing_watches FOR EACH ROW EXECUTE FUNCTION public.limit_listing_watches();


--
-- Name: applications limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.applications FOR EACH ROW EXECUTE FUNCTION public.limit_writes('30', '80');


--
-- Name: conversations limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.limit_writes('15', '40');


--
-- Name: feedback limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.feedback FOR EACH ROW EXECUTE FUNCTION public.limit_writes('5', '15');


--
-- Name: feedback_comments limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.feedback_comments FOR EACH ROW EXECUTE FUNCTION public.limit_writes('20', '60');


--
-- Name: groups limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.groups FOR EACH ROW EXECUTE FUNCTION public.limit_writes('5', '10');


--
-- Name: jobs limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.limit_writes('10', '20');


--
-- Name: listing_offers limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.listing_offers FOR EACH ROW EXECUTE FUNCTION public.limit_writes('20', '50');


--
-- Name: listings limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.listings FOR EACH ROW EXECUTE FUNCTION public.limit_writes('20', '40');


--
-- Name: messages limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.limit_writes('200', '800');


--
-- Name: travel_logs limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.travel_logs FOR EACH ROW EXECUTE FUNCTION public.limit_writes('10', '20');


--
-- Name: travel_plans limit_writes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER limit_writes AFTER INSERT ON public.travel_plans FOR EACH ROW EXECUTE FUNCTION public.limit_writes('15', '30');


--
-- Name: listing_offers listing_offers_updated_at_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER listing_offers_updated_at_trigger BEFORE UPDATE ON public.listing_offers FOR EACH ROW EXECUTE FUNCTION public.update_listing_offers_updated_at();


--
-- Name: listings listings_keep_history; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER listings_keep_history BEFORE DELETE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.listings_keep_history();


--
-- Name: applications notify_application; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_application AFTER INSERT OR UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.notify_application();


--
-- Name: messages notify_message; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_message AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.notify_message();


--
-- Name: listing_offers notify_offer_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_offer_change AFTER INSERT OR UPDATE ON public.listing_offers FOR EACH ROW EXECUTE FUNCTION public.notify_offer_change();


--
-- Name: travel_plans notify_plan_shared; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_plan_shared AFTER INSERT OR UPDATE OF participant_ids ON public.travel_plans FOR EACH ROW EXECUTE FUNCTION public.notify_plan_shared();


--
-- Name: rides notify_ride_cancelled; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_ride_cancelled AFTER UPDATE OF cancelled_at ON public.rides FOR EACH ROW WHEN (((old.cancelled_at IS NULL) AND (new.cancelled_at IS NOT NULL))) EXECUTE FUNCTION public.notify_ride_cancelled();


--
-- Name: rides notify_ride_deleted; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_ride_deleted BEFORE DELETE ON public.rides FOR EACH ROW EXECUTE FUNCTION public.notify_ride_cancelled();


--
-- Name: ride_requests notify_ride_request; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_ride_request AFTER INSERT ON public.ride_requests FOR EACH ROW EXECUTE FUNCTION public.notify_ride_request();


--
-- Name: listing_transfers notify_transfer_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notify_transfer_change AFTER UPDATE ON public.listing_transfers FOR EACH ROW EXECUTE FUNCTION public.notify_transfer_change();


--
-- Name: applications refuse_blocked_contact; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER refuse_blocked_contact BEFORE INSERT OR UPDATE OF cover_letter, resume_url ON public.applications FOR EACH ROW EXECUTE FUNCTION public.refuse_blocked_contact();


--
-- Name: conversations refuse_blocked_contact; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER refuse_blocked_contact BEFORE INSERT ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.refuse_blocked_contact();


--
-- Name: listing_offers refuse_blocked_contact; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER refuse_blocked_contact BEFORE INSERT OR UPDATE OF offered_price, currency, message, counter_price, counter_message ON public.listing_offers FOR EACH ROW EXECUTE FUNCTION public.refuse_blocked_contact();


--
-- Name: messages refuse_blocked_contact; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER refuse_blocked_contact BEFORE INSERT OR UPDATE OF text, attachments ON public.messages FOR EACH ROW EXECUTE FUNCTION public.refuse_blocked_contact();


--
-- Name: listing_watches remember_current_listings; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER remember_current_listings AFTER INSERT ON public.listing_watches FOR EACH ROW EXECUTE FUNCTION public.remember_current_listings();


--
-- Name: listing_locations report_to_watches; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER report_to_watches AFTER INSERT OR UPDATE OF city, country ON public.listing_locations FOR EACH ROW EXECUTE FUNCTION public.report_listing_to_watches();


--
-- Name: listing_sales report_to_watches; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER report_to_watches AFTER INSERT OR UPDATE OF price, currency, status ON public.listing_sales FOR EACH ROW EXECUTE FUNCTION public.report_listing_to_watches();


--
-- Name: listings report_to_watches; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER report_to_watches AFTER INSERT OR UPDATE OF status, title, description, category ON public.listings FOR EACH ROW EXECUTE FUNCTION public.report_listing_to_watches();


--
-- Name: reviews reviews_need_context; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER reviews_need_context BEFORE INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.reviews_need_context();


--
-- Name: applications server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: feedback server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.feedback FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: feedback_comments server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.feedback_comments FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: jobs server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: listing_sales server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.listing_sales FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: listing_watches server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.listing_watches FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: listings server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: member_stays server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.member_stays FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: messages server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: reviews server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: ride_requests server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.ride_requests FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: rides server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.rides FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: travel_logs server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.travel_logs FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: travel_plans server_sets_created_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER server_sets_created_at BEFORE INSERT OR UPDATE ON public.travel_plans FOR EACH ROW EXECUTE FUNCTION public.server_sets_created_at();


--
-- Name: applications set_applications_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: conversations set_conversations_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_conversations_updated_at BEFORE UPDATE ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: feedback set_feedback_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_feedback_updated_at BEFORE UPDATE ON public.feedback FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: groups set_groups_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_groups_updated_at BEFORE UPDATE ON public.groups FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: jobs set_jobs_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: reviews set_reviews_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: travel_logs set_travel_logs_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_travel_logs_updated_at BEFORE UPDATE ON public.travel_logs FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: travel_plans set_travel_plans_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_travel_plans_updated_at BEFORE UPDATE ON public.travel_plans FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: users set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


--
-- Name: employer_reviews tell_admins_about_edited_review; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tell_admins_about_edited_review AFTER UPDATE OF text ON public.employer_reviews FOR EACH ROW WHEN ((new.status = 'pending'::text)) EXECUTE FUNCTION public.tell_admins_about_review();


--
-- Name: employer_reviews tell_admins_about_new_review; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tell_admins_about_new_review AFTER INSERT ON public.employer_reviews FOR EACH ROW EXECUTE FUNCTION public.tell_admins_about_review();


--
-- Name: imported_jobs trigger_imported_jobs_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_imported_jobs_updated_at BEFORE UPDATE ON public.imported_jobs FOR EACH ROW EXECUTE FUNCTION public.update_imported_jobs_updated_at();


--
-- Name: contact_submissions trigger_update_contact_submissions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_update_contact_submissions_updated_at BEFORE UPDATE ON public.contact_submissions FOR EACH ROW EXECUTE FUNCTION public.update_contact_submissions_updated_at();


--
-- Name: feedback_comments trigger_update_feedback_comments_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_update_feedback_comments_updated_at BEFORE UPDATE ON public.feedback_comments FOR EACH ROW EXECUTE FUNCTION public.update_feedback_comments_updated_at();


--
-- Name: user_settings trigger_update_user_settings_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_update_user_settings_updated_at BEFORE UPDATE ON public.user_settings FOR EACH ROW EXECUTE FUNCTION public.update_user_settings_updated_at();


--
-- Name: conversations trigger_validate_conversation_topic_ref; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_validate_conversation_topic_ref BEFORE INSERT OR UPDATE OF topic_ref_type, topic_ref_id ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.validate_conversation_topic_ref();


--
-- Name: cookie_policies update_cookie_policies_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_cookie_policies_updated_at BEFORE UPDATE ON public.cookie_policies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: data_requests update_data_requests_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_data_requests_updated_at BEFORE UPDATE ON public.data_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: gdpr_config update_gdpr_config_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_gdpr_config_updated_at BEFORE UPDATE ON public.gdpr_config FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: gdpr_consents update_gdpr_consents_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_gdpr_consents_updated_at BEFORE UPDATE ON public.gdpr_consents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: listing_offers update_listing_offers_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_listing_offers_updated_at BEFORE UPDATE ON public.listing_offers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: listing_sales update_listing_sales_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_listing_sales_updated_at BEFORE UPDATE ON public.listing_sales FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: listing_transfers update_listing_transfers_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_listing_transfers_updated_at BEFORE UPDATE ON public.listing_transfers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: listing_vehicle_details update_listing_vehicle_details_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_listing_vehicle_details_updated_at BEFORE UPDATE ON public.listing_vehicle_details FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: listings update_listings_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_listings_updated_at BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: privacy_policy_versions update_privacy_policy_versions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_privacy_policy_versions_updated_at BEFORE UPDATE ON public.privacy_policy_versions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: privacy_settings update_privacy_settings_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_privacy_settings_updated_at BEFORE UPDATE ON public.privacy_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: users users_follow_account; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER users_follow_account BEFORE INSERT OR UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.users_follow_account();


--
-- Name: users users_name_is_no_address; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER users_name_is_no_address BEFORE INSERT OR UPDATE OF name, display_name ON public.users FOR EACH ROW WHEN (((new.name ~~ '%_@_%.%'::text) OR (new.display_name ~~ '%_@_%.%'::text))) EXECUTE FUNCTION public.users_name_is_no_address();


--
-- Name: applications applications_applicant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_applicant_id_fkey FOREIGN KEY (applicant_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: applications applications_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT applications_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: contact_submissions contact_submissions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contact_submissions
    ADD CONSTRAINT contact_submissions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: data_requests data_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.data_requests
    ADD CONSTRAINT data_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: employer_review_log employer_review_log_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employer_review_log
    ADD CONSTRAINT employer_review_log_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: employer_reviews employer_reviews_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employer_reviews
    ADD CONSTRAINT employer_reviews_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: employer_reviews employer_reviews_employer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employer_reviews
    ADD CONSTRAINT employer_reviews_employer_id_fkey FOREIGN KEY (employer_id) REFERENCES public.employers(id) ON DELETE CASCADE;


--
-- Name: employers employers_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employers
    ADD CONSTRAINT employers_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: feedback_comments feedback_comments_feedback_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_comments
    ADD CONSTRAINT feedback_comments_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES public.feedback(id) ON DELETE CASCADE;


--
-- Name: feedback_comments feedback_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_comments
    ADD CONSTRAINT feedback_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: feedback feedback_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: feedback_votes feedback_votes_feedback_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_votes
    ADD CONSTRAINT feedback_votes_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES public.feedback(id) ON DELETE CASCADE;


--
-- Name: feedback_votes feedback_votes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_votes
    ADD CONSTRAINT feedback_votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: gdpr_consents gdpr_consents_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gdpr_consents
    ADD CONSTRAINT gdpr_consents_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: group_members group_members_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: group_members group_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: groups groups_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: imported_jobs imported_jobs_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imported_jobs
    ADD CONSTRAINT imported_jobs_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE SET NULL;


--
-- Name: jobs jobs_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_alert_log listing_alert_log_seller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_alert_log
    ADD CONSTRAINT listing_alert_log_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_alert_log listing_alert_log_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_alert_log
    ADD CONSTRAINT listing_alert_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_locations listing_locations_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_locations
    ADD CONSTRAINT listing_locations_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: listing_offers listing_offers_buyer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_offers
    ADD CONSTRAINT listing_offers_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_offers listing_offers_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_offers
    ADD CONSTRAINT listing_offers_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: listing_offers listing_offers_seller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_offers
    ADD CONSTRAINT listing_offers_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_sales listing_sales_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_sales
    ADD CONSTRAINT listing_sales_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: listing_transfer_notifications listing_transfer_notifications_transfer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfer_notifications
    ADD CONSTRAINT listing_transfer_notifications_transfer_id_fkey FOREIGN KEY (transfer_id) REFERENCES public.listing_transfers(id) ON DELETE CASCADE;


--
-- Name: listing_transfer_notifications listing_transfer_notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfer_notifications
    ADD CONSTRAINT listing_transfer_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_transfers listing_transfers_buyer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfers
    ADD CONSTRAINT listing_transfers_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_transfers listing_transfers_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfers
    ADD CONSTRAINT listing_transfers_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: listing_transfers listing_transfers_offer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfers
    ADD CONSTRAINT listing_transfers_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.listing_offers(id) ON DELETE SET NULL;


--
-- Name: listing_transfers listing_transfers_seller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_transfers
    ADD CONSTRAINT listing_transfers_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listing_vehicle_details listing_vehicle_details_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_vehicle_details
    ADD CONSTRAINT listing_vehicle_details_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: listing_watch_hits listing_watch_hits_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_watch_hits
    ADD CONSTRAINT listing_watch_hits_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: listing_watch_hits listing_watch_hits_watch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_watch_hits
    ADD CONSTRAINT listing_watch_hits_watch_id_fkey FOREIGN KEY (watch_id) REFERENCES public.listing_watches(id) ON DELETE CASCADE;


--
-- Name: listing_watches listing_watches_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_watches
    ADD CONSTRAINT listing_watches_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: listings listings_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: member_blocks member_blocks_blocked_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_blocks
    ADD CONSTRAINT member_blocks_blocked_id_fkey FOREIGN KEY (blocked_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: member_blocks member_blocks_blocker_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_blocks
    ADD CONSTRAINT member_blocks_blocker_id_fkey FOREIGN KEY (blocker_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: member_contact member_contact_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_contact
    ADD CONSTRAINT member_contact_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: member_notifications member_notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_notifications
    ADD CONSTRAINT member_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: member_stay_log member_stay_log_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_stay_log
    ADD CONSTRAINT member_stay_log_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: member_stays member_stays_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_stays
    ADD CONSTRAINT member_stays_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: messages messages_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: messages messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: newsletter_subscribers newsletter_subscribers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: privacy_settings privacy_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.privacy_settings
    ADD CONSTRAINT privacy_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: push_subscriptions push_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: referrals referrals_referred_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_referred_user_id_fkey FOREIGN KEY (referred_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: referrals referrals_referrer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_referrer_id_fkey FOREIGN KEY (referrer_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_reviewed_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_reviewed_id_fkey FOREIGN KEY (reviewed_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: ride_requests ride_requests_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ride_requests
    ADD CONSTRAINT ride_requests_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: ride_requests ride_requests_ride_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ride_requests
    ADD CONSTRAINT ride_requests_ride_id_fkey FOREIGN KEY (ride_id) REFERENCES public.rides(id) ON DELETE CASCADE;


--
-- Name: rides rides_driver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rides
    ADD CONSTRAINT rides_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: travel_log_reactions travel_log_reactions_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_log_reactions
    ADD CONSTRAINT travel_log_reactions_log_id_fkey FOREIGN KEY (log_id) REFERENCES public.travel_logs(id) ON DELETE CASCADE;


--
-- Name: travel_log_reactions travel_log_reactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_log_reactions
    ADD CONSTRAINT travel_log_reactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: travel_logs travel_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_logs
    ADD CONSTRAINT travel_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: travel_plans travel_plans_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.travel_plans
    ADD CONSTRAINT travel_plans_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_favorites user_favorites_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_favorites
    ADD CONSTRAINT user_favorites_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: user_settings user_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_settings
    ADD CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: imported_jobs Admins can delete imported jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete imported jobs" ON public.imported_jobs FOR DELETE TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.users
  WHERE ((users.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (users.role = 'ADMIN'::text)))));


--
-- Name: imported_jobs Admins can insert imported jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert imported jobs" ON public.imported_jobs FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM public.users
  WHERE ((users.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (users.role = 'ADMIN'::text)))));


--
-- Name: applications Admins can manage all applications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage all applications" ON public.applications TO authenticated USING (public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: travel_logs Admins can manage all travel logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage all travel logs" ON public.travel_logs TO authenticated USING (public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: reviews Admins can manage reviews; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage reviews" ON public.reviews TO authenticated USING (public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: imported_jobs Admins can read imported jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can read imported jobs" ON public.imported_jobs FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.users
  WHERE ((users.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (users.role = 'ADMIN'::text)))));


--
-- Name: users Admins can update all profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update all profiles" ON public.users FOR UPDATE TO authenticated USING (public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: feedback Admins can update feedback; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update feedback" ON public.feedback FOR UPDATE TO authenticated USING (public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: imported_jobs Admins can update imported jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update imported jobs" ON public.imported_jobs FOR UPDATE TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.users
  WHERE ((users.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (users.role = 'ADMIN'::text))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM public.users
  WHERE ((users.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (users.role = 'ADMIN'::text)))));


--
-- Name: feedback Admins can view all feedback; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all feedback" ON public.feedback FOR SELECT TO authenticated USING (public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: users Admins can view all profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all profiles" ON public.users FOR SELECT TO authenticated USING (public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: contact_submissions Anyone can create contact submissions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can create contact submissions" ON public.contact_submissions FOR INSERT WITH CHECK (true);


--
-- Name: feedback_votes Anyone can read feedback votes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can read feedback votes" ON public.feedback_votes FOR SELECT USING (true);


--
-- Name: gdpr_config Anyone can view GDPR config; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view GDPR config" ON public.gdpr_config FOR SELECT USING (true);


--
-- Name: listing_sales Anyone can view active sales; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view active sales" ON public.listing_sales FOR SELECT USING (((status)::text = 'active'::text));


--
-- Name: cookie_policies Anyone can view cookie policies; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view cookie policies" ON public.cookie_policies FOR SELECT USING (true);


--
-- Name: listing_locations Anyone can view locations of active listings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view locations of active listings" ON public.listing_locations FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.listings
  WHERE ((listings.id = listing_locations.listing_id) AND ((listings.status)::text = ANY ((ARRAY['owned'::character varying, 'for_sale'::character varying])::text[]))))));


--
-- Name: privacy_policy_versions Anyone can view privacy policy versions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view privacy policy versions" ON public.privacy_policy_versions FOR SELECT USING (true);


--
-- Name: groups Anyone can view public groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view public groups" ON public.groups FOR SELECT USING ((is_public = true));


--
-- Name: travel_logs Anyone can view public travel logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view public travel logs" ON public.travel_logs FOR SELECT USING ((visibility = 'PUBLIC'::text));


--
-- Name: reviews Anyone can view reviews; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view reviews" ON public.reviews FOR SELECT USING (true);


--
-- Name: listing_vehicle_details Anyone can view vehicle details of visible listings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view vehicle details of visible listings" ON public.listing_vehicle_details FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.listings
  WHERE ((listings.id = listing_vehicle_details.listing_id) AND ((listings.status)::text = ANY ((ARRAY['owned'::character varying, 'for_sale'::character varying])::text[]))))));


--
-- Name: applications Applicants can delete own applications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Applicants can delete own applications" ON public.applications FOR DELETE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = applicant_id));


--
-- Name: applications Applicants can update their own applications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Applicants can update their own applications" ON public.applications FOR UPDATE TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = applicant_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = applicant_id));


--
-- Name: applications Applicants can view their own applications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Applicants can view their own applications" ON public.applications FOR SELECT TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = applicant_id));


--
-- Name: applications Authenticated users can apply for jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can apply for jobs" ON public.applications FOR INSERT TO authenticated WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = applicant_id));


--
-- Name: feedback_comments Authenticated users can create feedback comments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can create feedback comments" ON public.feedback_comments FOR INSERT TO authenticated WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: feedback_votes Authenticated users can vote on feedback; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can vote on feedback" ON public.feedback_votes FOR INSERT TO authenticated WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: messages Conversation participants can update messages; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Conversation participants can update messages" ON public.messages FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM public.conversations
  WHERE ((conversations.id = messages.conversation_id) AND (conversations.participant_ids @> ARRAY[(( SELECT ( SELECT auth.uid() AS uid) AS uid))::text]))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM public.conversations
  WHERE ((conversations.id = messages.conversation_id) AND (conversations.participant_ids @> ARRAY[(( SELECT ( SELECT auth.uid() AS uid) AS uid))::text])))));


--
-- Name: applications Job owners can update application status; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Job owners can update application status" ON public.applications FOR UPDATE TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.jobs
  WHERE ((jobs.id = applications.job_id) AND (jobs.author_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM public.jobs
  WHERE ((jobs.id = applications.job_id) AND (jobs.author_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))))));


--
-- Name: applications Job owners can view applications for their jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Job owners can view applications for their jobs" ON public.applications FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.jobs
  WHERE ((jobs.id = applications.job_id) AND (jobs.author_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))))));


--
-- Name: group_members Members can leave groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members can leave groups" ON public.group_members FOR DELETE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: group_members Members can view group membership; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members can view group membership" ON public.group_members FOR SELECT TO authenticated, anon USING ((private.is_group_public(group_id) OR (user_id = ( SELECT auth.uid() AS uid))));


--
-- Name: groups Members can view their groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members can view their groups" ON public.groups FOR SELECT TO authenticated USING (private.is_group_member(id));


--
-- Name: group_members Owners and admins can manage members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners and admins can manage members" ON public.group_members TO authenticated USING (private.can_manage_group_members(group_id)) WITH CHECK (private.can_manage_group_members(group_id));


--
-- Name: groups Owners and admins can update groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners and admins can update groups" ON public.groups FOR UPDATE TO authenticated USING (private.can_manage_group_members(id)) WITH CHECK (private.can_manage_group_members(id));


--
-- Name: groups Owners can delete groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners can delete groups" ON public.groups FOR DELETE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: listing_locations Owners can manage locations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners can manage locations" ON public.listing_locations USING ((EXISTS ( SELECT 1
   FROM public.listings
  WHERE ((listings.id = listing_locations.listing_id) AND (listings.owner_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))))));


--
-- Name: listing_sales Owners can manage their sales; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners can manage their sales" ON public.listing_sales USING ((EXISTS ( SELECT 1
   FROM public.listings
  WHERE ((listings.id = listing_sales.listing_id) AND (listings.owner_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))))));


--
-- Name: listing_vehicle_details Owners can manage vehicle details; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Owners can manage vehicle details" ON public.listing_vehicle_details USING ((EXISTS ( SELECT 1
   FROM public.listings
  WHERE ((listings.id = listing_vehicle_details.listing_id) AND (listings.owner_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))))));


--
-- Name: reviews Reviewers can update their own reviews; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Reviewers can update their own reviews" ON public.reviews FOR UPDATE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = reviewer_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = reviewer_id));


--
-- Name: users Service role can do anything; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Service role can do anything" ON public.users TO service_role USING (true) WITH CHECK (true);


--
-- Name: conversations Users can create conversations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create conversations" ON public.conversations FOR INSERT WITH CHECK (((( SELECT ( SELECT auth.uid() AS uid) AS uid) IS NOT NULL) AND ((( SELECT ( SELECT auth.uid() AS uid) AS uid))::text = ANY (participant_ids))));


--
-- Name: feedback Users can create feedback; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create feedback" ON public.feedback FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: groups Users can create groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create groups" ON public.groups FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: messages Users can create messages in their conversations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create messages in their conversations" ON public.messages FOR INSERT TO authenticated WITH CHECK (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = sender_id) AND (EXISTS ( SELECT 1
   FROM public.conversations
  WHERE ((conversations.id = messages.conversation_id) AND ((( SELECT ( SELECT auth.uid() AS uid) AS uid))::text = ANY (conversations.participant_ids)))))));


--
-- Name: reviews Users can create reviews; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create reviews" ON public.reviews FOR INSERT WITH CHECK (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = reviewer_id) AND (reviewer_id <> reviewed_id)));


--
-- Name: travel_plans Users can create their own travel plans; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create their own travel plans" ON public.travel_plans FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: travel_logs Users can create travel logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create travel logs" ON public.travel_logs FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: feedback_comments Users can delete their own feedback comments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own feedback comments" ON public.feedback_comments FOR DELETE TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: listings Users can delete their own listings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own listings" ON public.listings FOR DELETE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: messages Users can delete their own messages; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own messages" ON public.messages FOR DELETE USING (((sender_id)::text = (( SELECT ( SELECT auth.uid() AS uid) AS uid))::text));


--
-- Name: travel_logs Users can delete their own travel logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own travel logs" ON public.travel_logs FOR DELETE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: travel_plans Users can delete their own travel plans; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own travel plans" ON public.travel_plans FOR DELETE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: feedback_votes Users can delete their own votes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own votes" ON public.feedback_votes FOR DELETE TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: gdpr_consents Users can insert their own consents; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own consents" ON public.gdpr_consents FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: data_requests Users can insert their own data requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own data requests" ON public.data_requests FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: listings Users can insert their own listings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own listings" ON public.listings FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: privacy_settings Users can insert their own privacy settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own privacy settings" ON public.privacy_settings FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: users Users can insert their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own profile" ON public.users FOR INSERT WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = id));


--
-- Name: group_members Users can join public groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can join public groups" ON public.group_members FOR INSERT TO authenticated WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND private.is_group_public(group_id)));


--
-- Name: user_settings Users can manage their own settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can manage their own settings" ON public.user_settings USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: conversations Users can update their conversations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their conversations" ON public.conversations FOR UPDATE TO authenticated USING (((( SELECT ( SELECT auth.uid() AS uid) AS uid))::text = ANY (participant_ids))) WITH CHECK (((( SELECT ( SELECT auth.uid() AS uid) AS uid))::text = ANY (participant_ids)));


--
-- Name: gdpr_consents Users can update their own consents; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own consents" ON public.gdpr_consents FOR UPDATE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: feedback_comments Users can update their own feedback comments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own feedback comments" ON public.feedback_comments FOR UPDATE TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: listings Users can update their own listings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own listings" ON public.listings FOR UPDATE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: privacy_settings Users can update their own privacy settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own privacy settings" ON public.privacy_settings FOR UPDATE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: users Users can update their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own profile" ON public.users FOR UPDATE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = id));


--
-- Name: travel_logs Users can update their own travel logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own travel logs" ON public.travel_logs FOR UPDATE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: travel_plans Users can update their own travel plans; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own travel plans" ON public.travel_plans FOR UPDATE USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: feedback_votes Users can update their own votes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own votes" ON public.feedback_votes FOR UPDATE TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: messages Users can view messages in their conversations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view messages in their conversations" ON public.messages FOR SELECT USING ((EXISTS ( SELECT 1
   FROM public.conversations
  WHERE ((conversations.id = messages.conversation_id) AND (conversations.participant_ids @> ARRAY[(( SELECT ( SELECT auth.uid() AS uid) AS uid))::text])))));


--
-- Name: users Users can view public profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view public profiles" ON public.users FOR SELECT USING (((is_visible_in_community = true) AND (deleted_at IS NULL) AND (( SELECT ( SELECT auth.uid() AS uid) AS uid) <> id)));


--
-- Name: travel_plans Users can view public travel plans; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view public travel plans" ON public.travel_plans FOR SELECT USING ((visibility = 'PUBLIC'::text));


--
-- Name: conversations Users can view their conversations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their conversations" ON public.conversations FOR SELECT USING (((( SELECT ( SELECT auth.uid() AS uid) AS uid))::text = ANY (participant_ids)));


--
-- Name: gdpr_consents Users can view their own consents; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own consents" ON public.gdpr_consents FOR SELECT USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: data_requests Users can view their own data requests; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own data requests" ON public.data_requests FOR SELECT USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: feedback Users can view their own feedback; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own feedback" ON public.feedback FOR SELECT USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: privacy_settings Users can view their own privacy settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own privacy settings" ON public.privacy_settings FOR SELECT USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: users Users can view their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own profile" ON public.users FOR SELECT USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = id));


--
-- Name: contact_submissions Users can view their own submissions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own submissions" ON public.contact_submissions FOR SELECT USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: travel_logs Users can view their own travel logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own travel logs" ON public.travel_logs FOR SELECT USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: travel_plans Users can view their own travel plans; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own travel plans" ON public.travel_plans FOR SELECT USING (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id) OR ((( SELECT ( SELECT auth.uid() AS uid) AS uid))::text = ANY (participant_ids))));


--
-- Name: applications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

--
-- Name: contact_submissions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

--
-- Name: conversations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

--
-- Name: cookie_policies; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.cookie_policies ENABLE ROW LEVEL SECURITY;

--
-- Name: data_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.data_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: employer_review_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.employer_review_log ENABLE ROW LEVEL SECURITY;

--
-- Name: employer_reviews; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.employer_reviews ENABLE ROW LEVEL SECURITY;

--
-- Name: employer_reviews employer_reviews_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY employer_reviews_delete ON public.employer_reviews FOR DELETE TO authenticated USING ((author_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: employer_reviews employer_reviews_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY employer_reviews_read ON public.employer_reviews FOR SELECT TO authenticated USING (((author_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) OR public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid))));


--
-- Name: employers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.employers ENABLE ROW LEVEL SECURITY;

--
-- Name: employers employers_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY employers_read ON public.employers FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.employer_reviews r
  WHERE ((r.employer_id = employers.id) AND ((r.author_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) OR public.is_admin(( SELECT ( SELECT auth.uid() AS uid) AS uid)))))));


--
-- Name: feedback; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

--
-- Name: feedback_comments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.feedback_comments ENABLE ROW LEVEL SECURITY;

--
-- Name: feedback_comments feedback_comments_follow_feedback; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY feedback_comments_follow_feedback ON public.feedback_comments FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.feedback f
  WHERE (f.id = feedback_comments.feedback_id))));


--
-- Name: feedback feedback_select_members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY feedback_select_members ON public.feedback FOR SELECT TO authenticated USING (((created_at >= '2026-12-23 10:55:00+00'::timestamp with time zone) AND (lower(COALESCE(category, ''::text)) <> 'security'::text)));


--
-- Name: feedback_votes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.feedback_votes ENABLE ROW LEVEL SECURITY;

--
-- Name: gdpr_config; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.gdpr_config ENABLE ROW LEVEL SECURITY;

--
-- Name: gdpr_consents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.gdpr_consents ENABLE ROW LEVEL SECURITY;

--
-- Name: geocode_cache; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.geocode_cache ENABLE ROW LEVEL SECURITY;

--
-- Name: group_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

--
-- Name: groups; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

--
-- Name: imported_jobs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.imported_jobs ENABLE ROW LEVEL SECURITY;

--
-- Name: jobs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

--
-- Name: jobs jobs_delete_author_or_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY jobs_delete_author_or_admin ON public.jobs FOR DELETE TO authenticated USING (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = author_id) OR (EXISTS ( SELECT 1
   FROM public.users u
  WHERE ((u.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (u.role = 'ADMIN'::text))))));


--
-- Name: jobs jobs_insert_author; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY jobs_insert_author ON public.jobs FOR INSERT TO authenticated WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = author_id));


--
-- Name: jobs jobs_public_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY jobs_public_read ON public.jobs FOR SELECT USING (true);


--
-- Name: jobs jobs_update_author_or_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY jobs_update_author_or_admin ON public.jobs FOR UPDATE TO authenticated USING (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = author_id) OR (EXISTS ( SELECT 1
   FROM public.users u
  WHERE ((u.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (u.role = 'ADMIN'::text)))))) WITH CHECK (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = author_id) OR (EXISTS ( SELECT 1
   FROM public.users u
  WHERE ((u.id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (u.role = 'ADMIN'::text))))));


--
-- Name: listing_alert_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_alert_log ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_locations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_locations ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_offers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_offers ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_offers listing_offers_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listing_offers_delete ON public.listing_offers FOR DELETE TO authenticated USING (((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = buyer_id) AND ((status)::text = 'pending'::text)));


--
-- Name: listing_offers listing_offers_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listing_offers_insert ON public.listing_offers FOR INSERT TO authenticated WITH CHECK ((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = buyer_id));


--
-- Name: listing_offers listing_offers_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listing_offers_select ON public.listing_offers FOR SELECT TO authenticated USING (((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = buyer_id) OR (( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = seller_id)));


--
-- Name: listing_offers listing_offers_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listing_offers_update ON public.listing_offers FOR UPDATE TO authenticated USING (((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = buyer_id) OR (( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = seller_id))) WITH CHECK (((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = buyer_id) OR (( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = seller_id)));


--
-- Name: listing_sales; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_sales ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_transfer_notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_transfer_notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_transfers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_transfers ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_vehicle_details; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_vehicle_details ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_watch_hits; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_watch_hits ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_watches; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listing_watches ENABLE ROW LEVEL SECURITY;

--
-- Name: listing_watches listing_watches_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listing_watches_delete ON public.listing_watches FOR DELETE TO authenticated USING ((owner_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: listing_watches listing_watches_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listing_watches_insert ON public.listing_watches FOR INSERT TO authenticated WITH CHECK ((owner_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: listing_watches listing_watches_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listing_watches_select ON public.listing_watches FOR SELECT TO authenticated USING ((owner_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: listings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

--
-- Name: listings listings_select_for_sale; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listings_select_for_sale ON public.listings FOR SELECT USING (((status)::text = 'for_sale'::text));


--
-- Name: listings listings_select_owner; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listings_select_owner ON public.listings FOR SELECT TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = owner_id));


--
-- Name: listings listings_select_transfer_buyer; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY listings_select_transfer_buyer ON public.listings FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.listing_transfers t
  WHERE ((t.listing_id = listings.id) AND (t.buyer_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND ((t.status)::text = 'pending'::text)))));


--
-- Name: member_blocks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.member_blocks ENABLE ROW LEVEL SECURITY;

--
-- Name: member_blocks member_blocks_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_blocks_own ON public.member_blocks TO authenticated USING ((blocker_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))) WITH CHECK ((blocker_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: member_contact; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.member_contact ENABLE ROW LEVEL SECURITY;

--
-- Name: member_contact member_contact_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_contact_own ON public.member_contact TO authenticated USING ((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = user_id));


--
-- Name: member_notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.member_notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: member_notifications member_notifications_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_notifications_select ON public.member_notifications FOR SELECT TO authenticated USING ((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = user_id));


--
-- Name: member_notifications member_notifications_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_notifications_update ON public.member_notifications FOR UPDATE TO authenticated USING ((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT ( SELECT auth.uid() AS uid) AS uid) AS uid) = user_id));


--
-- Name: member_stay_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.member_stay_log ENABLE ROW LEVEL SECURITY;

--
-- Name: member_stays; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.member_stays ENABLE ROW LEVEL SECURITY;

--
-- Name: member_stays member_stays_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_stays_delete ON public.member_stays FOR DELETE TO authenticated USING ((member_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: member_stays member_stays_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_stays_insert ON public.member_stays FOR INSERT TO authenticated WITH CHECK ((member_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: member_stays member_stays_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_stays_select ON public.member_stays FOR SELECT TO authenticated USING ((member_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: member_stays member_stays_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY member_stays_update ON public.member_stays FOR UPDATE TO authenticated USING ((member_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))) WITH CHECK ((member_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

--
-- Name: newsletter_subscribers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

--
-- Name: privacy_policy_versions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.privacy_policy_versions ENABLE ROW LEVEL SECURITY;

--
-- Name: privacy_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.privacy_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: push_subscriptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

--
-- Name: travel_log_reactions reactions_readable_by_all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY reactions_readable_by_all ON public.travel_log_reactions FOR SELECT USING (true);


--
-- Name: referrals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

--
-- Name: referrals referrals_insert_self; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY referrals_insert_self ON public.referrals FOR INSERT TO authenticated WITH CHECK (((referred_user_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) AND (referrer_id <> ( SELECT ( SELECT auth.uid() AS uid) AS uid))));


--
-- Name: referrals referrals_select_participant; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY referrals_select_participant ON public.referrals FOR SELECT TO authenticated USING (((referrer_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) OR (referred_user_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))));


--
-- Name: reviews; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

--
-- Name: ride_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ride_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: ride_requests ride_requests_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ride_requests_insert ON public.ride_requests FOR INSERT TO authenticated WITH CHECK ((member_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: ride_requests ride_requests_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ride_requests_select ON public.ride_requests FOR SELECT TO authenticated USING (((member_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) OR public.drives_ride(ride_id)));


--
-- Name: rides; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;

--
-- Name: rides rides_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rides_insert ON public.rides FOR INSERT TO authenticated WITH CHECK ((driver_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: rides rides_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rides_select ON public.rides FOR SELECT TO authenticated USING (((driver_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)) OR public.ride_visible(id, driver_id, departure_date)));


--
-- Name: rides rides_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rides_update ON public.rides FOR UPDATE TO authenticated USING ((driver_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid))) WITH CHECK ((driver_id = ( SELECT ( SELECT auth.uid() AS uid) AS uid)));


--
-- Name: listing_transfer_notifications transfer_notifications_select_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY transfer_notifications_select_own ON public.listing_transfer_notifications FOR SELECT TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: listing_transfer_notifications transfer_notifications_update_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY transfer_notifications_update_own ON public.listing_transfer_notifications FOR UPDATE TO authenticated USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: listing_transfers transfers_select_participant; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY transfers_select_participant ON public.listing_transfers FOR SELECT TO authenticated USING (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = buyer_id) OR (( SELECT ( SELECT auth.uid() AS uid) AS uid) = seller_id)));


--
-- Name: listing_transfers transfers_update_participant; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY transfers_update_participant ON public.listing_transfers FOR UPDATE TO authenticated USING (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = buyer_id) OR (( SELECT ( SELECT auth.uid() AS uid) AS uid) = seller_id))) WITH CHECK (((( SELECT ( SELECT auth.uid() AS uid) AS uid) = buyer_id) OR (( SELECT ( SELECT auth.uid() AS uid) AS uid) = seller_id)));


--
-- Name: travel_log_reactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.travel_log_reactions ENABLE ROW LEVEL SECURITY;

--
-- Name: travel_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.travel_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: travel_plans; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.travel_plans ENABLE ROW LEVEL SECURITY;

--
-- Name: user_favorites; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;

--
-- Name: user_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: users; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

--
-- Name: user_favorites users_own_favorites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_own_favorites ON public.user_favorites USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: travel_log_reactions users_own_reactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_own_reactions ON public.travel_log_reactions USING ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id)) WITH CHECK ((( SELECT ( SELECT auth.uid() AS uid) AS uid) = user_id));


--
-- Name: write_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.write_log ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA private; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA private TO anon;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT USAGE ON SCHEMA private TO service_role;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: FUNCTION can_manage_group_members(p_group_id uuid); Type: ACL; Schema: private; Owner: -
--

REVOKE ALL ON FUNCTION private.can_manage_group_members(p_group_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION private.can_manage_group_members(p_group_id uuid) TO service_role;
GRANT ALL ON FUNCTION private.can_manage_group_members(p_group_id uuid) TO authenticated;


--
-- Name: FUNCTION is_group_admin(p_group_id uuid); Type: ACL; Schema: private; Owner: -
--

REVOKE ALL ON FUNCTION private.is_group_admin(p_group_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION private.is_group_admin(p_group_id uuid) TO service_role;
GRANT ALL ON FUNCTION private.is_group_admin(p_group_id uuid) TO authenticated;


--
-- Name: FUNCTION is_group_member(p_group_id uuid); Type: ACL; Schema: private; Owner: -
--

REVOKE ALL ON FUNCTION private.is_group_member(p_group_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION private.is_group_member(p_group_id uuid) TO service_role;
GRANT ALL ON FUNCTION private.is_group_member(p_group_id uuid) TO authenticated;


--
-- Name: FUNCTION is_group_public(p_group_id uuid); Type: ACL; Schema: private; Owner: -
--

REVOKE ALL ON FUNCTION private.is_group_public(p_group_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION private.is_group_public(p_group_id uuid) TO service_role;
GRANT ALL ON FUNCTION private.is_group_public(p_group_id uuid) TO anon;
GRANT ALL ON FUNCTION private.is_group_public(p_group_id uuid) TO authenticated;


--
-- Name: FUNCTION accept_offer(p_offer_id uuid, p_price numeric, p_currency text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.accept_offer(p_offer_id uuid, p_price numeric, p_currency text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.accept_offer(p_offer_id uuid, p_price numeric, p_currency text) TO authenticated;
GRANT ALL ON FUNCTION public.accept_offer(p_offer_id uuid, p_price numeric, p_currency text) TO service_role;


--
-- Name: FUNCTION answer_ride_request(p_request_id uuid, p_accept boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.answer_ride_request(p_request_id uuid, p_accept boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.answer_ride_request(p_request_id uuid, p_accept boolean) TO authenticated;
GRANT ALL ON FUNCTION public.answer_ride_request(p_request_id uuid, p_accept boolean) TO service_role;


--
-- Name: FUNCTION applications_need_open_job(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.applications_need_open_job() FROM PUBLIC;
GRANT ALL ON FUNCTION public.applications_need_open_job() TO service_role;


--
-- Name: FUNCTION applications_stay_withdrawn(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.applications_stay_withdrawn() TO anon;
GRANT ALL ON FUNCTION public.applications_stay_withdrawn() TO authenticated;
GRANT ALL ON FUNCTION public.applications_stay_withdrawn() TO service_role;


--
-- Name: FUNCTION apply_listing_transfer(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.apply_listing_transfer() FROM PUBLIC;
GRANT ALL ON FUNCTION public.apply_listing_transfer() TO service_role;


--
-- Name: FUNCTION approved_employer_reviews(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.approved_employer_reviews() FROM PUBLIC;
GRANT ALL ON FUNCTION public.approved_employer_reviews() TO anon;
GRANT ALL ON FUNCTION public.approved_employer_reviews() TO authenticated;
GRANT ALL ON FUNCTION public.approved_employer_reviews() TO service_role;


--
-- Name: FUNCTION approved_employers(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.approved_employers() FROM PUBLIC;
GRANT ALL ON FUNCTION public.approved_employers() TO anon;
GRANT ALL ON FUNCTION public.approved_employers() TO authenticated;
GRANT ALL ON FUNCTION public.approved_employers() TO service_role;


--
-- Name: FUNCTION claim_newsletter_confirmation(p_email text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.claim_newsletter_confirmation(p_email text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.claim_newsletter_confirmation(p_email text) TO service_role;


--
-- Name: FUNCTION claim_notifications(p_limit integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.claim_notifications(p_limit integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.claim_notifications(p_limit integer) TO service_role;


--
-- Name: FUNCTION clean_alert_filters(p jsonb); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.clean_alert_filters(p jsonb) TO anon;
GRANT ALL ON FUNCTION public.clean_alert_filters(p jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.clean_alert_filters(p jsonb) TO service_role;


--
-- Name: FUNCTION close_offers_of_deleted_listing(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.close_offers_of_deleted_listing() FROM PUBLIC;
GRANT ALL ON FUNCTION public.close_offers_of_deleted_listing() TO service_role;


--
-- Name: FUNCTION conversation_follows_messages(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.conversation_follows_messages() FROM PUBLIC;
GRANT ALL ON FUNCTION public.conversation_follows_messages() TO service_role;


--
-- Name: FUNCTION count_ride_seats(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.count_ride_seats() FROM PUBLIC;
GRANT ALL ON FUNCTION public.count_ride_seats() TO service_role;


--
-- Name: FUNCTION count_write(p_writer text, p_action text, p_per_hour integer, p_per_day integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.count_write(p_writer text, p_action text, p_per_hour integer, p_per_day integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.count_write(p_writer text, p_action text, p_per_hour integer, p_per_day integer) TO service_role;


--
-- Name: FUNCTION delete_my_account(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC;
GRANT ALL ON FUNCTION public.delete_my_account() TO authenticated;
GRANT ALL ON FUNCTION public.delete_my_account() TO service_role;


--
-- Name: FUNCTION delete_push_subscription(p_endpoint text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.delete_push_subscription(p_endpoint text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.delete_push_subscription(p_endpoint text) TO authenticated;
GRANT ALL ON FUNCTION public.delete_push_subscription(p_endpoint text) TO service_role;


--
-- Name: FUNCTION derive_job_fields(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.derive_job_fields() TO anon;
GRANT ALL ON FUNCTION public.derive_job_fields() TO authenticated;
GRANT ALL ON FUNCTION public.derive_job_fields() TO service_role;


--
-- Name: FUNCTION drives_ride(p_ride uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.drives_ride(p_ride uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.drives_ride(p_ride uuid) TO authenticated;
GRANT ALL ON FUNCTION public.drives_ride(p_ride uuid) TO service_role;


--
-- Name: FUNCTION earliest_today(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.earliest_today() FROM PUBLIC;
GRANT ALL ON FUNCTION public.earliest_today() TO authenticated;
GRANT ALL ON FUNCTION public.earliest_today() TO service_role;


--
-- Name: FUNCTION employer_for_job(p_company text, p_country text, p_location text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.employer_for_job(p_company text, p_country text, p_location text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.employer_for_job(p_company text, p_country text, p_location text) TO anon;
GRANT ALL ON FUNCTION public.employer_for_job(p_company text, p_country text, p_location text) TO authenticated;
GRANT ALL ON FUNCTION public.employer_for_job(p_company text, p_country text, p_location text) TO service_role;


--
-- Name: FUNCTION employer_name_key(value text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.employer_name_key(value text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.employer_name_key(value text) TO service_role;


--
-- Name: FUNCTION employer_without_reviews_goes(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.employer_without_reviews_goes() FROM PUBLIC;
GRANT ALL ON FUNCTION public.employer_without_reviews_goes() TO service_role;


--
-- Name: FUNCTION export_my_data(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.export_my_data() FROM PUBLIC;
GRANT ALL ON FUNCTION public.export_my_data() TO authenticated;
GRANT ALL ON FUNCTION public.export_my_data() TO service_role;


--
-- Name: FUNCTION forget_listing_alerts(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.forget_listing_alerts() FROM PUBLIC;
GRANT ALL ON FUNCTION public.forget_listing_alerts() TO service_role;


--
-- Name: FUNCTION forget_old_writes(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.forget_old_writes() FROM PUBLIC;
GRANT ALL ON FUNCTION public.forget_old_writes() TO service_role;


--
-- Name: FUNCTION forget_writes_of_member(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.forget_writes_of_member() FROM PUBLIC;
GRANT ALL ON FUNCTION public.forget_writes_of_member() TO service_role;


--
-- Name: FUNCTION get_applicant_contacts(p_job_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.get_applicant_contacts(p_job_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_applicant_contacts(p_job_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.get_applicant_contacts(p_job_id uuid) TO service_role;


--
-- Name: TABLE users; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE public.users TO anon;
GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE public.users TO authenticated;
GRANT ALL ON TABLE public.users TO service_role;


--
-- Name: COLUMN users.id; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(id) ON TABLE public.users TO anon;
GRANT SELECT(id) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.name; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(name) ON TABLE public.users TO anon;
GRANT SELECT(name) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.profile_data; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(profile_data) ON TABLE public.users TO anon;
GRANT SELECT(profile_data) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.is_visible_in_community; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(is_visible_in_community) ON TABLE public.users TO anon;
GRANT SELECT(is_visible_in_community) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.created_at; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(created_at) ON TABLE public.users TO anon;
GRANT SELECT(created_at) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.display_name; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(display_name) ON TABLE public.users TO anon;
GRANT SELECT(display_name) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.first_name; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(first_name) ON TABLE public.users TO anon;
GRANT SELECT(first_name) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.last_name; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(last_name) ON TABLE public.users TO anon;
GRANT SELECT(last_name) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.bio; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(bio) ON TABLE public.users TO anon;
GRANT SELECT(bio) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.location; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(location) ON TABLE public.users TO anon;
GRANT SELECT(location) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.nationality; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(nationality) ON TABLE public.users TO anon;
GRANT SELECT(nationality) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.profile_picture; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(profile_picture) ON TABLE public.users TO anon;
GRANT SELECT(profile_picture) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.role; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(role) ON TABLE public.users TO anon;
GRANT SELECT(role) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.travel_experience; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(travel_experience) ON TABLE public.users TO anon;
GRANT SELECT(travel_experience) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.updated_at; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(updated_at) ON TABLE public.users TO anon;
GRANT SELECT(updated_at) ON TABLE public.users TO authenticated;


--
-- Name: COLUMN users.deleted_at; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(deleted_at) ON TABLE public.users TO anon;
GRANT SELECT(deleted_at) ON TABLE public.users TO authenticated;


--
-- Name: FUNCTION get_my_profile(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_my_profile() TO authenticated;
GRANT ALL ON FUNCTION public.get_my_profile() TO service_role;


--
-- Name: FUNCTION get_public_profiles(result_limit integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.get_public_profiles(result_limit integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_public_profiles(result_limit integer) TO authenticated;
GRANT ALL ON FUNCTION public.get_public_profiles(result_limit integer) TO service_role;


--
-- Name: FUNCTION get_referral_count(uid uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.get_referral_count(uid uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_referral_count(uid uuid) TO authenticated;
GRANT ALL ON FUNCTION public.get_referral_count(uid uuid) TO service_role;
GRANT ALL ON FUNCTION public.get_referral_count(uid uuid) TO anon;


--
-- Name: FUNCTION get_user_profile(p_user_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.get_user_profile(p_user_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_user_profile(p_user_id uuid) TO anon;
GRANT ALL ON FUNCTION public.get_user_profile(p_user_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.get_user_profile(p_user_id uuid) TO service_role;


--
-- Name: FUNCTION get_user_rating(user_uuid uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.get_user_rating(user_uuid uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_user_rating(user_uuid uuid) TO anon;
GRANT ALL ON FUNCTION public.get_user_rating(user_uuid uuid) TO authenticated;
GRANT ALL ON FUNCTION public.get_user_rating(user_uuid uuid) TO service_role;


--
-- Name: FUNCTION guard_applications_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_applications_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_applications_write() TO service_role;


--
-- Name: FUNCTION guard_conversations_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_conversations_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_conversations_write() TO service_role;


--
-- Name: FUNCTION guard_listing_offers_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_listing_offers_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_listing_offers_write() TO service_role;


--
-- Name: FUNCTION guard_listing_transfers_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_listing_transfers_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_listing_transfers_write() TO service_role;


--
-- Name: FUNCTION guard_listings_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_listings_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_listings_write() TO service_role;


--
-- Name: FUNCTION guard_member_stays(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_member_stays() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_member_stays() TO service_role;


--
-- Name: FUNCTION guard_messages_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_messages_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_messages_write() TO service_role;


--
-- Name: FUNCTION guard_offer_acceptance(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_offer_acceptance() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_offer_acceptance() TO service_role;


--
-- Name: FUNCTION guard_reviews_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_reviews_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_reviews_write() TO service_role;


--
-- Name: FUNCTION guard_ride_requests(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_ride_requests() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_ride_requests() TO service_role;


--
-- Name: FUNCTION guard_rides(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_rides() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_rides() TO service_role;


--
-- Name: FUNCTION guard_travel_plan_participants(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_travel_plan_participants() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_travel_plan_participants() TO service_role;


--
-- Name: FUNCTION guard_users_write(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guard_users_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.guard_users_write() TO service_role;


--
-- Name: FUNCTION handle_new_user(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
GRANT ALL ON FUNCTION public.handle_new_user() TO service_role;


--
-- Name: FUNCTION handle_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.handle_updated_at() TO anon;
GRANT ALL ON FUNCTION public.handle_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.handle_updated_at() TO service_role;


--
-- Name: FUNCTION import_job(p_external_id text, p_source text, p_job jsonb, p_raw jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.import_job(p_external_id text, p_source text, p_job jsonb, p_raw jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.import_job(p_external_id text, p_source text, p_job jsonb, p_raw jsonb) TO service_role;


--
-- Name: FUNCTION is_admin(user_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.is_admin(user_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.is_admin(user_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.is_admin(user_id uuid) TO service_role;


--
-- Name: FUNCTION is_end_user_request(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.is_end_user_request() TO anon;
GRANT ALL ON FUNCTION public.is_end_user_request() TO authenticated;
GRANT ALL ON FUNCTION public.is_end_user_request() TO service_role;


--
-- Name: FUNCTION job_country(p_location text, p_apply_url text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.job_country(p_location text, p_apply_url text) TO anon;
GRANT ALL ON FUNCTION public.job_country(p_location text, p_apply_url text) TO authenticated;
GRANT ALL ON FUNCTION public.job_country(p_location text, p_apply_url text) TO service_role;


--
-- Name: FUNCTION job_facets(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.job_facets() TO anon;
GRANT ALL ON FUNCTION public.job_facets() TO authenticated;
GRANT ALL ON FUNCTION public.job_facets() TO service_role;


--
-- Name: FUNCTION job_perks(p_title text, p_description text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.job_perks(p_title text, p_description text) TO anon;
GRANT ALL ON FUNCTION public.job_perks(p_title text, p_description text) TO authenticated;
GRANT ALL ON FUNCTION public.job_perks(p_title text, p_description text) TO service_role;


--
-- Name: FUNCTION jobs_keep_applications(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.jobs_keep_applications() FROM PUBLIC;
GRANT ALL ON FUNCTION public.jobs_keep_applications() TO service_role;


--
-- Name: FUNCTION jobs_stay_closed(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.jobs_stay_closed() FROM PUBLIC;
GRANT ALL ON FUNCTION public.jobs_stay_closed() TO service_role;


--
-- Name: FUNCTION leave_travel_plan(p_plan_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.leave_travel_plan(p_plan_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.leave_travel_plan(p_plan_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.leave_travel_plan(p_plan_id uuid) TO service_role;


--
-- Name: FUNCTION limit_contact_submissions(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.limit_contact_submissions() FROM PUBLIC;
GRANT ALL ON FUNCTION public.limit_contact_submissions() TO service_role;


--
-- Name: FUNCTION limit_listing_watches(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.limit_listing_watches() FROM PUBLIC;
GRANT ALL ON FUNCTION public.limit_listing_watches() TO service_role;


--
-- Name: FUNCTION limit_writes(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.limit_writes() FROM PUBLIC;
GRANT ALL ON FUNCTION public.limit_writes() TO service_role;


--
-- Name: FUNCTION listing_params(p_listing uuid, p_price numeric, p_currency text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.listing_params(p_listing uuid, p_price numeric, p_currency text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.listing_params(p_listing uuid, p_price numeric, p_currency text) TO service_role;


--
-- Name: FUNCTION listing_watch_matches(p_listing uuid, p_watch uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.listing_watch_matches(p_listing uuid, p_watch uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.listing_watch_matches(p_listing uuid, p_watch uuid) TO service_role;


--
-- Name: FUNCTION listings_keep_history(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.listings_keep_history() FROM PUBLIC;
GRANT ALL ON FUNCTION public.listings_keep_history() TO service_role;


--
-- Name: FUNCTION mark_import_removed(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.mark_import_removed() FROM PUBLIC;
GRANT ALL ON FUNCTION public.mark_import_removed() TO service_role;


--
-- Name: FUNCTION mark_messages_read(p_conversation_id text, p_user_id text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.mark_messages_read(p_conversation_id text, p_user_id text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.mark_messages_read(p_conversation_id text, p_user_id text) TO authenticated;
GRANT ALL ON FUNCTION public.mark_messages_read(p_conversation_id text, p_user_id text) TO service_role;


--
-- Name: FUNCTION mark_messages_read(p_conversation_id uuid, p_user_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.mark_messages_read(p_conversation_id uuid, p_user_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.mark_messages_read(p_conversation_id uuid, p_user_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.mark_messages_read(p_conversation_id uuid, p_user_id uuid) TO service_role;


--
-- Name: FUNCTION mark_offer_read_by_buyer(p_offer_id uuid, p_buyer_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.mark_offer_read_by_buyer(p_offer_id uuid, p_buyer_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.mark_offer_read_by_buyer(p_offer_id uuid, p_buyer_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.mark_offer_read_by_buyer(p_offer_id uuid, p_buyer_id uuid) TO service_role;


--
-- Name: FUNCTION mark_offer_read_by_seller(p_offer_id uuid, p_seller_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.mark_offer_read_by_seller(p_offer_id uuid, p_seller_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.mark_offer_read_by_seller(p_offer_id uuid, p_seller_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.mark_offer_read_by_seller(p_offer_id uuid, p_seller_id uuid) TO service_role;


--
-- Name: FUNCTION match_employers(p_name text, p_country text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.match_employers(p_name text, p_country text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.match_employers(p_name text, p_country text) TO authenticated;
GRANT ALL ON FUNCTION public.match_employers(p_name text, p_country text) TO service_role;


--
-- Name: FUNCTION members_blocked(a uuid, b uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.members_blocked(a uuid, b uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.members_blocked(a uuid, b uuid) TO service_role;


--
-- Name: FUNCTION moderate_employer_review(p_review_id uuid, p_seen timestamp with time zone, p_status text, p_reason text, p_reply text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.moderate_employer_review(p_review_id uuid, p_seen timestamp with time zone, p_status text, p_reason text, p_reply text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.moderate_employer_review(p_review_id uuid, p_seen timestamp with time zone, p_status text, p_reason text, p_reply text) TO authenticated;
GRANT ALL ON FUNCTION public.moderate_employer_review(p_review_id uuid, p_seen timestamp with time zone, p_status text, p_reason text, p_reply text) TO service_role;


--
-- Name: FUNCTION my_blocked_members(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.my_blocked_members() FROM PUBLIC;
GRANT ALL ON FUNCTION public.my_blocked_members() TO authenticated;
GRANT ALL ON FUNCTION public.my_blocked_members() TO service_role;


--
-- Name: FUNCTION notify_application(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_application() FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_application() TO service_role;


--
-- Name: FUNCTION notify_member(p_user uuid, p_subject text, p_kind text, p_params jsonb, p_link text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_member(p_user uuid, p_subject text, p_kind text, p_params jsonb, p_link text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_member(p_user uuid, p_subject text, p_kind text, p_params jsonb, p_link text) TO service_role;


--
-- Name: FUNCTION notify_message(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_message() FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_message() TO service_role;


--
-- Name: FUNCTION notify_offer_change(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_offer_change() FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_offer_change() TO service_role;


--
-- Name: FUNCTION notify_plan_shared(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_plan_shared() FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_plan_shared() TO service_role;


--
-- Name: FUNCTION notify_ride_cancelled(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_ride_cancelled() FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_ride_cancelled() TO service_role;


--
-- Name: FUNCTION notify_ride_request(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_ride_request() FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_ride_request() TO service_role;


--
-- Name: FUNCTION notify_transfer_change(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.notify_transfer_change() FROM PUBLIC;
GRANT ALL ON FUNCTION public.notify_transfer_change() TO service_role;


--
-- Name: FUNCTION people_nearby(p_town text, p_country text, p_from date, p_to date); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.people_nearby(p_town text, p_country text, p_from date, p_to date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.people_nearby(p_town text, p_country text, p_from date, p_to date) TO authenticated;
GRANT ALL ON FUNCTION public.people_nearby(p_town text, p_country text, p_from date, p_to date) TO service_role;


--
-- Name: FUNCTION public_user_row(u public.users); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.public_user_row(u public.users) FROM PUBLIC;
GRANT ALL ON FUNCTION public.public_user_row(u public.users) TO service_role;


--
-- Name: FUNCTION refuse_blocked_contact(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.refuse_blocked_contact() FROM PUBLIC;
GRANT ALL ON FUNCTION public.refuse_blocked_contact() TO service_role;


--
-- Name: FUNCTION remember_current_listings(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.remember_current_listings() FROM PUBLIC;
GRANT ALL ON FUNCTION public.remember_current_listings() TO service_role;


--
-- Name: FUNCTION remind_expiring_jobs(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.remind_expiring_jobs() FROM PUBLIC;
GRANT ALL ON FUNCTION public.remind_expiring_jobs() TO service_role;


--
-- Name: FUNCTION remove_job(p_job_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.remove_job(p_job_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.remove_job(p_job_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.remove_job(p_job_id uuid) TO service_role;


--
-- Name: FUNCTION report_listing_to_watches(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.report_listing_to_watches() FROM PUBLIC;
GRANT ALL ON FUNCTION public.report_listing_to_watches() TO service_role;


--
-- Name: FUNCTION reviews_need_context(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.reviews_need_context() TO anon;
GRANT ALL ON FUNCTION public.reviews_need_context() TO authenticated;
GRANT ALL ON FUNCTION public.reviews_need_context() TO service_role;


--
-- Name: FUNCTION ride_contribution_cap(p_currency text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ride_contribution_cap(p_currency text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.ride_contribution_cap(p_currency text) TO authenticated;
GRANT ALL ON FUNCTION public.ride_contribution_cap(p_currency text) TO service_role;


--
-- Name: FUNCTION ride_params(p_from text, p_to text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ride_params(p_from text, p_to text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.ride_params(p_from text, p_to text) TO service_role;


--
-- Name: FUNCTION ride_people(p_ride_ids uuid[]); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ride_people(p_ride_ids uuid[]) FROM PUBLIC;
GRANT ALL ON FUNCTION public.ride_people(p_ride_ids uuid[]) TO authenticated;
GRANT ALL ON FUNCTION public.ride_people(p_ride_ids uuid[]) TO service_role;


--
-- Name: FUNCTION ride_visible(p_ride uuid, p_driver uuid, p_date date); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ride_visible(p_ride uuid, p_driver uuid, p_date date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.ride_visible(p_ride uuid, p_driver uuid, p_date date) TO authenticated;
GRANT ALL ON FUNCTION public.ride_visible(p_ride uuid, p_driver uuid, p_date date) TO service_role;


--
-- Name: FUNCTION save_employer_review(p_worked_from date, p_worked_to date, p_role text, p_rating_pay integer, p_rating_conditions integer, p_would_return boolean, p_text text, p_rating_accommodation integer, p_show_name boolean, p_review_id uuid, p_employer_slug text, p_name text, p_town text, p_country text, p_kind text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.save_employer_review(p_worked_from date, p_worked_to date, p_role text, p_rating_pay integer, p_rating_conditions integer, p_would_return boolean, p_text text, p_rating_accommodation integer, p_show_name boolean, p_review_id uuid, p_employer_slug text, p_name text, p_town text, p_country text, p_kind text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_employer_review(p_worked_from date, p_worked_to date, p_role text, p_rating_pay integer, p_rating_conditions integer, p_would_return boolean, p_text text, p_rating_accommodation integer, p_show_name boolean, p_review_id uuid, p_employer_slug text, p_name text, p_town text, p_country text, p_kind text) TO authenticated;
GRANT ALL ON FUNCTION public.save_employer_review(p_worked_from date, p_worked_to date, p_role text, p_rating_pay integer, p_rating_conditions integer, p_would_return boolean, p_text text, p_rating_accommodation integer, p_show_name boolean, p_review_id uuid, p_employer_slug text, p_name text, p_town text, p_country text, p_kind text) TO service_role;


--
-- Name: FUNCTION save_push_subscription(p_endpoint text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.save_push_subscription(p_endpoint text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_push_subscription(p_endpoint text) TO authenticated;
GRANT ALL ON FUNCTION public.save_push_subscription(p_endpoint text) TO service_role;


--
-- Name: FUNCTION search_users(search_term text, result_limit integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.search_users(search_term text, result_limit integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.search_users(search_term text, result_limit integer) TO authenticated;
GRANT ALL ON FUNCTION public.search_users(search_term text, result_limit integer) TO service_role;


--
-- Name: FUNCTION server_sets_created_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.server_sets_created_at() TO anon;
GRANT ALL ON FUNCTION public.server_sets_created_at() TO authenticated;
GRANT ALL ON FUNCTION public.server_sets_created_at() TO service_role;


--
-- Name: FUNCTION stop_notification_emails(p_token uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.stop_notification_emails(p_token uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.stop_notification_emails(p_token uuid) TO service_role;


--
-- Name: FUNCTION subscribe_newsletter(p_email text, p_source text, p_filters jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.subscribe_newsletter(p_email text, p_source text, p_filters jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.subscribe_newsletter(p_email text, p_source text, p_filters jsonb) TO anon;
GRANT ALL ON FUNCTION public.subscribe_newsletter(p_email text, p_source text, p_filters jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.subscribe_newsletter(p_email text, p_source text, p_filters jsonb) TO service_role;


--
-- Name: FUNCTION tell_admins_about_review(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tell_admins_about_review() FROM PUBLIC;
GRANT ALL ON FUNCTION public.tell_admins_about_review() TO service_role;


--
-- Name: FUNCTION town_key(p_town text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.town_key(p_town text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.town_key(p_town text) TO authenticated;
GRANT ALL ON FUNCTION public.town_key(p_town text) TO service_role;


--
-- Name: FUNCTION update_contact_submissions_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.update_contact_submissions_updated_at() TO anon;
GRANT ALL ON FUNCTION public.update_contact_submissions_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.update_contact_submissions_updated_at() TO service_role;


--
-- Name: FUNCTION update_feedback_comments_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.update_feedback_comments_updated_at() TO anon;
GRANT ALL ON FUNCTION public.update_feedback_comments_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.update_feedback_comments_updated_at() TO service_role;


--
-- Name: FUNCTION update_imported_jobs_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.update_imported_jobs_updated_at() TO anon;
GRANT ALL ON FUNCTION public.update_imported_jobs_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.update_imported_jobs_updated_at() TO service_role;


--
-- Name: FUNCTION update_listing_offers_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.update_listing_offers_updated_at() TO anon;
GRANT ALL ON FUNCTION public.update_listing_offers_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.update_listing_offers_updated_at() TO service_role;


--
-- Name: FUNCTION update_updated_at_column(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.update_updated_at_column() TO anon;
GRANT ALL ON FUNCTION public.update_updated_at_column() TO authenticated;
GRANT ALL ON FUNCTION public.update_updated_at_column() TO service_role;


--
-- Name: FUNCTION update_user_settings_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.update_user_settings_updated_at() TO anon;
GRANT ALL ON FUNCTION public.update_user_settings_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.update_user_settings_updated_at() TO service_role;


--
-- Name: FUNCTION users_follow_account(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.users_follow_account() FROM PUBLIC;
GRANT ALL ON FUNCTION public.users_follow_account() TO service_role;


--
-- Name: FUNCTION users_name_is_no_address(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.users_name_is_no_address() TO anon;
GRANT ALL ON FUNCTION public.users_name_is_no_address() TO authenticated;
GRANT ALL ON FUNCTION public.users_name_is_no_address() TO service_role;


--
-- Name: FUNCTION validate_conversation_topic_ref(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.validate_conversation_topic_ref() TO anon;
GRANT ALL ON FUNCTION public.validate_conversation_topic_ref() TO authenticated;
GRANT ALL ON FUNCTION public.validate_conversation_topic_ref() TO service_role;


--
-- Name: FUNCTION withdraw_ride_request(p_request_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.withdraw_ride_request(p_request_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.withdraw_ride_request(p_request_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.withdraw_ride_request(p_request_id uuid) TO service_role;


--
-- Name: TABLE applications; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.applications TO anon;
GRANT ALL ON TABLE public.applications TO authenticated;
GRANT ALL ON TABLE public.applications TO service_role;


--
-- Name: TABLE contact_submissions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.contact_submissions TO anon;
GRANT ALL ON TABLE public.contact_submissions TO authenticated;
GRANT ALL ON TABLE public.contact_submissions TO service_role;


--
-- Name: TABLE conversations; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.conversations TO anon;
GRANT ALL ON TABLE public.conversations TO authenticated;
GRANT ALL ON TABLE public.conversations TO service_role;


--
-- Name: TABLE cookie_policies; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.cookie_policies TO anon;
GRANT ALL ON TABLE public.cookie_policies TO authenticated;
GRANT ALL ON TABLE public.cookie_policies TO service_role;


--
-- Name: TABLE data_requests; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.data_requests TO anon;
GRANT ALL ON TABLE public.data_requests TO authenticated;
GRANT ALL ON TABLE public.data_requests TO service_role;


--
-- Name: TABLE employer_review_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.employer_review_log TO service_role;


--
-- Name: TABLE employer_reviews; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.employer_reviews TO service_role;
GRANT SELECT,DELETE ON TABLE public.employer_reviews TO authenticated;


--
-- Name: TABLE employers; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.employers TO service_role;


--
-- Name: COLUMN employers.id; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(id) ON TABLE public.employers TO authenticated;


--
-- Name: COLUMN employers.name; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(name) ON TABLE public.employers TO authenticated;


--
-- Name: COLUMN employers.town; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(town) ON TABLE public.employers TO authenticated;


--
-- Name: COLUMN employers.country_code; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(country_code) ON TABLE public.employers TO authenticated;


--
-- Name: COLUMN employers.kind; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(kind) ON TABLE public.employers TO authenticated;


--
-- Name: COLUMN employers.slug; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(slug) ON TABLE public.employers TO authenticated;


--
-- Name: TABLE feedback; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.feedback TO anon;
GRANT ALL ON TABLE public.feedback TO authenticated;
GRANT ALL ON TABLE public.feedback TO service_role;


--
-- Name: TABLE feedback_comments; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.feedback_comments TO anon;
GRANT ALL ON TABLE public.feedback_comments TO authenticated;
GRANT ALL ON TABLE public.feedback_comments TO service_role;


--
-- Name: TABLE feedback_votes; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.feedback_votes TO anon;
GRANT ALL ON TABLE public.feedback_votes TO authenticated;
GRANT ALL ON TABLE public.feedback_votes TO service_role;


--
-- Name: TABLE gdpr_config; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.gdpr_config TO anon;
GRANT ALL ON TABLE public.gdpr_config TO authenticated;
GRANT ALL ON TABLE public.gdpr_config TO service_role;


--
-- Name: TABLE gdpr_consents; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.gdpr_consents TO anon;
GRANT ALL ON TABLE public.gdpr_consents TO authenticated;
GRANT ALL ON TABLE public.gdpr_consents TO service_role;


--
-- Name: TABLE geocode_cache; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.geocode_cache TO service_role;


--
-- Name: TABLE group_members; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.group_members TO anon;
GRANT ALL ON TABLE public.group_members TO authenticated;
GRANT ALL ON TABLE public.group_members TO service_role;


--
-- Name: TABLE groups; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.groups TO anon;
GRANT ALL ON TABLE public.groups TO authenticated;
GRANT ALL ON TABLE public.groups TO service_role;


--
-- Name: TABLE imported_jobs; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.imported_jobs TO anon;
GRANT ALL ON TABLE public.imported_jobs TO authenticated;
GRANT ALL ON TABLE public.imported_jobs TO service_role;


--
-- Name: TABLE jobs; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.jobs TO anon;
GRANT ALL ON TABLE public.jobs TO authenticated;
GRANT ALL ON TABLE public.jobs TO service_role;


--
-- Name: TABLE listing_alert_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_alert_log TO service_role;


--
-- Name: TABLE listing_locations; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_locations TO anon;
GRANT ALL ON TABLE public.listing_locations TO authenticated;
GRANT ALL ON TABLE public.listing_locations TO service_role;


--
-- Name: TABLE listing_offers; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_offers TO anon;
GRANT ALL ON TABLE public.listing_offers TO authenticated;
GRANT ALL ON TABLE public.listing_offers TO service_role;


--
-- Name: TABLE listing_sales; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_sales TO anon;
GRANT ALL ON TABLE public.listing_sales TO authenticated;
GRANT ALL ON TABLE public.listing_sales TO service_role;


--
-- Name: TABLE listing_transfer_notifications; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_transfer_notifications TO anon;
GRANT ALL ON TABLE public.listing_transfer_notifications TO authenticated;
GRANT ALL ON TABLE public.listing_transfer_notifications TO service_role;


--
-- Name: TABLE listing_transfers; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE public.listing_transfers TO anon;
GRANT SELECT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE public.listing_transfers TO authenticated;
GRANT ALL ON TABLE public.listing_transfers TO service_role;


--
-- Name: TABLE listing_vehicle_details; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_vehicle_details TO anon;
GRANT ALL ON TABLE public.listing_vehicle_details TO authenticated;
GRANT ALL ON TABLE public.listing_vehicle_details TO service_role;


--
-- Name: TABLE listing_watch_hits; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_watch_hits TO service_role;


--
-- Name: TABLE listing_watches; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listing_watches TO service_role;
GRANT SELECT,DELETE ON TABLE public.listing_watches TO authenticated;


--
-- Name: COLUMN listing_watches.owner_id; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(owner_id) ON TABLE public.listing_watches TO authenticated;


--
-- Name: COLUMN listing_watches.search; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(search) ON TABLE public.listing_watches TO authenticated;


--
-- Name: COLUMN listing_watches.category; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(category) ON TABLE public.listing_watches TO authenticated;


--
-- Name: COLUMN listing_watches.max_price; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(max_price) ON TABLE public.listing_watches TO authenticated;


--
-- Name: COLUMN listing_watches.currency; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(currency) ON TABLE public.listing_watches TO authenticated;


--
-- Name: COLUMN listing_watches.place; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(place) ON TABLE public.listing_watches TO authenticated;


--
-- Name: TABLE listings; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.listings TO anon;
GRANT ALL ON TABLE public.listings TO authenticated;
GRANT ALL ON TABLE public.listings TO service_role;


--
-- Name: TABLE member_blocks; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.member_blocks TO service_role;
GRANT SELECT,INSERT,DELETE ON TABLE public.member_blocks TO authenticated;


--
-- Name: TABLE member_contact; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.member_contact TO service_role;


--
-- Name: COLUMN member_contact.user_id; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(user_id),INSERT(user_id),UPDATE(user_id) ON TABLE public.member_contact TO authenticated;


--
-- Name: COLUMN member_contact.language; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(language),INSERT(language),UPDATE(language) ON TABLE public.member_contact TO authenticated;


--
-- Name: TABLE member_notifications; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.member_notifications TO service_role;
GRANT SELECT ON TABLE public.member_notifications TO authenticated;


--
-- Name: COLUMN member_notifications.read_at; Type: ACL; Schema: public; Owner: -
--

GRANT UPDATE(read_at) ON TABLE public.member_notifications TO authenticated;


--
-- Name: TABLE member_stay_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.member_stay_log TO service_role;


--
-- Name: TABLE member_stays; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.member_stays TO service_role;
GRANT SELECT,DELETE ON TABLE public.member_stays TO authenticated;


--
-- Name: COLUMN member_stays.member_id; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(member_id) ON TABLE public.member_stays TO authenticated;


--
-- Name: COLUMN member_stays.town; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(town),UPDATE(town) ON TABLE public.member_stays TO authenticated;


--
-- Name: COLUMN member_stays.country_code; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(country_code),UPDATE(country_code) ON TABLE public.member_stays TO authenticated;


--
-- Name: COLUMN member_stays.from_date; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(from_date),UPDATE(from_date) ON TABLE public.member_stays TO authenticated;


--
-- Name: COLUMN member_stays.to_date; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(to_date),UPDATE(to_date) ON TABLE public.member_stays TO authenticated;


--
-- Name: COLUMN member_stays.note; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(note),UPDATE(note) ON TABLE public.member_stays TO authenticated;


--
-- Name: TABLE messages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.messages TO anon;
GRANT ALL ON TABLE public.messages TO authenticated;
GRANT ALL ON TABLE public.messages TO service_role;


--
-- Name: TABLE newsletter_subscribers; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.newsletter_subscribers TO service_role;


--
-- Name: TABLE privacy_policy_versions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.privacy_policy_versions TO anon;
GRANT ALL ON TABLE public.privacy_policy_versions TO authenticated;
GRANT ALL ON TABLE public.privacy_policy_versions TO service_role;


--
-- Name: TABLE privacy_settings; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.privacy_settings TO anon;
GRANT ALL ON TABLE public.privacy_settings TO authenticated;
GRANT ALL ON TABLE public.privacy_settings TO service_role;


--
-- Name: TABLE public_employer_reviews; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.public_employer_reviews TO service_role;
GRANT SELECT ON TABLE public.public_employer_reviews TO anon;
GRANT SELECT ON TABLE public.public_employer_reviews TO authenticated;


--
-- Name: TABLE public_employers; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.public_employers TO service_role;
GRANT SELECT ON TABLE public.public_employers TO anon;
GRANT SELECT ON TABLE public.public_employers TO authenticated;


--
-- Name: TABLE push_subscriptions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.push_subscriptions TO service_role;


--
-- Name: TABLE referrals; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.referrals TO anon;
GRANT ALL ON TABLE public.referrals TO authenticated;
GRANT ALL ON TABLE public.referrals TO service_role;


--
-- Name: TABLE reviews; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.reviews TO anon;
GRANT ALL ON TABLE public.reviews TO authenticated;
GRANT ALL ON TABLE public.reviews TO service_role;


--
-- Name: TABLE ride_requests; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.ride_requests TO service_role;
GRANT SELECT ON TABLE public.ride_requests TO authenticated;


--
-- Name: COLUMN ride_requests.ride_id; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(ride_id) ON TABLE public.ride_requests TO authenticated;


--
-- Name: COLUMN ride_requests.member_id; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(member_id) ON TABLE public.ride_requests TO authenticated;


--
-- Name: COLUMN ride_requests.seats; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(seats) ON TABLE public.ride_requests TO authenticated;


--
-- Name: COLUMN ride_requests.message; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(message) ON TABLE public.ride_requests TO authenticated;


--
-- Name: TABLE rides; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.rides TO service_role;
GRANT SELECT ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.driver_id; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(driver_id) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.from_town; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(from_town),UPDATE(from_town) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.to_town; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(to_town),UPDATE(to_town) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.country_code; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(country_code),UPDATE(country_code) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.departure_date; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(departure_date),UPDATE(departure_date) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.departure_time; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(departure_time),UPDATE(departure_time) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.seats; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(seats),UPDATE(seats) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.contribution; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(contribution),UPDATE(contribution) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.currency; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(currency),UPDATE(currency) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.note; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT(note),UPDATE(note) ON TABLE public.rides TO authenticated;


--
-- Name: COLUMN rides.cancelled_at; Type: ACL; Schema: public; Owner: -
--

GRANT UPDATE(cancelled_at) ON TABLE public.rides TO authenticated;


--
-- Name: TABLE travel_log_reactions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.travel_log_reactions TO anon;
GRANT ALL ON TABLE public.travel_log_reactions TO authenticated;
GRANT ALL ON TABLE public.travel_log_reactions TO service_role;


--
-- Name: TABLE travel_logs; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.travel_logs TO anon;
GRANT ALL ON TABLE public.travel_logs TO authenticated;
GRANT ALL ON TABLE public.travel_logs TO service_role;


--
-- Name: TABLE travel_plans; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.travel_plans TO anon;
GRANT ALL ON TABLE public.travel_plans TO authenticated;
GRANT ALL ON TABLE public.travel_plans TO service_role;


--
-- Name: TABLE user_favorites; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.user_favorites TO anon;
GRANT ALL ON TABLE public.user_favorites TO authenticated;
GRANT ALL ON TABLE public.user_favorites TO service_role;


--
-- Name: TABLE user_settings; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.user_settings TO anon;
GRANT ALL ON TABLE public.user_settings TO authenticated;
GRANT ALL ON TABLE public.user_settings TO service_role;


--
-- Name: TABLE write_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.write_log TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- PostgreSQL database dump complete
--


