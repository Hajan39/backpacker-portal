-- Limits for the first days after the launch: what one member or all guests
-- together can write, and how many letters leave because of it.

-- Nothing writes consents any more: the answer to the cookie banner stays in the
-- browser. Until now every account could fill the table. What is there stays, and
-- its member still reads and exports it.
revoke insert, update on table public.gdpr_consents from anon, authenticated;

-- Far above what a person does. Changing an advert writes its places again, and
-- jobs saved before signing in arrive all at once.
drop trigger if exists limit_writes on public.user_favorites;
create trigger limit_writes
  after insert on public.user_favorites
  for each row execute function public.limit_writes(500, 1000);
drop trigger if exists limit_writes on public.listing_locations;
create trigger limit_writes
  after insert on public.listing_locations
  for each row execute function public.limit_writes(200, 500);

-- Letters to addresses nobody confirmed must not use up the day for all others. The
-- confirmations go from 150 a day to 40, and the requests of all guests together
-- from 100 an hour and 300 a day to 27 and 80. Nothing else changes in the two.
create or replace function public.subscribe_newsletter(p_email text, p_source text default NULL::text, p_filters jsonb default NULL::jsonb)
 returns text
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_email text := lower(btrim(p_email));
  v_filters jsonb := public.clean_alert_filters(p_filters);
  v_own boolean := exists (
    select 1 from auth.users a
    where a.id = auth.uid() and a.email_confirmed_at is not null
      and lower(a.email) = lower(btrim(p_email)));
  v_member uuid;
  v_row public.newsletter_subscribers;
begin
  if v_email is null
    or char_length(v_email) > 254
    or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'invalid email' using errcode = '22023';
  end if;
  if not v_own then
    -- Anybody can ask from anywhere, so all guests share one limit.
    perform public.count_write('guests', 'newsletter', 27, 80);
  end if;
  if v_own then
    v_member := (select u.id from public.users u where u.id = auth.uid());
  end if;

  insert into public.newsletter_subscribers (email, source, user_id, filters, confirmed_at)
  values (v_email, left(p_source, 100), v_member, v_filters, case when v_own then now() end)
  on conflict do nothing;
  if found then
    return case when v_own then 'subscribed' else 'confirm' end;
  end if;

  if not v_own then
    -- A confirmed subscription stays as its owner set it.
    update public.newsletter_subscribers n
    set unsubscribed_at = null, filters = v_filters, confirmed_at = null
    where lower(n.email) = v_email
      and (n.unsubscribed_at is not null or n.confirmed_at is null);
    return 'confirm';
  end if;

  select * into v_row from public.newsletter_subscribers n
  where lower(n.email) = v_email for update;
  update public.newsletter_subscribers n
  set unsubscribed_at = null, confirmed_at = coalesce(n.confirmed_at, now()), user_id = v_member,
      filters = case when v_row.unsubscribed_at is null and v_row.confirmed_at is not null
                then coalesce(v_filters, n.filters) else v_filters end
  where n.id = v_row.id;
  if v_row.unsubscribed_at is not null or v_row.confirmed_at is null then
    return 'resubscribed';
  end if;
  return case when v_filters is null then 'already' else 'subscribed' end;
end;
$function$;

create or replace function public.claim_newsletter_confirmation(p_email text)
 returns uuid
 language sql
 security definer
 set search_path to ''
as $function$
  update public.newsletter_subscribers
  set confirm_sent_at = now()
  where lower(email) = lower(btrim(p_email))
    and confirmed_at is null and unsubscribed_at is null
    and (confirm_sent_at is null or confirm_sent_at < now() - interval '1 day')
    -- However many addresses somebody invents, so many letters leave a day.
    and (select count(*) from public.newsletter_subscribers s
         where s.confirm_sent_at > now() - interval '1 day') < 40
  returning unsubscribe_token;
$function$;

-- One open offer of a member on an advert; its price can be changed. An index would
-- fail on duplicates that may exist already. Those stay and can still be changed,
-- accepted or withdrawn, because only a new offer is checked.
create or replace function private.one_pending_offer()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  -- The second of two requests at once waits here and then sees the first offer.
  perform pg_advisory_xact_lock(
    hashtextextended('offer:' || new.listing_id || ':' || new.buyer_id, 0));
  if exists (
    select 1 from public.listing_offers o
    where o.listing_id = new.listing_id and o.buyer_id = new.buyer_id
      and o.status = 'pending'
  ) then
    raise exception 'offer_pending' using errcode = '23505';
  end if;
  return new;
end;
$$;
revoke all on function private.one_pending_offer() from public, anon, authenticated;

-- Runs after guard_listing_offers_write, which decides who the buyer is: triggers
-- run in the order of their names.
drop trigger if exists one_pending_offer on public.listing_offers;
create trigger one_pending_offer
  before insert on public.listing_offers
  for each row execute function private.one_pending_offer();

-- The daily job took the offers of others away together with a deleted advert. An
-- advert somebody made an offer for now stays, as one that was sold or lent does.
create or replace function private.forget_in_time() returns void
  language plpgsql security definer set search_path = '' as $$
begin
  delete from public.contact_submissions where created_at < now() - interval '3 years';
  delete from public.reports
  where status in ('resolved', 'dismissed') and updated_at < now() - interval '1 year';

  update public.newsletter_subscribers
  set filters = null, source = null, language = null, user_id = null,
      last_alert_sent_at = null, confirm_sent_at = null
  where unsubscribed_at is not null
    and num_nonnulls(filters, source, language, user_id, last_alert_sent_at, confirm_sent_at) > 0;
  -- Nobody confirmed these addresses, so nothing may ever be sent there.
  delete from public.newsletter_subscribers
  where confirmed_at is null and unsubscribed_at is null
    and coalesce(confirm_sent_at, created_at) < now() - interval '30 days';

  -- Adverts their owners deleted. What was sold, lent or offered for is somebody else's record too.
  delete from public.listings l
  where l.status = 'deleted' and l.updated_at < now() - interval '30 days'
    and not exists (select 1 from public.listing_transfers t where t.listing_id = l.id)
    and not exists (select 1 from public.listing_offers o where o.listing_id = l.id)
    and not exists (select 1 from public.rentals r where r.listing_id = l.id)
    and not exists (select 1 from public.reports r where r.target_id = l.id);
end;
$$;
