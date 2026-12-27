-- What a seller says about themselves, and what a reporter is told.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(9);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'seller@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'buyer@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'seller@example.test', 'Seller'),
  ('00000000-0000-4000-8000-000000000002', 'buyer@example.test', 'Buyer')
  on conflict (id) do nothing;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.listings (id, owner_id, title, description, category, status) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'Tent', 'For two', 'other', 'owned');
select is((select seller_business from public.listings where id = '00000000-0000-4000-8000-0000000000a1'), null,
  'nobody is called private without saying so');
update public.listings set seller_business = true, status = 'for_sale' where id = '00000000-0000-4000-8000-0000000000a1';
select is((select seller_business from public.listings where id = '00000000-0000-4000-8000-0000000000a1'), true,
  'the owner says it');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is((select seller_business from public.listings where id = '00000000-0000-4000-8000-0000000000a1'), true,
  'the buyer sees it');
update public.listings set seller_business = false where id = '00000000-0000-4000-8000-0000000000a1';
select is((select seller_business from public.listings where id = '00000000-0000-4000-8000-0000000000a1'), true,
  'and cannot change it');
select throws_ok('select private.tell_reporter()', '42501', null, 'the trigger is not for members');

reset role;
set local request.jwt.claims = '';
update public.listings set title = 'Big tent' where id = '00000000-0000-4000-8000-0000000000a1';
select is((select seller_business from public.listings where id = '00000000-0000-4000-8000-0000000000a1'), true,
  'another change keeps it');
update public.listings set owner_id = '00000000-0000-4000-8000-000000000002'
  where id = '00000000-0000-4000-8000-0000000000a1';
select is((select seller_business from public.listings where id = '00000000-0000-4000-8000-0000000000a1'), null,
  'the new owner has not said it');

insert into public.reports (id, reporter_id, target_type, target_id, target_owner, reason, link, evidence) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 'listing',
    '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000002', 'scam', '/x', '{}');
update public.reports set status = 'escalated' where id = '00000000-0000-4000-8000-0000000000c1';
select is((select count(*)::int from public.member_notifications where subject like 'report:%'), 0,
  'no message before the decision');
update public.reports set status = 'dismissed' where id = '00000000-0000-4000-8000-0000000000c1';
select results_eq(
  $$select user_id, kind, link from public.member_notifications where subject like 'report:%'$$,
  $$values ('00000000-0000-4000-8000-000000000001'::uuid, 'report_dismissed'::text, '/info/contact'::text)$$,
  'who reported it learns the decision');

select * from finish();
rollback;
