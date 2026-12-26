-- Deleting a blocked account and registering again with the same address ended the
-- block. Now the block waits for that address: the new account starts blocked,
-- with the same reason, until the same day, three years at most.
-- Changes no existing rows.
--
-- Going back: drop the trigger keep_block, the functions named here and the two
-- private tables; the other three functions without the lines about them.

-- The address itself is not kept, only a mark nobody can make without this key.
create table private.address_key (
  only_one boolean primary key default true check (only_one),
  key bytea not null
);
insert into private.address_key (key) values (extensions.gen_random_bytes(32));
create table private.kept_blocks (
  address bytea primary key,
  reason text not null,
  forever boolean not null,
  until timestamptz not null
);
revoke all on private.address_key, private.kept_blocks from public, anon, authenticated;

-- name+anything@ is the same mailbox as name@, and Gmail ignores dots.
create function private.address_mark(p_email text) returns bytea
language sql stable security definer set search_path to ''
as $$
  select extensions.hmac(convert_to(case
      when p.host in ('gmail.com', 'googlemail.com') then replace(p.name, '.', '') || '@gmail.com'
      else p.name || '@' || p.host end, 'UTF8'), k.key, 'sha256')
  from private.address_key k,
    (select split_part(split_part(lower(btrim(p_email)), '@', 1), '+', 1) as name,
            split_part(lower(btrim(p_email)), '@', 2) as host) p
  where p.name <> '' and p.host <> '';
$$;

create function private.remember_block(p_member uuid) returns void
language sql security definer set search_path to ''
as $$
  insert into private.kept_blocks (address, reason, forever, until)
  select private.address_mark(a.email), b.reason, b.until is null,
    least(b.until, now() + interval '3 years')
  from public.account_blocks b join auth.users a on a.id = b.user_id
  where b.user_id = p_member and (b.until is null or b.until > now())
    and a.email_confirmed_at is not null
    and private.address_mark(a.email) is not null
  on conflict (address) do update
  set reason = excluded.reason, forever = excluded.forever, until = excluded.until;
$$;

-- Only for a confirmed address: the reason is for its owner alone.
create function private.keep_block() returns trigger
language plpgsql security definer set search_path to ''
as $$
declare kept private.kept_blocks;
begin
  select k.* into kept from private.kept_blocks k join auth.users a on a.id = new.id
  where a.email_confirmed_at is not null
    and k.address = private.address_mark(a.email) and k.until > now();
  if kept.address is not null then
    insert into public.account_blocks (user_id, reason, until)
    values (new.id, kept.reason, case when not kept.forever then kept.until end)
    on conflict (user_id) do nothing;
    perform private.log_admin(null, 'block_kept', 'member', new.id::text, new.id, null, kept.reason);
  end if;
  return null;
end;
$$;
create trigger keep_block after insert on public.users
  for each row execute function private.keep_block();
revoke all on function private.address_mark(text), private.remember_block(uuid),
  private.keep_block() from public, anon, authenticated;

create or replace function public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $$
declare
  me uuid := auth.uid();
  talk record;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  -- Somebody's thing is with somebody else: settle that first.
  if exists (select 1 from rentals r
             where me in (r.owner_id, r.borrower_id) and r.status in ('active', 'returned')) then
    raise exception 'rental_open' using errcode = '23514';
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

  perform private.remember_block(me);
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

create or replace function private.lift_block(p_actor uuid, p_member uuid, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare item record;
begin
  delete from public.account_blocks where user_id = p_member;
  if not found then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  delete from private.kept_blocks k using auth.users a
  where a.id = p_member and k.address = private.address_mark(a.email);
  perform private.log_admin(p_actor, 'unblocked', 'member', p_member::text, p_member, null, p_note);
  perform private.act_as_site();
  for item in
    select h.item_type, h.item_id from public.hidden_items h
    where h.owner_id = p_member and h.with_account and h.item_type not in ('member', 'ride')
    order by h.item_type, h.item_id
  loop
    perform private.restore_item(p_actor, item.item_type, item.item_id, null, true);
  end loop;
  delete from public.hidden_items where item_type = 'member' and item_id = p_member;
  if found then
    update public.users set is_visible_in_community = true where id = p_member;
  end if;
  update public.hidden_items set with_account = false
  where owner_id = p_member and with_account;
  perform public.notify_member(p_member, 'account_block', 'account_unblocked', '{}'::jsonb, '/');
end;
$$;

create or replace function public.run_admin_schedule()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  member uuid;
  done integer := 0;
begin
  for member in select b.user_id from public.account_blocks b
                where b.until <= now() order by b.user_id for update skip locked
  loop
    perform private.lift_block(null, member, null);
    done := done + 1;
  end loop;
  delete from private.kept_blocks where until <= now();
  delete from public.admin_log where created_at < now() - interval '3 years';
  return done;
end;
$$;
