-- Applications Policies
-- Job applicants can view their own applications
-- Job owners can view applications for their jobs

-- Allow applicants to view their own applications
CREATE POLICY "Applicants can view their applications" ON public.applications
  FOR SELECT USING (auth.uid() = applicant_id);

-- Allow job owners to view applications for their jobs
CREATE POLICY "Job owners can view applications for their jobs" ON public.applications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.jobs
      WHERE jobs.id = applications.job_id
      AND jobs.user_id = auth.uid()
    )
  );

-- Allow users to create applications for jobs
CREATE POLICY "Users can create applications" ON public.applications
  FOR INSERT WITH CHECK (auth.uid() = applicant_id);

-- Allow applicants to update their own applications (e.g., withdraw)
CREATE POLICY "Applicants can update their applications" ON public.applications
  FOR UPDATE USING (auth.uid() = applicant_id)
  WITH CHECK (auth.uid() = applicant_id);

-- Allow job owners to update application status
CREATE POLICY "Job owners can update application status" ON public.applications
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.jobs
      WHERE jobs.id = applications.job_id
      AND jobs.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.jobs
      WHERE jobs.id = applications.job_id
      AND jobs.user_id = auth.uid()
    )
  );

-- Allow applicants to delete their own applications
CREATE POLICY "Applicants can delete their applications" ON public.applications
  FOR DELETE USING (auth.uid() = applicant_id);
