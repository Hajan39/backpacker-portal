-- What people from search engines do on our site, from Google Analytics: whether they
-- sign up or answer somebody (docs/seo.md). Only sums by page and day, and only of
-- people who agreed to analytics. A workflow writes it, administrators read it.

create table public.seo_visit_days (
  -- The page where the visit began.
  path text not null check (path ~ '^/' and char_length(path) <= 500),
  day date not null,
  visits integer not null check (visits >= 0),
  sign_ups integer not null check (sign_ups >= 0),
  -- An answer to an advert, a message to a seller, an offer, a request to rent.
  answers integer not null check (answers >= 0),
  primary key (path, day)
);
create index seo_visit_days_day on public.seo_visit_days (day);

alter table public.seo_visit_days enable row level security;
revoke all on public.seo_visit_days from public, anon, authenticated, service_role;
grant select on public.seo_visit_days to authenticated;
grant select, insert, update, delete on public.seo_visit_days to service_role;
create policy seo_visit_days_admin on public.seo_visit_days for select to authenticated
  using ((select public.is_admin((select auth.uid()))));

-- Replaces the days from p_from to p_to, so the same run again changes nothing. No days
-- is a true answer here: maybe nobody from a search engine agreed to analytics.
create function public.save_seo_visits(p_started timestamptz, p_from date, p_to date,
  p_totals jsonb, p_days jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('seo:analytics'));
  if exists (select 1 from public.seo_runs r
             where r.source = 'analytics' and r.started_at > p_started and r.problem is null) then
    raise exception 'A newer run is stored' using errcode = '55000';
  end if;
  delete from public.seo_visit_days d where d.day between p_from and p_to;
  insert into public.seo_visit_days (path, day, visits, sign_ups, answers)
  select d.path, d.day, d.visits, d.sign_ups, d.answers
  from pg_catalog.jsonb_to_recordset(p_days) as d(path text, day date, visits integer,
    sign_ups integer, answers integer);
  insert into public.seo_runs (source, started_at, totals) values ('analytics', p_started, p_totals)
  on conflict (source, started_at) do update
  set problem = null, totals = excluded.totals, finished_at = now();
  delete from public.seo_visit_days d where d.day < current_date - 490;
end;
$$;

-- Every page where visits of the last four weeks began. Like the other reading functions
-- it has the rights of who asks. What to expect comes from the other pages of the same
-- part of the site: an advert is there to be answered, a guide to be read.
create function public.seo_visit_numbers() returns table (path text, section text, visits integer,
  sign_ups integer, answers integer, steps integer, visits_before integer, sign_ups_before integer,
  expected numeric, passed boolean)
language sql stable set search_path = ''
as $$
  with last as (select max(d.day) as day from public.seo_visit_days d),
  sums as (
    select d.path, coalesce(p.section, 'gone') as section,
      coalesce(sum(d.visits) filter (where d.day > l.day - 28), 0) as visits,
      coalesce(sum(d.sign_ups) filter (where d.day > l.day - 28), 0) as sign_ups,
      coalesce(sum(d.answers) filter (where d.day > l.day - 28), 0) as answers,
      coalesce(sum(d.visits) filter (where d.day <= l.day - 28), 0) as visits_before,
      coalesce(sum(d.sign_ups) filter (where d.day <= l.day - 28), 0) as sign_ups_before
    from public.seo_visit_days d cross join last l
    left join public.seo_pages p on p.path = d.path
    where d.day > l.day - 56
    group by d.path, p.section
  ),
  others as (
    select s.*, s.sign_ups + s.answers as steps,
      sum(s.sign_ups + s.answers) over w - s.sign_ups - s.answers as other_steps,
      sum(s.visits) over w - s.visits as other_visits
    from sums s window w as (partition by s.section)
  ),
  expecting as (
    select o.*, case when o.other_steps >= 10 and o.other_visits > 0
      then o.visits * o.other_steps / o.other_visits end as expected
    from others o
  )
  select e.path, e.section, e.visits::integer, e.sign_ups::integer, e.answers::integer,
    e.steps::integer, e.visits_before::integer, e.sign_ups_before::integer,
    e.expected::numeric(10, 1),
    coalesce(e.expected >= 5 and e.steps < e.expected - 2 * sqrt(e.expected), false)
  from expecting e;
$$;

-- As before, with the rules for visits.
create or replace function public.find_seo_chances(p_source text, p_started timestamptz) returns void
language plpgsql set search_path = ''
as $$
declare
  found jsonb;
