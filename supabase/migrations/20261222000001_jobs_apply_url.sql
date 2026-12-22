-- Link back to the original posting for imported jobs.
--
-- Imported jobs had no way to actually apply: the detail page offered an
-- in-app application addressed to the import account. The source URL was only
-- kept inside imported_jobs.raw_data, which the public cannot read.

alter table public.jobs add column if not exists apply_url text;

comment on column public.jobs.apply_url is
  'External URL where candidates apply (original posting). Null for jobs posted by users, who are contacted in-app.';

-- Backfill from the import log.
update public.jobs j
set apply_url = i.raw_data ->> 'sourceUrl'
from public.imported_jobs i
where i.job_id = j.id
  and j.apply_url is null
  and i.raw_data ->> 'sourceUrl' ~* '^https?://';
