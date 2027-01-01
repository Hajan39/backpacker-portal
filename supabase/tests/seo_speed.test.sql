-- Speed of pages: which ones are measured, who reads it, and when a rule speaks.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(18);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 2) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 2) n
on conflict (id) do nothing;
update public.users set role = 'ADMIN' where id = pg_temp.id(2);
create function pg_temp.as_member(n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.page(p_path text, p_test integer, p_real integer default null,
  p_shift numeric default 0) returns jsonb language sql as $$
  select jsonb_build_object('path', p_path, 'test_score', 50, 'test_shown_ms', p_test,
    'test_blocked_ms', 10, 'test_shift', p_shift, 'real_shown_ms', p_real);
$$;
create function pg_temp.save(p_hour integer, variadic p_pages jsonb[]) returns void language sql as $$
  select public.save_seo_speed(date_trunc('day', now()) + make_interval(hours => p_hour), '{}', to_jsonb(p_pages));
$$;
create function pg_temp.open_rule(p_rule text) returns text language sql as $$
  select f.section || ' ' || f.pages || '/' || f.total || ' P' || f.priority || ' ' || f.effect
    || ' ' || array_to_string(f.examples, ',')
  from public.seo_findings f where f.rule = p_rule and f.resolved_at is null;
$$;

set local role service_role;
select is(public.seo_paths_to_measure(), '{}', 'without the check of our pages there is nothing to measure');
insert into public.seo_pages (path, section, status, title, description, canonical, indexable,
  words, structured_data, checked_at)
select p.path, p.section, p.status, 'T', 'D', '', true, 200, '{}'::text[], now()
from (values ('/', 'static', 200), ('/closed', 'static', 404), ('/jobs/a', 'jobs', 200),
  ('/jobs/b', 'jobs', 200), ('/jobs/c', 'jobs', 200)) p(path, section, status)
union all
select '/a' || n, 'static', 200, 'T', 'D', '', true, 200, '{}'::text[], now() from generate_series(1, 8) n;
insert into public.seo_search_days values ('/a7', current_date - 4, 9, 100, 3), ('/jobs/c', current_date - 4, 2, 10, 3);
select is(public.seo_paths_to_measure(), array['/jobs/c', '/jobs/a', '/', '/a7', '/a1', '/a2', '/a3', '/a4'],
  'the first page and the most visited ones of every part');

select lives_ok($$select pg_temp.save(1, pg_temp.page('/', 5000, 2400), pg_temp.page('/a1', 4001),
  pg_temp.page('/a2', 4000), pg_temp.page('/a3', 1000, 2600), pg_temp.page('/gone', 9000))$$, 'the server saves');
select is(pg_temp.open_rule('slow'), 'static 1/4 P2 loses /a3', 'slow for visitors');
select is(pg_temp.open_rule('slow_in_test'), 'static 1/4 P3 unsure /a1',
  'slow in the test only, and not where visitors say otherwise');
select pg_temp.save(1, pg_temp.page('/', 5000, 2400));
select is((select count(*)::int from public.seo_speed), 1, 'the same run again replaces itself');
select is((select count(*)::int from public.seo_runs where source = 'speed'), 1, 'as one run');
select pg_temp.save(2, pg_temp.page('/', 5000, 2400));
select is(pg_temp.open_rule('slow'), null, 'what got better is closed');
select throws_ok($$select pg_temp.save(0, pg_temp.page('/', 1))$$, '55000', null, 'an older run is refused');
select throws_ok($$select public.save_seo_speed(now() + interval '1 day', '{}', '[]')$$, '22023', null, 'no pages is a failure');
select pg_temp.save(3, pg_temp.page('/', 100, null, 0.3));
select is(pg_temp.open_rule('slow_in_test'), 'static 1/1 P3 unsure /', 'a page that jumps');

reset role; set local role authenticated;
select pg_temp.as_member(1);
select is((select count(*)::int from public.seo_speed), 0, 'a member reads nothing');
select throws_ok($$select pg_temp.save(3, pg_temp.page('/', 1))$$, '42501', null, 'and saves nothing');
select throws_ok($$select public.seo_paths_to_measure()$$, '42501', null, 'and asks for no list');
select pg_temp.as_member(2);
select is((select count(*)::int from public.seo_speed), 3, 'an administrator reads it');
select throws_ok($$delete from public.seo_speed$$, '42501', null, 'and changes nothing');
reset role; set local role anon;
select throws_ok($$select * from public.seo_speed$$, '42501', null, 'a guest reads nothing');
select throws_ok($$select pg_temp.save(3, pg_temp.page('/', 1))$$, '42501', null, 'and saves nothing');

select * from finish();
rollback;
