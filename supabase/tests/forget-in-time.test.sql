-- What the privacy policy promises to delete goes with the daily job.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(9);

insert into auth.users (id, email, email_confirmed_at)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', now()
from generate_series(1, 2) n;
insert into public.users (id, email, name)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', 'Member ' || n
from generate_series(1, 2) n
  on conflict (id) do update set name = excluded.name;

-- Old rows cannot be written the usual way.
set local session_replication_role = replica;
insert into public.contact_submissions (name, email, subject, message, created_at) values
  ('Old', 'a@example.test', 's', 'old', now() - interval '3 years 1 day'),
  ('New', 'b@example.test', 's', 'new', now() - interval '2 years');
insert into public.reports (target_type, target_id, link, evidence, reason, status, created_at, updated_at) values
  ('listing', gen_random_uuid(), '/listings/x', '{}', 'spam', 'resolved', now() - interval '2 years', now() - interval '13 months'),
  ('listing', gen_random_uuid(), '/listings/x', '{}', 'spam', 'dismissed', now() - interval '2 years', now() - interval '11 months');
insert into public.newsletter_subscribers (email, source, user_id, filters, language, confirmed_at, unsubscribed_at, created_at) values
  ('gone@example.test', 'jobs', '00000000-0000-4000-8000-000000000001', '{"q": "farm"}', 'cs', now(), now(), now()),
  ('stays@example.test', 'jobs', null, '{"q": "farm"}', 'cs', now(), null, now() - interval '1 year'),
  ('never@example.test', 'jobs', null, null, null, null, null, now() - interval '31 days'),
  ('soon@example.test', 'jobs', null, null, null, null, null, now() - interval '3 days');
insert into public.listings (id, owner_id, title, description, category, status, updated_at) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-000000000001', 'Gone', 'x', 'other', 'deleted', now() - interval '31 days'),
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-000000000001', 'Lent', 'x', 'other', 'deleted', now() - interval '31 days'),
  ('00000000-0000-4000-8000-0000000000d3', '00000000-0000-4000-8000-000000000001', 'Fresh', 'x', 'other', 'deleted', now() - interval '3 days'),
  ('00000000-0000-4000-8000-0000000000d4', '00000000-0000-4000-8000-000000000001', 'Shown', 'x', 'other', 'owned', now() - interval '1 year'),
  ('00000000-0000-4000-8000-0000000000d5', '00000000-0000-4000-8000-000000000001', 'Wanted', 'x', 'other', 'deleted', now() - interval '31 days');
insert into public.listing_offers (listing_id, buyer_id, seller_id, offered_price, currency, status) values
  ('00000000-0000-4000-8000-0000000000d5', '00000000-0000-4000-8000-000000000002',
   '00000000-0000-4000-8000-000000000001', 10, 'EUR', 'rejected');
insert into public.rentals (listing_id, title, first_day, last_day, price_per_day, deposit, currency, status, owner_id, borrower_id)
values ('00000000-0000-4000-8000-0000000000d2', 'Lent', current_date, current_date, 0, 0, 'EUR', 'completed',
        '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');
insert into public.travel_plans (id, owner_id, title) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'South Island');
insert into public.travel_plan_changes (plan_id, actor_id, action, subject, fields) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'member_added', 'Member 2', '{}'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000002', 'member_left', 'An earlier name', '{}'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'stop_added', 'Nelson', '{}');
set local session_replication_role = origin;

select lives_ok('select public.run_admin_schedule()', 'the daily job runs');
select results_eq('select message from public.contact_submissions', array['new'], 'a message goes after three years');
select results_eq('select status from public.reports', array['dismissed'], 'a report goes a year after the decision');
select results_eq('select email from public.newsletter_subscribers order by email',
  array['gone@example.test', 'soon@example.test', 'stays@example.test'], 'an address nobody confirmed goes');
select is((select num_nonnulls(source, user_id, filters, language) from public.newsletter_subscribers
  where email = 'gone@example.test'), 0, 'after unsubscribing only the address stays');
select is((select filters ->> 'q' from public.newsletter_subscribers where email = 'stays@example.test'),
  'farm', 'who still wants alerts keeps the filters');
select results_eq('select title::text from public.listings order by title', array['Fresh', 'Lent', 'Shown', 'Wanted'],
  'a deleted advert goes after a month, unless it was lent or somebody made an offer');

delete from public.users where id = '00000000-0000-4000-8000-000000000002';
select results_eq('select coalesce(subject, $$-$$) from public.travel_plan_changes order by id',
  array['-', '-', 'Nelson'], 'the name of a member goes from plans of others');

set local role authenticated;
select throws_ok('select private.forget_in_time()', '42501', null, 'a member cannot start it');
select * from finish();
rollback;
