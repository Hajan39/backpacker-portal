-- Checked employers: a member shows that they act for a business, a moderator
-- decides. What they send stays between them and the moderators. It has nothing
-- to do with paid placement and does not say that a job is safe.

create table public.employer_verifications (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.users(id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 2 and 100),
  town text not null check (town = btrim(town) and char_length(town) between 1 and 80),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  name_key text generated always as (public.employer_name_key(name)) stored,
  town_key text generated always as (public.employer_name_key(town)) stored,
  -- Evidence: the official register, the site of the business and how the
  -- moderator can ask the business itself.
  register_url text not null check (register_url ~ '^https?://[^\s]+$' and char_length(register_url) <= 500),
  website text check (website ~ '^https?://[^\s]+$' and char_length(website) <= 500),
  position text not null check (position = btrim(position) and char_length(position) between 2 and 80),
  note text check (char_length(note) between 1 and 1000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'revoked')),
  -- For the member who asked.
  reason text check (char_length(reason) between 1 and 500),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (name_key <> '' and town_key <> ''),
  unique (member_id, name_key, town_key, country_code)
);
create index employer_verifications_queue on public.employer_verifications (status, updated_at);
create index employer_verifications_name on public.employer_verifications (name_key)
  where status = 'approved';

-- Every decision. Stays when the request is withdrawn, so without a foreign
-- key; it holds the name of the business and no evidence.
create table public.employer_verification_events (
  id bigint generated always as identity primary key,
  verification_id uuid not null,
  business text not null,
  actor_id uuid references public.users(id) on delete set null,
  action text not null check (action in ('requested', 'approved', 'rejected', 'revoked', 'withdrawn')),
  reason text,
  created_at timestamptz not null default now()
);
create index employer_verification_events_of
  on public.employer_verification_events (verification_id, id);
create index employer_verification_events_actor
  on public.employer_verification_events (actor_id);

alter table public.employer_verifications enable row level security;
alter table public.employer_verification_events enable row level security;
revoke all on public.employer_verifications, public.employer_verification_events
  from public, anon, authenticated;
grant select on public.employer_verifications, public.employer_verification_events
  to authenticated;
grant all on public.employer_verifications, public.employer_verification_events
  to service_role;
create policy employer_verifications_select on public.employer_verifications
  for select to authenticated
  using (member_id = (select auth.uid()) or public.is_admin((select auth.uid())));
create policy employer_verification_events_select on public.employer_verification_events
  for select to authenticated using (public.is_admin((select auth.uid())));

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in ('offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter', 'counter_accepted', 'offer_accepted', 'offer_rejected', 'transfer_confirmed', 'transfer_completed', 'transfer_cancelled', 'message_new', 'application_new', 'application_status', 'plan_shared', 'job_expiring', 'job_closed', 'listing_match', 'ride_request', 'ride_accepted', 'ride_declined', 'ride_cancelled', 'ride_withdrawn', 'review_pending', 'report_new', 'rental_request', 'rental_changed', 'rental_approved', 'rental_declined', 'rental_cancelled', 'rental_expired', 'rental_active', 'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends', 'rental_overdue', 'rental_match', 'job_match', 'ride_match', 'verification_new', 'verification_done'));

