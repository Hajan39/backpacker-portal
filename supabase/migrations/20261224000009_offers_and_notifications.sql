-- Haggling, safer acceptance and notifications for members.
--
-- 1. A seller can answer a pending offer with another price.
-- 2. Accepting is one step in the database, at the price the member saw.
-- 3. A cancelled handover frees the item and the buyer can offer again.
-- 4. Every event between two members creates a notification, which the site
--    shows and api/notify.ts sends by e-mail and push.
--
-- Safe to run repeatedly.

-- =====================================================================
-- Offers: the seller at the time, and the seller's own price
-- =====================================================================
alter table public.listing_offers
  add column if not exists seller_id uuid references public.users (id) on delete cascade,
  add column if not exists counter_price numeric,
  add column if not exists counter_message text,
  add column if not exists counter_at timestamptz;

alter table public.listing_offers
  drop constraint if exists listing_offers_counter_check;
alter table public.listing_offers
  add constraint listing_offers_counter_check check (
    (counter_price is null or (counter_price > 0 and counter_price < 1000000000))
    and (counter_message is null or char_length(counter_message) <= 1000)
  );

-- Ownership moves with a sale, so the current owner is not always the member
-- the offer was made to: the first sale completed after the offer tells.
update public.listing_offers o
set seller_id = coalesce(
  (select t.seller_id from public.listing_transfers t
   where t.listing_id = o.listing_id and t.status::text = 'completed'
     and t.completed_at >= o.created_at
     and exists (select 1 from public.users u where u.id = t.seller_id)
   order by t.completed_at limit 1),
  (select l.owner_id from public.listings l
   join public.users u on u.id = l.owner_id
   where l.id = o.listing_id)
)
where o.seller_id is null;

create index if not exists listing_offers_seller_idx
  on public.listing_offers (seller_id);

-- One set of policies. The previous ones overlapped and let a new owner read
-- the offers other members had sent to the previous owner.
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'listing_offers'
  loop
    execute format('drop policy %I on public.listing_offers', p.policyname);
  end loop;
end;
$$;
create policy listing_offers_select on public.listing_offers
  for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));
create policy listing_offers_insert on public.listing_offers
  for insert to authenticated
  with check ((select auth.uid()) = buyer_id);
create policy listing_offers_update on public.listing_offers
  for update to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id))
  with check ((select auth.uid()) in (buyer_id, seller_id));
create policy listing_offers_delete on public.listing_offers
  for delete to authenticated
  using ((select auth.uid()) = buyer_id and status::text = 'pending');

create or replace function public.guard_listing_offers_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

-- =====================================================================
-- Transfers
-- =====================================================================
create unique index if not exists listing_transfers_one_pending
  on public.listing_transfers (listing_id) where status::text = 'pending';

-- Same rules as before, except who can start one: the buyer may too, when the
-- accepted price is the one the seller suggested.
create or replace function public.guard_listing_transfers_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

-- A listing can go on and off sale many times; only one price is current.
-- The old rule, one row per status, made the second time fail.
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    where con.conrelid = 'public.listing_sales'::regclass
      and con.contype = 'u'
      and (select array_agg(a.attname::text order by a.attname)
           from pg_attribute a
           where a.attrelid = con.conrelid and a.attnum = any (con.conkey))
          = array['listing_id', 'status']
  loop
    execute format('alter table public.listing_sales drop constraint %I', c.conname);
  end loop;
end;
$$;
create unique index if not exists listing_sales_one_active
  on public.listing_sales (listing_id) where status::text = 'active';

create or replace function public.apply_listing_transfer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

-- Offers left "accepted" by handovers cancelled before this migration.
update public.listing_offers o
set status = 'cancelled'
where o.status::text = 'accepted'
  and exists (select 1 from public.listing_transfers t
              where t.offer_id = o.id and t.status::text = 'cancelled')
  and not exists (select 1 from public.listing_transfers t
                  where t.offer_id = o.id and t.status::text <> 'cancelled');

