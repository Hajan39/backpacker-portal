-- SECURITY: the last two tables flagged by rls_disabled_in_public.
--
-- `jobs`          — RLS was never enabled: anyone with the anon key could edit
--                   or delete any job listing. Jobs are public content, so reads
--                   stay open, but writes are restricted to the author (or an
--                   admin). The scraper writes via the service role (bypasses RLS).
-- `imported_jobs` — its original migration (20260112) was bootstrap-marked as
--                   applied but never actually run by the migration workflow, so
--                   neither RLS nor its policies exist in prod. Re-applied here.

-- =====================================================
-- jobs — public read, author/admin write
-- =====================================================
alter table public.jobs enable row level security;

drop policy if exists "jobs_public_read" on public.jobs;
create policy "jobs_public_read" on public.jobs
  for select
  using (true);

drop policy if exists "jobs_insert_author" on public.jobs;
create policy "jobs_insert_author" on public.jobs
  for insert to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "jobs_update_author_or_admin" on public.jobs;
create policy "jobs_update_author_or_admin" on public.jobs
  for update to authenticated
  using (
    auth.uid() = author_id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'ADMIN'
    )
  )
  with check (
    auth.uid() = author_id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'ADMIN'
    )
  );

drop policy if exists "jobs_delete_author_or_admin" on public.jobs;
create policy "jobs_delete_author_or_admin" on public.jobs
  for delete to authenticated
  using (
    auth.uid() = author_id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'ADMIN'
    )
  );

-- =====================================================
-- imported_jobs — admin-only (service role bypasses RLS)
-- =====================================================
alter table public.imported_jobs enable row level security;

drop policy if exists "Admins can read imported jobs" on public.imported_jobs;
create policy "Admins can read imported jobs" on public.imported_jobs
  for select to authenticated
  using (
    exists (
      select 1 from public.users
      where users.id = auth.uid() and users.role = 'ADMIN'
    )
  );

drop policy if exists "Admins can insert imported jobs" on public.imported_jobs;
create policy "Admins can insert imported jobs" on public.imported_jobs
  for insert to authenticated
  with check (
    exists (
      select 1 from public.users
      where users.id = auth.uid() and users.role = 'ADMIN'
    )
  );

drop policy if exists "Admins can update imported jobs" on public.imported_jobs;
create policy "Admins can update imported jobs" on public.imported_jobs
  for update to authenticated
  using (
    exists (
      select 1 from public.users
      where users.id = auth.uid() and users.role = 'ADMIN'
    )
  )
  with check (
    exists (
      select 1 from public.users
      where users.id = auth.uid() and users.role = 'ADMIN'
    )
  );

drop policy if exists "Admins can delete imported jobs" on public.imported_jobs;
create policy "Admins can delete imported jobs" on public.imported_jobs
  for delete to authenticated
  using (
    exists (
      select 1 from public.users
      where users.id = auth.uid() and users.role = 'ADMIN'
    )
  );

drop policy if exists "Service role can manage imported jobs" on public.imported_jobs;
create policy "Service role can manage imported jobs" on public.imported_jobs
  for all to service_role
  using (true)
  with check (true);
