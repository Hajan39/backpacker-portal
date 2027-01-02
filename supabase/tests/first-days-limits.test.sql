-- What one member, or all guests together, can write in the first days.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(21);

insert into auth.users (id, email, email_confirmed_at)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', now()
from generate_series(1, 3) n;
insert into public.users (id, email, name)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'm' || n || '@example.test', 'Member ' || n
from generate_series(1, 3) n
on conflict (id) do nothing;
-- 1 sells, 2 and 3 buy.
insert into public.listings (id, owner_id, title, description, category, status) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 'Tent', 'x', 'camping', 'for_sale'),
  ('00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000001', 'Stove', 'x', 'camping', 'for_sale'),
  ('00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-000000000001', 'Van', 'x', 'camping', 'for_sale');
insert into public.gdpr_consents (user_id, consent_type) values ('00000000-0000-4000-8000-000000000002', 'analytics');
-- Two open offers from before there was a rule.
insert into public.listing_offers (id, listing_id, buyer_id, seller_id, offered_price, currency)
select ('00000000-0000-4000-8000-0000000000f' || n)::uuid, '00000000-0000-4000-8000-0000000000c3',
  '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 10 * n, 'EUR'
from generate_series(1, 2) n;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';

-- Consents.
select throws_ok(
  $$insert into public.gdpr_consents (user_id, consent_type) values ('00000000-0000-4000-8000-000000000002', 'analytics')$$,
  '42501', null, 'a member writes no consent');
select throws_ok('update public.gdpr_consents set user_id = user_id', '42501', null, 'and changes none');
select is((select count(*)::int from public.gdpr_consents), 1, 'but still reads the own one');
select is(jsonb_array_length(public.export_my_data() -> 'consents'), 1, 'and finds it in the export');

-- Offers.
prepare offer as insert into public.listing_offers (listing_id, buyer_id, seller_id, offered_price, currency)
  values ($1, $2, '00000000-0000-4000-8000-000000000001', 50, 'EUR');
select lives_ok(
  $$execute offer('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000002')$$,
  'a member makes an offer');
select throws_ok(
  $$execute offer('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000002')$$,
  '23505', 'offer_pending', 'not a second one while it is open');
select throws_ok(
  $$insert into public.listing_offers (listing_id, buyer_id, seller_id, offered_price, currency)
    select '00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000002',
      '00000000-0000-4000-8000-000000000001', n, 'EUR' from generate_series(1, 2) n$$,
  '23505', 'offer_pending', 'nor two in one request');
select lives_ok(
  $$execute offer('00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000002')$$,
  'an offer for another advert is fine');
select lives_ok(
  $$update public.listing_offers set offered_price = 60
    where listing_id = '00000000-0000-4000-8000-0000000000c1'$$, 'the price can be raised');
update public.listing_offers set status = 'withdrawn' where listing_id = '00000000-0000-4000-8000-0000000000c1';
select lives_ok(
  $$execute offer('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000002')$$,
  'after taking it back there can be a new one');
select lives_ok(
  $$update public.listing_offers set offered_price = 15 where id = '00000000-0000-4000-8000-0000000000f1'$$,
  'of two old open offers each can be changed');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select lives_ok(
  $$execute offer('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000003')$$,
  'an open offer of one member does not stop another');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok(
  $$select public.accept_offer('00000000-0000-4000-8000-0000000000f2', 20, 'EUR')$$,
  'and the seller can accept one of two old ones');

-- Saved things and places.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
prepare favorites as insert into public.user_favorites (user_id, item_type, item_id)
  select '00000000-0000-4000-8000-000000000002', 'job', gen_random_uuid() from generate_series(1, $1);
select lives_ok('execute favorites(500)', 'many saved jobs can arrive at once');
select throws_ok('execute favorites(1)', 'PT429', 'too_many_writes', 'but not without an end');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
prepare places as insert into public.listing_locations (listing_id, country, city)
  select '00000000-0000-4000-8000-0000000000c1', 'NZ', 'Nelson' from generate_series(1, $1);
select lives_ok('execute places(200)', 'an advert can be saved again and again');
select throws_ok('execute places(1)', 'PT429', 'too_many_writes', 'within limits');

-- The newsletter.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select lives_ok(
  $$select public.subscribe_newsletter('g' || n || '@example.test') from generate_series(1, 27) n$$,
  'guests can ask for the newsletter');
select throws_ok($$select public.subscribe_newsletter('more@example.test')$$,
  'PT429', 'too_many_writes', 'up to 27 in an hour');
reset role;
insert into public.newsletter_subscribers (email)
  select 'w' || n || '@example.test' from generate_series(1, 50) n;
set local role service_role;
set local request.jwt.claims = '{"role": "service_role"}';
do $$ begin
  for i in 1..50 loop
    perform public.claim_newsletter_confirmation('w' || i || '@example.test');
  end loop;
end $$;
select is((select count(*)::int from public.newsletter_subscribers where confirm_sent_at is not null), 40,
  'and 40 letters leave a day');
-- One connection cannot show two requests at once, but it can show what they wait for.
select is((select count(*)::int from pg_locks
  where locktype = 'advisory' and pid = pg_backend_pid() and granted
    and ((classid::bigint << 32) | objid::bigint) = hashtextextended('newsletter_confirmations', 0)),
  1, 'also when many ask at once: they wait for each other');

select * from finish();
rollback;