create or replace function public.guard_listings_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

create or replace function public.close_offers_of_deleted_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.listing_offers
  set status = 'rejected'
  where listing_id = new.id and status::text = 'pending';
  return null;
end;
$$;
drop trigger if exists close_offers_of_deleted_listing on public.listings;
create trigger close_offers_of_deleted_listing
  after update of status on public.listings
  for each row
  when (new.status::text = 'deleted' and old.status::text is distinct from 'deleted')
  execute function public.close_offers_of_deleted_listing();

-- Accept an offer and start the handover. The seller accepts the buyer's
-- price, the buyer accepts the seller's. p_price is what the member saw, so a
-- price changed in the meantime is never accepted by mistake.
create or replace function public.accept_offer(p_offer_id uuid, p_price numeric)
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
  if p_price is distinct from agreed then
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
revoke all on function public.accept_offer(uuid, numeric) from public, anon;
grant execute on function public.accept_offer(uuid, numeric) to authenticated;

-- =====================================================================
-- Notifications
-- =====================================================================
create table if not exists public.member_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  -- What it is about, e.g. offer:<id>. One unread notification per subject.
  subject text not null,
  kind text not null check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status'
  )),
  params jsonb not null default '{}'::jsonb,
  link text not null check (link like '/%' and link not like '//%'),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  delivered_at timestamptz,
  attempts smallint not null default 0
);
create unique index if not exists member_notifications_unread_subject
  on public.member_notifications (user_id, subject) where read_at is null;
create index if not exists member_notifications_list
  on public.member_notifications (user_id, created_at desc);
create index if not exists member_notifications_waiting
  on public.member_notifications (created_at)
  where delivered_at is null and read_at is null;

alter table public.member_notifications enable row level security;
revoke all on public.member_notifications from public, anon, authenticated;
grant select on public.member_notifications to authenticated;
grant update (read_at) on public.member_notifications to authenticated;
grant select, insert, update, delete on public.member_notifications to service_role;
drop policy if exists member_notifications_select on public.member_notifications;
create policy member_notifications_select on public.member_notifications
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists member_notifications_update on public.member_notifications;
create policy member_notifications_update on public.member_notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Language of the e-mails and the token of their opt-out link.
create table if not exists public.member_contact (
  user_id uuid primary key references public.users (id) on delete cascade,
  language text not null default 'en' check (language ~ '^[a-z]{2}$'),
  unsubscribe_token uuid not null unique default gen_random_uuid()
);
alter table public.member_contact enable row level security;
revoke all on public.member_contact from public, anon, authenticated;
grant select (user_id, language), insert (user_id, language), update (user_id, language)
  on public.member_contact to authenticated;
grant select, insert, update, delete on public.member_contact to service_role;
drop policy if exists member_contact_own on public.member_contact;
create policy member_contact_own on public.member_contact
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Browsers that agreed to push. The address is a secret of that browser, so
-- members can only add and remove their own through the functions below.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user
  on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

create or replace function public.save_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = public
as $$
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
$$;

create or replace function public.delete_push_subscription(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_subscriptions
  where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke all on function public.save_push_subscription(text) from public, anon;
revoke all on function public.delete_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text) to authenticated;
grant execute on function public.delete_push_subscription(text) to authenticated;

-- Newer news about the same thing replaces the unread one. It is delivered
-- again only when it says something different, so ten messages in a row make
-- one e-mail.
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
      delivered_at = case when n.kind = excluded.kind then n.delivered_at end,
      attempts = case when n.kind = excluded.kind then n.attempts else 0 end;
exception when others then
  -- A sale or a message must not fail because of its notification.
  raise warning 'notify_member %: %', p_kind, sqlerrm;
end;
$$;

create or replace function public.listing_params(
  p_listing uuid, p_price numeric, p_currency text
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'title', left(l.title, 120), 'price', p_price, 'currency', p_currency
  ))
  from public.listings l where l.id = p_listing;
