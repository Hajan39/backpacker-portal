-- SECURITY: enable Row-Level Security on the offer / ownership-transfer tables.
--
-- These tables were created out-of-band (no prior migration) with RLS DISABLED,
-- so anyone with the anon key could read/modify every offer and transfer —
-- including buyer emails and final prices. Supabase flagged this as a critical
-- `rls_disabled_in_public` finding.
--
-- Access model (matches the service layer in listings-service.ts):
--   listing_offers       : buyer or the listing's owner (seller)
--   listing_transfers    : the buyer or the seller of that transfer
--   *_notifications      : the notification's owner only
-- Inserts: buyers create offers; sellers create transfers. Notifications are
-- created server-side (trigger / service role), so no user INSERT policy.
-- Policies are scoped to the `authenticated` role (anon has no access).

-- =====================================================
-- listing_offers
-- =====================================================
alter table public.listing_offers enable row level security;

drop policy if exists "offers_select_participant" on public.listing_offers;
create policy "offers_select_participant" on public.listing_offers
  for select to authenticated
  using (
    auth.uid() = buyer_id
    or auth.uid() = (
      select owner_id from public.listings where id = listing_id
    )
  );

drop policy if exists "offers_insert_buyer" on public.listing_offers;
create policy "offers_insert_buyer" on public.listing_offers
  for insert to authenticated
  with check (auth.uid() = buyer_id);

drop policy if exists "offers_update_participant" on public.listing_offers;
create policy "offers_update_participant" on public.listing_offers
  for update to authenticated
  using (
    auth.uid() = buyer_id
    or auth.uid() = (
      select owner_id from public.listings where id = listing_id
    )
  )
  with check (
    auth.uid() = buyer_id
    or auth.uid() = (
      select owner_id from public.listings where id = listing_id
    )
  );

-- =====================================================
-- listing_transfers
-- =====================================================
alter table public.listing_transfers enable row level security;

drop policy if exists "transfers_select_participant" on public.listing_transfers;
create policy "transfers_select_participant" on public.listing_transfers
  for select to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id);

drop policy if exists "transfers_insert_seller" on public.listing_transfers;
create policy "transfers_insert_seller" on public.listing_transfers
  for insert to authenticated
  with check (auth.uid() = seller_id);

drop policy if exists "transfers_update_participant" on public.listing_transfers;
create policy "transfers_update_participant" on public.listing_transfers
  for update to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

-- =====================================================
-- listing_transfer_notifications
-- =====================================================
alter table public.listing_transfer_notifications enable row level security;

drop policy if exists "transfer_notifications_select_own"
  on public.listing_transfer_notifications;
create policy "transfer_notifications_select_own"
  on public.listing_transfer_notifications
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "transfer_notifications_update_own"
  on public.listing_transfer_notifications;
create policy "transfer_notifications_update_own"
  on public.listing_transfer_notifications
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
