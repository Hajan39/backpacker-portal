-- Supporting indexes for foreign keys found by Supabase Performance Advisor.
-- These also accelerate the corresponding ownership and cleanup lookups.
CREATE INDEX IF NOT EXISTS idx_employers_created_by
  ON public.employers (created_by);
CREATE INDEX IF NOT EXISTS idx_listing_transfer_notifications_transfer_id
  ON public.listing_transfer_notifications (transfer_id);
CREATE INDEX IF NOT EXISTS idx_listing_transfer_notifications_user_id
  ON public.listing_transfer_notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_listing_transfers_offer_id
  ON public.listing_transfers (offer_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_user_id
  ON public.newsletter_subscribers (user_id);