begin
  if p_source = 'index' then
    select pg_catalog.jsonb_agg(x) into found from (
      select 'not_in_google' as rule, p.section, 'technical' as area, 'blocks' as effect,
        case when p.section <> 'jobs' and count(*) filter (where not i.indexed) >= 0.2 * count(*)
          then 1 else 2 end as priority,
        count(*) filter (where not i.indexed) as pages, count(*) as total,
        (pg_catalog.array_agg(p.path order by p.path) filter (where not i.indexed))[1:5] as examples
      from public.seo_pages p join public.seo_index i on i.path = p.path
      -- What does not open or closes itself has a finding of its own.
      where p.status = 200 and p.indexable
      group by p.section
      -- Adverts come every day and Google needs time, so a few mean nothing.
      having count(*) filter (where not i.indexed)
        > case when p.section = 'jobs' then 0.02 * count(*) else 0 end) x;
  elsif p_source = 'search' then
    with numbers as materialized (select * from public.seo_page_numbers()),
    ours as (select * from numbers n where n.section <> 'gone'),
    sizes as (select p.section, count(*) as total from public.seo_pages p group by p.section),
    whole as (select sum(n.clicks) as now, sum(n.clicks_before) as before from numbers n),
    both_known as (
      select min(d.day) <= max(d.day) - 55 as yes from public.seo_search_days d
    )
    select pg_catalog.jsonb_agg(x) into found from (
      select 'passed_by' as rule, o.section, 'search' as area, 'loses' as effect,
        -- A tenth of all our visits is worth doing first.
        case when sum(o.expected - o.clicks) >= 0.1 * w.now then 1 else 2 end as priority,
        count(*) as pages, s.total,
        (pg_catalog.array_agg(o.path order by o.expected - o.clicks desc, o.path))[1:5] as examples
      from ours o join sizes s on s.section = o.section cross join whole w
      where o.passed group by o.section, s.total, w.now
      union all
      -- The text of an advert is not ours to improve.
      select 'near_top', o.section, 'search', 'gains', 2, count(*), s.total,
        (pg_catalog.array_agg(o.path order by o.impressions desc, o.path))[1:5]
      from ours o join sizes s on s.section = o.section
      where o.section <> 'jobs' and o.impressions >= 100 and o.position between 4 and 20
      group by o.section, s.total
      union all
      -- Visits of an advert fall as it grows old.
      select 'fell', o.section, 'search', 'loses', 2, count(*), s.total,
        (pg_catalog.array_agg(o.path order by o.clicks_before - o.clicks desc, o.path))[1:5]
      from ours o join sizes s on s.section = o.section
      where o.section <> 'jobs' and o.fell
      group by o.section, s.total
      union all
      select 'site_fell', 'site', 'search', 'loses', 1, count(*), count(*),
        (pg_catalog.array_agg(n.path order by n.clicks_before - n.clicks desc, n.path))[1:5]
      from numbers n cross join whole w cross join both_known b
      where b.yes and n.clicks_before > n.clicks
        -- The whole site also moves with the season, so chance alone is not enough.
        and w.now <= 0.8 * w.before and w.before - w.now >= 3 * sqrt(w.before + w.now)
      having count(*) > 0) x;
  elsif p_source = 'analytics' then
    with numbers as materialized (select * from public.seo_visit_numbers()),
    sizes as (select p.section, count(*) as total from public.seo_pages p group by p.section),
    whole as (
      select sum(n.sign_ups) as now, sum(n.sign_ups_before) as before from numbers n
    ),
    both_known as (
      select min(d.day) <= max(d.day) - 55 as yes from public.seo_visit_days d
    )
    select pg_catalog.jsonb_agg(x) into found from (
      select 'leaves' as rule, n.section, 'conversion' as area, 'loses' as effect, 2 as priority,
        count(*) as pages, s.total,
        (pg_catalog.array_agg(n.path order by n.expected - n.steps desc, n.path))[1:5] as examples
      from numbers n join sizes s on s.section = n.section
      where n.passed group by n.section, s.total
      union all
      select 'sign_ups_fell', 'site', 'conversion', 'loses', 1, count(*), count(*),
        (pg_catalog.array_agg(n.path order by n.sign_ups_before - n.sign_ups desc, n.path))[1:5]
      from numbers n cross join whole w cross join both_known b
      where b.yes and n.sign_ups_before > n.sign_ups
        and w.before - w.now >= 3 * sqrt(w.before + w.now)
      having count(*) > 0) x;
  else
    raise exception 'Unknown source' using errcode = '22023';
  end if;
  perform public.store_seo_findings(p_source, p_started, coalesce(found, '[]'));
end;
$$;

-- As before, with the sign-ups of visits that began on the changed pages. A function
-- cannot get another column in place; the published app reads the old ones as before.
drop function public.seo_change_effects();
create function public.seo_change_effects() returns table (seen_on date, field text, pages integer,
  state text, known_on date, clicks_before integer, clicks_after integer, impressions_before integer,
  impressions_after integer, rest_before integer, rest_after integer, sign_ups_before integer,
  sign_ups_after integer)
