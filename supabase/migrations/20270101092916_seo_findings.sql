-- What the weekly check of our own pages found (docs/seo.md). A workflow writes
-- it with the key of the server, administrators read it, nobody else does.

-- One row for each run of a source. The newest one says how fresh the data are
-- and whether the source works.
create table public.seo_runs (
  id bigint generated always as identity primary key,
  source text not null check (source ~ '^[a-z_]{2,30}$'),
  started_at timestamptz not null,
  finished_at timestamptz not null default now(),
  -- Null when the run went well, otherwise a short code, never a message of a service.
  problem text check (problem ~ '^[a-z0-9_]{2,40}$'),
  -- How many pages were looked at, by section of the site.
  totals jsonb not null default '{}' check (jsonb_typeof(totals) = 'object'),
  unique (source, started_at)
);

-- The last known state of every page in the sitemap.
create table public.seo_pages (
  path text primary key check (path ~ '^/' and char_length(path) <= 500),
  section text not null check (section in ('static', 'landing', 'jobs')),
  status smallint not null,
  title text not null check (char_length(title) <= 500),
  description text not null check (char_length(description) <= 1000),
  canonical text not null check (char_length(canonical) <= 1000),
  indexable boolean not null,
  words integer not null check (words >= 0),
  structured_data text[] not null,
  checked_at timestamptz not null
);

-- One problem or chance, for all the pages that share it.
create table public.seo_findings (
  id bigint generated always as identity primary key,
  source text not null check (source ~ '^[a-z_]{2,30}$'),
  rule text not null check (rule ~ '^[a-z_]{2,40}$'),
  section text not null check (section in ('static', 'landing', 'jobs', 'site')),
  area text not null check (area in ('technical', 'search', 'content', 'conversion')),
  -- Keeps pages out of Google, costs visits, could bring more, or not enough data.
  effect text not null check (effect in ('blocks', 'loses', 'gains', 'unsure')),
  priority smallint not null check (priority between 0 and 3),
  pages integer not null check (pages > 0),
  total integer not null check (total >= pages),
  examples text[] not null check (cardinality(examples) between 1 and 5),
  first_seen timestamptz not null,
  last_seen timestamptz not null,
  resolved_at timestamptz,
  ignored_at timestamptz,
  unique (source, rule, section),
  -- Without data about visits nothing may be called urgent.
  check (effect <> 'unsure' or priority = 3)
);

-- What changed on our own pages, to compare the weeks before and after.
create table public.seo_changes (
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 500),
  field text not null check (field in ('title', 'description', 'canonical', 'indexable', 'status')),
  before text not null check (char_length(before) <= 1000),
  after text not null check (char_length(after) <= 1000),
  seen_at timestamptz not null,
  unique (path, field, seen_at)
);
create index seo_changes_newest on public.seo_changes (seen_at desc);

alter table public.seo_runs enable row level security;
alter table public.seo_pages enable row level security;
alter table public.seo_findings enable row level security;
alter table public.seo_changes enable row level security;
revoke all on public.seo_runs, public.seo_pages, public.seo_findings, public.seo_changes
  from public, anon, authenticated, service_role;
grant select on public.seo_runs, public.seo_pages, public.seo_findings, public.seo_changes
  to authenticated;
grant select, insert, update, delete on public.seo_runs, public.seo_pages, public.seo_findings
  to service_role;
grant select, insert on public.seo_changes to service_role;

create policy seo_runs_admin on public.seo_runs for select to authenticated
  using ((select public.is_admin((select auth.uid()))));
create policy seo_pages_admin on public.seo_pages for select to authenticated
  using ((select public.is_admin((select auth.uid()))));
create policy seo_findings_admin on public.seo_findings for select to authenticated
  using ((select public.is_admin((select auth.uid()))));
create policy seo_changes_admin on public.seo_changes for select to authenticated
  using ((select public.is_admin((select auth.uid()))));

-- Saves a whole run or nothing. The same run again changes nothing, and one that
-- is older than what is stored is refused.
create function public.save_seo_pages(p_started timestamptz, p_totals jsonb, p_pages jsonb,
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

  insert into public.seo_findings as f (source, rule, section, area, effect, priority, pages,
    total, examples, first_seen, last_seen)
  select 'pages', n.rule, n.section, n.area, n.effect, n.priority, n.pages, n.total,
    n.examples, p_started, p_started
  from pg_catalog.jsonb_to_recordset(p_findings) as n(rule text, section text, area text,
    effect text, priority smallint, pages integer, total integer, examples text[])
  on conflict (source, rule, section) do update
  set area = excluded.area, effect = excluded.effect, priority = excluded.priority,
    pages = excluded.pages, total = excluded.total, examples = excluded.examples,
    first_seen = case when f.resolved_at is null then f.first_seen else excluded.first_seen end,
    last_seen = excluded.last_seen, resolved_at = null;
  update public.seo_findings f set resolved_at = p_started
  where f.source = 'pages' and f.resolved_at is null and f.last_seen < p_started;

  insert into public.seo_runs (source, started_at, totals) values ('pages', p_started, p_totals)
  on conflict (source, started_at) do update
  set problem = null, totals = excluded.totals, finished_at = now();

  delete from public.seo_runs r where r.started_at < now() - interval '1 year';
  delete from public.seo_findings f where f.resolved_at < now() - interval '1 year';
end;
$$;
revoke all on function public.save_seo_pages(timestamptz, jsonb, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_seo_pages(timestamptz, jsonb, jsonb, jsonb) to service_role;

-- An administrator who knows about something does not have to see it every week.
create function public.admin_ignore_seo_finding(p_id bigint, p_ignored boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  found_rule text;
begin
  update public.seo_findings f
  set ignored_at = case when p_ignored then now() end
  where f.id = p_id and (f.ignored_at is null) = p_ignored
  returning f.rule into found_rule;
  if found_rule is null then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  perform private.log_admin(me, case when p_ignored then 'seo_ignored' else 'seo_restored' end,
    'seo_finding', p_id::text, null, found_rule);
end;
$$;
revoke all on function public.admin_ignore_seo_finding(bigint, boolean) from public, anon;
grant execute on function public.admin_ignore_seo_finding(bigint, boolean) to authenticated;
