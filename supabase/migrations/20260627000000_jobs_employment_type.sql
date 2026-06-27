-- Add a dedicated employment_type column so `duration` can hold contract
-- *length* only. Scrapers previously stored FULL_TIME/PART_TIME in `duration`,
-- which is not one of the app's duration buckets (1-3 months / 3-6 months /
-- 6+ months / permanent) and so was unfilterable and broke the edit form.

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS employment_type text;

COMMENT ON COLUMN public.jobs.employment_type IS 'Work-hours type: FULL_TIME or PART_TIME. NULL = unspecified. Distinct from duration (contract length).';

-- Backfill: move FULL_TIME/PART_TIME out of duration into employment_type,
-- then reset those rows to a valid duration bucket.
UPDATE public.jobs
SET employment_type = duration
WHERE duration IN ('FULL_TIME', 'PART_TIME')
  AND employment_type IS NULL;

UPDATE public.jobs
SET duration = 'permanent'
WHERE duration IN ('FULL_TIME', 'PART_TIME');

-- Normalize the invalid "OTHER" category to the new lowercase "other" bucket.
UPDATE public.jobs
SET category = 'other'
WHERE category = 'OTHER';
