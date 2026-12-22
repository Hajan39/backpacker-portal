-- Create an imported job and its ledger row in one transaction.

create or replace function public.import_job(
  p_external_id text,
  p_source text,
  p_job jsonb,
  p_raw jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_job_id uuid;
  v_status text;
begin
  -- Serialise concurrent imports of the same item.
  perform pg_advisory_xact_lock(
    hashtextextended(p_source || ':' || p_external_id, 0)
  );

  select job_id, status into v_job_id, v_status
  from public.imported_jobs
  where external_id = p_external_id and source = p_source
  for update;

  if v_job_id is not null then
    update public.jobs set valid_until = current_date + 30 where id = v_job_id;
    update public.imported_jobs set last_seen_at = now()
    where external_id = p_external_id and source = p_source;
    return v_job_id;
  end if;

  -- Removed by a person: stays removed.
  if v_status = 'skipped' then
    return null;
  end if;

  insert into public.jobs (
    author_id, title, company, location, description, category, duration,
    employment_type, accommodation, salary, salary_amount, salary_currency,
    salary_frequency, tags, apply_url, latitude, longitude, source, valid_until
  )
  select
    r.author_id, r.title, r.company, r.location, r.description, r.category,
    r.duration, r.employment_type, r.accommodation, r.salary, r.salary_amount,
    r.salary_currency, r.salary_frequency, r.tags, r.apply_url, r.latitude,
    r.longitude, p_source, current_date + 30
  from jsonb_populate_record(null::public.jobs, p_job) r
  returning id into v_job_id;

  insert into public.imported_jobs (
    external_id, source, job_id, title, company, location, description,
    raw_data, status, error_message, last_seen_at
  ) values (
    p_external_id, p_source, v_job_id, p_job ->> 'title', p_job ->> 'company',
    p_job ->> 'location', p_job ->> 'description', p_raw, 'imported', null, now()
  )
  on conflict (external_id, source) do update set
    job_id = excluded.job_id,
    title = excluded.title,
    company = excluded.company,
    location = excluded.location,
    description = excluded.description,
    raw_data = excluded.raw_data,
    status = excluded.status,
    error_message = null,
    last_seen_at = excluded.last_seen_at;

  return v_job_id;
end;
$$;

revoke all on function public.import_job(text, text, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.import_job(text, text, jsonb, jsonb)
  to service_role;

-- A signed-in person deleting an imported job (moderation) must not see it
-- come back on the next import. Scheduled cleanup runs without a user, so jobs
-- it removes by age can be imported again.
create or replace function public.mark_import_removed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    update public.imported_jobs
    set status = 'skipped', error_message = 'Removed by a user'
    where job_id = old.id;
  end if;
  return old;
end;
$$;

revoke all on function public.mark_import_removed()
  from public, anon, authenticated;

drop trigger if exists jobs_mark_import_removed on public.jobs;
create trigger jobs_mark_import_removed
  before delete on public.jobs
  for each row execute function public.mark_import_removed();
