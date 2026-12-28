-- Questions added in the administration: who reads them and who writes them.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(33);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'member@example.test', now()),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'member@example.test', 'Member'),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', 'Admin')
  on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = '00000000-0000-4000-8000-000000000003';
create temp table made (name text primary key, id uuid);
grant all on made to authenticated, anon;

-- The administrator -------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
insert into made select 'first', public.admin_save_faq('{"cs": {"question": "První?", "answer": "Ano."}}');
insert into made select 'second', public.admin_save_faq('{"en": {"question": "Second?", "answer": "Yes."}}');
insert into made select 'german', public.admin_save_faq('{"de": {"question": "Dritte?", "answer": "Ja."}}');
select results_eq($$select m.name, f.published from public.admin_faq() f join made m using (id)$$,
  $$values ('first', false), ('second', false), ('german', false)$$,
  'new questions come last and are not published');
select is_empty('select 1 from public.faq_entries', 'a draft is not on the site, not even for an administrator');

create function pg_temp.act(p_name text, p_action text) returns void language sql as $$
  select public.admin_set_faq(f.id, f.updated_at, p_action)
  from public.admin_faq() f join made m using (id) where m.name = p_name;
$$;
select lives_ok($$select pg_temp.act('first', 'published')$$, 'Czech is enough to publish');
select lives_ok($$select pg_temp.act('second', 'published')$$, 'English is enough to publish');
select throws_ok($$select pg_temp.act('german', 'published')$$, '23514', 'faq_language',
  'another language alone is not');
select throws_ok($$select pg_temp.act('first', 'published')$$, 'P0002', null,
  'publishing twice is noticed');
select throws_ok($$select pg_temp.act('first', 'gone')$$, '22023', null, 'an unknown action is refused');
select throws_ok($$select public.admin_set_faq(id, '2026-01-01', 'hidden') from made where name = 'first'$$,
  'P0002', null, 'what changed meanwhile is not touched');
select throws_ok($$select public.admin_save_faq('{"cs": {"question": "Jiná?", "answer": "Ne."}}', id, '2026-01-01')
  from made where name = 'first'$$, 'P0002', null, 'nor written over');
select throws_ok($$select public.admin_save_faq('{"de": {"question": "Erste?", "answer": "Ja."}}', f.id, f.updated_at)
  from public.admin_faq() f join made m using (id) where m.name = 'first'$$, '23514', 'faq_language',
  'a published question keeps Czech or English');
select lives_ok($$select public.admin_save_faq('{"cs": {"question": "Úplně první?", "answer": "Ano."}}', f.id, f.updated_at)
  from public.admin_faq() f join made m using (id) where m.name = 'first'$$, 'an administrator edits');
select throws_ok(format('select public.admin_save_faq(%L)', texts), '23514', 'faq_texts', why)
from (values
  ('{}', 'no language is refused'),
  ('[]', 'a list is refused'),
  ('{"cs": {"question": "Jen otázka?"}}', 'a missing answer is refused'),
  ('{"cs": {"question": " ", "answer": "Ano."}}', 'an empty question is refused'),
  ('{"xx": {"question": "Q", "answer": "A"}}', 'an unknown language is refused'),
  ('{"cs": {"question": "Q", "answer": "A", "html": "B"}}', 'anything more is refused'),
  (json_build_object('cs', json_build_object('question', 'Q', 'answer', repeat('a', 3001)))::text,
    'a long answer is refused')) t (texts, why);

select lives_ok($$select public.admin_move_faq(id, true) from made where name = 'second'$$, 'it moves up');
select lives_ok($$select public.admin_move_faq(id, true) from made where name = 'second'$$,
  'and stays at the top');
select results_eq($$select texts::text from public.faq_entries order by position$$,
  $$values ('{"en": {"answer": "Yes.", "question": "Second?"}}'),
           ('{"cs": {"answer": "Ano.", "question": "Úplně první?"}}')$$,
  'published ones are read in the new order');
select throws_ok($$insert into public.faq_entries (position, texts) values (9, '{}')$$, '42501', null,
  'an administrator does not go around the functions');
select results_eq(
  $$select action, title from public.admin_history() where target_type = 'faq' order by id$$,
  $$values ('faq_saved', null), ('faq_saved', null), ('faq_saved', null),
    ('faq_published', 'První?'), ('faq_published', 'Second?'),
    ('faq_saved', 'Úplně první?'), ('faq_moved', 'Second?')$$,
  'every step is in the log, a draft without its words');

-- A member ------------------------------------------------------------------------
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select is((select count(*) from public.faq_entries), 2::bigint, 'a member reads the published ones');
select throws_ok('select * from public.admin_faq()', '42501', null, 'but not the drafts');
select throws_ok($$select public.admin_save_faq('{"cs": {"question": "Q", "answer": "A"}}')$$,
  '42501', null, 'a member adds nothing');
select throws_ok($$select public.admin_set_faq(id, now(), 'deleted') from made where name = 'first'$$,
  '42501', null, 'a member deletes nothing');
select throws_ok($$select public.admin_move_faq(id, true) from made where name = 'first'$$,
  '42501', null, 'a member moves nothing');
select throws_ok('delete from public.faq_entries', '42501', null, 'a member has no way past the functions');

-- A guest -------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(*) from public.faq_entries), 2::bigint, 'a guest reads the published ones');
select throws_ok($$select public.admin_save_faq('{"cs": {"question": "Q", "answer": "A"}}')$$,
  '42501', null, 'a guest adds nothing');
select throws_ok($$update public.faq_entries set published = true$$, '42501', null, 'a guest publishes nothing');

-- Off the site again ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select pg_temp.act('second', 'hidden');
select pg_temp.act('first', 'deleted');
select is_empty('select 1 from public.faq_entries', 'hidden and deleted ones are gone from the site');

select * from finish();
rollback;
