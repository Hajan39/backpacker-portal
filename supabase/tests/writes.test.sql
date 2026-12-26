-- What a member can and cannot write into the tables of others and the server.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(12);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'hidden@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', 'Owner'),
  ('00000000-0000-4000-8000-000000000002', 'hidden@example.test', 'Hidden')
  on conflict (id) do nothing;
update public.users set is_visible_in_community = false
  where id = '00000000-0000-4000-8000-000000000002';
insert into public.groups (id, name, owner_id, is_public) values
  ('00000000-0000-4000-8000-0000000000a1', 'Group', '00000000-0000-4000-8000-000000000002', true);
insert into public.travel_plans (id, owner_id, title) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000001', 'Trip');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.jobs (id, author_id, title, location, company, salary, description, category, duration, source, listed)
  values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000001',
    'Picker', 'Hastings', 'Orchard', 0, 'Text', 'other', '', 'adzuna', false);
select is((select source from public.jobs where id = '00000000-0000-4000-8000-0000000000d1'), null,
  'a job of a member is not from another site');
select is((select listed from public.jobs where id = '00000000-0000-4000-8000-0000000000d1'), true,
  'and it is listed');
update public.jobs set source = 'adzuna', title = 'Apple picker' where id = '00000000-0000-4000-8000-0000000000d1';
select is((select source || title from public.jobs where id = '00000000-0000-4000-8000-0000000000d1'), null,
  'nor does it become one');
select is((select title from public.jobs where id = '00000000-0000-4000-8000-0000000000d1'), 'Apple picker',
  'the rest can be changed');
select throws_ok(
  $$update public.jobs set description = repeat('a', 300000) where id = '00000000-0000-4000-8000-0000000000d1'$$,
  '22001', 'too_long', 'a text has a limit');
select lives_ok(
  $$update public.jobs set description = repeat('a', 5000) where id = '00000000-0000-4000-8000-0000000000d1'$$,
  'a long advert is fine');
select throws_ok(
  $$insert into public.group_members (group_id, user_id, role)
    values ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'ADMIN')$$,
  '42501', null, 'nobody makes themselves an administrator of a group');
insert into public.member_blocks (blocker_id, blocked_id)
  values ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');
select results_eq('select id, name from public.my_blocked_members()',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid, null::text)$$,
  'blocking does not tell the name of a hidden member');
delete from public.member_blocks;
select throws_ok(
  $$select public.set_plan_member('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000002', 'viewer')$$,
  'P0002', null, 'nor does a trip');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is(public.subscribe_newsletter('one@example.test'), 'confirm', 'a guest can subscribe');
select throws_ok(
  $$select count(public.subscribe_newsletter('a' || n || '@example.test')) from generate_series(1, 200) n$$,
  'PT429', 'too_many_writes', 'but not with hundreds of addresses');

set local role service_role;
set local request.jwt.claims = '{"role": "service_role"}';
insert into public.jobs (id, author_id, title, location, company, salary, description, category, duration, source)
  values ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-000000000001',
    'Picker', 'Hastings', 'Orchard', 0, 'Text', 'other', '', 'adzuna');
select is((select source from public.jobs where id = '00000000-0000-4000-8000-0000000000d2'), 'adzuna',
  'the import still says where a job is from');

select * from finish();
rollback;
