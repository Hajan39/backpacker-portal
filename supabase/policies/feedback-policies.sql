-- Feedback Policies
-- Anyone can view feedback, authenticated users can create/update/delete their own

-- Allow anyone to view feedback
CREATE POLICY "Anyone can view feedback" ON public.feedback
  FOR SELECT USING (true);

-- Allow authenticated users to create feedback
CREATE POLICY "Authenticated users can create feedback" ON public.feedback
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Allow users to update their own feedback
CREATE POLICY "Users can update their feedback" ON public.feedback
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own feedback
CREATE POLICY "Users can delete their feedback" ON public.feedback
  FOR DELETE USING (auth.uid() = user_id);
