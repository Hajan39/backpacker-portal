-- Rules over the numbers of Search Console, the adverts in groups and what a change
-- of a page brought (docs/seo.md). With few visits most differences are chance, so a
-- rule speaks only when chance would hardly do it.

-- The one place that stores what a source found: new and known findings stay open, the
-- ones it no longer reports are closed.
create function public.store_seo_findings(p_source text, p_started timestamptz, p_findings jsonb)
returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.seo_findings as f (source, rule, section, area, effect, priority, pages,
    total, examples, first_seen, last_seen)
  select p_source, n.rule, n.section, n.area, n.effect, n.priority, n.pages, n.total,
    n.examples, p_started, p_started
  from pg_catalog.jsonb_to_recordset(p_findings) as n(rule text, section text, area text,
    effect text, priority smallint, pages integer, total integer, examples text[])
  on conflict (source, rule, section) do update
  set area = excluded.area, effect = excluded.effect, priority = excluded.priority,
    pages = excluded.pages, total = excluded.total, examples = excluded.examples,
    first_seen = case when f.resolved_at is null then f.first_seen else excluded.first_seen end,
    last_seen = excluded.last_seen, resolved_at = null;
  update public.seo_findings f set resolved_at = p_started
  where f.source = p_source and f.resolved_at is null and f.last_seen < p_started;
end;
$$;

-- As before, only the findings go through the function above.
create or replace function public.save_seo_pages(p_started timestamptz, p_totals jsonb, p_pages jsonb,
  p_findings jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('seo:pages'));
  if exists (select 1 from public.seo_runs r
             where r.source = 'pages' and r.started_at = p_started and r.problem is null) then
    return;
  end if;
  if exists (select 1 from public.seo_runs r
             where r.source = 'pages' and r.started_at > p_started and r.problem is null) then
    raise exception 'A newer run is stored' using errcode = '55000';
  end if;
  -- Nothing found on no pages would close every finding.
  if pg_catalog.jsonb_array_length(p_pages) = 0 then
    raise exception 'No pages' using errcode = '22023';
  end if;

  -- Adverts come and go and belong to others, so only our own pages are followed.
  insert into public.seo_changes (path, field, before, after, seen_at)
  select old.path, c.field, c.before, c.after, p_started
  from public.seo_pages old
  join pg_catalog.jsonb_to_recordset(p_pages) as new(path text, section text,
    status smallint, title text, description text, canonical text, indexable boolean,
    words integer, structured_data text[])
    on new.path = old.path
  cross join lateral (values
    ('title', old.title, new.title),
    ('description', old.description, new.description),
    ('canonical', old.canonical, new.canonical),
    ('indexable', old.indexable::text, new.indexable::text),
    ('status', old.status::text, new.status::text)) as c(field, before, after)
  where old.section <> 'jobs' and c.before is distinct from c.after
    -- A page that did not open has no title: that is one change, not four.
    and (c.field = 'status' or (old.status = 200 and new.status = 200));

  insert into public.seo_pages (path, section, status, title, description, canonical,
    indexable, words, structured_data, checked_at)
  select s.path, s.section, s.status, s.title, s.description, s.canonical, s.indexable,
    s.words, s.structured_data, p_started
  from pg_catalog.jsonb_to_recordset(p_pages) as s(path text, section text,
    status smallint, title text, description text, canonical text, indexable boolean,
    words integer, structured_data text[])
  on conflict (path) do update
  set section = excluded.section, status = excluded.status, title = excluded.title,
    description = excluded.description, canonical = excluded.canonical,
    indexable = excluded.indexable, words = excluded.words,
    structured_data = excluded.structured_data, checked_at = excluded.checked_at;
  -- What is no longer in the sitemap.
  delete from public.seo_pages p where p.checked_at < p_started;

  perform public.store_seo_findings('pages', p_started, p_findings);

  insert into public.seo_runs (source, started_at, totals) values ('pages', p_started, p_totals)
  on conflict (source, started_at) do update
  set problem = null, totals = excluded.totals, finished_at = now();

  delete from public.seo_runs r where r.started_at < now() - interval '1 year';
  delete from public.seo_findings f where f.resolved_at < now() - interval '1 year';
