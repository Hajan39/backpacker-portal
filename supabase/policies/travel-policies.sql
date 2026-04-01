-- Travel Logs & Plans Policies

-- =====================================================
-- TRAVEL LOGS
-- =====================================================

-- Anyone can view public travel logs
CREATE POLICY "Anyone can view public travel logs" ON public.travel_logs
  FOR SELECT USING (visibility = 'public');

-- Users can view their own travel logs (any visibility)
CREATE POLICY "Users can view own travel logs" ON public.travel_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Authenticated users can create travel logs
CREATE POLICY "Authenticated users can create travel logs" ON public.travel_logs
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Users can update their own travel logs
CREATE POLICY "Users can update own travel logs" ON public.travel_logs
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own travel logs
CREATE POLICY "Users can delete own travel logs" ON public.travel_logs
  FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- TRAVEL PLANS
-- =====================================================

-- Users can view their own travel plans
CREATE POLICY "Users can view own travel plans" ON public.travel_plans
  FOR SELECT USING (auth.uid() = owner_id);

-- Plan participants can view shared plans
CREATE POLICY "Participants can view shared travel plans" ON public.travel_plans
  FOR SELECT USING (auth.uid() = ANY(participant_ids));

-- Anyone can view public travel plans
CREATE POLICY "Anyone can view public travel plans" ON public.travel_plans
  FOR SELECT USING (visibility = 'public');

-- Authenticated users can create travel plans
CREATE POLICY "Authenticated users can create travel plans" ON public.travel_plans
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = owner_id);

-- Plan owners can update their plans
CREATE POLICY "Owners can update travel plans" ON public.travel_plans
  FOR UPDATE USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Plan owners can delete their plans
CREATE POLICY "Owners can delete travel plans" ON public.travel_plans
  FOR DELETE USING (auth.uid() = owner_id);
