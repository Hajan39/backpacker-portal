-- Imported jobs: remember the source (attribution), track when the feed last
-- listed an item, and give every imported job an expiry date.

alter table public.jobs add column if not exists source text;

comment on column public.jobs.source is
  'Importer source (adzuna, remoteok, coolworks, ...) for attribution. NULL for jobs posted by members.';

alter table public.imported_jobs
  add column if not exists last_seen_at timestamptz;

update public.jobs j
set source = i.source
from public.imported_jobs i
where i.job_id = j.id
  and j.source is null;

-- Member-posted jobs have no imported_jobs row and are left alone.
update public.jobs j
set valid_until = (j.created_at + interval '30 days')::date
where j.valid_until is null
  and j.created_at is not null
  and exists (select 1 from public.imported_jobs i where i.job_id = j.id);
