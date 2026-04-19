-- Listing-related tables policies
-- Covers: listing_offers, listing_sales, listing_locations,
--         listing_vehicle_details, listing_transfers, listing_transfer_notifications

-- =====================================================
-- LISTING OFFERS
-- =====================================================

-- Buyers can view their own offers
CREATE POLICY "Buyers can view their offers" ON public.listing_offers
  FOR SELECT USING (auth.uid() = buyer_id);

-- Listing owners can view offers on their listings
CREATE POLICY "Listing owners can view offers" ON public.listing_offers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_offers.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

-- Authenticated users can create offers
CREATE POLICY "Authenticated users can create offers" ON public.listing_offers
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = buyer_id);

-- Listing owners can update offer status (accept/reject)
CREATE POLICY "Listing owners can update offers" ON public.listing_offers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_offers.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

-- Buyers can update their own offers (e.g., mark as read)
CREATE POLICY "Buyers can update their offers" ON public.listing_offers
  FOR UPDATE USING (auth.uid() = buyer_id);

-- Buyers can delete (withdraw) their own offers
CREATE POLICY "Buyers can delete their offers" ON public.listing_offers
  FOR DELETE USING (auth.uid() = buyer_id);

-- =====================================================
-- LISTING SALES
-- =====================================================

-- Anyone can view sales for active listings (price info)
CREATE POLICY "Anyone can view listing sales" ON public.listing_sales
  FOR SELECT USING (true);

-- Listing owners can create sales
CREATE POLICY "Listing owners can create sales" ON public.listing_sales
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_sales.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

-- Listing owners can update their sales
CREATE POLICY "Listing owners can update sales" ON public.listing_sales
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_sales.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

-- =====================================================
-- LISTING LOCATIONS
-- =====================================================

-- Anyone can view listing locations
CREATE POLICY "Anyone can view listing locations" ON public.listing_locations
  FOR SELECT USING (true);

-- Listing owners can manage locations
CREATE POLICY "Listing owners can create locations" ON public.listing_locations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_locations.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

CREATE POLICY "Listing owners can update locations" ON public.listing_locations
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_locations.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

CREATE POLICY "Listing owners can delete locations" ON public.listing_locations
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_locations.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

-- =====================================================
-- LISTING VEHICLE DETAILS
-- =====================================================

-- Anyone can view vehicle details
CREATE POLICY "Anyone can view vehicle details" ON public.listing_vehicle_details
  FOR SELECT USING (true);

-- Listing owners can manage vehicle details
CREATE POLICY "Listing owners can create vehicle details" ON public.listing_vehicle_details
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_vehicle_details.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

CREATE POLICY "Listing owners can update vehicle details" ON public.listing_vehicle_details
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.listings
      WHERE listings.id = listing_vehicle_details.listing_id
      AND listings.owner_id = auth.uid()
    )
  );

-- =====================================================
-- LISTING TRANSFERS
-- =====================================================

-- Transfer participants can view their transfers
CREATE POLICY "Buyers can view their transfers" ON public.listing_transfers
  FOR SELECT USING (auth.uid() = buyer_id);

CREATE POLICY "Sellers can view their transfers" ON public.listing_transfers
  FOR SELECT USING (auth.uid() = seller_id);

-- Listing owners (sellers) can create transfers
CREATE POLICY "Sellers can create transfers" ON public.listing_transfers
  FOR INSERT WITH CHECK (auth.uid() = seller_id);

-- Both buyer and seller can update transfer (confirm)
CREATE POLICY "Transfer participants can update transfers" ON public.listing_transfers
  FOR UPDATE USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

-- =====================================================
-- LISTING TRANSFER NOTIFICATIONS
-- =====================================================

-- Users can view their own notifications
CREATE POLICY "Users can view their transfer notifications" ON public.listing_transfer_notifications
  FOR SELECT USING (auth.uid() = user_id);

-- System creates notifications (via seller/buyer actions)
CREATE POLICY "Authenticated users can create transfer notifications" ON public.listing_transfer_notifications
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Users can mark their notifications as read
CREATE POLICY "Users can update their transfer notifications" ON public.listing_transfer_notifications
  FOR UPDATE USING (auth.uid() = user_id);
