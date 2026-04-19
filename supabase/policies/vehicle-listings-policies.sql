-- Listings Policies (formerly vehicle_listings - now unified "listings" table)
-- Anyone can view listings with status = 'active'
-- Only authenticated users can create listings
-- Only listing owners (owner_id) can update/delete their listings

-- Allow anyone to view active listings
CREATE POLICY "Anyone can view active listings" ON public.listings
  FOR SELECT USING (status = 'active');

-- Allow authenticated users to view all their own listings (including drafts)
CREATE POLICY "Owners can view all own listings" ON public.listings
  FOR SELECT USING (auth.uid() = owner_id);

-- Allow authenticated users to create listings
CREATE POLICY "Authenticated users can create listings" ON public.listings
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = owner_id);

-- Allow listing owners to update their listings
CREATE POLICY "Listing owners can update their listings" ON public.listings
  FOR UPDATE USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Allow listing owners to delete their listings
CREATE POLICY "Listing owners can delete their listings" ON public.listings
  FOR DELETE USING (auth.uid() = owner_id);