-- Asks for a check, or changes what was sent; then it waits again.
create function public.request_employer_check(
  p_name text, p_town text, p_country text, p_register_url text, p_position text,
  p_website text default null, p_note text default null, p_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  saved public.employer_verifications;
begin
  if me is null or not exists (
    select 1 from public.users u where u.id = me and u.deleted_at is null
  ) then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  perform public.count_write(me::text, 'employer_checks', 5, 10);
  if p_id is null then
    if (select count(*) from public.employer_verifications v where v.member_id = me) >= 5 then
      raise exception 'At most 5 businesses' using errcode = '54000';
    end if;
    insert into public.employer_verifications
      (member_id, name, town, country_code, register_url, website, position, note)
    values (me, btrim(p_name), btrim(p_town), upper(btrim(p_country)), btrim(p_register_url),
      nullif(btrim(p_website), ''), btrim(p_position), nullif(btrim(p_note), ''))
    returning * into saved;
  else
    update public.employer_verifications v set
      name = btrim(p_name), town = btrim(p_town), country_code = upper(btrim(p_country)),
      register_url = btrim(p_register_url), website = nullif(btrim(p_website), ''),
      position = btrim(p_position), note = nullif(btrim(p_note), ''),
      status = 'pending', reason = null, decided_at = null, updated_at = clock_timestamp()
    where v.id = p_id and v.member_id = me
    returning * into saved;
    if saved.id is null then
      raise exception 'Not found' using errcode = 'P0002';
    end if;
  end if;
  insert into public.employer_verification_events (verification_id, business, actor_id, action)
  values (saved.id, saved.name || ', ' || saved.town, me, 'requested');
  perform public.notify_member(u.id, 'employer_checks', 'verification_new', '{}'::jsonb,
    '/admin/employer-checks')
  from public.users u where u.role = 'ADMIN' and u.deleted_at is null;
  return saved.id;
end;
$$;

-- The member takes it back: the evidence is gone, and so is the mark.
create function public.withdraw_employer_check(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  gone public.employer_verifications;
begin
  delete from public.employer_verifications v
  where v.id = p_id and v.member_id = auth.uid()
  returning * into gone;
  if gone.id is null then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  insert into public.employer_verification_events (verification_id, business, actor_id, action)
  values (gone.id, gone.name || ', ' || gone.town, gone.member_id, 'withdrawn');
end;
$$;

create function public.decide_employer_check(
  p_id uuid, p_seen timestamptz, p_status text, p_reason text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved public.employer_verifications;
  why text := nullif(btrim(p_reason), '');
begin
  if not coalesce(public.is_admin(auth.uid()), false) then
    raise exception 'Only for moderators' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('approved', 'rejected', 'revoked') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  if p_status <> 'approved' and why is null then
    raise exception 'Say why' using errcode = '23514';
  end if;
  update public.employer_verifications v set
    status = p_status, decided_at = now(), updated_at = clock_timestamp(),
    reason = case when p_status <> 'approved' then why end
  where v.id = p_id and v.updated_at = p_seen
    -- Nobody checks themselves, and only what was approved can be revoked.
    and v.member_id <> auth.uid()
    and v.status = case when p_status = 'revoked' then 'approved' else 'pending' end
  returning * into saved;
  if saved.id is null then
    raise exception 'Changed meanwhile, load it again' using errcode = 'P0002';
  end if;
  insert into public.employer_verification_events
    (verification_id, business, actor_id, action, reason)
  values (saved.id, saved.name || ', ' || saved.town, auth.uid(), p_status, why);
  delete from public.employer_verification_events e
  where e.created_at < now() - interval '2 years'
    and not exists (select 1 from public.employer_verifications v where v.id = e.verification_id);
  perform public.notify_member(saved.member_id, 'employer_check:' || saved.id,
    'verification_done', jsonb_build_object('title', saved.name), '/me/employer');
end;
$$;

revoke all on function public.request_employer_check(text, text, text, text, text, text, text, uuid)
  from public, anon;
revoke all on function public.withdraw_employer_check(uuid) from public, anon;
revoke all on function public.decide_employer_check(uuid, timestamptz, text, text) from public, anon;
grant execute on function public.request_employer_check(text, text, text, text, text, text, text, uuid)
  to authenticated, service_role;
grant execute on function public.withdraw_employer_check(uuid) to authenticated, service_role;
grant execute on function public.decide_employer_check(uuid, timestamptz, text, text)
  to authenticated, service_role;

-- All the public learns: since when. The advert has to come from the very
-- member who was checked, for the business and country they were checked for.
create function public.job_checked_since(p_job uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select max(v.decided_at)::date
  from public.jobs j
  join public.employer_verifications v on v.member_id = j.author_id
  join public.users u on u.id = v.member_id and u.deleted_at is null
  where j.id = p_job and j.source is null and v.status = 'approved'
    and v.name_key = public.employer_name_key(j.company)
    and v.country_code = j.country;
$$;

create function public.checked_employers()
returns table (slug text, checked_since date)
language sql
stable
security definer
set search_path = ''
as $$
  select e.slug, max(v.decided_at)::date
  from public.employers e
  join public.employer_verifications v on v.status = 'approved'
    and (v.name_key, v.town_key, v.country_code) = (e.name_key, e.town_key, e.country_code)
  join public.users u on u.id = v.member_id and u.deleted_at is null
  where exists (select 1 from public.employer_reviews r
                where r.employer_id = e.id and r.status = 'approved')
  group by e.slug;
$$;
revoke all on function public.job_checked_since(uuid) from public;
revoke all on function public.checked_employers() from public;
grant execute on function public.job_checked_since(uuid), public.checked_employers()
  to anon, authenticated, service_role;

-- Reasons to look at an advert. Only shown to moderators: nothing is hidden or
-- closed because of them.
create function public.job_signals()
returns table (job_id uuid, title text, company text, author_id uuid,
  created_at timestamptz, signal text, detail text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not coalesce(public.is_admin(auth.uid()), false) then
    raise exception 'Only for moderators' using errcode = '42501';
  end if;
  return query
  with own as (
    -- Imported adverts come from the feeds of job sites and have no author.
    select j.id, j.title, j.company, j.author_id, j.created_at, j.country,
      public.employer_name_key(j.company) as company_key,
      lower(j.title || ' ' || j.description) as words,
      md5(regexp_replace(lower(j.description), '[^[:alnum:]]+', '', 'g')) as body,
      char_length(j.description) as length
    from public.jobs j
    where j.source is null and j.closed_at is null
      and (j.valid_until is null or j.valid_until >= public.earliest_today())
    order by j.created_at desc
    limit 1000
  ), contacts as (
    select distinct o.id, o.author_id, c.contact
    from own o
    cross join lateral (
      select m[1] as contact
      from regexp_matches(o.words, '([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})', 'g') m
      union
      select regexp_replace(m[1], '\D', '', 'g')
      from regexp_matches(o.words, '(\+?\d[\d ()./-]{7,}\d)', 'g') m
      where char_length(regexp_replace(m[1], '\D', '', 'g')) between 9 and 15
    ) c
  ), found as (
    select o.id, 'same_text' as signal, string_agg(distinct x.company, ', ') as detail
    from own o join own x on x.body = o.body and x.id <> o.id
      and (x.company_key <> o.company_key or x.author_id <> o.author_id)
    where o.length >= 80
    group by o.id
    union all
    select c.id, 'same_contact', string_agg(distinct c.contact, ', ')
    from contacts c
    where exists (select 1 from contacts x
                  where x.contact = c.contact and x.author_id <> c.author_id)
    group by c.id
    union all
    select o.id, 'asks_for_money', (regexp_match(o.words, w.pattern))[1]
    from own o
    cross join (values (
      '((?:registration|application|processing|visa|training|booking|admin(?:istration)?) fee'
      || '|(?:pay|send|transfer)[^.]{0,40} (?:deposit|upfront|in advance)'
      || '|western union|moneygram|gift cards?|crypto|bitcoin'
      || '|(?:copy|photo|scan) of your (?:passport|id|bank card))'
    )) w(pattern)
    where o.words ~ w.pattern
    union all
    select o.id, 'name_of_checked_employer', max(v.name || ', ' || v.town)
    from own o
    join public.employer_verifications v on v.status = 'approved'
      and v.name_key = o.company_key and v.country_code = o.country
    where not exists (select 1 from public.employer_verifications m
                      where m.status = 'approved' and m.name_key = o.company_key
                        and m.member_id = o.author_id)
    group by o.id
    union all
    select o.id, 'reported', count(*)::text
    from own o
    join public.reports r on r.target_type = 'job' and r.target_id = o.id
      and r.status in ('open', 'escalated')
    group by o.id
  )
  select o.id, o.title, o.company, o.author_id, o.created_at, f.signal, f.detail
  from found f join own o on o.id = f.id
  order by o.created_at desc, o.id, f.signal;
end;
$$;
revoke all on function public.job_signals() from public, anon;
grant execute on function public.job_signals() to authenticated, service_role;

create or replace function private.export_more(me uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'profile_visibility', (select to_jsonb(v) from public.profile_visibility v
                           where v.user_id = me),
    -- Without the evidence, which belongs to somebody else.
    'reports', (select jsonb_agg(jsonb_build_object(
        'about', r.target_type, 'link', r.link, 'reason', r.reason,
        'details', r.details, 'created_at', r.created_at))
      from public.reports r where r.reporter_id = me),
    'employer_checks', (select jsonb_agg(to_jsonb(v) - 'name_key' - 'town_key')
      from public.employer_verifications v where v.member_id = me)
  );
$$;
