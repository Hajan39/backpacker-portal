-- Texts of e-mails changed in the administration: who reads and writes them.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(27);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'member@example.test', now()),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'member@example.test', 'Member'),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.test', 'Admin')
  on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = '00000000-0000-4000-8000-000000000003';

-- The administrator -------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select lives_ok($$select public.admin_save_mail_texts('cs', '{"open": " Ukázat ", "stop": "Dost"}', '{"open": null}')$$,
  'an administrator changes two texts');
select results_eq('select name, text from public.admin_mail_texts() order by name',
  $$values ('open', 'Ukázat'), ('stop', 'Dost')$$, 'and reads them, without the spaces around');
select throws_ok($$select public.admin_save_mail_texts('cs', '{"open": "Jinak"}', '{}')$$,
  'P0002', null, 'what changed meanwhile is not written over');
select throws_ok($$select public.admin_save_mail_texts('cs', '{"open": null}', '{"open": "Otevřít"}')$$,
  'P0002', null, 'nor deleted');
select throws_ok($$select public.admin_save_mail_texts('cs', '{"stop": "Konec", "open": "Jinak"}', '{"stop": "Dost"}')$$,
  'P0002', null, 'one of two that changed stops both');
select lives_ok($$select public.admin_save_mail_texts('cs', '{"open": "Jinak", "stop": null}', '{"open": "Ukázat", "stop": "Dost"}')$$,
  'a text is changed again and another goes back to the usual one');
select results_eq('select language, name, text from public.admin_mail_texts()',
  $$values ('cs', 'open', 'Jinak')$$, 'only the changed one is left');
select throws_ok(format('select public.admin_save_mail_texts(%L, %L, %L)', language, texts, '{}'), '23514', null, why)
from (values
  ('cs', '{}', 'nothing is refused'),
  ('cs', '[]', 'a list is refused'),
  ('cs', '{"reason": 5}', 'a number is refused'),
  ('cs', '{"reason": {"a": "b"}}', 'an object is refused'),
  ('cs', '{"reason": "  "}', 'an empty text is refused'),
  ('cs', '{"reason": "a\nb"}', 'a line break is refused, it could end a header'),
  ('cs', '{"Bad name": "a"}', 'an odd name is refused'),
  ('xx', '{"reason": "a"}', 'an unknown language is refused'),
  ('cs', json_build_object('reason', repeat('a', 601))::text, 'a long text is refused'),
  ('cs', '{"account_blocked": "Účet je zablokovaný."}', 'a block without its reason is refused')
) t (language, texts, why);
select lives_ok($$select public.admin_save_mail_texts('cs', '{"account_blocked": "Blok: {{reason}}"}', '{}')$$,
  'with the reason it is fine');
select throws_ok($$insert into public.mail_texts (language, name, text) values ('cs', 'stop', 'x')$$,
  '42501', null, 'an administrator does not go around the functions');

select lives_ok('select public.admin_claim_test_mail(''digest'', ''cs'') from generate_series(1, 30)',
  'thirty trials a day');
select throws_ok('select public.admin_claim_test_mail(''digest'', ''cs'')', '23514', 'mail_limit', 'and no more');
select is((select count(distinct action)::int from public.admin_history() where action like 'mail%'), 2,
  'both are in the log');

-- A member and a guest -------------------------------------------------------------
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select throws_ok('select * from public.admin_mail_texts()', '42501', null, 'a member reads nothing');
select throws_ok($$select public.admin_save_mail_texts('cs', '{"open": "x"}', '{"open": "Jinak"}')$$,
  '42501', null, 'a member changes nothing');
select throws_ok('select public.admin_claim_test_mail(''digest'', ''cs'')', '42501', null, 'a member sends nothing');
select throws_ok('select * from public.mail_texts', '42501', null, 'the table is closed to members');
set local role anon;
select throws_ok('select * from public.admin_mail_texts()', '42501', null, 'and a guest has no way in');

select * from finish();
rollback;
