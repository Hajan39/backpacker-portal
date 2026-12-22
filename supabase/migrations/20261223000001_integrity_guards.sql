-- Integrity guards for rows that two parties share.
--
-- Row-level security decides WHO may touch a row. It cannot say WHICH columns
-- they may change or which state transitions are legal, so until now a
-- participant could rewrite the other party's data: a buyer could change an
-- accepted price, a seller could mark the buyer's confirmation, any member of
-- a conversation could edit the other person's messages, a user could change
-- their own role.
--
-- These triggers enforce the rules in the database, whatever the policies say.
-- They apply only to requests made with a user or anonymous API key. The
-- service role, migrations and the SQL editor are not restricted.
--
-- Everything is idempotent and skips tables that do not exist.

-- True when the statement comes from an end user (PostgREST with a user JWT
-- or the anon key). False for the service role, cron jobs and direct SQL.
create or replace function public.is_end_user_request()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  ) in ('authenticated', 'anon');
$$;

-- =====================================================================
-- users: role and identity cannot be changed by the user
-- =====================================================================
create or replace function public.guard_users_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

-- =====================================================================
-- listings: ownership only moves through a completed transfer
-- =====================================================================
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

  -- pg_trigger_depth() > 1 means the change comes from the transfer trigger
  -- below, which is the only legitimate way ownership changes hands.
  if new.owner_id is distinct from old.owner_id and pg_trigger_depth() < 2 then
    raise exception 'Ownership changes only when a transfer is completed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- =====================================================================
-- listing_offers
-- =====================================================================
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
begin
  -- Changes made by the transfer trigger are already authorised.
  if not public.is_end_user_request() or pg_trigger_depth() > 1 then
    return new;
  end if;

  select l.owner_id, l.status::text into listing_owner, listing_status
  from public.listings l
  where l.id = new.listing_id;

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
    return new;
  end if;

  if new.listing_id is distinct from old.listing_id
     or new.buyer_id is distinct from old.buyer_id then
    raise exception 'An offer cannot be moved to another listing or buyer'
      using errcode = '42501';
  end if;

  if caller = old.buyer_id then
    -- The buyer may revise a pending offer or withdraw it. Nothing else.
    if new.status is distinct from old.status
       and not (old.status::text = 'pending'
                and new.status::text in ('withdrawn', 'cancelled')) then
      raise exception 'Only the seller can accept or reject an offer'
        using errcode = '42501';
    end if;
    if (new.offered_price is distinct from old.offered_price
        or new.currency is distinct from old.currency
        or new.message is distinct from old.message)
       and old.status::text is distinct from 'pending' then
      raise exception 'An offer can only be changed while it is pending'
        using errcode = '42501';
    end if;
    if new.offered_price is null or new.offered_price <= 0 then
      raise exception 'The offered price must be greater than zero'
        using errcode = '23514';
    end if;
  elsif caller = listing_owner then
    -- The seller decides on the offer but never edits its terms.
    if new.offered_price is distinct from old.offered_price
       or new.currency is distinct from old.currency
       or new.message is distinct from old.message then
      raise exception 'The seller cannot change the terms of an offer'
        using errcode = '42501';
    end if;
    if new.status is distinct from old.status
       and not (old.status::text = 'pending'
                and new.status::text in ('accepted', 'rejected')) then
      raise exception 'Only a pending offer can be accepted or rejected'
        using errcode = '42501';
    end if;
  else
    raise exception 'Only the buyer or the seller can change an offer'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- =====================================================================
-- listing_transfers
-- =====================================================================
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

    if new.seller_id is distinct from caller
       or listing_owner is distinct from caller then
      raise exception 'Only the owner of the listing can start a transfer'
        using errcode = '42501';
    end if;

    select o.id, o.listing_id, o.buyer_id, o.offered_price, o.currency,
           o.status::text as status
    into offer
    from public.listing_offers o
    where o.id = new.offer_id;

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

