-- Migration: Create imported_jobs table for tracking external job imports
-- This table stores scraped jobs and tracks their import status

-- Create imported_jobs table
CREATE TABLE IF NOT EXISTS imported_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'backpackerboard',
    job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    company TEXT,
    location TEXT,
    description TEXT,
    raw_data JSONB NOT NULL,
    imported_at TIMESTAMPTZ DEFAULT NOW(),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'imported', 'failed', 'skipped')),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint to prevent duplicate imports
    CONSTRAINT unique_external_job UNIQUE (external_id, source)
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_imported_jobs_external_id ON imported_jobs(external_id);
CREATE INDEX IF NOT EXISTS idx_imported_jobs_source ON imported_jobs(source);
CREATE INDEX IF NOT EXISTS idx_imported_jobs_status ON imported_jobs(status);
CREATE INDEX IF NOT EXISTS idx_imported_jobs_imported_at ON imported_jobs(imported_at DESC);
CREATE INDEX IF NOT EXISTS idx_imported_jobs_job_id ON imported_jobs(job_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_imported_jobs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS trigger_imported_jobs_updated_at ON imported_jobs;
CREATE TRIGGER trigger_imported_jobs_updated_at
    BEFORE UPDATE ON imported_jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_imported_jobs_updated_at();

-- RLS Policies (only admins can manage imported jobs)
ALTER TABLE imported_jobs ENABLE ROW LEVEL SECURITY;

-- Allow admins to read all imported jobs
CREATE POLICY "Admins can read imported jobs"
    ON imported_jobs
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'ADMIN'
        )
    );

-- Allow admins to insert imported jobs
CREATE POLICY "Admins can insert imported jobs"
    ON imported_jobs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'ADMIN'
        )
    );

-- Allow admins to update imported jobs
CREATE POLICY "Admins can update imported jobs"
    ON imported_jobs
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'ADMIN'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'ADMIN'
        )
    );

-- Allow admins to delete imported jobs
CREATE POLICY "Admins can delete imported jobs"
    ON imported_jobs
    FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'ADMIN'
        )
    );

-- Allow service role full access (for background import scripts)
CREATE POLICY "Service role can manage imported jobs"
    ON imported_jobs
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Add comment to table
COMMENT ON TABLE imported_jobs IS 'Tracks jobs imported from external sources like BackpackerBoard';
COMMENT ON COLUMN imported_jobs.external_id IS 'Unique identifier from the source website';
COMMENT ON COLUMN imported_jobs.source IS 'Source website identifier (e.g., backpackerboard)';
COMMENT ON COLUMN imported_jobs.job_id IS 'Reference to the created job in our system (if imported)';
COMMENT ON COLUMN imported_jobs.raw_data IS 'Original scraped data in JSON format';
COMMENT ON COLUMN imported_jobs.status IS 'Import status: pending, imported, failed, or skipped';
