-- Visits from Google Analytics: who writes and reads them, and when a rule speaks.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(22);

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
create function pg_temp.day(p_path text, p_ago integer, p_visits integer, p_sign_ups integer,
  p_answers integer default 0) returns jsonb language sql as $$
  select jsonb_build_object('path', p_path, 'day', current_date - 3 - p_ago, 'visits', p_visits,
    'sign_ups', p_sign_ups, 'answers', p_answers);
$$;
create function pg_temp.save(p_hour integer, variadic p_days jsonb[]) returns void language sql as $$
  select public.save_seo_visits(date_trunc('day', now()) + make_interval(hours => p_hour),
    current_date - 65, current_date - 3, '{"to": "x"}', to_jsonb(p_days));
$$;
create function pg_temp.open_rule(p_rule text) returns text language sql as $$
  select f.section || ' ' || f.pages || '/' || f.total || ' P' || f.priority || ' ' || f.area
  from public.seo_findings f where f.rule = p_rule and f.resolved_at is null;
$$;

set local role service_role;
insert into public.seo_pages (path, section, status, title, description, canonical, indexable,
  words, structured_data, checked_at)
select p.path, p.section, 200, 'T', 'D', '', true, 200, '{}', now()
from (values ('/good', 'static'), ('/leaves', 'static'), ('/few', 'static'), ('/job', 'jobs')) p(path, section);

select lives_ok($$select pg_temp.save(1, pg_temp.day('/good', 0, 200, 15, 5),
  pg_temp.day('/good', 55, 200, 40), pg_temp.day('/leaves', 1, 100, 0), pg_temp.day('/few', 1, 20, 0),
  pg_temp.day('/job', 1, 300, 0), pg_temp.day('/gone', 1, 5, 1))$$, 'the server saves the days');
select pg_temp.save(1, pg_temp.day('/good', 0, 200, 15, 5),
  pg_temp.day('/good', 55, 200, 40), pg_temp.day('/leaves', 1, 100, 0), pg_temp.day('/few', 1, 20, 0),
  pg_temp.day('/job', 1, 300, 0), pg_temp.day('/gone', 1, 5, 1));
select is((select count(*)::int from public.seo_visit_days), 6, 'the same run again adds nothing');
select throws_ok($$select pg_temp.save(0, pg_temp.day('/x', 0, 1, 0))$$, '55000', null, 'an older run is refused');
select results_eq($$select path, steps, expected, passed from public.seo_visit_numbers() order by path$$,
  $$values ('/few', 0, 1.3, false), ('/gone', 1, null, false), ('/good', 20, null, false),
    ('/job', 0, null, false), ('/leaves', 0, 9.1, true)$$,
  'a page is compared with others of its part, and only when there is enough to compare');
select public.find_seo_chances('analytics', now());
select is(pg_temp.open_rule('leaves'), 'static 1/3 P2 conversion', 'visits that lead nowhere');
select is(pg_temp.open_rule('sign_ups_fell'), 'site 1/1 P1 conversion', 'fewer sign-ups on the whole site');
select is((select count(*)::int from public.seo_findings), 2, 'and nothing else');

update public.seo_visit_days set sign_ups = 20 where day < current_date - 40;
select public.find_seo_chances('analytics', now() + interval '1 second');
select is(pg_temp.open_rule('sign_ups_fell'), null, 'from twenty to sixteen is chance');
select lives_ok($$select public.save_seo_visits(now() + interval '1 day', current_date - 65, current_date - 3, '{}', '[]')$$,
  'nobody from a search engine is an answer too');
select is((select count(*)::int from public.seo_visit_days), 0, 'and replaces the days');
select public.find_seo_chances('analytics', now() + interval '2 seconds');
select is((select count(*)::int from public.seo_findings where resolved_at is null), 0, 'then there is nothing to say');

reset role;
insert into public.seo_changes (path, field, before, after, seen_at) values
  ('/good', 'title', 'A', 'B', current_date - 40), ('/good', 'title', 'A', 'B', current_date - 60);
insert into public.seo_search_days
select '/good', current_date - 3 - n, 10, 100, 5 from generate_series(0, 100) n;
select is((select sign_ups_before from public.seo_change_effects() where seen_on = current_date - 40), null,
  'without Google Analytics a change says nothing about sign-ups');
insert into public.seo_visit_days
select '/good', current_date - 3 - n, 10, case when n < 38 then 2 else 1 end, 0 from generate_series(0, 80) n;
select results_eq($$select current_date - seen_on, sign_ups_before, sign_ups_after, clicks_before
    from public.seo_change_effects()$$,
  $$values (40, 28, 56, 280), (60, null, null, 280)$$, 'with it they are counted four weeks before and after');

set local role authenticated;
select pg_temp.as_member(1);
select is((select count(*)::int from public.seo_visit_days), 0, 'a member sees no visits');
select is((select count(*)::int from public.seo_visit_numbers()), 0, 'no numbers');
select is((select count(*)::int from public.seo_change_effects()), 0, 'no changes');
select throws_ok($$select pg_temp.save(9, pg_temp.day('/x', 0, 1, 0))$$, '42501', null, 'and saves nothing');
select pg_temp.as_member(2);
select is((select visits from public.seo_visit_numbers() where path = '/good'), 280, 'an administrator sees them');
select throws_ok($$delete from public.seo_visit_days$$, '42501', null, 'but deletes nothing');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$select * from public.seo_visit_days$$, '42501', null, 'a guest may not ask');
select throws_ok($$select * from public.seo_visit_numbers()$$, '42501', null, 'for numbers');
select throws_ok($$select * from public.seo_change_effects()$$, '42501', null, 'or changes');

select * from finish();
rollback;
