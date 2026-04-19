-- Users Policies (formerly user_profiles - table is now "users")
-- Users can view and update their own profiles
-- Community-visible profiles can be viewed by anyone

-- Allow users to view their own profile
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

-- Allow anyone to view community-visible profiles
CREATE POLICY "Anyone can view community profiles" ON public.users
  FOR SELECT USING (is_visible_in_community = true);

-- Allow users to insert their own profile
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow users to delete their own profile (soft delete)
CREATE POLICY "Users can delete own profile" ON public.users
  FOR DELETE USING (auth.uid() = id);
