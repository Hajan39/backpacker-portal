-- Saved searches for places to stay: who is told, once, and what is never told.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(30);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 6) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 6) n
on conflict (id) do nothing;
-- 1 offers, 2 looks, 3 was blocked by 1, 4 blocked 1, 5 administers, 6 offers too.
update public.users set role = 'ADMIN' where id = pg_temp.id(5);
insert into public.member_blocks (blocker_id, blocked_id) values
  (pg_temp.id(1), pg_temp.id(3)), (pg_temp.id(4), pg_temp.id(1));

create function pg_temp.as_member(n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.watch(p_owner integer, p_country text default null,
  p_place text default null, p_category text default null) returns uuid language sql as $$
  insert into public.listing_watches (owner_id, kind, name, country, place, category)
  values (pg_temp.id(p_owner), 'stay', 'My search', p_country, p_place, p_category) returning id;
$$;
create function pg_temp.offer(p_owner integer, p_town text, p_country text default 'NZ')
returns uuid language sql as $$
  insert into public.stay_offers (owner_id, kind, title, description, town, country_code, place, guests)
  values (pg_temp.id(p_owner), 'free', 'A bed', 'A quiet room near the beach.', p_town,
    p_country, 'room', 2) returning id;
$$;
-- As the owner of the database, because members read only their own.
create function pg_temp.told(n integer) returns integer language sql security definer as $$
  select count(*)::integer from public.member_notifications
  where user_id = pg_temp.id(n) and kind = 'stay_match';
$$;
create temporary table made (n integer, id uuid);
grant all on made to authenticated;

set local role authenticated;
select pg_temp.as_member(2);
select lives_ok($$select pg_temp.watch(2, 'NZ', 'nélson')$$, 'a country and a town can be watched');
select lives_ok($$select pg_temp.watch(2, 'NZ')$$, 'or a country');
select lives_ok($$select pg_temp.watch(2, null, 'Hobart', 'work')$$, 'or what for');
select throws_ok($$select pg_temp.watch(2)$$, '23514', null, 'nothing at all is no search');
select throws_ok($$select pg_temp.watch(2, 'NZ', null, 'vehicle')$$, '23514', null,
  'a vehicle is no place to stay');
select throws_ok($$insert into public.listing_watches (owner_id, kind, category)
  values (pg_temp.id(2), 'listing', 'work')$$, '23514', null, 'and work is no thing to buy');
select throws_ok($$insert into public.listing_watches (owner_id, kind, country, search)
  values (pg_temp.id(2), 'stay', 'NZ', 'beach')$$, '23514', null, 'the page has no search by words');
select throws_ok($$select pg_temp.watch(1, 'NZ')$$, '42501', null, 'nobody watches for somebody else');
select pg_temp.as_member(1);
select pg_temp.watch(1, 'NZ');
select is((select count(*)::int from public.listing_watches), 1, 'nobody reads the searches of others');
select pg_temp.as_member(3);
select pg_temp.watch(3, 'NZ');
select pg_temp.as_member(4);
select pg_temp.watch(4, 'NZ');

select pg_temp.as_member(1);
insert into made select 1, pg_temp.offer(1, 'Nelson');
select is(pg_temp.told(2), 1, 'two searches of one member that fit bring one alert');
select is(pg_temp.told(1), 0, 'the own offer brings none');
select is(pg_temp.told(3) + pg_temp.told(4), 0, 'nor does a block, whoever set it');
select pg_temp.as_member(2);
select is((select link || ' ' || (params ->> 'title') from public.member_notifications where kind = 'stay_match'),
  '/stays/' || (select id from made where n = 1) || ' A bed, Nelson', 'it says what and where');

-- Changing, ending and renewing.
select pg_temp.as_member(1);
update public.stay_offers set description = 'Now with a garden and a view.';
select is(pg_temp.told(2), 1, 'a change brings no second one');
update public.stay_offers set ended_at = now();
select is(pg_temp.told(2), 0, 'an ended offer takes an unread alert back');
update public.stay_offers set ended_at = null;
select is(pg_temp.told(2), 0, 'put back, it is no news to who was told');

-- A search made later hears of new offers only, also when an old one is changed.
select pg_temp.as_member(6);
select pg_temp.watch(6, 'NZ', 'Nelson');
select pg_temp.watch(6, 'AU', 'Hobart');
select pg_temp.as_member(1);
update public.stay_offers set title = 'Another name';
select is(pg_temp.told(6), 0, 'other words do not make an offer new');
update public.stay_offers set town = 'Hobart', country_code = 'AU';
select is(pg_temp.told(6), 1, 'another town does');
delete from public.stay_offers;
select is(pg_temp.told(6), 0, 'a deleted offer takes its alert back');

insert into made select 2, pg_temp.offer(1, 'Perth', 'AU');
select is(pg_temp.told(2) + pg_temp.told(6), 0, 'another town and country bring none');
delete from public.stay_offers;

-- Paused, hidden, expired.
select pg_temp.as_member(6);
insert into made select 3, pg_temp.offer(6, 'Nelson');
select is(pg_temp.told(2), 1, 'the next offer brings the next alert');
reset role;
select is((select private.match_preview(n) from public.member_notifications n where n.kind = 'stay_match'
    and n.user_id = pg_temp.id(2)),
  '{"text": "A quiet room near the beach.", "place": "Nelson", "watch": "My search"}'::jsonb,
  'the e-mail shows a part of the offer');
set local role authenticated;
select pg_temp.as_member(5);
select public.admin_hide('stay', (select id from made where n = 3), 'Not real');
select is(pg_temp.told(2), 0, 'a hidden offer takes its alert back');
select pg_temp.as_member(6);
update public.stay_offers set town = 'Nelson Bay', ended_at = null;
select is(pg_temp.told(2), 0, 'and changed while hidden it brings none');

select pg_temp.as_member(2);
update public.listing_watches set paused_at = now();
select pg_temp.as_member(6);
select pg_temp.offer(6, 'Nelson');
select is(pg_temp.told(2), 0, 'a paused search is silent');
select pg_temp.as_member(2);
update public.listing_watches set paused_at = null;

-- What is saved by the site itself is checked the same way.
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.stay_offers (owner_id, kind, title, description, town, country_code, place, guests, listed_until)
values (pg_temp.id(6), 'free', 'Over already', 'A quiet room near the beach.', 'Nelson', 'NZ', 'room', 2,
  current_date - 5);
select is(pg_temp.told(2), 0, 'an offer that has expired brings none');
select set_config('request.jwt.claims', '', true);
insert into made values (4, pg_temp.offer(6, 'Nelson'));
select is(pg_temp.told(2), 1, 'one that has not does');
update public.stay_offers set listed_until = current_date - 5 where id = (select id from made where n = 4);
select is((select private.match_preview(n) from public.member_notifications n where n.kind = 'stay_match'
    and n.user_id = pg_temp.id(2)), null, 'the e-mail shows nothing of one that has expired since');
select public.report_jobs_to_watches();
select is(pg_temp.told(2), 0, 'and the daily run takes its unread alert away');

set local role anon;
select throws_ok($$select id from public.listing_watches$$, '42501', null, 'a guest has no searches');
select * from finish();
rollback;