-- Keeps the listing in step with its transfer. Runs for every caller, so a
-- transfer completed by an administrator moves ownership too.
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

    begin
      update public.listing_sales
      set status = 'sold'
      where listing_id = new.listing_id;
    exception when others then
      -- The sale row is informational; never block the transfer on it.
      null;
    end;

    begin
      update public.listing_offers
      set status = 'rejected'
      where listing_id = new.listing_id
        and status::text = 'pending'
        and id is distinct from new.offer_id;
    exception when others then
      null;
    end;
  elsif new.status::text = 'cancelled' then
    update public.listings
    set status = 'for_sale'
    where id = new.listing_id and status::text = 'pending_transfer';
  end if;

  return new;
end;
$$;

-- =====================================================================
-- conversations and messages
-- =====================================================================
create or replace function public.guard_conversations_write()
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
    if not (auth.uid() = any (new.participant_ids)) then
      raise exception 'You can only start a conversation you take part in'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.participant_ids is distinct from old.participant_ids then
    raise exception 'The participants of a conversation cannot be changed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.guard_messages_write()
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
    if new.sender_id is distinct from auth.uid() then
      raise exception 'A message can only be sent as the signed-in user'
        using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.conversations c
      where c.id = new.conversation_id
        and auth.uid() = any (c.participant_ids)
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

-- =====================================================================
-- applications
-- =====================================================================
create or replace function public.guard_applications_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

-- =====================================================================
-- reviews
-- =====================================================================
create or replace function public.guard_reviews_write()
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
    if new.reviewer_id is distinct from auth.uid() then
      raise exception 'A review can only be written by the signed-in user'
        using errcode = '42501';
    end if;
    if new.reviewed_id = new.reviewer_id then
      raise exception 'You cannot review yourself' using errcode = '42501';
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

-- =====================================================================
-- Attach the triggers to the tables that exist
-- =====================================================================
do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('users', 'guard_users_write', 'guard_users_write'),
      ('listings', 'guard_listings_write', 'guard_listings_write'),
      ('listing_offers', 'guard_listing_offers_write', 'guard_listing_offers_write'),
      ('listing_transfers', 'guard_listing_transfers_write', 'guard_listing_transfers_write'),
      ('conversations', 'guard_conversations_write', 'guard_conversations_write'),
      ('messages', 'guard_messages_write', 'guard_messages_write'),
      ('applications', 'guard_applications_write', 'guard_applications_write'),
      ('reviews', 'guard_reviews_write', 'guard_reviews_write')
    ) as v(tbl, trg, fn)
  loop
    if to_regclass('public.' || t.tbl) is not null then
      execute format('drop trigger if exists %I on public.%I', t.trg, t.tbl);
      execute format(
        'create trigger %I before insert or update on public.%I '
        'for each row execute function public.%I()',
        t.trg, t.tbl, t.fn
      );
    end if;
  end loop;

  if to_regclass('public.listing_transfers') is not null then
    drop trigger if exists apply_listing_transfer on public.listing_transfers;
    create trigger apply_listing_transfer
      after insert or update on public.listing_transfers
      for each row execute function public.apply_listing_transfer();
  end if;
end;
$$;

-- Trigger functions are not meant to be called through the API.
revoke all on function public.guard_users_write() from public, anon, authenticated;
revoke all on function public.guard_listings_write() from public, anon, authenticated;
revoke all on function public.guard_listing_offers_write() from public, anon, authenticated;
revoke all on function public.guard_listing_transfers_write() from public, anon, authenticated;
revoke all on function public.apply_listing_transfer() from public, anon, authenticated;
revoke all on function public.guard_conversations_write() from public, anon, authenticated;
revoke all on function public.guard_messages_write() from public, anon, authenticated;
revoke all on function public.guard_applications_write() from public, anon, authenticated;
revoke all on function public.guard_reviews_write() from public, anon, authenticated;

-- A buyer must be able to see the listing they are in the middle of buying,
-- which is no longer publicly "for sale". Additive: it only widens reads for
-- that one buyer.
do $$
begin
  if to_regclass('public.listings') is not null
     and to_regclass('public.listing_transfers') is not null then
    drop policy if exists "listings_select_transfer_buyer" on public.listings;
    create policy "listings_select_transfer_buyer" on public.listings
      for select to authenticated
      using (
        exists (
          select 1 from public.listing_transfers t
          where t.listing_id = listings.id
            and t.buyer_id = auth.uid()
            and t.status::text = 'pending'
        )
      );
  end if;
end;
$$;
