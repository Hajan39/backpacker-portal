-- Applications Table RLS Policies
-- This ensures proper access control for job applications

-- Enable RLS on applications table (if not already enabled)
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own applications
CREATE POLICY "Users can view own applications"
ON applications
FOR SELECT
USING (auth.uid() = applicant_id);

-- Policy: Users can view applications for jobs they own
CREATE POLICY "Job owners can view applications"
ON applications
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM jobs
    WHERE jobs.id = applications.job_id
    AND jobs.author_id = auth.uid()
  )
);

-- Policy: Authenticated users can create applications
CREATE POLICY "Authenticated users can apply for jobs"
ON applications
FOR INSERT
WITH CHECK (auth.uid() = applicant_id);

-- Policy: Applicants can update their own applications (e.g., withdraw)
CREATE POLICY "Applicants can update own applications"
ON applications
FOR UPDATE
USING (auth.uid() = applicant_id)
WITH CHECK (auth.uid() = applicant_id);

-- Policy: Job owners can update application status
CREATE POLICY "Job owners can update application status"
ON applications
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM jobs
    WHERE jobs.id = applications.job_id
    AND jobs.author_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM jobs
    WHERE jobs.id = applications.job_id
    AND jobs.author_id = auth.uid()
  )
);

-- Policy: Applicants can delete their own applications
CREATE POLICY "Applicants can delete own applications"
ON applications
FOR DELETE
USING (auth.uid() = applicant_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_applications_applicant_id ON applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_created_at ON applications(created_at DESC);

-- Add composite index for common queries
CREATE INDEX IF NOT EXISTS idx_applications_job_applicant ON applications(job_id, applicant_id);
