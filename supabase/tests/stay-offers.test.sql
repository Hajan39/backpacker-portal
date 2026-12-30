-- Places to stay: who sees them, who changes them, and what one has to say.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(27);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 4) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 4) n
on conflict (id) do nothing;
-- 1 offers, 2 looks, 3 was blocked by 1, 4 administers.
update public.users set role = 'ADMIN' where id = pg_temp.id(4);
insert into public.member_blocks (blocker_id, blocked_id) values (pg_temp.id(1), pg_temp.id(3));

create function pg_temp.as_member(n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.offer(p_owner integer, p_kind text default 'free', p_hours integer default null,
  p_to date default null) returns uuid language sql as $$
  insert into public.stay_offers (owner_id, kind, title, description, town, country_code, place,
    guests, tasks, hours_per_week, days_per_week, available_to)
  values (pg_temp.id(p_owner), p_kind, ' A bed in Nelson ', 'A quiet room near the beach.', 'Nelson',
    'NZ', 'room', 2, case p_kind when 'work' then 'Feeding the chickens' end, p_hours,
    case p_kind when 'work' then 5 end, p_to) returning id;
$$;
create temporary table made (n integer, id uuid);
grant all on made to authenticated, anon;

set local role authenticated;
select pg_temp.as_member(1);
insert into made select 1, pg_temp.offer(1);
insert into made select 2, pg_temp.offer(1, 'work', 20);
select is((select title from public.stay_offers where id = (select id from made where n = 1)),
  'A bed in Nelson', 'an offer is saved, without spaces around');
select is((select listed_until from public.stay_offers where id = (select id from made where n = 1)),
  public.earliest_today() + 90, 'it stays for 90 days');
select throws_ok($$select pg_temp.offer(1, 'work', 31)$$, '23514', null, 'more than 30 hours is a job');
select throws_ok($$select pg_temp.offer(1, 'work', null)$$, '23514', null, 'work says how many hours');
select throws_ok($$select pg_temp.offer(1, 'free', 5)$$, '23514', null, 'a free place asks for no work');
select throws_ok($$select pg_temp.offer(1, 'free', null, current_date - 5)$$, '23514', 'stay_date',
  'it cannot be over already');
select throws_ok($$select pg_temp.offer(2)$$, '42501', null, 'nobody offers for somebody else');
select throws_ok($$update public.stay_offers set listed_until = current_date + 900$$, '42501', null,
  'nobody decides how long it stays');
select lives_ok($$select pg_temp.offer(1) from generate_series(1, 3)$$, 'five at once are fine');
select throws_ok($$select pg_temp.offer(1)$$, '23514', 'stay_limit', 'six are not');

select pg_temp.as_member(2);
select is((select count(*)::int from public.stay_offers), 5, 'another member sees them');
select is((select name from public.stay_host((select id from made where n = 1))), 'Member 1',
  'and whose they are');
select is_empty($$update public.stay_offers set title = 'Mine now' returning id$$, 'but changes none');
select is_empty($$delete from public.stay_offers returning id$$, 'and deletes none');
select pg_temp.as_member(3);
select is((select count(*)::int from public.stay_offers), 0, 'whom the host blocked sees nothing');
select is((select count(*)::int from public.stay_host((select id from made where n = 1))), 0,
  'not even the name');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select is((select count(id)::int from public.stay_offers), 5, 'a guest reads them');
select throws_ok('select owner_id from public.stay_offers', '42501', null, 'without whose they are');
select throws_ok($$select * from public.stay_host(pg_temp.id(1))$$, '42501', null, 'by any way');
select throws_ok($$select pg_temp.offer(1)$$, '42501', null, 'and offers nothing');

-- Ended, reported, hidden, exported.
set local role authenticated;
select pg_temp.as_member(1);
update public.stay_offers set ended_at = now() where id = (select id from made where n = 1);
select pg_temp.as_member(2);
select is((select count(*)::int from public.stay_offers), 4, 'an ended one is gone for others');
select ok(public.create_report('stay', (select id from made where n = 2), 'scam'), 'one can be reported');
select pg_temp.as_member(4);
select lives_ok($$select public.admin_hide('stay', (select id from made where n = 2), 'Not real')$$,
  'an administrator hides it');
select pg_temp.as_member(2);
select is((select count(*)::int from public.stay_offers where id = (select id from made where n = 2)), 0,
  'then others do not see it');
select pg_temp.as_member(1);
update public.stay_offers set title = 'Another name' where id = (select id from made where n = 2);
select is(jsonb_array_length(public.export_my_data() -> 'stay_offers'), 5, 'the export has all of them');
select pg_temp.as_member(2);
select is((select count(*)::int from public.stay_offers where id = (select id from made where n = 2)), 0,
  'saving a hidden one does not bring it back');
select pg_temp.as_member(4);
select public.admin_restore('stay', (select id from made where n = 2));
select pg_temp.as_member(2);
select is((select count(*)::int from public.stay_offers where id = (select id from made where n = 2)), 1,
  'an administrator puts it back');
select * from finish();
rollback;
