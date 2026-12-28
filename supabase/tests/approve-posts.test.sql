-- Stories, articles and tips wait for the administration: nobody publishes alone.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(37);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'author@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', now()),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'author@example.test', 'Author'),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', 'Other'),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', 'Admin')
  on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = '00000000-0000-4000-8000-000000000003';
insert into public.questions (guide_slug, title, country_code, language, search)
  values ('avoid-job-scams', 'Tips for the guide', 'AU', 'en', '') on conflict do nothing;
-- Published before there was any approval.
insert into public.travel_logs (id, user_id, title, content, visibility) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Old', 'We drove from Perth to Broome.', 'PUBLIC');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.travel_logs (id, user_id, title, content, visibility, kind, language, translations, review_note)
values ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Picking', 'Apples are paid by the bin here.',
  'PUBLIC', 'article', 'en', '{"cs": {"title": "Sklizeň", "content": "Jablka se tu platí za bednu."}}', 'Approved, honest');
select results_eq($$select visibility, review_note from public.travel_logs where title = 'Picking'$$,
  $$values ('WAITING', null::text)$$, 'asking to publish means waiting');
update public.travel_logs set visibility = 'PUBLIC' where title = 'Picking';
select is((select visibility from public.travel_logs where title = 'Picking'), 'WAITING',
  'asking again does not publish either');
update public.travel_logs set visibility = 'PUBLIC' where title = 'Old';
select is((select visibility from public.travel_logs where title = 'Old'), 'PUBLIC',
  'saving a public story without a change keeps it');
select throws_ok($$update public.travel_logs set translations = '{"cs": {"title": "", "content": "Dlouhá cesta na sever."}}'
  where title = 'Old'$$, '23514', null, 'a version without a title is refused');
select throws_ok($$update public.travel_logs set translations = '{"cs": {"title": "x", "content": "Dlouhá cesta na sever.", "html": "x"}}'
  where title = 'Old'$$, '23514', null, 'so is one with something else in it');
select throws_ok($$update public.travel_logs set translations = '[]' where title = 'Old'$$,
  '23514', null, 'and what is no list of versions');
update public.travel_logs set translations = '{"cs": {"title": "Reklama", "content": "Kupte si u nás levné hodinky."}}' where title = 'Old';
select is((select visibility from public.travel_logs where title = 'Old'), 'WAITING',
  'a changed version waits again');
select lives_ok($$select public.save_answer(null,
    (select id from public.questions where guide_slug = 'avoid-job-scams'),
    'Ask for the address of the farm before you pay for a bus.')$$, 'a member writes a tip');
select is((select waiting from public.public_answers), true, 'and sees that it waits');
select throws_ok('select * from public.admin_waiting_posts()', '42501', null,
  'a member does not read the queue');
select throws_ok($$select public.admin_decide_post('story',
  '10000000-0000-4000-8000-000000000002', now(), true)$$, '42501', null, 'nor decides');
select throws_ok($$update public.question_answers set waiting_since = null$$, '42501', null,
  'nor approves a tip');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is_empty('select 1 from public.travel_logs', 'another member does not see what waits');
select is_empty('select 1 from public.public_answers', 'nor the tip');
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is_empty('select 1 from public.travel_logs', 'a guest neither');
select throws_ok('select * from public.admin_waiting_posts()', '42501', null, 'nor the queue');

reset role;
select is((select count(*)::int from public.member_notifications
  where user_id = '00000000-0000-4000-8000-000000000003' and kind = 'post_waiting'), 1,
  'the administrator hears about it once');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select is((select count(*)::int from public.admin_waiting_posts()), 3, 'three posts wait');
select is((public.admin_overview() -> 'waiting' ->> 'posts')::int, 3, 'the overview says so');
select throws_ok($$select public.admin_decide_post('story',
  '10000000-0000-4000-8000-000000000002', now() - interval '1 day', true)$$, 'P0002', null,
  'what changed since it was read is not published');
select throws_ok($$select public.admin_decide_post('story',
  '10000000-0000-4000-8000-000000000002', now(), false, ' ')$$, '23514', null,
  'sending back needs a reason');
select lives_ok($$select public.admin_decide_post(w.type, w.id, w.seen, true)
  from public.admin_waiting_posts() w where w.title = 'Picking'$$, 'an article is approved');
-- Deciding ends the request of the member, so sign in again.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select public.admin_decide_post(w.type, w.id, w.seen, false, 'This is an advert')
  from public.admin_waiting_posts() w where w.title = 'Old';
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select public.admin_decide_post(w.type, w.id, w.seen, true)
  from public.admin_waiting_posts() w where w.type = 'answer';

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select results_eq('select title from public.travel_logs', array['Picking'],
  'a guest reads what was approved');
select is((select waiting from public.public_answers), false, 'and the tip');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select throws_ok($$insert into public.travel_log_reactions (log_id, user_id, emoji) values
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '👍')$$,
  '42501', null, 'nobody rates their own article');
select results_eq($$select visibility, review_note from public.travel_logs where title = 'Old'$$,
  $$values ('PRIVATE', 'This is an advert')$$, 'the author reads why it came back');
select bag_eq($$select kind from public.member_notifications$$,
  array['content_approved', 'content_returned', 'content_approved'], 'and is told');
select public.save_answer((select id from public.public_answers), null,
  'Buy cheap watches from my cousin, he sends them everywhere.');
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is_empty('select 1 from public.public_answers', 'a rewritten tip waits again');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select lives_ok($$insert into public.travel_log_reactions (log_id, user_id, emoji) values
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '👍')$$,
  'a reader likes an article');
select lives_ok($$insert into public.travel_log_reactions (log_id, user_id, emoji) values
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '👎')$$,
  'and changes their mind');
select throws_ok($$insert into public.travel_log_reactions (log_id, user_id, emoji) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '👎')$$,
  '42501', null, 'what is not public is not rated');
select throws_ok($$insert into public.travel_log_reactions (log_id, user_id, emoji) values
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003', '👎')$$,
  '42501', null, 'nor in the name of another');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select is_empty('select 1 from public.travel_log_reactions', 'the author does not see who it was');
select results_eq($$select up, down from public.story_ratings(array['10000000-0000-4000-8000-000000000002']::uuid[])$$,
  $$values (0, 1)$$, 'only how many');
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select results_eq($$select up, down from public.story_ratings(array['10000000-0000-4000-8000-000000000002']::uuid[])$$,
  $$values (0, 1)$$, 'and so does a guest');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select lives_ok($$select public.create_report('story', '10000000-0000-4000-8000-000000000002', 'spam', '')$$,
  'a public article can be reported');
select throws_ok($$select public.create_report('story', '10000000-0000-4000-8000-000000000001', 'spam', '')$$,
  'P0002', null, 'what nobody sees cannot');

select * from finish();
rollback;
