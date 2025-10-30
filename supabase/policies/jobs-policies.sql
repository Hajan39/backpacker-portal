-- Jobs Policies
-- Anyone can view active jobs
-- Only authenticated users can create jobs
-- Only job owners can update/delete their jobs

-- Allow anyone to view active jobs
CREATE POLICY "Anyone can view active jobs" ON public.jobs
  FOR SELECT USING (is_active = true);

-- Allow authenticated users to view all jobs (including their own inactive ones)
CREATE POLICY "Users can view all jobs" ON public.jobs
  FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to create jobs
CREATE POLICY "Authenticated users can create jobs" ON public.jobs
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Allow job owners to update their jobs
CREATE POLICY "Job owners can update their jobs" ON public.jobs
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow job owners to delete their jobs
CREATE POLICY "Job owners can delete their jobs" ON public.jobs
  FOR DELETE USING (auth.uid() = user_id);
