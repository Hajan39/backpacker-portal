-- A member's photos are in the member's folder, whatever other rules allow.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(14);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', now()),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now());
insert into public.users (id, name, email, role) values
  ('00000000-0000-4000-8000-000000000001', 'Owner', 'owner@example.test', 'USER'),
  ('00000000-0000-4000-8000-000000000002', 'Other', 'other@example.test', 'USER'),
  ('00000000-0000-4000-8000-000000000003', 'Admin', 'admin@example.test', 'ADMIN');
insert into public.rentals (id, title, first_day, last_day, price_per_day, deposit, currency, status, owner_id, borrower_id)
values ('00000000-0000-4000-8000-00000000000a', 'Tent', current_date, current_date, 0, 0, 'EUR', 'approved',
        '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');
insert into storage.objects (bucket_id, name) values
  ('listings', '00000000-0000-4000-8000-000000000002/theirs.jpg'),
  ('listings', '00000000-0000-4000-8000-000000000002/reported.jpg'),
  ('rental-photos', '00000000-0000-4000-8000-00000000000a/handover-00000000-0000-4000-8000-000000000001-00000000-0000-4000-8000-0000000000aa.jpg'),
  ('rental-photos', '00000000-0000-4000-8000-00000000000a/handover-00000000-0000-4000-8000-000000000002-00000000-0000-4000-8000-0000000000bb.jpg');
insert into private.photos_to_delete (bucket, name) values
  ('listings', '00000000-0000-4000-8000-000000000002/reported.jpg');
-- Newer versions of Storage refuse a delete in SQL. The site deletes through its API.
set local storage.allow_delete_query = 'true';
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
update storage.objects set name = '00000000-0000-4000-8000-000000000002/a.jpg'
  where name = '00000000-0000-4000-8000-000000000001/a.jpg';
select is(
  (select array_agg(name) from storage.objects where name like '%/a.jpg'),
  array['00000000-0000-4000-8000-000000000001/a.jpg'], 'a photo cannot be moved to somebody else');
update storage.objects set name = '00000000-0000-4000-8000-000000000001/mine.jpg'
  where name = '00000000-0000-4000-8000-000000000002/theirs.jpg';
select is(
  (select count(*)::int from storage.objects where name = '00000000-0000-4000-8000-000000000002/theirs.jpg'),
  1, 'nor taken from there');
delete from storage.objects where name like '00000000-0000-4000-8000-000000000002/%';
select is(
  (select count(*)::int from storage.objects where name like '00000000-0000-4000-8000-000000000002/%'),
  2, 'nor deleted there, not even one that waits for an administrator');
delete from storage.objects where name = '00000000-0000-4000-8000-000000000001/a.jpg';
select is(
  (select count(*)::int from storage.objects where name = '00000000-0000-4000-8000-000000000001/a.jpg'),
  0, 'a member deletes their own photo');

-- Photos of a rental are in the folder of the rental and keep their own rules.
select is(
  (select count(*)::int from storage.objects where bucket_id = 'rental-photos'),
  2, 'both sides of a rental see its photos');
delete from storage.objects where bucket_id = 'rental-photos';
select is(
  (select array_agg(split_part(name, '/', 2)) from storage.objects where bucket_id = 'rental-photos'),
  array['handover-00000000-0000-4000-8000-000000000002-00000000-0000-4000-8000-0000000000bb.jpg'],
  'and each deletes only their own');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
delete from storage.objects;
select is(
  (select array_agg(name order by name) from storage.objects where bucket_id = 'listings'),
  array['00000000-0000-4000-8000-000000000002/theirs.jpg'],
  'an administrator deletes the photo that was taken down and no other');
select is(
  (select count(*)::int from storage.objects where bucket_id = 'rental-photos'),
  0, 'and does not see the photos of a rental');
reset role;
select is(
  (select count(*)::int from storage.objects where bucket_id = 'rental-photos'),
  1, 'which are still there');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('listings', '00000000-0000-4000-8000-000000000001/d.jpg')$$,
  '42501', null, 'a guest adds nothing');

reset role;
insert into storage.buckets (id, name) values ('travel-logs', 'travel-logs') on conflict (id) do nothing;
insert into storage.objects (bucket_id, name)
select b, '00000000-0000-4000-8000-000000000001/guest.jpg'
from unnest(array['profiles', 'listings', 'travel-logs']) b;
set local role anon;
delete from storage.objects;
reset role;
select is(
  (select count(*)::int from storage.objects where name like '%/guest.jpg'),
  3, 'and deletes nothing from the three buckets of members');

select * from finish();
rollback;
