-- Reviews Policies
-- Anyone can view reviews
-- Authenticated users can create reviews for others
-- Reviewers can update/delete their own reviews

-- Allow anyone to view reviews
CREATE POLICY "Anyone can view reviews" ON public.reviews
  FOR SELECT USING (true);

-- Allow authenticated users to create reviews (cannot review yourself)
CREATE POLICY "Authenticated users can create reviews" ON public.reviews
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated'
    AND auth.uid() = reviewer_id
    AND auth.uid() != reviewed_id
  );

-- Allow reviewers to update their own reviews
CREATE POLICY "Reviewers can update their reviews" ON public.reviews
  FOR UPDATE USING (auth.uid() = reviewer_id)
  WITH CHECK (auth.uid() = reviewer_id);

-- Allow reviewers to delete their own reviews
CREATE POLICY "Reviewers can delete their reviews" ON public.reviews
  FOR DELETE USING (auth.uid() = reviewer_id);
