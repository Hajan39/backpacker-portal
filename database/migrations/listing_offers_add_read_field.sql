-- ================================================
-- ADD READ TRACKING TO LISTING OFFERS
-- ================================================
-- Description: Add fields for tracking whether offers have been read
-- Purpose:
--   - Track when buyer views seller's response (accepted/rejected)
--   - Track when seller views new offers
--   - Enable notification badges
-- ================================================

-- Add read_by_buyer field (NULL = not yet decided, TRUE = buyer saw response)
ALTER TABLE listing_offers
ADD COLUMN IF NOT EXISTS read_by_buyer BOOLEAN DEFAULT TRUE;

-- Add read_by_seller field (FALSE = new offer not yet viewed by seller)
ALTER TABLE listing_offers
ADD COLUMN IF NOT EXISTS read_by_seller BOOLEAN DEFAULT FALSE;

-- Add updated_at timestamp for tracking changes
ALTER TABLE listing_offers
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_listing_offers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS listing_offers_updated_at_trigger ON listing_offers;

CREATE TRIGGER listing_offers_updated_at_trigger
  BEFORE UPDATE ON listing_offers
  FOR EACH ROW
  EXECUTE FUNCTION update_listing_offers_updated_at();

-- Create function to mark offers as read by seller
CREATE OR REPLACE FUNCTION mark_offer_read_by_seller(
  p_offer_id UUID,
  p_seller_id UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE listing_offers
  SET read_by_seller = TRUE
  WHERE id = p_offer_id
    AND listing_id IN (
      SELECT id FROM listings WHERE owner_id = p_seller_id
    );
END;
$$;

-- Create function to mark offer as read by buyer
CREATE OR REPLACE FUNCTION mark_offer_read_by_buyer(
  p_offer_id UUID,
  p_buyer_id UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE listing_offers
  SET read_by_buyer = TRUE
  WHERE id = p_offer_id
    AND buyer_id = p_buyer_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION mark_offer_read_by_seller(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION mark_offer_read_by_buyer(UUID, UUID) TO authenticated;

-- Update existing offers:
-- - Pending offers: read_by_seller = FALSE (seller hasn't seen them yet)
-- - Accepted/Rejected offers: read_by_buyer = FALSE (buyer needs to see response)
UPDATE listing_offers
SET 
  read_by_seller = CASE 
    WHEN status = 'pending' THEN FALSE
    ELSE TRUE
  END,
  read_by_buyer = CASE
    WHEN status IN ('accepted', 'rejected') THEN FALSE
    ELSE TRUE
  END
WHERE read_by_seller IS NULL OR read_by_buyer IS NULL;

-- Verification
DO $$
BEGIN
  RAISE NOTICE '✓ Read tracking fields added to listing_offers';
  RAISE NOTICE '✓ Triggers and functions created';
  RAISE NOTICE '✓ Existing offers updated';
END $$;

