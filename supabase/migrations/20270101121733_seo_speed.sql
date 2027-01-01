-- How fast our pages open, from PageSpeed Insights of Google (docs/seo.md). Once a week
-- for a few pages: the first page and the most visited ones of each part of the site.

create table public.seo_speed (
  path text not null check (path ~ '^/' and char_length(path) <= 500),
  measured_at timestamptz not null,
  section text not null,
  -- A test of Google on a slow phone. It differs from one run to the next.
  test_score smallint not null check (test_score between 0 and 100),
  test_shown_ms integer not null check (test_shown_ms >= 0),
  test_blocked_ms integer not null check (test_blocked_ms >= 0),
  test_shift numeric(6, 3) not null check (test_shift >= 0),
  -- Real visitors of the last 28 days, three of four were better off. Nothing when
  -- the page has too few of them.
  real_shown_ms integer check (real_shown_ms >= 0),
  real_answer_ms integer check (real_answer_ms >= 0),
  real_shift numeric(6, 3) check (real_shift >= 0),
  primary key (path, measured_at)
);
create index seo_speed_measured_at on public.seo_speed (measured_at);

alter table public.seo_speed enable row level security;
revoke all on public.seo_speed from public, anon, authenticated, service_role;
grant select on public.seo_speed to authenticated;
grant select, insert, update, delete on public.seo_speed to service_role;
create policy seo_speed_admin on public.seo_speed for select to authenticated
  using ((select public.is_admin((select auth.uid()))));

-- Pages of one part share their code, so a few of each tell enough.
create function public.seo_paths_to_measure() returns text[]
language sql stable set search_path = ''
as $$
  with ordered as (
    select p.path, p.section, pg_catalog.row_number() over (
      partition by p.section order by p.path <> '/', coalesce(n.clicks, 0) desc, p.path) as place
    from public.seo_pages p left join public.seo_page_numbers() n on n.path = p.path
    where p.status = 200
  )
  select coalesce(pg_catalog.array_agg(o.path order by o.section, o.place), '{}') from ordered o
  where o.place <= case when o.section = 'static' then 6 else 2 end;
$$;

-- The limits are those Google calls good for visitors and poor for its own test.
create function public.save_seo_speed(p_started timestamptz, p_totals jsonb, p_pages jsonb)
returns void
language plpgsql set search_path = ''
as $$
declare
  found jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('seo:speed'));
  if exists (select 1 from public.seo_runs r
             where r.source = 'speed' and r.started_at > p_started and r.problem is null) then
    raise exception 'A newer run is stored' using errcode = '55000';
  end if;
  if pg_catalog.jsonb_array_length(p_pages) = 0 then
    raise exception 'No pages' using errcode = '22023';
  end if;
  delete from public.seo_speed s where s.measured_at = p_started;
  insert into public.seo_speed (path, measured_at, section, test_score, test_shown_ms,
    test_blocked_ms, test_shift, real_shown_ms, real_answer_ms, real_shift)
  select n.path, p_started, coalesce(p.section, 'gone'), n.test_score, n.test_shown_ms,
    n.test_blocked_ms, n.test_shift, n.real_shown_ms, n.real_answer_ms, n.real_shift
  from pg_catalog.jsonb_to_recordset(p_pages) as n(path text, test_score smallint,
    test_shown_ms integer, test_blocked_ms integer, test_shift numeric, real_shown_ms integer,
    real_answer_ms integer, real_shift numeric)
  left join public.seo_pages p on p.path = n.path;

  with measured as (
    select s.*, s.real_shown_ms > 2500 or s.real_answer_ms > 200 or s.real_shift > 0.1 as slow,
      s.test_shown_ms > 4000 or s.test_shift > 0.25 as slow_in_test
    from public.seo_speed s where s.measured_at = p_started and s.section <> 'gone'
  )
  select pg_catalog.jsonb_agg(x) into found from (
    select 'slow' as rule, m.section, 'technical' as area, 'loses' as effect, 2 as priority,
      count(*) filter (where m.slow) as pages, count(*) as total,
      (pg_catalog.array_agg(m.path order by m.real_shown_ms desc, m.path)
        filter (where m.slow))[1:5] as examples
    from measured m group by m.section having count(*) filter (where m.slow) > 0
    union all
    -- Without visitors it is advice only, and where visitors are known they decide.
    select 'slow_in_test', m.section, 'technical', 'unsure', 3,
      count(*) filter (where m.slow_in_test and m.real_shown_ms is null), count(*),
      (pg_catalog.array_agg(m.path order by m.test_shown_ms desc, m.path)
        filter (where m.slow_in_test and m.real_shown_ms is null))[1:5]
    from measured m group by m.section
    having count(*) filter (where m.slow_in_test and m.real_shown_ms is null) > 0) x;
  perform public.store_seo_findings('speed', p_started, coalesce(found, '[]'));

  insert into public.seo_runs (source, started_at, totals) values ('speed', p_started, p_totals)
  on conflict (source, started_at) do update
  set problem = null, totals = excluded.totals, finished_at = now();
  delete from public.seo_speed s where s.measured_at < now() - interval '1 year';
end;
$$;

revoke all on function public.seo_paths_to_measure(), public.save_seo_speed(timestamptz, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.seo_paths_to_measure(),
  public.save_seo_speed(timestamptz, jsonb, jsonb) to service_role;
