-- Rules over the numbers of Search Console: when they speak, and when they keep quiet.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(31);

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
insert into public.jobs (id, author_id, title, company, category, description, duration, location,
  salary, source, created_at)
values (pg_temp.id(11), pg_temp.id(1), 'Picker', 'Farm', 'farm', 'Pick', 'month', 'Kent', 0, null, now()),
  (pg_temp.id(12), pg_temp.id(1), 'Packer', 'Farm', 'farm', 'Pack', 'month', 'Kent', 0, 'adzuna', now() - interval '50 days');

-- One row on one day is enough: the windows only add up.
create function pg_temp.day(p_path text, p_ago integer, p_clicks integer, p_impressions integer,
  p_position real) returns void language sql as $$
  insert into public.seo_search_days values (p_path, current_date - 3 - p_ago, p_clicks, p_impressions, p_position);
$$;
create function pg_temp.pages(p_rule text, p_section text) returns text language sql as $$
  select f.pages || '/' || f.total || ' P' || f.priority || ' ' || array_to_string(f.examples, ' ')
  from public.seo_findings f
  where f.rule = p_rule and f.section = p_section and f.resolved_at is null;
$$;

set local role service_role;
insert into public.seo_pages (path, section, status, title, description, canonical, indexable,
  words, structured_data, checked_at)
select p.path, p.section, 200, 'T', 'D', '', p.path <> '/closed', p.words, p.marks, now()
from (values ('/good', 'static', 200, '{}'::text[]), ('/passed', 'static', 200, '{}'),
  ('/few', 'static', 200, '{}'), ('/fell', 'static', 200, '{}'), ('/closed', 'static', 200, '{}'),
  ('/marketplace/jobs/' || pg_temp.id(11), 'jobs', 400, '{JobPosting}'),
  ('/marketplace/jobs/' || pg_temp.id(12), 'jobs', 50, '{}')) p(path, section, words, marks);

-- High in the results: ten of a hundred open /good.
select pg_temp.day('/good', 0, 100, 1000, 2);
select pg_temp.day('/good', 55, 100, 1000, 2);
select pg_temp.day('/passed', 0, 1, 100, 3);
select pg_temp.day('/few', 0, 0, 40, 3);
select pg_temp.day('/fell', 30, 20, 200, 8);
select pg_temp.day('/fell', 0, 4, 150, 8);
select pg_temp.day('/gone', 0, 2, 20, 30);
select pg_temp.day('/marketplace/jobs/' || pg_temp.id(12), 0, 1, 300, 8);

select results_eq($$select path, clicks, clicks_before, passed, fell from public.seo_page_numbers()
    where section <> 'jobs' order by path$$,
  $$values ('/fell', 4, 20, false, true), ('/few', 0, 0, false, false), ('/gone', 2, 0, false, false),
    ('/good', 100, 100, false, false), ('/passed', 1, 0, true, false)$$,
  'a page is passed by only when chance would hardly do it');
select is((select expected from public.seo_page_numbers() where path = '/passed'), 9.6,
  'measured against our other pages as high');
select is((select expected from public.seo_page_numbers() where path = '/gone'), null,
  'and by nothing when there are too few of them');

select lives_ok($$select public.find_seo_chances('search', now())$$, 'the server finds the work to do');
select is(pg_temp.pages('passed_by', 'static'), '1/5 P2 /passed', 'seen and not opened');
select is(pg_temp.pages('near_top', 'static'), '1/5 P2 /fell', 'near the top, where work pays');
select is(pg_temp.pages('near_top', 'jobs'), null, 'but not adverts, their text is not ours');
select is(pg_temp.pages('fell', 'static'), '1/5 P2 /fell', 'a page that lost visits');
select is(pg_temp.pages('site_fell', 'site'), null, 'the whole site did not fall');
select is((select count(*)::int from public.seo_findings where source = 'search'), 3, 'nothing else');
select public.find_seo_chances('search', now());
select is((select count(*)::int from public.seo_findings where source = 'search'), 3, 'the same again adds nothing');

