-- What comes from Search Console: who writes it, who reads it, and the sums.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(27);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 2) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 2) n
on conflict (id) do nothing;
-- 1 is a member, 2 administers.
update public.users set role = 'ADMIN' where id = pg_temp.id(2);
create function pg_temp.as_member(n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.day(p_path text, p_ago integer, p_clicks integer, p_impressions integer,
  p_position real default 5) returns jsonb language sql as $$
  select jsonb_build_object('path', p_path, 'day', current_date - p_ago, 'clicks', p_clicks,
    'impressions', p_impressions, 'position', p_position);
$$;
create function pg_temp.save(p_hour integer, p_days jsonb) returns void language sql as $$
  select public.save_seo_search(date_trunc('day', now()) + make_interval(hours => p_hour),
    current_date - 65, current_date - 3, '{"to": "x"}', p_days,
    '[{"query": "farm work", "clicks": 2, "impressions": 9, "position": 4.25}]');
$$;

set local role service_role;
insert into public.seo_pages (path, section, status, title, description, canonical, indexable,
  words, structured_data, checked_at)
select p.path, p.section, 200, 'T', 'D', '', true, 200, '{}', now()
from (values ('/guides', 'static'), ('/job/1', 'jobs'), ('/job/2', 'jobs'), ('/job/3', 'jobs')) p(path, section);

select lives_ok($$select pg_temp.save(1, jsonb_build_array(
  pg_temp.day('/job/1', 3, 0, 150, 10), pg_temp.day('/job/1', 4, 1, 50, 2),
  pg_temp.day('/job/2', 40, 5, 10), pg_temp.day('/job/old', 5, 3, 4)))$$, 'the server saves the days');
select pg_temp.save(1, jsonb_build_array(
  pg_temp.day('/job/1', 3, 0, 150, 10), pg_temp.day('/job/1', 4, 1, 50, 2),
  pg_temp.day('/job/2', 40, 5, 10), pg_temp.day('/job/old', 5, 3, 4)));
select is((select count(*)::int from public.seo_search_days), 4, 'the same run again adds nothing');
select is((select count(*)::int from public.seo_runs), 1, 'and is one run');
select throws_ok($$select pg_temp.save(2, '[]')$$, '22023', null, 'an empty answer is refused');
select is((select count(*)::int from public.seo_search_days), 4, 'and erases nothing');
select throws_ok($$select pg_temp.save(0, jsonb_build_array(pg_temp.day('/x', 3, 0, 1)))$$, '55000', null,
  'an older run is refused');
select throws_ok($$select pg_temp.save(3, jsonb_build_array(pg_temp.day('/x', 3, 2, 1)))$$, '23514', null,
  'more clicks than views cannot be');

select is(public.seo_paths_to_inspect(2), array['/guides', '/job/1'], 'our own pages are asked about first');
select lives_ok($$select public.save_seo_index(now() - interval '7 days',
  '[{"path": "/guides", "indexed": true, "state": "Submitted and indexed"},
    {"path": "/job/1", "indexed": true, "state": "Submitted and indexed", "crawled_at": "2027-01-01T00:00:00Z"},
    {"path": "/job/gone", "indexed": false, "state": "Not found (404)"}]')$$, 'the state in the index is saved');
select is((select count(*)::int from public.seo_index), 2, 'but not of a page that left the sitemap');
select is(public.seo_paths_to_inspect(2), array['/job/2', '/job/3'], 'then come those never asked about');
select public.save_seo_index(now(), '[{"path": "/job/2", "indexed": false, "state": "Crawled - currently not indexed"}]');
select is(public.seo_paths_to_inspect(4), array['/job/3', '/guides', '/job/1', '/job/2'], 'then the oldest');
select public.save_seo_index(now() - interval '8 days', '[{"path": "/job/2", "indexed": true, "state": "Old"}]');
select is((select indexed from public.seo_index where path = '/job/2'), false, 'older news does not win');
select throws_ok($$select public.save_seo_index(now(), '[]')$$, '22023', null, 'nothing is no run');

set local role authenticated;
select pg_temp.as_member(1);
select is((select count(*)::int from public.seo_search_days), 0, 'a member sees no days');
select is((select count(*)::int from public.seo_search_queries), 0, 'no searches');
select is((select count(*)::int from public.seo_index), 0, 'no state');
select is(public.seo_search_summary() -> 'pages', '[]', 'and an empty summary');
select throws_ok($$select pg_temp.save(9, jsonb_build_array(pg_temp.day('/x', 3, 0, 1)))$$, '42501', null,
  'a member saves nothing');
select throws_ok($$select public.seo_paths_to_inspect(1)$$, '42501', null, 'and asks for no list');

select pg_temp.as_member(2);
select results_eq($$select x ->> 'section', (x -> 'pages')::int, (x -> 'checked')::int, (x -> 'indexed')::int,
    (x -> 'shown')::int, (x -> 'clicked')::int, (x -> 'impressions')::int
  from jsonb_array_elements(public.seo_search_summary() -> 'sections') x$$,
  $$values ('gone', 1, 0, 0, 1, 1, 4), ('jobs', 3, 2, 1, 1, 1, 200), ('static', 1, 1, 1, 0, 0, 0)$$,
  'an administrator sees the four weeks by section');
select is(public.seo_search_summary() -> 'passed' -> 0 ->> 'path', '/job/1', 'what is shown and not opened');
select is((public.seo_search_summary() -> 'passed' -> 0 ->> 'position')::numeric, 8.0, 'with the position weighed by views');
select is(public.seo_search_summary() -> 'states' -> 0 ->> 'state', 'Crawled - currently not indexed', 'why Google has no page');
select is(public.seo_search_summary() -> 'queries' -> 0 ->> 'query', 'farm work', 'and what people looked for');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$select public.seo_search_summary()$$, '42501', null, 'a guest may not ask');
select throws_ok($$select * from public.seo_search_days$$, '42501', null, 'for anything');

select * from finish();
rollback;