$$;

create or replace function public.notify_offer_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
drop trigger if exists notify_offer_change on public.listing_offers;
create trigger notify_offer_change
  after insert or update on public.listing_offers
  for each row execute function public.notify_offer_change();

create or replace function public.notify_transfer_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
drop trigger if exists notify_transfer_change on public.listing_transfers;
create trigger notify_transfer_change
  after update on public.listing_transfers
  for each row execute function public.notify_transfer_change();

create or replace function public.notify_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
drop trigger if exists notify_message on public.messages;
create trigger notify_message
  after insert on public.messages
  for each row execute function public.notify_message();

create or replace function public.notify_application()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
drop trigger if exists notify_application on public.applications;
create trigger notify_application
  after insert or update on public.applications
  for each row execute function public.notify_application();

-- Offers waiting for an answer today show in the list, without an e-mail.
insert into public.member_notifications (user_id, subject, kind, params, link, created_at, delivered_at)
select o.seller_id, 'offer:' || o.id, 'offer_new',
  public.listing_params(o.listing_id, o.offered_price, o.currency),
  '/me/listings/' || o.listing_id, coalesce(o.created_at, now()), now()
from public.listing_offers o
join public.listings l on l.id = o.listing_id and l.owner_id = o.seller_id
where o.status::text = 'pending' and l.status::text = 'for_sale'
  and not exists (select 1 from public.member_notifications n where n.subject = 'offer:' || o.id)
on conflict do nothing;

-- =====================================================================
-- Delivery (service role only, see api/notify.ts)
-- =====================================================================
-- Hands out waiting notifications and marks them delivered in one step, so
-- two runs at once never send the same one. A failed one is given back by
-- clearing delivered_at, at most three times.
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
  with waiting as (
    select n.id from public.member_notifications n
    where n.delivered_at is null and n.read_at is null and n.attempts < 3
      and n.created_at > now() - interval '3 days'
      -- Nobody gets more than 20 a day, whatever the other side does.
      and (select count(*) from public.member_notifications d
           where d.user_id = n.user_id
             and d.delivered_at > now() - interval '1 day') < 20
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
    case when coalesce((s.notifications ->> 'email')::boolean, true)
         then u.email end,
    c.language, c.unsubscribe_token,
    array(select p.endpoint from public.push_subscriptions p where p.user_id = n.user_id)
  from public.member_notifications n
  join public.users u on u.id = n.user_id and u.deleted_at is null
  join public.member_contact c on c.user_id = n.user_id
  left join public.user_settings s on s.user_id = n.user_id
  where n.id = any (claimed);
end;
$$;

create or replace function public.stop_notification_emails(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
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

do $$
declare f text;
begin
  foreach f in array array[
    'claim_notifications(integer)', 'stop_notification_emails(uuid)',
    'notify_member(uuid, text, text, jsonb, text)',
    'listing_params(uuid, numeric, text)',
    'notify_offer_change()', 'notify_transfer_change()', 'notify_message()',
    'notify_application()', 'close_offers_of_deleted_listing()'
  ]
  loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
end;
$$;
grant execute on function public.claim_notifications(integer) to service_role;
grant execute on function public.stop_notification_emails(uuid) to service_role;

-- =====================================================================
-- Privacy choices that were saved but never applied
-- =====================================================================
-- Settings offered "private" and "hide my location", which nothing read. The
-- profile has one real switch; members who asked for either are hidden now
-- and can show themselves again. Runs once: the old choice is then removed.
update public.users u
set is_visible_in_community = false
from public.user_settings s
where s.user_id = u.id
  and (s.privacy ->> 'profileVisibility' in ('private', 'friends')
       or s.privacy ->> 'showLocation' = 'false');
update public.user_settings set privacy = '{}'::jsonb
where privacy is distinct from '{}'::jsonb;
