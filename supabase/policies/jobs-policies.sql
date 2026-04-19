-- Jobs Policies
-- Anyone can view jobs (no is_active column - all published jobs are visible)
-- Only authenticated users can create jobs
-- Only job owners (author_id) can update/delete their jobs

-- Allow anyone to view jobs
CREATE POLICY "Anyone can view jobs" ON public.jobs
  FOR SELECT USING (true);

-- Allow authenticated users to create jobs
CREATE POLICY "Authenticated users can create jobs" ON public.jobs
  FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = author_id);

-- Allow job owners to update their jobs
CREATE POLICY "Job owners can update their jobs" ON public.jobs
  FOR UPDATE USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- Allow job owners to delete their jobs
CREATE POLICY "Job owners can delete their jobs" ON public.jobs
  FOR DELETE USING (auth.uid() = author_id);
