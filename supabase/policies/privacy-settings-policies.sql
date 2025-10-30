-- Privacy Settings Policies
-- Users can only access and modify their own privacy settings

-- Allow users to view their own privacy settings
CREATE POLICY "Users can view their privacy settings" ON public.privacy_settings
  FOR SELECT USING (auth.uid() = user_id);

-- Allow users to create their privacy settings
CREATE POLICY "Users can create their privacy settings" ON public.privacy_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to update their privacy settings
CREATE POLICY "Users can update their privacy settings" ON public.privacy_settings
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their privacy settings
CREATE POLICY "Users can delete their privacy settings" ON public.privacy_settings
  FOR DELETE USING (auth.uid() = user_id);
