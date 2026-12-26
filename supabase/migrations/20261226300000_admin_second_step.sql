-- An administrator who paired an authenticator app has to enter its code: with
-- the password alone the account has no more rights than any member. Whoever has
-- not paired one yet keeps the rights, so nobody is locked out by this.
-- Changes no rows.
--
-- Lost phone: in the SQL editor of Supabase
--   delete from auth.mfa_factors where user_id = '...';
-- Going back: is_admin without the last line.

create function private.second_step_done() returns boolean
language sql stable security definer set search_path to ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f
                   where f.user_id = (select auth.uid()) and f.status::text = 'verified');
$$;
revoke all on function private.second_step_done() from public, anon, authenticated;

create or replace function public.is_admin(user_id uuid) returns boolean
language sql stable security definer set search_path to ''
as $$
  select (select auth.uid()) is not null
    and user_id = (select auth.uid())
    and exists (select 1 from public.users u
                where u.id = (select auth.uid()) and u.role = 'ADMIN')
    and private.second_step_done();
$$;

-- These looked at the role by themselves.
alter policy "Admins can read imported jobs" on public.imported_jobs
  using (public.is_admin((select auth.uid())));
alter policy "Admins can delete imported jobs" on public.imported_jobs
  using (public.is_admin((select auth.uid())));
alter policy "Admins can insert imported jobs" on public.imported_jobs
  with check (public.is_admin((select auth.uid())));
alter policy "Admins can update imported jobs" on public.imported_jobs
  using (public.is_admin((select auth.uid())))
  with check (public.is_admin((select auth.uid())));
alter policy jobs_delete_author_or_admin on public.jobs
  using ((select auth.uid()) = author_id or public.is_admin((select auth.uid())));
alter policy jobs_update_author_or_admin on public.jobs
  using ((select auth.uid()) = author_id or public.is_admin((select auth.uid())))
  with check ((select auth.uid()) = author_id or public.is_admin((select auth.uid())));

create or replace function public.remove_job(p_job_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $$
declare
  job record;
  applicant uuid;
begin
  select j.id, j.author_id, j.closed_at, left(j.title, 120) as title into job
  from public.jobs j
  where j.id = p_job_id and (
    j.author_id = auth.uid()
    or public.is_admin((select auth.uid()))
  )
  for update;
  if job.id is null then
    raise exception 'Job not found' using errcode = '42501';
  end if;

  if not exists (select 1 from public.applications a where a.job_id = job.id) then
    delete from public.jobs j where j.id = job.id;
    return;
  end if;
  if job.closed_at is not null then
    return;
  end if;
  -- The date takes the ad off every public list.
  update public.jobs j
  set closed_at = now(), valid_until = current_date - 1
  where j.id = job.id;
  for applicant in
    select a.applicant_id from public.applications a
    where a.job_id = job.id and upper(a.status) = 'PENDING'
  loop
    perform public.notify_member(applicant, 'job_closed:' || job.id, 'job_closed',
      jsonb_build_object('title', job.title), '/me/applications');
  end loop;
end;
$$;
