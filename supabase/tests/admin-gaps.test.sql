-- Photos of approved stories, the log of imports and the links of a profile.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(23);

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'author@example.test', now(), now() - interval '1 year'),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', now(), now() - interval '1 year'),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now(), now() - interval '1 year');
insert into public.users (id, email, name)
select a.id, a.email, split_part(a.email, '@', 1) from auth.users a
where a.email like '%@example.test' on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = '00000000-0000-4000-8000-000000000003';
insert into storage.objects (bucket_id, name) values
  ('profiles', '00000000-0000-4000-8000-000000000001/beach.jpg'),
  ('profiles', '00000000-0000-4000-8000-000000000001/unused.jpg'),
  ('profiles', '00000000-0000-4000-8000-000000000002/theirs.jpg');
insert into public.imported_jobs (id, external_id, source, title, company, raw_data, status) values
  ('40000000-0000-4000-8000-000000000001', 'x1', 'example', 'Picker', 'Farm', '{}', 'failed'),
  ('40000000-0000-4000-8000-000000000002', 'x2', 'example', 'Cook', 'Inn', '{}', 'failed');
set local storage.allow_delete_query = 'true';
-- The widest rule somebody could make by hand in the dashboard.
create policy test_everything on storage.objects using (true) with check (true);

create function pg_temp.site(p_path text) returns text language sql as $$
  select 'https://ywxpegrotohnswhlhjyg.supabase.co/storage/v1/object/public/' || p_path; $$;
create function pg_temp.photo(p_url text) returns text language sql as $$
  update public.travel_logs set photos = array[p_url] where title = 'Beach'; select 'kept'; $$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.travel_logs (user_id, title, content, visibility) values
  ('00000000-0000-4000-8000-000000000001', 'Beach', 'A quiet beach south of Exmouth, with turtles in December.', 'WAITING');

select throws_ok(format('select pg_temp.photo(%L)', url), '23514', 'bad_photo', why) from (values
  ('https://evil.example/a.jpg', 'a photo from another site is refused'),
  ('https://evil.example/storage/v1/object/public/profiles/00000000-0000-4000-8000-000000000001/beach.jpg',
   'also when its address looks like ours'),
  (pg_temp.site('profiles/00000000-0000-4000-8000-000000000001/beach.jpg?x=1'), 'and with anything after the name'),
  (pg_temp.site('profiles/00000000-0000-4000-8000-000000000002/theirs.jpg'), 'and one of another member'),
  (pg_temp.site('profiles/00000000-0000-4000-8000-000000000001/later.jpg'), 'and one that is not there yet')
) v(url, why);
select lives_ok(format('select pg_temp.photo(%L)', url), why) from (values
  ('http://127.0.0.1:54321/storage/v1/object/public/profiles/00000000-0000-4000-8000-000000000001/beach.jpg',
   'the storage of a developer is fine'),
  (pg_temp.site('profiles/00000000-0000-4000-8000-000000000001/beach.jpg'), 'and their own photo')
) v(url, why);
select lives_ok($$insert into public.travel_logs (user_id, title, content, visibility, photos) values
  ('00000000-0000-4000-8000-000000000001', 'Old', 'x', 'PRIVATE', '{https://elsewhere.example/a.jpg}')$$,
  'a private note may show anything');
select throws_ok($$update public.travel_logs set visibility = 'PUBLIC',
  content = 'We walked along the river for two days and saw nobody.' where title = 'Old'$$,
  '23514', 'bad_photo', 'until it is to be published');

update storage.objects set metadata = '{"size": 1}' where name like '00000000-0000-4000-8000-000000000001/%';
select is((select count(*)::int from storage.objects where metadata = '{"size": 1}'), 0,
  'a stored photo is not overwritten');
delete from storage.objects where name like '00000000-0000-4000-8000-000000000001/%';
select is((select count(*)::int from storage.objects
           where name like '00000000-0000-4000-8000-000000000001/%'), 0, 'the author may delete photos');
create function pg_temp.upload(p_name text) returns void language sql as $$
  insert into storage.objects (bucket_id, name)
  values ('profiles', '00000000-0000-4000-8000-000000000001/' || p_name); $$;
select throws_ok($$select pg_temp.upload('beach.jpg')$$, '42501', null,
  'but puts no other file at the address of a story that waits');
select lives_ok($$select pg_temp.upload('unused.jpg')$$, 'a name no story shows is free');
reset role;
set local request.jwt.claims = '';
update public.travel_logs set visibility = 'PUBLIC' where title = 'Beach';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select throws_ok($$select pg_temp.upload('beach.jpg')$$, '42501', null, 'nor of a published one');

-- Records of imports --------------------------------------------------------------------
delete from public.imported_jobs;
reset role;
select is((select count(*)::int from public.imported_jobs where source = 'example'), 2,
  'a member deletes no record');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
update public.imported_jobs set status = 'failed', error_message = 'x' where external_id = 'x1';
update public.imported_jobs set status = 'imported' where external_id = 'x1';
delete from public.imported_jobs where external_id = 'x2';
reset role;
select results_eq($$select action, actor_id, title, note from public.admin_log
  where target_type = 'import' order by id$$,
  $$values ('import_taken', '00000000-0000-4000-8000-000000000003'::uuid, 'Picker, Farm', 'example'),
    ('import_deleted', '00000000-0000-4000-8000-000000000003', 'Cook, Inn', 'example')$$,
  'what an administrator does with them is in the log, a failed try is not');
set local request.jwt.claims = '';
delete from public.imported_jobs where external_id = 'x1';
select is((select count(*)::int from public.admin_log where target_type = 'import'), 2,
  'what the programs do is not');

-- Links of a profile ----------------------------------------------------------------------
update public.users set bio = 'Hello', profile_data = '{"languages": ["cs"], "links_under_stories": true,
  "social_media": {"website": "https://spam.example/"}}' where id = '00000000-0000-4000-8000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select throws_ok($$select public.admin_clean_profile('00000000-0000-4000-8000-000000000001', '{links}', 'Spam')$$,
  '42501', null, 'a member takes nothing off a profile');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select throws_ok($$select public.admin_clean_profile('00000000-0000-4000-8000-000000000001', '{links}', '')$$,
  '23514', 'reason_needed', 'an administrator says why');
select lives_ok($$select public.admin_clean_profile('00000000-0000-4000-8000-000000000001', '{links}', 'Spam')$$,
  'and takes off the links');
reset role;
select results_eq($$select bio, profile_data from public.users where id = '00000000-0000-4000-8000-000000000001'$$,
  $$values ('Hello', '{"languages": ["cs"]}'::jsonb)$$, 'the rest of the profile stays');
select is((select title || ': ' || note from public.admin_log where action = 'profile_cleaned'),
  'links: Spam', 'and it is in the log');
select is((select count(*)::int from public.member_notifications
  where user_id = '00000000-0000-4000-8000-000000000001' and kind = 'profile_cleaned'), 1, 'the member is told');

select * from finish();
rollback;
