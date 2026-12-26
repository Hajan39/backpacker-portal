-- The key for the marks of addresses was made once, by a migration. A database
-- restored without its rows had none, and a block was then forgotten without a
-- word. Now the key is made when the first block needs it.
-- Changes no existing rows. Going back: remember_block without its first statement.
create or replace function private.remember_block(p_member uuid) returns void
language sql security definer set search_path to ''
as $$
  insert into private.address_key (key) values (extensions.gen_random_bytes(32))
  on conflict (only_one) do nothing;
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
