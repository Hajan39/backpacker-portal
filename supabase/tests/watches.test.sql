-- Saved searches follow the filters, the e-mail shows the match, pins stay in the country.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(19);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'seller@example.test', now()),
  ('00000000-0000-4000-8000-000000000002', 'buyer@example.test', now());
insert into public.users (id, email, name) values
  ('00000000-0000-4000-8000-000000000001', 'seller@example.test', 'Seller'),
  ('00000000-0000-4000-8000-000000000002', 'buyer@example.test', 'Buyer')
  on conflict (id) do nothing;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select lives_ok($$insert into public.listing_watches (owner_id, name, min_price, max_price, currency, condition)
  values ('00000000-0000-4000-8000-000000000002', 'My tent', 100, 500, 'EUR', 'good')$$,
  'a search takes the lowest price and the condition');
select throws_ok($$insert into public.listing_watches (owner_id, min_price)
  values ('00000000-0000-4000-8000-000000000002', 100)$$, '23514', null, 'a price needs a currency');
select throws_ok($$insert into public.listing_watches (owner_id, min_price, max_price, currency)
  values ('00000000-0000-4000-8000-000000000002', 500, 100, 'EUR')$$, '23514', null,
  'the lowest price is not above the highest');
select throws_ok($$insert into public.listing_watches (owner_id, kind, place, condition)
  values ('00000000-0000-4000-8000-000000000002', 'ride', 'Perth', 'good')$$, '23514', null,
  'a ride has no condition');
select throws_ok('select private.match_preview(null)', '42501', null, 'a preview is not for members');

reset role;
set local request.jwt.claims = '';
insert into public.listings (id, owner_id, title, description, category, condition, status, photos) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'Tent', 'For two', 'other', 'poor', 'for_sale', '{one.jpg,two.jpg}'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-000000000001', 'Cheap', 'For one', 'other', 'good', 'for_sale', null);
insert into public.listing_sales (listing_id, price, currency) values
  ('00000000-0000-4000-8000-0000000000a1', 200, 'EUR'),
  ('00000000-0000-4000-8000-0000000000a2', 50, 'EUR');
select is((select count(*) from public.member_notifications where kind = 'listing_match'), 0::bigint,
  'neither another condition nor a lower price is reported');
update public.listings set condition = 'good' where id = '00000000-0000-4000-8000-0000000000a1';
select is((select array_agg(subject) from public.member_notifications where kind = 'listing_match'),
  '{watch:00000000-0000-4000-8000-0000000000a1}', 'what fits every filter is');

insert into public.listing_locations (listing_id, city, country, is_primary) values
  ('00000000-0000-4000-8000-0000000000a1', 'Perth', 'Australia', true);
create temporary table claimed as
  select * from public.claim_notifications(10, '00000000-0000-4000-8000-000000000002');
select is((select preview from claimed where kind = 'listing_match'),
  '{"text": "For two", "photo": "one.jpg", "place": "Perth, Australia", "watch": "My tent", "condition": "good"}'::jsonb,
  'the e-mail gets a part of the advert, also what was saved after the price');
update public.listings set status = 'hidden' where id = '00000000-0000-4000-8000-0000000000a1';
select is((select private.match_preview(n) from public.member_notifications n where kind = 'listing_match' limit 1), null,
  'an advert that is gone is not shown');

insert into public.listing_watches (id, owner_id, kind, name, search) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000002', 'job', 'Apples', 'apple');
update public.listing_watches set armed_at = now() - interval '1 day', checked_at = now() - interval '1 day'
  where id = '00000000-0000-4000-8000-0000000000b1';
insert into public.jobs (id, author_id, title, company, location, description, category, salary, duration, apply_url, latitude, longitude) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 'Apple picker', 'Farm',
   'Ottawa, Ottawa region', 'Pick apples', 'agriculture', 0, 'seasonal', 'https://www.adzuna.ca/details/1', 5.7, -6.6),
  ('00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000001', 'Waiter', 'Lodge',
   'Banff, Canada', 'Serve guests', 'hospitality', 0, 'seasonal', null, 51.2, -115.6);
select is((select country from public.jobs where id = '00000000-0000-4000-8000-0000000000c1'), 'CA', 'the job is in Canada');
select is((select latitude from public.jobs where id = '00000000-0000-4000-8000-0000000000c1'), null,
  'a pin in Africa is not kept');
select is((select latitude from public.jobs where id = '00000000-0000-4000-8000-0000000000c2'), 51.2::float8,
  'a pin in the country is');
update public.jobs set latitude = 45.4, longitude = -75.7 where id = '00000000-0000-4000-8000-0000000000c1';
update public.jobs set latitude = 5.7, longitude = -6.6 where id = '00000000-0000-4000-8000-0000000000c1';
select is((select latitude from public.jobs where id = '00000000-0000-4000-8000-0000000000c1'), 45.4::float8,
  'the same mistake again does not replace a good pin');
select ok(private.in_country('NZ', -44, -176.5), 'the Chatham Islands are in New Zealand');
select ok(private.in_country('XX', 5, 5) and private.in_country(null, 5, 5), 'an unknown country is not judged');

update public.jobs set relevant_at = now() where id = '00000000-0000-4000-8000-0000000000c1';
select isnt((select public.report_jobs_to_watches()), 0, 'the job is found');
select is((select private.match_preview(n) from public.member_notifications n where kind = 'job_match'),
  '{"jobs": [{"id": "00000000-0000-4000-8000-0000000000c1", "title": "Apple picker", "company": "Farm", "location": "Ottawa, Ottawa region"}]}'::jsonb,
  'the e-mail lists the jobs');
update public.jobs set listed = false where id = '00000000-0000-4000-8000-0000000000c1';
select is((select private.match_preview(n) from public.member_notifications n where kind = 'job_match'),
  '{"jobs": []}'::jsonb, 'and leaves out what was taken down');
select is((select private.match_preview(n) from (
    select (jsonb_populate_record(null::public.member_notifications, '{"kind": "message_new", "subject": "x"}')).*) n), null,
  'nothing for other kinds');

select * from finish();
rollback;
