-- Vehicle Listings Policies
-- Similar to jobs but for vehicle marketplace

-- Allow anyone to view active vehicle listings
CREATE POLICY "Anyone can view active vehicle listings" ON public.vehicle_listings
  FOR SELECT USING (is_active = true);

-- Allow authenticated users to view all listings (including their own inactive ones)
CREATE POLICY "Users can view all vehicle listings" ON public.vehicle_listings
  FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to create vehicle listings
CREATE POLICY "Authenticated users can create vehicle listings" ON public.vehicle_listings
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Allow listing owners to update their listings
CREATE POLICY "Listing owners can update their listings" ON public.vehicle_listings
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow listing owners to delete their listings
CREATE POLICY "Listing owners can delete their listings" ON public.vehicle_listings
  FOR DELETE USING (auth.uid() = user_id);
