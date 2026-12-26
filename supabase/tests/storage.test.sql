-- A member's photos are in the member's folder, whatever other rules allow.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(6);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', now());
insert into storage.objects (bucket_id, name) values
  ('listings', '00000000-0000-4000-8000-000000000002/theirs.jpg');
-- The widest rule somebody could make by hand in the dashboard.
create policy test_everything on storage.objects using (true) with check (true);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('listings', '00000000-0000-4000-8000-000000000001/a.jpg')$$,
  'a member adds a photo to their own folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('listings', '00000000-0000-4000-8000-000000000002/b.jpg')$$,
  '42501', null, 'but not to the folder of somebody else');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('profiles', 'c.jpg')$$,
  '42501', null, 'nor outside of any folder');
select throws_ok(
  $$update storage.objects set name = '00000000-0000-4000-8000-000000000002/a.jpg'
    where name = '00000000-0000-4000-8000-000000000001/a.jpg'$$,
  '42501', null, 'a photo cannot be moved to somebody else');
update storage.objects set name = '00000000-0000-4000-8000-000000000001/mine.jpg'
  where name = '00000000-0000-4000-8000-000000000002/theirs.jpg';
select is(
  (select count(*)::int from storage.objects where name = '00000000-0000-4000-8000-000000000002/theirs.jpg'),
  1, 'nor taken from there');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('listings', '00000000-0000-4000-8000-000000000001/d.jpg')$$,
  '42501', null, 'a guest adds nothing');

select * from finish();
rollback;
