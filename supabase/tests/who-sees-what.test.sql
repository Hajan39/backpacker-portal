-- People see no more about each other than they need.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(12);

insert into auth.users (id, email, email_confirmed_at)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', now()
from generate_series(1, 3) n;
insert into public.users (id, email, name, role)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', 'Member ' || n,
  case when n = 3 then 'ADMIN' else 'USER' end
from generate_series(1, 3) n
  on conflict (id) do update set name = excluded.name, role = excluded.role;

-- 1 sells and employs, 2 buys and applies, 3 looks after the site.
set local session_replication_role = replica;
insert into public.listings (id, owner_id, title, description, category, status) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000001', 'Tent', 'x', 'other', 'for_sale');
insert into public.listing_offers (id, listing_id, buyer_id, seller_id, offered_price, currency, status) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000d1',
   '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 10, 'EUR', 'pending');
insert into public.jobs (id, author_id, title, description, category, company, location, salary, duration) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-000000000001', 'Picking', 'x', 'agriculture', 'Farm', 'Nelson', 30, '3 months');
insert into public.applications (id, job_id, applicant_id, status) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000f1',
   '00000000-0000-4000-8000-000000000002', 'PENDING');
insert into public.feedback (id, user_id, title, description, type) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000001', 'Idea', 'x', 'feature');
insert into public.feedback_votes (feedback_id, user_id, vote_type) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000002', 'upvote');
insert into public.reviews (reviewer_id, reviewed_id, rating, comment) values
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 5, 'Kind');
set local session_replication_role = origin;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok($$select public.accept_offer('00000000-0000-4000-8000-0000000000e1', 10, 'EUR')$$, 'a sale still starts');
select results_eq('select buyer_email::text from public.listing_transfers', array[''], 'without the address of the buyer');
select is((select count(*) from public.applications), 1::bigint, 'an employer reads an application');
select is(public.export_my_data() #>> '{reviews_received,0,comment}', 'Kind', 'the copy has the review');
select is(public.export_my_data() #>> '{reviews_received,0,reviewer_id}', null, 'but not who wrote it');
select ok(public.export_my_data() ?& array['consents', 'notifications', 'files', 'feedback_votes'],
  'and the parts that were missing');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select is((select count(*) from public.applications), 0::bigint, 'an administrator does not read it');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
update public.applications set status = 'WITHDRAWN';
select is((select count(*) from public.applications), 1::bigint, 'the applicant keeps what was taken back');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select is((select count(*) from public.applications), 0::bigint, 'the employer does not');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select results_eq('select vote_type::text from public.feedback_votes', array['upvote'], 'a guest counts votes');
select throws_ok('select user_id from public.feedback_votes', '42501', null, 'and does not learn whose they are');
select throws_ok('select private.export_rest(gen_random_uuid())', '42501', null, 'nor somebody else''s data');
select * from finish();
rollback;
