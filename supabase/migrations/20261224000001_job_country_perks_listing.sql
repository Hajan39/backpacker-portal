-- Structured data for job search: country, perks and whether a job is shown in
-- public lists. Country and perks are derived from the text by a trigger, so
-- imported and member-posted jobs are treated the same way.

alter table public.jobs
  add column if not exists country text,
  add column if not exists perks text[] not null default '{}',
  add column if not exists listed boolean not null default true;

alter table public.jobs drop constraint if exists jobs_country_format;
alter table public.jobs add constraint jobs_country_format
  check (country is null or country ~ '^[A-Z]{2}$');

create or replace function public.job_country(p_location text, p_apply_url text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_host text := lower(substring(coalesce(p_apply_url, '') from '^https?://([^/?#]+)'));
  v_loc text := lower(coalesce(p_location, ''));
  v_code text;
begin
  -- Country-specific job boards say where the job is.
  v_code := case
    when v_host ~ '(^|\.)adzuna\.com\.au$' then 'AU'
    when v_host ~ '(^|\.)adzuna\.co\.nz$' then 'NZ'
    when v_host ~ '(^|\.)adzuna\.ca$' then 'CA'
    when v_host ~ '(^|\.)adzuna\.co\.uk$' then 'GB'
    when v_host ~ '(^|\.)adzuna\.co\.za$' then 'ZA'
    when v_host ~ '(^|\.)adzuna\.com$' then 'US'
    when v_host ~ '(^|\.)adzuna\.(at|ch|de|es|fr|it|nl|pl|be)$'
      then upper(substring(v_host from '([a-z]{2})$'))
    when v_host ~ '(^|\.)backpackerboard\.co\.nz$' then 'NZ'
  end;
  if v_code is not null then
    return v_code;
  end if;

  select c.code into v_code
  from (values
    ('AU', 'australia|queensland|new south wales|tasmania|sydney|melbourne|brisbane|perth|cairns|darwin'),
    ('NZ', 'new zealand|aotearoa|auckland|queenstown|wellington|christchurch'),
    ('CA', 'canada|british columbia|ontario|alberta|quebec|québec|vancouver|toronto|whistler|banff'),
    ('GB', 'united kingdom|great britain|england|scotland|wales|northern ireland|uk|london|edinburgh'),
    ('US', 'united states|usa|us|u\.s\.a?\.?|alaska|california|colorado|florida|montana|utah|wyoming|new york'),
    ('IE', 'ireland|dublin'),
    ('ZA', 'south africa|cape town'),
    ('JP', 'japan|tokyo|niseko|hokkaido'),
    ('TH', 'thailand|bangkok|phuket'),
    ('VN', 'vietnam|hanoi'),
    ('ID', 'indonesia|bali'),
    ('PH', 'philippines'),
    ('KH', 'cambodia'),
    ('KR', 'south korea|korea|seoul'),
    ('CN', 'china'),
    ('TW', 'taiwan'),
    ('IN', 'india'),
    ('LK', 'sri lanka'),
    ('NP', 'nepal'),
    ('MX', 'mexico'),
    ('CR', 'costa rica'),
    ('PE', 'peru'),
    ('CO', 'colombia'),
    ('AR', 'argentina'),
    ('CL', 'chile'),
    ('BR', 'brazil'),
    ('ES', 'spain|barcelona|madrid|mallorca|ibiza|tenerife'),
    ('PT', 'portugal|lisbon|porto'),
    ('FR', 'france|paris'),
    ('DE', 'germany|berlin|munich'),
    ('AT', 'austria|vienna|tyrol'),
    ('CH', 'switzerland|zurich'),
    ('IT', 'italy|rome|milan'),
    ('GR', 'greece|crete'),
    ('HR', 'croatia'),
    ('CY', 'cyprus'),
    ('MT', 'malta'),
    ('NL', 'netherlands|holland|amsterdam'),
    ('BE', 'belgium'),
    ('NO', 'norway'),
    ('SE', 'sweden'),
    ('FI', 'finland'),
    ('DK', 'denmark'),
    ('IS', 'iceland'),
    ('CZ', 'czech republic|czechia|prague|česko|praha'),
    ('SK', 'slovakia|slovensko|bratislava'),
    ('PL', 'poland'),
    ('BG', 'bulgaria'),
    ('TR', 'turkey|türkiye'),
    ('MA', 'morocco'),
    ('IL', 'israel'),
    ('AE', 'united arab emirates|dubai')
  ) as c(code, pattern)
  -- The country usually comes last: "Perth, Scotland" is not in Australia.
  cross join lateral (
    select max(m.pos) as pos
    from (
      select length(v_loc) - length(substring(v_loc from '.*(\m(?:' || c.pattern || ')\M.*)$')) as pos
    ) m
  ) p
  where p.pos is not null
  order by p.pos desc
  limit 1;

  return v_code;
end;
$$;

create or replace function public.job_perks(p_title text, p_description text)
returns text[]
language plpgsql
immutable
set search_path = public
as $$
declare
  t text := lower(coalesce(p_title, ''));
  x text := lower(coalesce(p_title, '') || ' . ' || coalesce(p_description, ''));
  r text[] := '{}';
begin
  if x ~ '\m(accommodation|accomodation|accom|housing|lodging)( is| are| will be| can be)? (also )?(provided|included|available|supplied|offered)\M'
    or x ~ '\m(free|staff|on-?site|subsidi[sz]ed|employee|low-?cost|shared) (accommodation|accomodation|accom|housing|lodging)\M'
    or x ~ '\m(live-in|room (and|&) board|housing available|payment: accommodation)\M'
  then
    if x !~ '\m(no|not|without) (staff |on-?site )?(accommodation|accomodation|accom|housing)\M'
      and x !~ '\m(accommodation|accomodation|accom|housing) (is )?not (provided|included|available)\M'
    then
      r := r || 'accommodation'::text;
    end if;
  end if;
  if x ~ '\m(meals?|food)( is| are)? (provided|included)\M'
    or x ~ '\m(free|staff|subsidi[sz]ed|employee|complimentary) (meals?|food)\M'
    or x ~ '\mroom (and|&) board\M'
  then
    r := r || 'meals'::text;
  end if;
  if x ~ '\mno (prior |previous |farm |hospitality )?(work )?experience( is)?( required| necessary| needed|,|\.|!|\)| -)'
    or x ~ '\mexperience (is )?not (required|necessary|needed|essential)\M'
    or x ~ '\m(full|all|on-the-job|paid) training (is |will be )?(provided|given|supplied)\M'
  then
    r := r || 'no_experience'::text;
  end if;
  if x ~ '\m(seasonal|harvest|(summer|winter|ski|picking|snow|peak|festive) season|season (20)?2[5-9])\M' then
    r := r || 'seasonal'::text;
  end if;
  if x ~ '\m(working[- ]holiday(?!s and )|backpackers?|whv|88 days|(417|462) visa|(second|2nd|third|3rd)[- ]year visa)\M' then
    r := r || 'working_holiday'::text;
  end if;
  if x ~ '\m(visa sponsorship|sponsorship (is )?(available|offered|provided)|sponsor(ed)? (work )?visas?|lmia (approved|available)|visa (support|assistance) (is )?(available|provided|offered))\M'
    and x !~ '\m(no|not|unable|cannot|can''t|without|don''t|doesn''t)\M[^.]{0,50}\msponsor'
    and x !~ '\msponsorship (is )?(not|unavailable)\M'
  then
    r := r || 'visa_sponsorship'::text;
  end if;
  if x ~ '\m(immediate start|start(ing)? (immediately|asap|now|this week)|immediately available)\M' then
    r := r || 'immediate_start'::text;
  end if;
  if t ~ '\m(ski|snowboard|snow ?sports?|snowmak(er|ing)|chairlift|lift (operator|attendant)|groomer)\M'
    or x ~ '\m(ski (resort|area|field|hill|lodge|season|school)|snowboard|chairlift)\M'
  then
    r := r || 'ski'::text;
  end if;
  if t ~ '\msummer\M'
    or x ~ '\m(summer (season|camp|job|work|role|position|staff)|(this|for the|over) summer)\M'
  then
    r := r || 'summer'::text;
  end if;
  return r;
end;
$$;

create or replace function public.derive_job_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.country := coalesce(new.country, public.job_country(new.location, new.apply_url));
  elsif new.country is not distinct from old.country
    and (new.location is distinct from old.location or new.apply_url is distinct from old.apply_url)
  then
    new.country := public.job_country(new.location, new.apply_url);
  end if;

  new.perks := public.job_perks(new.title, new.description);
  if new.source is null then
    -- A member ticked the box themselves; keep the two in step.
    if new.accommodation and not ('accommodation' = any (new.perks)) then
      new.perks := new.perks || 'accommodation'::text;
    elsif new.accommodation is false then
      new.perks := array_remove(new.perks, 'accommodation');
    end if;
  else
    new.accommodation := 'accommodation' = any (new.perks);
  end if;
  return new;
end;
$$;

drop trigger if exists jobs_derive_fields on public.jobs;
create trigger jobs_derive_fields
  before insert or update of title, description, location, apply_url, accommodation, country, source, perks
  on public.jobs
  for each row execute function public.derive_job_fields();

-- The scraper kept the source site's application form as part of the text.
update public.jobs
set description = rtrim(regexp_replace(description, '\s*Apply for this Job\s+To apply for this job.*$', '', 'i'))
where source = 'backpackerboard'
  and description ~* 'Apply for this Job\s+To apply for this job';

update public.jobs set company = ''
where source is not null and company ~* '^unknown( company)?$';

update public.jobs
set title = replace(replace(replace(title, '&#39;', ''''), '&#039;', ''''), '&amp;', '&'),
    company = replace(replace(replace(company, '&#39;', ''''), '&#039;', ''''), '&amp;', '&')
where source is not null and (title ~ '&(#0?39|amp);' or company ~ '&(#0?39|amp);');

-- Adzuna reports its own salary estimates next to salaries stated by the
-- employer, and the importer did not tell them apart. Estimates are the ones
-- with cents in a yearly figure; tiny "yearly" amounts have an unknown period.
update public.jobs
set salary = 0, salary_amount = null, salary_currency = null, salary_frequency = null
where source = 'adzuna'
  and salary_amount is not null
  and salary_frequency = 'yearly'
  and (salary_amount <> trunc(salary_amount) or salary_amount < 5000);

-- Fill the new columns for existing rows.
update public.jobs
set country = public.job_country(location, apply_url), perks = '{}';

create index if not exists jobs_listed_created_idx
  on public.jobs (created_at desc) where listed;
create index if not exists jobs_listed_country_idx
  on public.jobs (country, category) where listed;
create index if not exists jobs_perks_idx on public.jobs using gin (perks);

create or replace function public.job_facets()
returns table (facet text, value text, jobs bigint)
language sql
stable
set search_path = public
as $$
  select 'country', j.country, count(*) from public.jobs j
  where j.listed and j.country is not null group by j.country
  union all
  select 'category', j.category, count(*) from public.jobs j
  where j.listed group by j.category
  union all
  select 'perk', p.perk, count(*) from public.jobs j, unnest(j.perks) as p(perk)
  where j.listed group by p.perk;
$$;

grant execute on function public.job_facets() to anon, authenticated, service_role;
