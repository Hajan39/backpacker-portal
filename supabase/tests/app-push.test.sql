-- Tokens of the apps: who may save one, and that the server gets them apart.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(12);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'first@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'second@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'first@example.test', 'First'),
  ('00000000-0000-4000-8000-000000000002', 'second@example.test', 'Second')
on conflict (id) do update set name = excluded.name;

set local role anon;
select throws_ok($$select public.save_push_token('token-of-somebody-00001', 'android')$$,
  '42501', null, 'a guest has no phone');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}';
select lives_ok($$select public.save_push_token('token-of-the-first-0001', 'android')$$, 'a member saves a phone');
select lives_ok($$select public.save_push_token('token-of-the-first-0001', 'android')$$, 'and again');
select lives_ok($$select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/abc')$$, 'and a browser');
select throws_ok($$select public.save_push_token('token-of-the-first-0002', 'web')$$, '23514', null,
  'a browser is not saved as a phone');
select throws_ok($$select public.save_push_token('https://evil.test/token-0001', 'ios')$$, '23514', null,
  'an address is no token');
select throws_ok($$select public.save_push_token(null, 'ios')$$, '23514', null, 'nothing is no token');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';
select throws_ok($$select public.save_push_token('token-of-the-first-0001', 'android')$$, '42501', null,
  'nobody takes the phone of somebody else');
select public.delete_push_subscription('token-of-the-first-0001');
reset role;
set local request.jwt.claims = '';
select results_eq('select endpoint, kind from public.push_subscriptions order by kind',
  $$values ('token-of-the-first-0001', 'android'), ('https://fcm.googleapis.com/fcm/send/abc', 'web')$$,
  'each row says what it is, and a stranger removes nothing');

insert into public.member_notifications (user_id, kind, params, link, subject)
  values ('00000000-0000-4000-8000-000000000001', 'message_new', '{}', '/me/messages', 'x');
create temporary table claimed as
  select * from public.claim_notifications(10, '00000000-0000-4000-8000-000000000001');
select is((select endpoints from claimed), '{https://fcm.googleapis.com/fcm/send/abc}',
  'the server that knows no apps gets only browsers');
select is((select app_tokens from claimed), '{token-of-the-first-0001}', 'phones are apart');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}';
select public.delete_push_subscription('token-of-the-first-0001');
reset role;
select is((select count(*) from public.push_subscriptions where kind = 'android'), 0::bigint,
  'signing out removes the phone');

select * from finish();
rollback;
