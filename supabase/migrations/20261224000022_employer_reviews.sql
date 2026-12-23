-- Employers reviewed: what it was like to work at a farm, hostel or bar.
-- These are statements about real businesses, so nothing is public until an
-- admin approves it. Members never write to the tables directly.

-- "Hill's  Orchard." and "hills orchard" are the same employer. Only listed
-- punctuation is dropped: a character class would also eat the vowel marks of
-- Thai and other scripts.
create or replace function public.employer_name_key(value text)
returns text
language sql
immutable
set search_path = public
as $$
  select btrim(regexp_replace(
    translate(lower(normalize(coalesce(value, ''), NFKC)), '''’‘`´', ''),
    '[[:space:].,;:!?"“”„«»()\[\]{}<>&/\\|_+*#%@=~^$-]+', ' ', 'g'));
$$;
revoke all on function public.employer_name_key(text) from public, anon, authenticated;

create table if not exists public.employers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  town text not null check (char_length(town) between 1 and 80),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  kind text not null check (kind in ('farm', 'hostel', 'hospitality', 'ski', 'other')),
  slug text not null unique check (char_length(slug) <= 80),
  name_key text generated always as (public.employer_name_key(name)) stored
    check (name_key <> ''),
  town_key text generated always as (public.employer_name_key(town)) stored
    check (town_key <> ''),
  -- Set null, not cascade: other members' reviews must survive the account of
  -- whoever happened to add the employer first.
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (name_key, town_key, country_code)
);

create table if not exists public.employer_reviews (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  worked_from date not null check (extract(day from worked_from) = 1),
  worked_to date not null check (extract(day from worked_to) = 1),
  role text not null check (char_length(role) between 2 and 80),
  rating_pay smallint not null check (rating_pay between 1 and 5),
  rating_conditions smallint not null check (rating_conditions between 1 and 5),
  rating_accommodation smallint check (rating_accommodation between 1 and 5),
  would_return boolean not null,
  text text not null check (char_length(text) between 30 and 2000),
  show_name boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  moderator_reason text check (char_length(moderator_reason) <= 500),
  employer_reply text check (char_length(employer_reply) <= 1000),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  -- Changes only when the author writes; an admin decides about one version.
  updated_at timestamptz not null default now(),
  check (worked_to >= worked_from),
  unique (employer_id, author_id)
);
create index if not exists employer_reviews_author
  on public.employer_reviews (author_id);
create index if not exists employer_reviews_queue
  on public.employer_reviews (status, updated_at);

-- Counts new reviews, also deleted ones, for the daily limit.
create table if not exists public.employer_review_log (
  author_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists employer_review_log_author
  on public.employer_review_log (author_id, created_at);

alter table public.employers enable row level security;
alter table public.employer_reviews enable row level security;
alter table public.employer_review_log enable row level security;
revoke all on public.employers from public, anon, authenticated;
revoke all on public.employer_reviews from public, anon, authenticated;
revoke all on public.employer_review_log from public, anon, authenticated;
-- Without created_by: it would tell who wrote the first review.
grant select (id, name, town, country_code, kind, slug)
  on public.employers to authenticated;
grant select, delete on public.employer_reviews to authenticated;
grant all on public.employers, public.employer_reviews, public.employer_review_log
  to service_role;

drop policy if exists employer_reviews_read on public.employer_reviews;
create policy employer_reviews_read on public.employer_reviews
  for select to authenticated
  using (author_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists employer_reviews_delete on public.employer_reviews;
create policy employer_reviews_delete on public.employer_reviews
  for delete to authenticated
  using (author_id = auth.uid());

-- The employer behind a review one may read.
drop policy if exists employers_read on public.employers;
create policy employers_read on public.employers
  for select to authenticated
  using (exists (
    select 1 from public.employer_reviews r
    where r.employer_id = employers.id
      and (r.author_id = auth.uid() or public.is_admin(auth.uid()))
  ));

-- An employer exists only as long as somebody's review of it does.
create or replace function public.employer_without_reviews_goes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The lock makes a review being written at this moment visible below.
  perform 1 from public.employers e where e.id = old.employer_id for update;
  delete from public.employers e
  where e.id = old.employer_id
    and not exists (select 1 from public.employer_reviews r where r.employer_id = e.id);
  return null;
end;
$$;
revoke all on function public.employer_without_reviews_goes() from public, anon, authenticated;
drop trigger if exists employer_without_reviews_goes on public.employer_reviews;
create trigger employer_without_reviews_goes
  after delete on public.employer_reviews
  for each row execute function public.employer_without_reviews_goes();

-- ---------------------------------------------------------------------
-- What everybody may read: approved reviews only, never the author's id
-- ---------------------------------------------------------------------
-- Functions hold the rights; the views only give them a name to read from, with
-- the rights of whoever reads.
create or replace function public.approved_employers()
returns table (
  id uuid, slug text, name text, town text, country_code text, kind text,
  review_count int, rating float8, rating_pay float8, rating_conditions float8,
  rating_accommodation float8, would_return_count int, updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    e.id, e.slug, e.name, e.town, e.country_code, e.kind,
    count(*)::int,
    round(avg(
      (r.rating_pay + r.rating_conditions + coalesce(r.rating_accommodation, 0))::numeric
      / (2 + (r.rating_accommodation is not null)::int)
    ), 1)::float8,
    round(avg(r.rating_pay), 1)::float8,
    round(avg(r.rating_conditions), 1)::float8,
    round(avg(r.rating_accommodation), 1)::float8,
    (count(*) filter (where r.would_return))::int,
    max(r.approved_at)
  from public.employers e
  join public.employer_reviews r on r.employer_id = e.id and r.status = 'approved'
  group by e.id;
$$;

create or replace function public.approved_employer_reviews()
returns table (
  id uuid, employer_slug text, worked_from date, worked_to date, role text,
  rating_pay smallint, rating_conditions smallint, rating_accommodation smallint,
  would_return boolean, text text, employer_reply text, approved_at timestamptz,
  author_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id, e.slug, r.worked_from, r.worked_to, r.role,
    r.rating_pay, r.rating_conditions, r.rating_accommodation, r.would_return,
    r.text, r.employer_reply, r.approved_at,
    case when r.show_name and u.deleted_at is null
      then coalesce(nullif(u.display_name, ''), u.name) end
  from public.employer_reviews r
  join public.employers e on e.id = r.employer_id
  join public.users u on u.id = r.author_id
  where r.status = 'approved';
$$;
revoke all on function public.approved_employers(), public.approved_employer_reviews()
  from public;
grant execute on function public.approved_employers(), public.approved_employer_reviews()
  to anon, authenticated, service_role;

create or replace view public.public_employers with (security_invoker = on) as
  select * from public.approved_employers();
create or replace view public.public_employer_reviews with (security_invoker = on) as
  select * from public.approved_employer_reviews();

revoke all on public.public_employers, public.public_employer_reviews
  from public, anon, authenticated;
grant select on public.public_employers, public.public_employer_reviews
  to anon, authenticated, service_role;

-- The link on a job: only when it is clear which employer is meant.
create or replace function public.employer_for_job(
  p_company text,
  p_country text default null,
  p_location text default null
) returns table (slug text, rating float8, review_count int)
language sql
stable
security definer
set search_path = public
as $$
  with named as (
    select p.slug, p.rating, p.review_count, e.town_key
    from public.employers e
    join public.public_employers p on p.id = e.id
    where e.name_key = public.employer_name_key(left(p_company, 100))
      and (p_country is null or e.country_code = upper(p_country))
  ), here as (
    select * from named n
    where position(' ' || n.town_key || ' ' in
      ' ' || public.employer_name_key(left(p_location, 200)) || ' ') > 0
  ), chosen as (
    select * from here
    union all
    select * from named where not exists (select 1 from here)
  )
  select c.slug, c.rating, c.review_count from chosen c
  where (select count(*) from chosen) = 1;
$$;
revoke all on function public.employer_for_job(text, text, text) from public;
grant execute on function public.employer_for_job(text, text, text) to anon, authenticated;

-- Suggestions while typing. Names nobody has approved yet are shown to nobody
-- but their reviewer; the same name typed again still ends up on one employer.
create or replace function public.match_employers(p_name text, p_country text default null)
returns table (slug text, name text, town text, country_code text, kind text)
language sql
stable
security definer
set search_path = public
as $$
  select e.slug, e.name, e.town, e.country_code, e.kind
  from public.employers e
  where auth.uid() is not null
    and char_length(public.employer_name_key(left(p_name, 100))) >= 2
    and position(public.employer_name_key(left(p_name, 100)) in e.name_key) > 0
    and (coalesce(p_country, '') = '' or e.country_code = upper(p_country))
    and exists (
      select 1 from public.employer_reviews r
      where r.employer_id = e.id
        and (r.status = 'approved' or r.author_id = auth.uid())
    )
  order by e.name_key, e.town_key
  limit 6;
$$;
revoke all on function public.match_employers(text, text) from public, anon;
grant execute on function public.match_employers(text, text) to authenticated;

-- ---------------------------------------------------------------------
-- Writing
-- ---------------------------------------------------------------------
-- New: p_review_id null, and either p_employer_slug or name, town, country and
-- kind. Edit: p_review_id; the employer stays, the review is checked again.
create or replace function public.save_employer_review(
  p_worked_from date,
  p_worked_to date,
  p_role text,
  p_rating_pay int,
  p_rating_conditions int,
  p_would_return boolean,
  p_text text,
  p_rating_accommodation int default null,
  p_show_name boolean default false,
  p_review_id uuid default null,
  p_employer_slug text default null,
  p_name text default null,
  p_town text default null,
  p_country text default null,
  p_kind text default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_role text := btrim(regexp_replace(p_role, '[[:space:]]+', ' ', 'g'));
  v_text text := btrim(p_text, E' \t\r\n');
  v_name text := btrim(regexp_replace(p_name, '[[:space:]]+', ' ', 'g'));
  v_town text := btrim(regexp_replace(p_town, '[[:space:]]+', ' ', 'g'));
  v_country text := upper(btrim(p_country));
  v_employer uuid;
  v_id uuid;
  v_slug text;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_worked_from is null or p_worked_from < date '2000-01-01'
     or p_worked_to > current_date + 1 then
    raise exception 'Impossible dates' using errcode = '23514';
  end if;

  if p_review_id is not null then
    update public.employer_reviews r set
      worked_from = p_worked_from, worked_to = p_worked_to, role = v_role,
      rating_pay = p_rating_pay, rating_conditions = p_rating_conditions,
      rating_accommodation = p_rating_accommodation, would_return = p_would_return,
      text = v_text, show_name = coalesce(p_show_name, false),
      status = 'pending', moderator_reason = null, approved_at = null,
      updated_at = clock_timestamp()
    where r.id = p_review_id and r.author_id = me;
    if not found then
      raise exception 'Review not found' using errcode = '42501';
    end if;
    return p_review_id;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('employer_review:' || me, 0));
  delete from public.employer_review_log l
  where l.author_id = me and l.created_at <= now() - interval '1 day';
  if (select count(*) from public.employer_review_log l where l.author_id = me) >= 5 then
    raise exception 'Too many reviews today' using errcode = '54000';
  end if;

  if p_employer_slug is not null then
    select e.id into v_employer from public.employers e
    where e.slug = p_employer_slug for update;
    if v_employer is null then
      raise exception 'Employer not found' using errcode = 'P0002';
    end if;
  else
    -- Latin letters and digits for the address; the suffix keeps it unique.
    v_slug := btrim(left(regexp_replace(translate(lower(v_name || ' ' || v_town),
        'áàâäãåāąčćçďéèêëěēęíìîïīłňñńóòôöõøōřśšşťúùûüůūýÿžźżğ',
        'aaaaaaaacccdeeeeeeeiiiiilnnnooooooorssstuuuuuuyyzzzg'),
      '[^a-z0-9]+', '-', 'g'), 60), '-');
    v_slug := coalesce(nullif(v_slug, ''), 'employer') || '-'
      || left(replace(gen_random_uuid()::text, '-', ''), 8);
    insert into public.employers (name, town, country_code, kind, slug, created_by)
    values (v_name, v_town, v_country, p_kind, v_slug, me)
    on conflict (name_key, town_key, country_code) do nothing;
    select e.id into v_employer from public.employers e
    where e.name_key = public.employer_name_key(v_name)
      and e.town_key = public.employer_name_key(v_town)
      and e.country_code = v_country
    for update;
  end if;

  insert into public.employer_reviews (employer_id, author_id, worked_from, worked_to,
    role, rating_pay, rating_conditions, rating_accommodation, would_return, text, show_name)
  values (v_employer, me, p_worked_from, p_worked_to, v_role, p_rating_pay,
    p_rating_conditions, p_rating_accommodation, p_would_return, v_text,
    coalesce(p_show_name, false))
  returning id into v_id;
  insert into public.employer_review_log (author_id) values (me);
  return v_id;
end;
$$;
revoke all on function public.save_employer_review(date, date, text, int, int, boolean,
  text, int, boolean, uuid, text, text, text, text, text) from public, anon;
grant execute on function public.save_employer_review(date, date, text, int, int, boolean,
  text, int, boolean, uuid, text, text, text, text, text) to authenticated;

-- The only way to change status, reason and reply. p_seen is the version the
-- admin read: an edit made meanwhile must not be published unread.
create or replace function public.moderate_employer_review(
  p_review_id uuid,
  p_seen timestamptz,
  p_status text,
  p_reason text default null,
  p_reply text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not coalesce(public.is_admin(auth.uid()), false) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('approved', 'rejected') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  if p_status = 'rejected' and btrim(coalesce(p_reason, '')) = '' then
    raise exception 'A rejection needs a reason' using errcode = '23514';
  end if;
  update public.employer_reviews r set
    status = p_status,
    moderator_reason = case when p_status = 'rejected' then btrim(p_reason) end,
    employer_reply = nullif(btrim(p_reply, E' \t\r\n'), ''),
    approved_at = case when p_status = 'approved' then coalesce(r.approved_at, now()) end
  where r.id = p_review_id and r.updated_at = p_seen;
  if not found then
    raise exception 'The review was changed or removed, load it again' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.moderate_employer_review(uuid, timestamptz, text, text, text)
  from public, anon;
grant execute on function public.moderate_employer_review(uuid, timestamptz, text, text, text)
  to authenticated;

-- Admins hear about what waits for them, once until they read it.
alter table public.member_notifications
  drop constraint if exists member_notifications_kind_check;
alter table public.member_notifications
  add constraint member_notifications_kind_check check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared',
    'job_expiring', 'job_closed',
    'listing_match', 'ride_request', 'ride_accepted', 'ride_declined',
    'ride_cancelled', 'review_pending'
  ));

create or replace function public.tell_admins_about_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_member(u.id, 'employer_reviews', 'review_pending',
    '{}'::jsonb, '/admin/employer-reviews')
  from public.users u
  where public.is_admin(u.id) and u.deleted_at is null;
  return null;
exception when others then
  raise warning 'tell_admins_about_review: %', sqlerrm;
  return null;
end;
$$;
revoke all on function public.tell_admins_about_review() from public, anon, authenticated;
drop trigger if exists tell_admins_about_new_review on public.employer_reviews;
create trigger tell_admins_about_new_review
  after insert on public.employer_reviews
  for each row execute function public.tell_admins_about_review();
drop trigger if exists tell_admins_about_edited_review on public.employer_reviews;
create trigger tell_admins_about_edited_review
  after update of text on public.employer_reviews
  for each row when (new.status = 'pending')
  execute function public.tell_admins_about_review();