end;
$$;

-- Every page of the last four weeks with what to expect of it. Like all reading
-- functions here it has the rights of who asks, so the policies of the tables decide.
create function public.seo_page_numbers() returns table (path text, section text, clicks integer,
  impressions integer, "position" numeric, clicks_before integer, expected numeric,
  passed boolean, fell boolean)
language sql stable set search_path = ''
as $$
  with known as (select max(d.day) as last, min(d.day) as first from public.seo_search_days d),
  sums as (
    select d.path,
      (sum(d.clicks) filter (where d.day > k.last - 28))::integer as clicks,
      (sum(d.impressions) filter (where d.day > k.last - 28))::integer as impressions,
      sum(d.position * d.impressions) filter (where d.day > k.last - 28) as weighed,
      (sum(d.clicks) filter (where d.day <= k.last - 28))::integer as clicks_before,
      k.first <= k.last - 55 as both_known
    from public.seo_search_days d cross join known k
    where d.day > k.last - 56
    group by d.path, k.first, k.last
  ),
  pages as (
    select s.path, coalesce(s.clicks, 0) as clicks, coalesce(s.impressions, 0) as impressions,
      s.weighed / nullif(s.impressions, 0) as position, coalesce(s.clicks_before, 0) as clicks_before,
      s.both_known
    from sums s
  ),
  -- The first results, the rest of the first page, the second page, further.
  bands as (
    select p.*, pg_catalog.width_bucket(p.position, array[4, 11, 21]::float8[]) as band from pages p
  ),
  -- What people do with our other pages that are as high.
  others as (
    select b.*, sum(b.clicks) over w - b.clicks as other_clicks,
      sum(b.impressions) over w - b.impressions as other_impressions
    from bands b window w as (partition by b.band)
  ),
  expecting as (
    select o.*, case when o.other_clicks >= 10 and o.impressions > 0
      then o.impressions * o.other_clicks::numeric / o.other_impressions end as expected
    from others o
  )
  select e.path, coalesce(p.section, 'gone'), e.clicks, e.impressions, e.position::numeric(6, 1),
    e.clicks_before, e.expected::numeric(10, 1),
    coalesce(e.expected >= 5 and e.clicks < e.expected - 2 * sqrt(e.expected), false),
    e.both_known and e.clicks_before - e.clicks >= 3 * sqrt(e.clicks_before + e.clicks)
      and e.clicks_before > e.clicks
  from expecting e left join public.seo_pages p on p.path = e.path;
$$;

create or replace function public.seo_search_summary() returns jsonb
language sql stable set search_path = ''
as $$
  with last as (select max(d.day) as day from public.seo_search_days d),
  shown as (
    select d.path, sum(d.clicks)::integer as clicks, sum(d.impressions)::integer as impressions,
      (sum(d.position * d.impressions) / nullif(sum(d.impressions), 0))::numeric(6, 1) as position
    from public.seo_search_days d, last
    where d.day > last.day - 28
    group by d.path
  ),
  pages as (
    select coalesce(p.path, s.path) as path, coalesce(p.section, 'gone') as section,
      i.indexed, i.state, coalesce(s.clicks, 0) as clicks,
      coalesce(s.impressions, 0) as impressions, s.position
    from public.seo_pages p
    full join shown s on s.path = p.path
    left join public.seo_index i on i.path = p.path
  )
  select pg_catalog.jsonb_build_object(
    'sections', (select coalesce(pg_catalog.jsonb_agg(x), '[]') from (
      select section, count(*) as pages, count(indexed) as checked,
        count(*) filter (where indexed) as indexed,
        count(*) filter (where impressions > 0) as shown,
        count(*) filter (where clicks > 0) as clicked,
        sum(impressions) as impressions, sum(clicks) as clicks
      from pages group by section order by section) x),
    'states', (select coalesce(pg_catalog.jsonb_agg(x), '[]') from (
      select section, state, count(*) as pages from pages
      where state is not null and not indexed
      group by section, state order by count(*) desc, section, state limit 20) x),
    'pages', (select coalesce(pg_catalog.jsonb_agg(x), '[]') from (
      select path, clicks, impressions, position from pages where impressions > 0
      order by clicks desc, impressions desc, path limit 15) x),
    -- Opened clearly less than others as high in the results.
    'passed', (select coalesce(pg_catalog.jsonb_agg(x), '[]') from (
      select n.path, n.clicks, n.impressions, n.position, n.expected
      from public.seo_page_numbers() n
      where n.passed
      order by n.expected - n.clicks desc, n.path limit 15) x),
    'queries', (select coalesce(pg_catalog.jsonb_agg(x), '[]') from (
      select query, clicks, impressions, position::numeric(6, 1) from public.seo_search_queries
      order by clicks desc, impressions desc, query limit 15) x));
