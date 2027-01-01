-- The weekly check of our pages: who writes it, who reads it, and what a run does.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(35);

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

create function pg_temp.page(p_path text, p_title text, p_section text default 'static',
  p_status integer default 200) returns jsonb language sql as $$
  select jsonb_build_object('path', p_path, 'section', p_section, 'status', p_status,
    'title', p_title, 'description', 'About', 'canonical', 'https://site.test' || p_path,
    'indexable', true, 'words', 120, 'structured_data', jsonb_build_array('WebSite'));
$$;
create function pg_temp.finding(p_rule text, p_effect text default 'gains', p_priority integer default 2)
returns jsonb language sql as $$
  select jsonb_build_object('rule', p_rule, 'section', 'static', 'area', 'content', 'effect', p_effect,
    'priority', p_priority, 'pages', 1, 'total', 2, 'examples', jsonb_build_array('/a'));
$$;
create function pg_temp.run(p_day integer, p_pages jsonb, p_findings jsonb default '[]')
returns void language sql as $$
  select public.save_seo_pages(timestamptz '2027-01-01' + make_interval(days => p_day),
    '{"static": 2}', p_pages, p_findings);
$$;

set local role service_role;
select lives_ok($$select pg_temp.run(0, jsonb_build_array(pg_temp.page('/a', 'One'),
  pg_temp.page('/j', 'Job', 'jobs')), jsonb_build_array(pg_temp.finding('title_same')))$$,
  'the server saves a run');
select is((select count(*)::int from public.seo_pages), 2, 'with its pages');
select is((select count(*)::int from public.seo_changes), 0, 'a first look is no change');
select is((select problem from public.seo_runs), null, 'and it went well');

select lives_ok($$select pg_temp.run(0, jsonb_build_array(pg_temp.page('/a', 'Other')))$$,
  'the same run again');
select is((select title from public.seo_pages where path = '/a'), 'One', 'changes nothing');
select is((select resolved_at from public.seo_findings), null, 'and closes nothing');

select pg_temp.run(7, jsonb_build_array(pg_temp.page('/a', 'Two'), pg_temp.page('/j', 'Work', 'jobs')),
  jsonb_build_array(pg_temp.finding('title_same')));
select results_eq($$select path, field, before, after from public.seo_changes$$,
  $$values ('/a', 'title', 'One', 'Two')$$, 'a changed title is kept, the one of an advert is not');
select is((select first_seen from public.seo_findings), timestamptz '2027-01-01', 'a finding keeps its first day');
select is((select last_seen from public.seo_findings), timestamptz '2027-01-08', 'and gets a new last one');

select pg_temp.run(14, jsonb_build_array(pg_temp.page('/a', '', 'static', 404)));
select results_eq($$select field, before, after from public.seo_changes where seen_at = timestamptz '2027-01-15'$$,
  $$values ('status', '200', '404')$$, 'a page that is gone is one change');
select is((select count(*)::int from public.seo_pages), 1, 'what left the sitemap is forgotten');
select is((select resolved_at from public.seo_findings), timestamptz '2027-01-15', 'what is not found again is resolved');
select pg_temp.run(21, jsonb_build_array(pg_temp.page('/a', 'Two')), jsonb_build_array(pg_temp.finding('title_same')));
select results_eq($$select first_seen, resolved_at from public.seo_findings$$,
  $$values (timestamptz '2027-01-22', null::timestamptz)$$, 'and starts anew when it is back');

select throws_ok($$select pg_temp.run(8, jsonb_build_array(pg_temp.page('/a', 'Old')))$$, '55000', null,
  'an older run is refused');
select throws_ok($$select pg_temp.run(28, '[]')$$, '22023', null, 'so is one without pages');
select throws_ok($$select pg_temp.run(28, jsonb_build_array(pg_temp.page('/a', 'x')),
  jsonb_build_array(pg_temp.finding('title_long', 'unsure', 1)))$$, '23514', null,
  'what nobody is sure of cannot be urgent');
select is((select title from public.seo_pages where path = '/a'), 'Two', 'and a refused run leaves nothing');
select lives_ok($$insert into public.seo_runs (source, started_at, problem)
  values ('pages', '2027-02-01', 'site_unreachable')$$, 'a run that failed is written down');
select throws_ok($$insert into public.seo_runs (source, started_at, problem)
  values ('pages', '2027-02-02', 'Error: key abc refused')$$, '23514', null, 'with a code, not a message');
select lives_ok($$select public.save_seo_pages('2027-02-01', '{}', jsonb_build_array(pg_temp.page('/a', 'Two')), '[]')$$,
  'it can be tried again');
select is((select problem from public.seo_runs where started_at = '2027-02-01'), null, 'and is then in order');
select throws_ok($$delete from public.seo_changes$$, '42501', null, 'the history of changes is not deleted');

set local role authenticated;
select pg_temp.as_member(1);
select is((select count(*)::int from public.seo_runs), 0, 'a member sees no runs');
select is((select count(*)::int from public.seo_pages), 0, 'no pages');
select is((select count(*)::int from public.seo_findings), 0, 'no findings');
select is((select count(*)::int from public.seo_changes), 0, 'and no changes');
select throws_ok($$select pg_temp.run(60, jsonb_build_array(pg_temp.page('/a', 'x')))$$, '42501', null,
  'a member saves no run');
select throws_ok($$select public.admin_ignore_seo_finding(1, true)$$, '42501', null, 'and ignores nothing');

select pg_temp.as_member(2);
select is((select count(*)::int from public.seo_findings), 1, 'an administrator sees the findings');
select throws_ok($$update public.seo_findings set priority = 0$$, '42501', null, 'but does not rewrite them');
select lives_ok($$select public.admin_ignore_seo_finding((select id from public.seo_findings), true)$$,
  'and puts one aside');
select throws_ok($$select public.admin_ignore_seo_finding((select id from public.seo_findings), true)$$,
  'P0002', null, 'once');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$select * from public.seo_findings$$, '42501', null, 'a guest may not even ask');
select throws_ok($$select public.save_seo_pages(now(), '{}', '[]', '[]')$$, '42501', null, 'or start anything');

select * from finish();
rollback;
