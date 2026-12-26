-- Who gets to what, for the owner, another member and a guest. An example for
-- new tables; whole flows are in tests/e2e/signed-in*.spec.ts.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(9);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'owner@example.test', 'Owner'),
  ('00000000-0000-4000-8000-000000000002', 'other@example.test', 'Other')
  on conflict (id) do nothing;
insert into public.promotion_credits (id, member_id, days, reason) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 7, 'three');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select results_eq('select days from public.promotion_credits', array[7],
  'a member sees the own reward');
select throws_ok(
  $$insert into public.promotion_credits (member_id, days, reason)
    values ('00000000-0000-4000-8000-000000000001', 90, 'ten')$$,
  '42501', null, 'but cannot give one to themselves');
select throws_ok('update public.promotion_credits set days = 90',
  '42501', null, 'nor make it longer');
select throws_ok(
  $$select public.use_promotion_credit('00000000-0000-4000-8000-0000000000c1', gen_random_uuid())$$,
  '42501', 'not_yours', 'nor use it for an advert that is not theirs');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select is_empty('select 1 from public.promotion_credits',
  'another member does not see it');
select throws_ok('select public.settle_invites()', '42501', null,
  'a member cannot run the daily count');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok('select 1 from public.promotion_credits', '42501', null,
  'a guest does not reach the table');
select throws_ok('select public.accept_invite()', '42501', null,
  'a guest cannot accept an invitation');
select throws_ok('select 1 from private.kept_blocks', '42501', null,
  'a guest does not reach a table in private');

select * from finish();
rollback;
