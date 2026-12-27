-- Ways around the moderation, the limits and the privacy of others.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(25);

insert into auth.users (id, email, email_confirmed_at)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', now()
from generate_series(1, 5) n;
insert into public.users (id, email, name)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', 'Member ' || n
from generate_series(1, 5) n
on conflict (id) do nothing;
-- 1 tries, 2 is the other side, 3 is hidden, 4 administers, 5 administered once.
update public.users set is_visible_in_community = (id <> '00000000-0000-4000-8000-000000000003');
update public.users set role = 'ADMIN'
  where id in ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005');
update public.users set deleted_at = now() where id = '00000000-0000-4000-8000-000000000005';
insert into public.listings (id, owner_id, title, description, category, status) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000002', 'Tent', 'Small', 'camping', 'for_sale');
insert into public.listing_sales (listing_id, price, currency) values
  ('00000000-0000-4000-8000-0000000000c1', 100, 'EUR');
insert into public.conversations (id, type, participant_ids) values
  ('00000000-0000-4000-8000-0000000000a1', 'USER',
   array['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002']);
insert into public.messages (id, conversation_id, sender_id, text, read_by) values
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a1',
   '00000000-0000-4000-8000-000000000002', 'Hello', array['00000000-0000-4000-8000-000000000002']);
insert into public.rides (id, driver_id, from_town, to_town, country_code, departure_date, departure_time, seats) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-000000000002', 'Perth', 'Broome', 'AU', current_date + 9, '08:00', 2);
create temporary table claimed (id uuid);
grant all on claimed to service_role;

-- An account that looks deleted cannot be reported, found or blocked.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select throws_ok(
  $$update public.users set deleted_at = now() where id = '00000000-0000-4000-8000-000000000001'$$,
  '42501', null, 'a member cannot pretend to be deleted');
select lives_ok(
  $$update public.users set bio = 'Hi' where id = '00000000-0000-4000-8000-000000000001'$$,
  'the rest of the profile can be changed');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000005", "role": "authenticated"}';
select is(public.is_admin('00000000-0000-4000-8000-000000000005'), false,
  'a deleted administrator has no rights');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select is(public.is_admin('00000000-0000-4000-8000-000000000004'), true, 'another one keeps them');

-- A plan cannot collect members who chose not to be seen.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
insert into public.travel_plans (id, owner_id, title, participant_ids) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000001', 'Trip',
   array['00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003']);
reset role;
select results_eq(
  $$select user_id from public.travel_plan_members where plan_id = '00000000-0000-4000-8000-0000000000b1'$$,
  $$values ('00000000-0000-4000-8000-000000000002'::uuid)$$,
  'a new plan takes the visible member and leaves out the hidden one');
select is((select count(*)::int from public.write_log
    where writer = '00000000-0000-4000-8000-000000000001' and action = 'plan_members'), 1,
  'and the one it took counts towards the limit');
insert into public.write_log (writer, action)
  select '00000000-0000-4000-8000-000000000001', 'plan_members' from generate_series(1, 29);
set local role authenticated;
select throws_ok(
  $$insert into public.travel_plans (owner_id, title, participant_ids) values
    ('00000000-0000-4000-8000-000000000001', 'More', array['00000000-0000-4000-8000-000000000002'])$$,
  'PT429', 'too_many_writes', 'which holds for new plans too');

-- Each new price tells the seller, so prices have a limit.
insert into public.listing_offers (id, listing_id, buyer_id, seller_id, offered_price, currency) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000c1',
   '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 50, 'EUR');
select lives_ok(
  $$update public.listing_offers set offered_price = 60 where id = '00000000-0000-4000-8000-0000000000f1'$$,
  'an offer can be raised');
select throws_ok($test$do $$ begin
    for i in 1..60 loop
      update public.listing_offers set offered_price = 60 + i where id = '00000000-0000-4000-8000-0000000000f1';
    end loop; end $$$test$,
  'PT429', 'too_many_writes', 'but not all day long');

-- Whether somebody blocked the caller is not told.
select is(public.ride_visible(gen_random_uuid(), '00000000-0000-4000-8000-000000000002', current_date + 9), false,
  'a ride that does not exist says nothing about its driver');
select is(public.ride_visible('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-000000000002',
    current_date + 9), true, 'a real one is visible');
select is((select count(*)::int from public.rides), 1, 'in the list as well');

-- What belongs to the server or to the other side.
select throws_ok(
  $$update public.messages set id = gen_random_uuid() where id = '00000000-0000-4000-8000-0000000000a2'$$,
  '42501', null, 'the id of a message stays');
update public.messages set read_by = array['nonsense'] where id = '00000000-0000-4000-8000-0000000000a2';
select is((select read_by from public.messages where id = '00000000-0000-4000-8000-0000000000a2'),
  array['00000000-0000-4000-8000-000000000002'], 'nobody says who else has read it');
update public.messages set read_by = read_by || '00000000-0000-4000-8000-000000000001'::text
  where id = '00000000-0000-4000-8000-0000000000a2';
select is((select read_by from public.messages where id = '00000000-0000-4000-8000-0000000000a2'),
  array['00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001'],
  'only that they have read it');
insert into public.feedback (id, user_id, type, title, description, status, priority) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000001', 'bug', 'Map', 'Empty', 'resolved', 'low');
select is((select status from public.feedback where id = '00000000-0000-4000-8000-0000000000d1'), 'submitted',
  'new feedback waits for an answer');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select throws_ok('update public.listing_sales set is_top = true', '42501', null,
  'a seller does not promote an advert for free');
select lives_ok('update public.listing_sales set price = 90', 'but sets the price');

-- Notifications go out at once, whoever caused them.
reset role;
update public.member_notifications set delivered_at = now();
insert into public.member_notifications (user_id, subject, kind, link, attempts) values
  ('00000000-0000-4000-8000-000000000002', 'new', 'message_new', '/messages', 0),
  ('00000000-0000-4000-8000-000000000002', 'refused', 'message_new', '/messages', 1);
set local role service_role;
set local request.jwt.claims = '{"role": "service_role"}';
insert into claimed select id from public.claim_notifications(p_limit => 50, p_fresh_only => true);
select results_eq(
  'select subject from public.member_notifications n join claimed using (id)',
  $$values ('new')$$, 'after an action only what has not been tried goes out');
select is((select count(*)::int from public.claim_notifications(p_limit => 50, p_fresh_only => true)), 0,
  'and only once');
select is((select count(*)::int from public.claim_notifications(p_limit => 50)), 1,
  'the daily run tries again what was refused');
set local role authenticated;
select throws_ok('select * from public.claim_notifications()', '42501', null,
  'a member cannot claim anything');

-- A blocked member is sent to a page that exists.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select lives_ok(
  $$select public.admin_block_member('00000000-0000-4000-8000-000000000001', 'Spam in messages')$$,
  'an administrator can block the member');
reset role;
select is((select link from public.member_notifications
    where user_id = '00000000-0000-4000-8000-000000000001' and kind = 'account_blocked'),
  '/info/contact', 'the notice leads to the contact form');
select is_empty(
  $$select proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prosrc like '%''/contact''%'$$,
  'no other notice leads to a page that is gone');

select * from finish();
rollback;
