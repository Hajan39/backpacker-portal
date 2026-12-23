-- Gaps found by a review of the sale, notification and account migrations.

-- 1. An offer is accepted at the price AND currency its reader saw. The
--    default keeps pages that were open during the release working.
drop function if exists public.accept_offer(uuid, numeric);
create or replace function public.accept_offer(
  p_offer_id uuid, p_price numeric, p_currency text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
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
revoke all on function public.accept_offer(uuid, numeric, text) from public, anon;
grant execute on function public.accept_offer(uuid, numeric, text) to authenticated;

-- 2. Delivery: a broken setting of one member no longer stops everybody, mail
--    goes only to the confirmed address of the account, and the daily limit
--    counts the batch as well.
create or replace function public.claim_notifications(p_limit integer default 50)
returns table (
  id uuid, kind text, params jsonb, link text,
  email text, language text, unsubscribe_token uuid, endpoints text[]
)
language plpgsql
security definer
set search_path = public
as $$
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
revoke all on function public.claim_notifications(integer) from public, anon, authenticated;
grant execute on function public.claim_notifications(integer) to service_role;

-- 3. A changed price is news, even when the last one was not read yet.
create or replace function public.notify_member(
  p_user uuid, p_subject text, p_kind text, p_params jsonb, p_link text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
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
revoke all on function public.notify_member(uuid, text, text, jsonb, text)
  from public, anon, authenticated;

-- 4. The address in a profile is the one of the account. A deleted account
--    cannot return through a device that is still signed in.
create or replace function public.users_follow_account()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
revoke all on function public.users_follow_account() from public, anon, authenticated;
drop trigger if exists users_follow_account on public.users;
create trigger users_follow_account
  before insert or update on public.users
  for each row execute function public.users_follow_account();

-- 5. Ratings: a missing context is refused instead of slipping through.
create or replace function public.reviews_need_context()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.is_end_user_request()
     and (new.context_type is null or new.context_id is null) then
    raise exception 'You can only review somebody you made a deal with'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists reviews_need_context on public.reviews;
create trigger reviews_need_context
  before insert on public.reviews
  for each row execute function public.reviews_need_context();

-- 6. Only the applicant can bring a withdrawn application back.
create or replace function public.applications_stay_withdrawn()
returns trigger
language plpgsql
set search_path = public
as $$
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
drop trigger if exists applications_stay_withdrawn on public.applications;
create trigger applications_stay_withdrawn
  before update on public.applications
  for each row execute function public.applications_stay_withdrawn();

-- 7. A listing somebody has dealt with is only ever marked as deleted.
create or replace function public.listings_keep_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
revoke all on function public.listings_keep_history() from public, anon, authenticated;
drop trigger if exists listings_keep_history on public.listings;
create trigger listings_keep_history
  before delete on public.listings
  for each row execute function public.listings_keep_history();

-- 8. Leaving: the other side keeps the conversation, with its own last message
--    in the overview. The newsletter goes by the address of the account.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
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
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 9. The topic of a conversation has to exist when the conversation starts.
--    Checking it on every change made it impossible to write on, or to leave,
--    once the ad was gone.
do $$
begin
  if to_regprocedure('public.validate_conversation_topic_ref()') is not null then
    drop trigger if exists trigger_validate_conversation_topic_ref on public.conversations;
    create trigger trigger_validate_conversation_topic_ref
      before insert or update of topic_ref_type, topic_ref_id on public.conversations
      for each row execute function public.validate_conversation_topic_ref();
  end if;
end;
$$;
