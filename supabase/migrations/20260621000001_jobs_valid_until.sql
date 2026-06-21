ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS valid_until date;

COMMENT ON COLUMN public.jobs.valid_until IS 'Optional expiry date set by the poster. NULL = no explicit expiry.';
