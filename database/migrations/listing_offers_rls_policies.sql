-- ================================================
-- LISTING OFFERS RLS POLICIES
-- ================================================
-- Description: Row Level Security policies for listing_offers table
-- Purpose:
--   - Allow buyers to create offers
--   - Allow buyers to view their own offers
--   - Allow sellers to view offers on their listings
--   - Allow sellers to update offer status (accept/reject)
-- ================================================

-- ================================================
-- 1. ENABLE RLS
-- ================================================

ALTER TABLE listing_offers ENABLE ROW LEVEL SECURITY;

-- ================================================
-- 2. DROP EXISTING POLICIES (if any)
-- ================================================

DROP POLICY IF EXISTS "Buyers can view own offers" ON listing_offers;
DROP POLICY IF EXISTS "Sellers can view offers on own listings" ON listing_offers;
DROP POLICY IF EXISTS "Authenticated users can create offers" ON listing_offers;
DROP POLICY IF EXISTS "Buyers can update own offers" ON listing_offers;
DROP POLICY IF EXISTS "Sellers can update offer status" ON listing_offers;
DROP POLICY IF EXISTS "Buyers can delete own offers" ON listing_offers;

-- ================================================
-- 3. CREATE POLICIES
-- ================================================

-- Policy: Buyers can view their own offers
CREATE POLICY "Buyers can view own offers"
ON listing_offers
FOR SELECT
USING (auth.uid() = buyer_id);

-- Policy: Sellers can view offers on their listings
CREATE POLICY "Sellers can view offers on own listings"
ON listing_offers
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id = listing_offers.listing_id
    AND listings.owner_id = auth.uid()
  )
);

-- Policy: Authenticated users can create offers
-- (must be logged in and must be the buyer)
CREATE POLICY "Authenticated users can create offers"
ON listing_offers
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND auth.uid() = buyer_id
  AND auth.uid() != (
    SELECT owner_id FROM listings WHERE id = listing_id
  )
);

-- Policy: Buyers can update their own pending offers
-- (e.g., change price, message, or withdraw)
CREATE POLICY "Buyers can update own offers"
ON listing_offers
FOR UPDATE
USING (
  auth.uid() = buyer_id
  AND status = 'pending'
)
WITH CHECK (
  auth.uid() = buyer_id
  AND status IN ('pending', 'withdrawn')
);

-- Policy: Sellers can update offer status on their listings
-- (accept, reject, counter-offer)
CREATE POLICY "Sellers can update offer status"
ON listing_offers
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id = listing_offers.listing_id
    AND listings.owner_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id = listing_offers.listing_id
    AND listings.owner_id = auth.uid()
  )
);

-- Policy: Buyers can delete their own pending offers
CREATE POLICY "Buyers can delete own offers"
ON listing_offers
FOR DELETE
USING (
  auth.uid() = buyer_id
  AND status = 'pending'
);

-- ================================================
-- 4. CREATE INDEXES FOR PERFORMANCE
-- ================================================

CREATE INDEX IF NOT EXISTS idx_listing_offers_buyer_id 
  ON listing_offers(buyer_id);

CREATE INDEX IF NOT EXISTS idx_listing_offers_listing_id 
  ON listing_offers(listing_id);

CREATE INDEX IF NOT EXISTS idx_listing_offers_status 
  ON listing_offers(status);

CREATE INDEX IF NOT EXISTS idx_listing_offers_created_at 
  ON listing_offers(created_at DESC);

-- Composite index for checking duplicate offers
CREATE INDEX IF NOT EXISTS idx_listing_offers_listing_buyer 
  ON listing_offers(listing_id, buyer_id) 
  WHERE status = 'pending';

-- ================================================
-- 5. VERIFY POLICIES
-- ================================================

DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO policy_count
  FROM pg_policies
  WHERE tablename = 'listing_offers'
    AND schemaname = 'public';
  
  RAISE NOTICE '✓ Number of policies on listing_offers: %', policy_count;
  
  IF policy_count < 5 THEN
    RAISE WARNING '⚠ Expected at least 5 policies, found %', policy_count;
  ELSE
    RAISE NOTICE '✓ RLS policies created successfully!';
  END IF;
END $$;

-- ================================================
-- 6. LIST ALL POLICIES (for verification)
-- ================================================

SELECT 
  policyname AS "Policy Name",
  cmd AS "Command",
  CASE 
    WHEN permissive = 'PERMISSIVE' THEN '✓ Permissive'
    ELSE '✗ Restrictive'
  END AS "Type"
FROM pg_policies
WHERE tablename = 'listing_offers'
  AND schemaname = 'public'
ORDER BY cmd, policyname;

