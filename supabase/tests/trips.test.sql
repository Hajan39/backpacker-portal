-- The budget and the rides of a trip: who changes them, who reads them, and
-- what a link shows.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(30);

insert into auth.users (id, email, email_confirmed_at)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', now()
from generate_series(1, 4) n;
-- 1 owns the plan, 2 is on it, 3 is a stranger and 4 drives.
insert into public.users (id, email, name)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', 'Member ' || n
from generate_series(1, 4) n
  on conflict (id) do nothing;
insert into public.travel_plans (id, owner_id, title) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'South Island');
insert into public.travel_plan_members (plan_id, user_id, role) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000002', 'editor');
insert into public.travel_plan_links (plan_id, kind, token_hash, expires_at) values
  ('00000000-0000-4000-8000-0000000000a1', 'share',
   encode(sha256(convert_to('secret', 'UTF8')), 'hex'), now() + interval '7 days');
insert into public.rides (id, driver_id, from_town, to_town, country_code, departure_date, departure_time, seats, contribution, currency, note)
select ('00000000-0000-4000-8000-0000000000b' || n)::uuid, '00000000-0000-4000-8000-000000000004',
  'Picton', 'Nelson ' || n, 'NZ', current_date + n * 5, '09:00', 3, 5, 'NZD', 'Behind the church'
from generate_series(1, 3) n;
insert into public.rides (id, driver_id, from_town, to_town, country_code, departure_date, departure_time, seats) values
  ('00000000-0000-4000-8000-0000000000b9', '00000000-0000-4000-8000-000000000004',
   'Picton', 'Past', 'NZ', current_date - 9, '09:00', 3);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok(
  $$select public.save_plan_budget('00000000-0000-4000-8000-0000000000a1', null, 'NZD', 'equal',
      p_total => 2400, p_settling => 'Account 123', p_note => ' Roughly ')$$,
  'the owner writes the budget');
select is((select total || ' ' || note from public.travel_plan_budgets), '2400.00 Roughly', 'and reads it');
select throws_ok(
  $$select public.save_plan_budget('00000000-0000-4000-8000-0000000000a1', null, 'NZD', 'equal', p_total => 1)$$,
  'PT409', null, 'an older window does not write over a newer budget');
select throws_ok(
  $$select public.save_plan_budget('00000000-0000-4000-8000-0000000000a1',
      (select updated_at from public.travel_plan_budgets), 'NZD', 'equal', p_total => -1)$$,
  '23514', null, 'nothing costs less than nothing');
select throws_ok('update public.travel_plan_budgets set total = 1', '42501', null,
  'the table is written only through the function');
select lives_ok(
  $$select public.set_plan_ride('00000000-0000-4000-8000-0000000000a1', ('00000000-0000-4000-8000-0000000000b' || n)::uuid, false)
    from generate_series(1, 3) n$$,
  'the owner adds rides');
select throws_ok(
  $$select public.set_plan_ride('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b9', false)$$,
  'P0002', null, 'but not one that is over');
select throws_ok(
  $$insert into public.travel_plan_rides (plan_id, ride_id)
    values ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b9')$$,
  '42501', null, 'not directly either');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is((select settling from public.travel_plan_budgets), 'Account 123', 'people on the plan read all of the budget');
select is((select count(*)::int from public.travel_plan_rides x join public.rides r on r.id = x.ride_id), 3,
  'and the rides with their present price');
select throws_ok(
  $$select public.save_plan_budget('00000000-0000-4000-8000-0000000000a1', null, 'NZD', 'equal', p_total => 1)$$,
  '42501', null, 'an editor does not change the budget');
select throws_ok(
  $$select public.set_plan_ride('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', true)$$,
  '42501', null, 'nor the rides');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select is((select count(*)::int from public.travel_plan_rides), 0, 'the driver does not learn which plans have their ride');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select is((select count(*)::int from public.travel_plan_budgets), 0, 'a stranger sees no budget');
select is((select count(*)::int from public.travel_plan_rides), 0, 'and no rides');
select throws_ok(
  $$select public.save_plan_budget('00000000-0000-4000-8000-0000000000a1', null, 'NZD', 'equal', p_total => 1)$$,
  '42501', null, 'a stranger writes no budget');
select throws_ok(
  $$select public.set_plan_ride('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', null)$$,
  '42501', null, 'and takes no ride off');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok('select 1 from public.travel_plan_budgets', '42501', null, 'a guest does not reach the budget');
select throws_ok('select 1 from public.travel_plan_rides', '42501', null, 'nor the rides');
select throws_ok(
  $$select public.set_plan_ride('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', true)$$,
  '42501', null, 'nor the functions');
select is(public.shared_trip('secret') ->> 'budget', null, 'a link shows no budget by itself');
select is(public.shared_trip('secret') -> 'rides', '[]'::jsonb, 'and no rides');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select public.save_plan_budget('00000000-0000-4000-8000-0000000000a1',
  (select updated_at from public.travel_plan_budgets), 'NZD', 'equal',
  p_total => 2400, p_settling => 'Account 123', p_note => 'Roughly', p_in_links => true);
select public.set_plan_ride('00000000-0000-4000-8000-0000000000a1', ('00000000-0000-4000-8000-0000000000b' || n)::uuid, true)
  from generate_series(1, 2) n;
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is(
  (select array_agg(k order by k) from jsonb_object_keys(public.shared_trip('secret') -> 'budget') k),
  array['currency', 'deposit', 'deposit_due', 'note', 'own_costs', 'per_person', 'shared_costs', 'split', 'total'],
  'with the consent of the owner a link shows the budget, not how people settle');
select is(
  (select array_agg(k order by k) from jsonb_object_keys(public.shared_trip('secret') -> 'rides' -> 0) k),
  array['contribution', 'country_code', 'currency', 'departure_date', 'departure_time', 'from_town', 'seats', 'seats_taken', 'to_town'],
  'and of a ride neither who drives nor the note');
select is(jsonb_array_length(public.shared_trip('secret') -> 'rides'), 2, 'only the rides chosen for it');

reset role;
set local request.jwt.claims = '';
update public.rides set cancelled_at = now() where id = '00000000-0000-4000-8000-0000000000b1';
update public.rides set departure_date = current_date - 9 where id = '00000000-0000-4000-8000-0000000000b2';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is(public.shared_trip('secret') -> 'rides', '[]'::jsonb, 'a cancelled ride and one that is over leave the link');
select is(
  (select count(*)::int from public.travel_plan_rides x join public.rides r on r.id = x.ride_id
   where r.departure_date < current_date), 0, 'people on the plan do not see what a past ride was');
reset role;
set local request.jwt.claims = '';
delete from public.rides where id = '00000000-0000-4000-8000-0000000000b3';
select is((select count(*)::int from public.travel_plan_rides), 2, 'a deleted ride leaves the plan');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select public.save_plan_budget('00000000-0000-4000-8000-0000000000a1',
  (select updated_at from public.travel_plan_budgets), 'NZD', 'equal');
select is((select count(*)::int from public.travel_plan_budgets), 0, 'an empty budget goes away');
reset role;
select is(jsonb_array_length(private.export_more('00000000-0000-4000-8000-000000000001') -> 'travel_plan_rides'), 2,
  'the owner gets the rides of the plan in the export');

select * from finish();
rollback;