$$;

-- Turns the numbers into work to do. The workflow calls it after each source.
create function public.find_seo_chances(p_source text, p_started timestamptz) returns void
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
  else
    raise exception 'Unknown source' using errcode = '22023';
  end if;
  perform public.store_seo_findings(p_source, p_started, coalesce(found, '[]'));
end;
$$;

-- Which adverts are worth a place in the sitemap: by source, age, length and marks for
-- the job search of Google.
create function public.seo_job_groups() returns table (kind text, name text, pages integer,
  checked integer, indexed integer, shown integer, clicked integer, impressions integer,
  clicks integer)
language sql stable set search_path = ''
as $$
  select g.kind, g.name, count(*)::integer, count(i.indexed)::integer,
    (count(*) filter (where i.indexed))::integer,
    (count(*) filter (where n.impressions > 0))::integer,
    (count(*) filter (where n.clicks > 0))::integer,
    coalesce(sum(n.impressions), 0)::integer, coalesce(sum(n.clicks), 0)::integer
  from public.seo_pages p
  left join public.seo_index i on i.path = p.path
  left join public.seo_page_numbers() n on n.path = p.path
  left join public.jobs j on j.id::text = pg_catalog.split_part(p.path, '/', 4)
  cross join lateral (values
    ('source', case when j.id is null then 'unknown' else coalesce(j.source, 'member') end),
    ('age', case when j.created_at is null then 'unknown'
      when j.created_at > now() - interval '30 days' then 'month'
      when j.created_at > now() - interval '90 days' then 'quarter' else 'older' end),
    ('words', case when p.words < 100 then 'few' when p.words < 300 then 'some' else 'many' end),
    ('marks', case when 'JobPosting' = any (p.structured_data) then 'yes' else 'no' end)
  ) as g(kind, name)
  where p.section = 'jobs'
  group by g.kind, g.name
  order by g.kind, count(*) desc, g.name;
$$;

-- Four weeks before and after a change, for all pages changed in one week together.
-- The check sees a change up to a week late, so that week is left out. What our other
-- pages did meanwhile is taken off, because a season moves them all.
create function public.seo_change_effects() returns table (seen_on date, field text, pages integer,
  state text, known_on date, clicks_before integer, clicks_after integer, impressions_before integer,
  impressions_after integer, rest_before integer, rest_after integer)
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
    e.rest_before, e.rest_after
  from expecting e
  order by e.seen_on desc, e.field;
$$;

revoke all on function public.store_seo_findings(text, timestamptz, jsonb),
  public.find_seo_chances(text, timestamptz), public.seo_page_numbers(), public.seo_job_groups(),
  public.seo_change_effects() from public, anon, authenticated;
grant execute on function public.store_seo_findings(text, timestamptz, jsonb),
  public.find_seo_chances(text, timestamptz), public.seo_page_numbers() to service_role;
grant execute on function public.seo_page_numbers(), public.seo_job_groups(),
  public.seo_change_effects() to authenticated;
