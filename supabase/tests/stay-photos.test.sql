-- Photos of a place to stay: whose the files are, and what an offer may show.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(29);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 4) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 4) n
on conflict (id) do nothing;
-- 1 offers, 2 is another member, 3 is blocked by the administration, 4 administers.
update public.users set role = 'ADMIN' where id = pg_temp.id(4);
insert into public.account_blocks (user_id, reason) values (pg_temp.id(3), 'Spam');

create function pg_temp.as_member(n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.file(n integer) returns text language sql as
  $$ select pg_temp.id(n) || '.jpg' $$;
create function pg_temp.url(n integer) returns text language sql as
  $$ select 'http://127.0.0.1:54321/storage/v1/object/public/stays/' || pg_temp.file(n) $$;
-- The storage writes the owner from the session. Here it can be somebody else.
create function pg_temp.upload(p_file text, p_owner integer) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id)
  values ('stays', p_file, pg_temp.id(p_owner)::text);
$$;
create function pg_temp.offer(p_owner integer, p_photos text[]) returns void language sql as $$
  insert into public.stay_offers (owner_id, kind, title, description, town, country_code,
    place, guests, photos)
  values (pg_temp.id(p_owner), 'free', 'A bed in Nelson', 'A quiet room near the beach.',
    'Nelson', 'NZ', 'room', 2, p_photos);
$$;
-- Newer versions of Storage refuse a delete in SQL. The site deletes through its API.
set local storage.allow_delete_query = 'true';
-- The widest rule somebody could make by hand in the dashboard.
create policy test_everything on storage.objects using (true) with check (true);

set local role authenticated;
select pg_temp.as_member(2);
select lives_ok($$select pg_temp.upload(pg_temp.file(20), 2)$$, 'another member has a photo');

select pg_temp.as_member(1);
select lives_ok($$select pg_temp.upload(pg_temp.file(n), 1) from generate_series(10, 17) n$$,
  'a member uploads photos');
select throws_ok($$select pg_temp.upload(pg_temp.file(18), 2)$$, '42501', null,
  'but none in the name of somebody else');
select throws_ok($$select pg_temp.upload(pg_temp.id(1) || '/' || pg_temp.file(18), 1)$$, '42501', null,
  'and no name tells whose it is');
select throws_ok($$select pg_temp.upload(pg_temp.file(20), 1)$$, '23505', null,
  'the name of a photo that exists is taken');
select is((select count(*)::int from storage.objects where bucket_id = 'stays'), 8,
  'they see only their own files');
update storage.objects set name = pg_temp.file(19) where name = pg_temp.file(10);
select is((select count(*)::int from storage.objects where name = pg_temp.file(10)), 1,
  'a photo is not replaced or renamed');

select lives_ok($$select pg_temp.offer(1, array[pg_temp.url(11), pg_temp.url(10)])$$,
  'an offer shows them');
select is((select photos[1] from public.stay_offers), pg_temp.url(11), 'in the order that was chosen');
select throws_ok($$select pg_temp.offer(1, array[pg_temp.url(20)])$$, '23514', 'bad_photo',
  'a photo of somebody else is refused');
select throws_ok($$select pg_temp.offer(1, array['https://example.test/a.jpg'])$$, '23514', 'bad_photo',
  'so is one from another site');
select throws_ok($$select pg_temp.offer(1, array[pg_temp.url(99)])$$, '23514', 'bad_photo',
  'and one that is not stored');
select throws_ok($$select pg_temp.offer(1, array[pg_temp.url(10), pg_temp.url(10)])$$, '23514',
  'bad_photo', 'each is there once');
select throws_ok($$select pg_temp.offer(1, array[null]::text[])$$, '23514', null, 'nothing is no photo');
select throws_ok($$select pg_temp.offer(1, array(select pg_temp.url(n) from generate_series(10, 16) n))$$,
  '23514', null, 'seven are too many');
select throws_ok($$update public.stay_offers set photos = photos || pg_temp.url(20)$$, '23514',
  'bad_photo', 'a change is checked as well');
select lives_ok($$update public.stay_offers set photos = array[pg_temp.url(10), pg_temp.url(11), pg_temp.url(12)]$$,
  'the owner changes the order and adds one');

select pg_temp.as_member(2);
select is_empty($$update public.stay_offers set photos = '{}' returning id$$,
  'another member changes nothing');
delete from storage.objects where bucket_id = 'stays' and name <> pg_temp.file(20);
select pg_temp.as_member(1);
select is((select count(*)::int from storage.objects where bucket_id = 'stays'), 8,
  'and deletes no file of others');
select pg_temp.as_member(3);
select throws_ok($$select pg_temp.upload(pg_temp.file(30), 3)$$, '42501', null,
  'a blocked account uploads nothing');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select is((select cardinality(photos) from public.stay_offers), 3, 'a guest sees the photos');
select is((select count(*)::int from storage.objects where bucket_id = 'stays'), 0,
  'and not whose files they are');
select throws_ok($$select pg_temp.upload(pg_temp.file(31), 1)$$, '42501', null, 'a guest uploads nothing');
delete from storage.objects;

-- The administration.
set local role authenticated;
select pg_temp.as_member(4);
select is((select cardinality(photos) from public.admin_content('stay')), 3,
  'an administrator sees them in the list');
delete from storage.objects;
select public.admin_remove_photos('stay', (select id from public.stay_offers),
  array[pg_temp.url(10)], 'Shows the number of the house');
-- The function goes on as the site, so sign in again.
select pg_temp.as_member(4);
select is((select photos from public.stay_offers), array[pg_temp.url(11), pg_temp.url(12)],
  'and takes one off');
delete from storage.objects;
select pg_temp.as_member(1);
select is((select count(*)::int from storage.objects where bucket_id = 'stays'), 7,
  'only that file can be deleted');
select is(public.export_my_data() -> 'stay_offers' -> 0 -> 'photos' ->> 0, pg_temp.url(11),
  'the export has the photos');

-- A form that was open meanwhile still has the photo.
reset role;
insert into private.photos_to_delete (bucket, name) values ('stays', pg_temp.file(13));
set local role authenticated;
select throws_ok($$update public.stay_offers set photos = photos || pg_temp.url(13)$$, '23514',
  'bad_photo', 'what is being deleted does not come back');
select pg_temp.as_member(2);
select public.create_report('stay', (select id from public.stay_offers), 'scam');
reset role;
select is((select evidence -> 'photos' ->> 0 from public.reports), pg_temp.url(11),
  'a report keeps which photos were shown');
select * from finish();
rollback;
