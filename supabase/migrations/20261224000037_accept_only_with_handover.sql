-- A seller could mark an offer accepted by writing to the table. The buyer then
-- read "accepted", but no handover existed and the item stayed on sale. Only
-- accept_offer() may accept: it starts the handover in the same step.
--
-- Not a security definer on purpose: current_user is the member's role for a
-- direct write, and the owner of accept_offer() when the function writes.
create or replace function public.guard_offer_acceptance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    raise exception 'Accept an offer with accept_offer()' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_offer_acceptance() from public, anon, authenticated;

drop trigger if exists guard_offer_acceptance on public.listing_offers;
create trigger guard_offer_acceptance
  before update of status on public.listing_offers
  for each row
  when (new.status::text = 'accepted' and old.status::text is distinct from 'accepted')
  execute function public.guard_offer_acceptance();

-- The same function is the only one that starts a handover.
drop policy if exists "transfers_insert_seller" on public.listing_transfers;
revoke insert on public.listing_transfers from anon, authenticated;
