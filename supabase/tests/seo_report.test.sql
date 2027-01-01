-- What search engines need in the overview of administrators and in the weekly summary.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(13);

create function pg_temp.id(n integer) returns uuid language sql as
  $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(n), 'm' || n || '@example.test', now() from generate_series(1, 2) n;
insert into public.users (id, email, name)
select pg_temp.id(n), 'm' || n || '@example.test', 'Member ' || n from generate_series(1, 2) n
on conflict (id) do nothing;
create function pg_temp.as_member(n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;

set local role service_role;
select is(public.tell_admins_about_seo(), 0, 'without administrators it says so');
reset role;
update public.users set role = 'ADMIN' where id = pg_temp.id(2);

insert into public.seo_findings (source, rule, section, area, effect, priority, pages, total,
  examples, first_seen, last_seen, resolved_at, ignored_at) values
  ('pages', 'rule_a', 'site', 'technical', 'blocks', 0, 1, 1, '{/}', now(), now(), null, null),
  ('pages', 'rule_b', 'site', 'technical', 'loses', 1, 1, 1, '{/}', now() - interval '20 days', now(), null, null),
  ('pages', 'rule_c', 'site', 'technical', 'blocks', 0, 1, 1, '{/}', now(), now(), now(), null),
  ('pages', 'rule_d', 'site', 'technical', 'blocks', 0, 1, 1, '{/}', now(), now(), null, now()),
  ('pages', 'rule_e', 'site', 'search', 'gains', 2, 1, 1, '{/}', now(), now(), null, null),
  ('pages', 'rule_f', 'site', 'content', 'unsure', 3, 1, 1, '{/}', now(), now(), null, null);
insert into public.seo_runs (source, started_at, problem, totals) values
  ('search', now() - interval '1 day', null, '{"now": {"clicks": 12}, "before": {"clicks": 7}}'),
  ('analytics', now() - interval '20 days', null, '{"now": {"sign_ups": 3}, "before": {"sign_ups": 1}}'),
  ('analytics', now() - interval '1 day', 'analytics_403', '{}'),
  ('pages', now() - interval '8 days', 'sitemap_jobs', '{}'), ('pages', now(), null, '{}');

set local role authenticated;
select pg_temp.as_member(2);
select is(public.admin_overview() #>> '{waiting,seo}', '3', 'two urgent findings and a source that stopped');
select pg_temp.as_member(1);
select throws_ok($$select public.admin_overview()$$, '42501', null, 'a member sees no overview');
select throws_ok($$select public.tell_admins_about_seo()$$, '42501', null, 'and tells nobody');
select throws_ok($$select * from private.urgent_seo()$$, '42501', null, 'not even in private');
set local role anon;
select throws_ok($$select public.tell_admins_about_seo()$$, '42501', null, 'neither does a guest');

reset role; set local role service_role;
select is(public.tell_admins_about_seo(), 1, 'the server tells the administrator');
reset role;
select is((select params from public.member_notifications where kind = 'seo_report'),
  '{"total": 3, "urgent": 3, "fresh": 2, "clicks": 12, "clicks_before": 7}'::jsonb,
  'with fresh numbers only');
select is((select user_id from public.member_notifications where kind = 'seo_report'), pg_temp.id(2), 'nobody else');
select is((select link from public.member_notifications where kind = 'seo_report'), '/admin/seo', 'and where to go');
update public.member_notifications set read_at = now(), delivered_at = now();
select public.tell_admins_about_seo();
select is((select count(*)::int from public.member_notifications where kind = 'seo_report'), 1, 'another run tells nobody again');
update public.member_notifications set created_at = now() - interval '7 days';
select public.tell_admins_about_seo();
select is((select count(*)::int from public.member_notifications where kind = 'seo_report'), 2, 'the next week does');
select is((select count(*)::int from public.member_notifications where kind = 'seo_report' and delivered_at is null), 1,
  'and waits to be sent');

select * from finish();
rollback;