-- From three visits to one, and from a hundred to ninety, is nothing.
update public.seo_search_days set clicks = 3 where path = '/fell' and day < current_date - 31;
update public.seo_search_days set clicks = 1 where path = '/fell' and day > current_date - 31;
select public.find_seo_chances('search', now() + interval '1 second');
select is(pg_temp.pages('fell', 'static'), null, 'from three visits to one is chance, so it closes');
update public.seo_search_days set clicks = 50 where path = '/good' and day > current_date - 31;
select public.find_seo_chances('search', now() + interval '2 seconds');
select is(pg_temp.pages('site_fell', 'site') is not null, true, 'a fall of the whole site is said first');
select is((select priority::int from public.seo_findings where rule = 'site_fell'), 1, 'with P1');
delete from public.seo_search_days where day < current_date - 50;
select public.find_seo_chances('search', now() + interval '3 seconds');
select is(pg_temp.pages('site_fell', 'site'), null, 'never without eight weeks of data');

insert into public.seo_index (path, indexed, state, checked_at)
select p.path, p.path in ('/good', '/passed', '/few'), 'S', now() from public.seo_pages p;
select public.find_seo_chances('index', now());
select is(pg_temp.pages('not_in_google', 'static'), '1/4 P1 /fell', 'what Google does not have, unless we closed it');
select is((select priority::int from public.seo_findings where rule = 'not_in_google' and section = 'jobs'), 2,
  'adverts are less urgent');
select is((select count(*)::int from public.seo_findings where source = 'search' and resolved_at is null), 1,
  'one source closes nothing of another');
select throws_ok($$select public.find_seo_chances('pages', now())$$, '22023', null, 'another source has no rules here');

reset role;
-- Changes: /good got a title 40 days ago and came down alone, /few waits, /passed is too old.
delete from public.seo_search_days where true;
select pg_temp.day(p.path, n, p.clicks, 100, 5) from generate_series(0, 75) n,
  (values ('/good', 10), ('/fell', 10)) p(path, clicks);
update public.seo_search_days set clicks = 5 where path = '/good' and day >= current_date - 40;
insert into public.seo_changes (path, field, before, after, seen_at) values
  ('/good', 'title', 'A', 'B', current_date - 40), ('/few', 'title', 'A', 'B', current_date - 5),
  ('/passed', 'title', 'A', 'B', current_date - 60), ('/few', 'description', 'A', 'B', current_date - 41);
select results_eq($$select current_date - seen_on, field, state, clicks_before, clicks_after, rest_before, rest_after
    from public.seo_change_effects()$$,
  $$values (5, 'title', 'waiting', 0, 0, 420, 45), (40, 'title', 'down', 280, 140, 280, 280),
    (41, 'description', 'little', 0, 0, 560, 425), (60, 'title', 'no_before', 0, 0, 220, 520)$$,
  'a change is judged after four weeks, by four weeks before');
update public.seo_search_days set clicks = 5 where path = '/fell' and day >= current_date - 40;
select is((select state from public.seo_change_effects() where seen_on = current_date - 40), 'same',
  'when all pages fell the change is not to blame');

set local role authenticated;
select pg_temp.as_member(2);
select results_eq($$select kind, name, pages, checked, indexed from public.seo_job_groups() order by kind, name$$,
  $$values ('age', 'month', 1, 1, 0), ('age', 'quarter', 1, 1, 0), ('marks', 'no', 1, 1, 0), ('marks', 'yes', 1, 1, 0),
    ('source', 'adzuna', 1, 1, 0), ('source', 'member', 1, 1, 0), ('words', 'few', 1, 1, 0), ('words', 'many', 1, 1, 0)$$,
  'adverts come in groups');
select is(jsonb_array_length(public.seo_search_summary() -> 'passed'), 0, 'the summary uses the same rule');
select throws_ok($$select public.find_seo_chances('search', now())$$, '42501', null, 'an administrator does not run the rules');
select throws_ok($$select public.store_seo_findings('search', now(), '[]')$$, '42501', null, 'nor closes findings by hand');

select pg_temp.as_member(1);
select is((select count(*)::int from public.seo_page_numbers()), 0, 'a member sees no numbers');
select is((select count(*)::int from public.seo_job_groups()), 0, 'no groups');
select is((select count(*)::int from public.seo_change_effects()), 0, 'and no changes');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$select * from public.seo_page_numbers()$$, '42501', null, 'a guest may not ask');
select throws_ok($$select * from public.seo_job_groups()$$, '42501', null, 'for groups');
select throws_ok($$select * from public.seo_change_effects()$$, '42501', null, 'or changes');

select * from finish();
rollback;
