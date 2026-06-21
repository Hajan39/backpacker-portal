ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS latitude  FLOAT8,
  ADD COLUMN IF NOT EXISTS longitude FLOAT8;

CREATE INDEX IF NOT EXISTS jobs_coords_idx
  ON public.jobs (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
