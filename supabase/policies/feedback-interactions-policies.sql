-- Feedback Comments & Votes Policies

-- =====================================================
-- FEEDBACK COMMENTS
-- =====================================================

-- Anyone can view feedback comments
CREATE POLICY "Anyone can view feedback comments" ON public.feedback_comments
  FOR SELECT USING (true);

-- Authenticated users can create comments
CREATE POLICY "Authenticated users can create feedback comments" ON public.feedback_comments
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Users can update their own comments
CREATE POLICY "Users can update their feedback comments" ON public.feedback_comments
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own comments
CREATE POLICY "Users can delete their feedback comments" ON public.feedback_comments
  FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- FEEDBACK VOTES
-- =====================================================

-- Anyone can view feedback votes (for counting)
CREATE POLICY "Anyone can view feedback votes" ON public.feedback_votes
  FOR SELECT USING (true);

-- Authenticated users can create votes
CREATE POLICY "Authenticated users can create feedback votes" ON public.feedback_votes
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Users can update their own votes (change vote type)
CREATE POLICY "Users can update their feedback votes" ON public.feedback_votes
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own votes (un-vote)
CREATE POLICY "Users can delete their feedback votes" ON public.feedback_votes
  FOR DELETE USING (auth.uid() = user_id);
