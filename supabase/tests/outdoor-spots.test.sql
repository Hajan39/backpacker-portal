-- Places outside on the map: who sees them, who changes them, how many one may add.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(33);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 4) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 4) n
on conflict (id) do nothing;
-- 1 adds places, 2 looks, 3 was blocked by 1, 4 administers.
update public.users set role = 'ADMIN' where id = pg_temp.id(4);
insert into public.member_blocks (blocker_id, blocked_id) values (pg_temp.id(1), pg_temp.id(3));

create function pg_temp.as_member(n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.spot(p_owner integer, p_lat double precision default 50.8,
  p_kind text default 'tent', p_access text default 'unknown', p_note text default 'Flat grass by the river.')
returns uuid language sql as $$
  insert into public.outdoor_spots (owner_id, kind, name, note, lat, lng, access)
  values (pg_temp.id(p_owner), p_kind, ' By the river ', p_note, p_lat, 14.3, p_access) returning id;
$$;
create temporary table made (n integer, id uuid);
grant all on made to authenticated, anon;

set local role authenticated;
select pg_temp.as_member(1);
insert into made select 1, pg_temp.spot(1);
insert into made select 2, pg_temp.spot(1, 51, 'shelter', 'allowed');
select is((select name from public.outdoor_spots where id = (select id from made where n = 1)),
  'By the river', 'a place is saved, without spaces around');
select throws_ok($$select pg_temp.spot(1, 91)$$, '23514', null, 'it is on the earth');
select throws_ok($$select pg_temp.spot(1, 'NaN')$$, '23514', null, 'and is a number');
select throws_ok($$select pg_temp.spot(1, 50, 'hotel')$$, '23514', null, 'the kind is a known one');
select throws_ok($$select pg_temp.spot(1, 50, 'tent', 'sure')$$, '23514', null, 'so is who allows it');
select throws_ok($$select pg_temp.spot(1, 50, 'tent', 'unknown', ' Nice       ')$$, '23514', null,
  'spaces do not make a description');
select throws_ok($$select pg_temp.spot(2)$$, '42501', null, 'nobody adds one for somebody else');
select throws_ok($$update public.outdoor_spots set owner_id = pg_temp.id(2)$$, '42501', null,
  'or gives one away');

select pg_temp.as_member(2);
select is((select count(*)::int from public.outdoor_spots), 2, 'another member sees them');
select is((select name from public.spot_author((select id from made where n = 1))), 'Member 1',
  'and who added them');
select is_empty($$update public.outdoor_spots set name = 'Mine now' returning id$$, 'but changes none');
select is_empty($$delete from public.outdoor_spots returning id$$, 'and deletes none');
select pg_temp.as_member(3);
select is((select count(*)::int from public.outdoor_spots), 0, 'whom the author blocked sees nothing');
select is((select count(*)::int from public.spot_author((select id from made where n = 1))), 0,
  'not even the name');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select is((select count(id)::int from public.outdoor_spots), 2, 'a guest sees the places');
select throws_ok('select owner_id from public.outdoor_spots', '42501', null, 'without who added them');
select throws_ok($$select * from public.spot_author(pg_temp.id(1))$$, '42501', null, 'by any way');
select throws_ok($$select pg_temp.spot(1)$$, '42501', null, 'and adds nothing');

-- Reported, hidden, exported.
set local role authenticated;
select pg_temp.as_member(2);
select ok(public.create_report('spot', (select id from made where n = 2), 'illegal'), 'one can be reported');
select pg_temp.as_member(4);
select is((select link from public.admin_content('spot') where id = (select id from made where n = 2)),
  '/stays/outdoors?spot=' || (select id from made where n = 2), 'the administration lists it with a link');
select lives_ok($$select public.admin_hide('spot', (select id from made where n = 2), 'Private land')$$,
  'an administrator hides it');
-- Hiding acts as the site from then on.
select pg_temp.as_member(4);
select is((select state from public.admin_content('spot') where id = (select id from made where n = 2)),
  'hidden', 'and sees that it is hidden');
select pg_temp.as_member(2);
select is((select count(*)::int from public.outdoor_spots where id = (select id from made where n = 2)), 0,
  'then others do not see it');
select is((select count(*)::int from public.spot_author((select id from made where n = 2))), 0,
  'nor who added it');
select pg_temp.as_member(1);
select ok(exists (select 1 from public.member_notifications where user_id = pg_temp.id(1)),
  'the author is told');
select lives_ok($$update public.outdoor_spots set name = 'Another name'
  where id = (select id from made where n = 2)$$, 'the author can still change it');
select is(jsonb_array_length(public.export_my_data() -> 'outdoor_spots'), 2, 'the export has all of them');
select pg_temp.as_member(2);
select is((select count(*)::int from public.outdoor_spots where id = (select id from made where n = 2)), 0,
  'which does not bring it back');
select pg_temp.as_member(4);
select public.admin_restore('spot', (select id from made where n = 2));
select pg_temp.as_member(2);
select is((select count(*)::int from public.outdoor_spots where id = (select id from made where n = 2)), 1,
  'an administrator puts it back');

-- How many.
select pg_temp.as_member(1);
select lives_ok($$select pg_temp.spot(1) from generate_series(1, 8)$$, 'ten a day are fine');
select throws_ok($$select pg_temp.spot(1)$$, '23514', 'spot_daily', 'eleven are not');
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.outdoor_spots (owner_id, kind, name, note, lat, lng, access, created_at)
select pg_temp.id(2), 'water', 'Spring', 'Runs all year long.', 50, 14, 'unknown', now() - interval '9 days'
from generate_series(1, 100);
set local role authenticated;
select pg_temp.as_member(2);
select throws_ok($$select pg_temp.spot(2)$$, '23514', 'spot_limit', 'a hundred is the most');

reset role;
select set_config('request.jwt.claims', '', true);
delete from public.users where id = pg_temp.id(1);
select is((select count(*)::int from public.outdoor_spots where owner_id = pg_temp.id(1)), 0,
  'they go with the account');
select * from finish();
rollback;
