-- Tips under a guide: who writes, who changes, and that they are no questions.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(8);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', 'Owner'),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', 'Other')
  on conflict (id) do nothing;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok($$select public.save_answer(null,
    (select id from public.questions where guide_slug = 'avoid-job-scams'),
    'Ask for the address of the farm before you pay for a bus.')$$,
  'a member adds a tip');
select throws_ok($$select public.save_question(
    (select id from public.questions where guide_slug = 'avoid-job-scams'),
    'Taken over by somebody', 'AU')$$, '42501', null, 'but does not own the guide');
select throws_ok($$update public.questions set guide_slug = 'x-y-z'$$, '42501', null,
  'nor move the tips elsewhere');

reset role;
-- Approved, see approve-posts.test.sql.
update public.question_answers set waiting_since = null;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select throws_ok($$select public.save_answer((select id from public.public_answers limit 1), null,
    'Something else that is long enough.')$$, '42501', null,
  'another member does not change it');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select results_eq($$select a.body from public.public_answers a
    join public.questions q on q.id = a.question_id where q.guide_slug = 'avoid-job-scams'$$,
  array['Ask for the address of the farm before you pay for a bus.'], 'a guest reads it');
select throws_ok($$select public.save_answer(null,
    (select id from public.questions where guide_slug = 'avoid-job-scams'),
    'A tip of somebody who did not sign in.')$$, '42501', null, 'and cannot write');
select is_empty('select 1 from public.public_questions',
  'guides are not in the list of questions');

reset role;
update public.questions set hidden_at = now() where guide_slug = 'avoid-job-scams';
set local role anon;
select is_empty('select 1 from public.public_answers', 'hiding the row closes the tips');

select * from finish();
rollback;
