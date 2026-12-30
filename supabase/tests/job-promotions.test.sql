-- Highlighted jobs: who sees them, until when, and who sets them.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(18);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'employer@example.test', now()),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'employer@example.test', 'Employer'),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', 'Admin')
  on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = '00000000-0000-4000-8000-000000000003';
insert into public.jobs (id, title, company, location, description, category, duration, salary, author_id, source, listed, valid_until)
select ('00000000-0000-4000-8000-0000000000a' || n)::uuid, title, 'Farm', 'Nelson', 'Picking', 'agriculture',
  'seasonal', 25, '00000000-0000-4000-8000-000000000001', source, listed, until
from (values (1, 'Fine', null, true, null::date), (2, 'Imported', 'other.example', true, null),
  (3, 'Hidden', null, false, null), (4, 'Expired', null, true, current_date - 1))
  t (n, title, source, listed, until);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select lives_ok($$select public.admin_promote_job('00000000-0000-4000-8000-0000000000a1', current_date, '2026-001')$$,
  'an administrator highlights a job');
select lives_ok($$select public.admin_promote_job('00000000-0000-4000-8000-0000000000a1', current_date + 7)$$,
  'and prolongs it');
select results_eq('select title, ends_on, on_site from public.admin_job_promotions()',
  $$values ('Fine', current_date + 7, true)$$, 'one row for one job');
select throws_ok(format('select public.admin_promote_job(%L, current_date + %s)', id, days), '23514', problem, why)
from (values
  ('00000000-0000-4000-8000-0000000000a2', 1, 'job_imported', 'not a job of another site'),
  ('00000000-0000-4000-8000-0000000000a3', 1, 'job_not_listed', 'not a job that was taken down'),
  ('00000000-0000-4000-8000-0000000000a4', 1, 'job_not_listed', 'not one that is over'),
  ('00000000-0000-4000-8000-0000000000a1', -1, 'job_until', 'not into the past'),
  ('00000000-0000-4000-8000-0000000000a1', 400, 'job_until', 'not for years'),
  ('00000000-0000-4000-8000-0000000000af', 1, 'job_missing', 'not a job that does not exist')
) t (id, days, problem, why);
select is((select note from public.admin_history() where action = 'job_promoted' order by id limit 1),
  current_date::text || ', 2026-001', 'the invoice is in the log');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select is((select count(job_id) from public.job_promotions), 1::bigint, 'a member sees that it is highlighted');
select throws_ok($$select public.admin_promote_job('00000000-0000-4000-8000-0000000000a1', current_date + 30)$$,
  '42501', null, 'the employer does not prolong it');
select throws_ok('select * from public.admin_job_promotions()', '42501', null, 'nor reads the list');
select throws_ok($$insert into public.job_promotions (job_id, ends_on)
  values ('00000000-0000-4000-8000-0000000000a1', current_date)$$, '42501', null, 'nor writes around it');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(job_id) from public.job_promotions), 1::bigint, 'a guest sees it as well');
reset role;
update public.job_promotions set starts_on = current_date - 1, ends_on = current_date - 1;
set local role anon;
select is((select count(job_id) from public.job_promotions), 0::bigint, 'after the last day nobody does');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select lives_ok($$select public.admin_promote_job('00000000-0000-4000-8000-0000000000a1', null)$$, 'it can be ended');
select throws_ok($$select public.admin_promote_job('00000000-0000-4000-8000-0000000000a1', null)$$,
  'P0002', null, 'but not twice');

select * from finish();
rollback;
