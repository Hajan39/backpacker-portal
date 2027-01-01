-- What Google Search Console knows about our pages: how often they are shown and
-- opened, and whether Google has them (docs/seo.md). A workflow writes it with the
-- key of the server, administrators read it, nobody else does.

-- One page on one day. Google returns the main rows, not every one.
create table public.seo_search_days (
  path text not null check (path ~ '^/' and char_length(path) <= 500),
  day date not null,
  clicks integer not null check (clicks >= 0),
  impressions integer not null check (impressions >= clicks),
  position real not null check (position >= 0),
  primary key (path, day)
);
create index seo_search_days_day on public.seo_search_days (day);

-- What people looked for in the last four weeks. Each run replaces it.
create table public.seo_search_queries (
  query text primary key check (char_length(query) <= 300),
  clicks integer not null check (clicks >= 0),
  impressions integer not null check (impressions >= clicks),
  position real not null check (position >= 0)
);

-- Whether Google has a page, in its own words.
create table public.seo_index (
  path text primary key check (path ~ '^/' and char_length(path) <= 500),
  indexed boolean not null,
  state text not null check (char_length(state) <= 200),
  google_canonical text check (char_length(google_canonical) <= 1000),
  crawled_at timestamptz,
  checked_at timestamptz not null
);

alter table public.seo_search_days enable row level security;
alter table public.seo_search_queries enable row level security;
alter table public.seo_index enable row level security;
revoke all on public.seo_search_days, public.seo_search_queries, public.seo_index
  from public, anon, authenticated, service_role;
grant select on public.seo_search_days, public.seo_search_queries, public.seo_index
  to authenticated;
grant select, insert, update, delete
  on public.seo_search_days, public.seo_search_queries, public.seo_index to service_role;

create policy seo_search_days_admin on public.seo_search_days for select to authenticated
  using ((select public.is_admin((select auth.uid()))));
create policy seo_search_queries_admin on public.seo_search_queries for select to authenticated
  using ((select public.is_admin((select auth.uid()))));
create policy seo_index_admin on public.seo_index for select to authenticated
  using ((select public.is_admin((select auth.uid()))));

-- Replaces the days from p_from to p_to, so the same run again changes nothing.
create function public.save_seo_search(p_started timestamptz, p_from date, p_to date,
  p_totals jsonb, p_days jsonb, p_queries jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('seo:search'));
  if exists (select 1 from public.seo_runs r
             where r.source = 'search' and r.started_at > p_started and r.problem is null) then
    raise exception 'A newer run is stored' using errcode = '55000';
  end if;
  -- Nothing at all is an error of the source and must not erase what we have.
  if pg_catalog.jsonb_array_length(p_days) = 0 then
    raise exception 'No days' using errcode = '22023';
  end if;
  delete from public.seo_search_days d where d.day between p_from and p_to;
  insert into public.seo_search_days (path, day, clicks, impressions, position)
  select d.path, d.day, d.clicks, d.impressions, d.position
  from pg_catalog.jsonb_to_recordset(p_days) as d(path text, day date, clicks integer,
    impressions integer, position real);
  delete from public.seo_search_queries q where true;
  insert into public.seo_search_queries (query, clicks, impressions, position)
  select q.query, q.clicks, q.impressions, q.position
  from pg_catalog.jsonb_to_recordset(p_queries) as q(query text, clicks integer,
    impressions integer, position real);
  insert into public.seo_runs (source, started_at, totals) values ('search', p_started, p_totals)
  on conflict (source, started_at) do update
  set problem = null, totals = excluded.totals, finished_at = now();
  -- Google keeps sixteen months as well.
  delete from public.seo_search_days d where d.day < current_date - 490;
end;
$$;

-- Pages to ask Google about: first those never asked, then the longest ago. Our
-- own pages come before adverts.
create function public.seo_paths_to_inspect(p_most integer) returns text[]
language sql stable set search_path = ''
as $$
  select coalesce(pg_catalog.array_agg(n.path), '{}')
  from (select p.path from public.seo_pages p
        left join public.seo_index i on i.path = p.path
        order by i.checked_at nulls first, p.section = 'jobs', p.path
        limit p_most) n;
$$;

create function public.save_seo_index(p_started timestamptz, p_pages jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('seo:index'));
  if pg_catalog.jsonb_array_length(p_pages) = 0 then
    raise exception 'No pages' using errcode = '22023';
  end if;
  insert into public.seo_index as i (path, indexed, state, google_canonical, crawled_at, checked_at)
  select n.path, n.indexed, n.state, n.google_canonical, n.crawled_at, p_started
  from pg_catalog.jsonb_to_recordset(p_pages) as n(path text, indexed boolean, state text,
    google_canonical text, crawled_at timestamptz)
  on conflict (path) do update
  set indexed = excluded.indexed, state = excluded.state,
    google_canonical = excluded.google_canonical, crawled_at = excluded.crawled_at,
    checked_at = excluded.checked_at
  where i.checked_at <= excluded.checked_at;
  -- Pages that left the sitemap, mostly adverts that ended.
  delete from public.seo_index i
  where not exists (select 1 from public.seo_pages p where p.path = i.path);
  insert into public.seo_runs (source, started_at, totals)
  values ('index', p_started,
    pg_catalog.jsonb_build_object('checked', pg_catalog.jsonb_array_length(p_pages)))
  on conflict (source, started_at) do update
  set problem = null, totals = excluded.totals, finished_at = now();
end;
$$;

revoke all on function public.save_seo_search(timestamptz, date, date, jsonb, jsonb, jsonb),
  public.seo_paths_to_inspect(integer), public.save_seo_index(timestamptz, jsonb)
  from public, anon, authenticated;
grant execute on function
  public.save_seo_search(timestamptz, date, date, jsonb, jsonb, jsonb),
  public.seo_paths_to_inspect(integer), public.save_seo_index(timestamptz, jsonb) to service_role;

-- The last four weeks for /admin/seo in one answer. It reads with the rights of who
-- asks, so the policies above decide: anybody else gets empty lists.
create function public.seo_search_summary() returns jsonb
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
    -- Shown often enough to say that people pass them by.
    'passed', (select coalesce(pg_catalog.jsonb_agg(x), '[]') from (
      select path, clicks, impressions, position from pages
      where impressions >= 100 and clicks * 100 < impressions
      order by impressions desc, path limit 15) x),
    'queries', (select coalesce(pg_catalog.jsonb_agg(x), '[]') from (
      select query, clicks, impressions, position::numeric(6, 1) from public.seo_search_queries
      order by clicks desc, impressions desc, query limit 15) x));
$$;
revoke all on function public.seo_search_summary() from public, anon;
grant execute on function public.seo_search_summary() to authenticated;