language sql stable set search_path = ''
as $$
  with known as (select min(d.day) as first, max(d.day) as last from public.seo_search_days d),
  changes as (
    select c.seen_at::date as seen_on, c.field, count(distinct c.path)::integer as pages
    from public.seo_changes c group by c.seen_at::date, c.field
    order by c.seen_at::date desc, c.field limit 20
  ),
  sums as (
    select c.seen_on, c.field,
      sum(d.clicks) filter (where own.yes and d.day < c.seen_on) as clicks_before,
      sum(d.clicks) filter (where own.yes and d.day >= c.seen_on) as clicks_after,
      sum(d.impressions) filter (where own.yes and d.day < c.seen_on) as impressions_before,
      sum(d.impressions) filter (where own.yes and d.day >= c.seen_on) as impressions_after,
      sum(d.clicks) filter (where not any_change.yes and d.day < c.seen_on) as rest_before,
      sum(d.clicks) filter (where not any_change.yes and d.day >= c.seen_on) as rest_after
    from changes c
    join public.seo_search_days d on d.day between c.seen_on - 35 and c.seen_on - 8
      or d.day between c.seen_on and c.seen_on + 27
    join public.seo_pages p on p.path = d.path and p.section <> 'jobs'
    cross join lateral (select exists (select 1 from public.seo_changes o
      where o.path = d.path and o.seen_at::date = c.seen_on and o.field = c.field) as yes) own
    cross join lateral (select exists (select 1 from public.seo_changes o
      where o.path = d.path and o.seen_at::date = c.seen_on) as yes) any_change
    group by c.seen_on, c.field
  ),
  counted as (
    select c.*, coalesce(s.clicks_before, 0)::integer as clicks_before,
      coalesce(s.clicks_after, 0)::integer as clicks_after,
      coalesce(s.impressions_before, 0)::integer as impressions_before,
      coalesce(s.impressions_after, 0)::integer as impressions_after,
      coalesce(s.rest_before, 0)::integer as rest_before,
      coalesce(s.rest_after, 0)::integer as rest_after, k.first, k.last
    from changes c cross join known k
    left join sums s on s.seen_on = c.seen_on and s.field = c.field
  ),
  -- Nothing, not zero, when Google Analytics does not go back that far.
  joined as (
    select c.seen_on, c.field,
      coalesce(sum(v.sign_ups) filter (where v.day < c.seen_on), 0)::integer as before,
      coalesce(sum(v.sign_ups) filter (where v.day >= c.seen_on), 0)::integer as after
    from changes c
    left join public.seo_visit_days v
      on (v.day between c.seen_on - 35 and c.seen_on - 8 or v.day between c.seen_on and c.seen_on + 27)
      and exists (select 1 from public.seo_changes o
        where o.path = v.path and o.seen_at::date = c.seen_on and o.field = c.field)
    where c.seen_on - 35 >= (select min(a.day) from public.seo_visit_days a)
      and c.seen_on + 27 <= (select max(a.day) from public.seo_visit_days a)
    group by c.seen_on, c.field
  ),
  expecting as (
    select n.*, n.clicks_before
      * case when n.rest_before >= 20 then n.rest_after::numeric / n.rest_before else 1 end as expected
    from counted n
  )
  select e.seen_on, e.field, e.pages,
    case
      when e.last is null or e.first > e.seen_on - 35 then 'no_before'
      when e.last < e.seen_on + 27 then 'waiting'
      when e.expected + e.clicks_after < 20 then 'little'
      when e.clicks_after - e.expected >= 2 * sqrt(e.clicks_after + e.expected) then 'up'
      when e.expected - e.clicks_after >= 2 * sqrt(e.clicks_after + e.expected) then 'down'
      else 'same' end,
    -- Google finishes a day after three.
    e.seen_on + 30, e.clicks_before, e.clicks_after, e.impressions_before, e.impressions_after,
    e.rest_before, e.rest_after, j.before, j.after
  from expecting e
  left join joined j on j.seen_on = e.seen_on and j.field = e.field
  order by e.seen_on desc, e.field;
$$;

revoke all on function public.save_seo_visits(timestamptz, date, date, jsonb, jsonb),
  public.seo_visit_numbers(), public.seo_change_effects() from public, anon, authenticated;
grant execute on function public.save_seo_visits(timestamptz, date, date, jsonb, jsonb),
  public.seo_visit_numbers() to service_role;
grant execute on function public.seo_visit_numbers(), public.seo_change_effects() to authenticated;
