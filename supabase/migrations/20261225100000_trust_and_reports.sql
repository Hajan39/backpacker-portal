-- Trust between members (issues #52, #53 and #55).
--
-- 1. A rating comes from a finished deal and from nothing else.
-- 2. What the site knows about a member, counted here and not by the browser.
-- 3. Reports about members and what they publish, with a queue for moderators.

-- ---------------------------------------------------------------- 1. ratings

-- Finished means that both sides confirmed it: a sale handed over, or a loan
-- returned. One rating for each side of one deal; the constraint
-- unique_review_per_context keeps it so when two requests come at once.
create function private.finished_deal(p_type text, p_context uuid, a uuid, b uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_type
    when 'LISTING' then exists (
      select 1 from public.listing_transfers t
      where t.listing_id = p_context and t.status::text = 'completed'
        and ((t.buyer_id = a and t.seller_id = b) or (t.seller_id = a and t.buyer_id = b)))
    when 'RENTAL' then exists (
      select 1 from public.rentals r
      where r.id = p_context and r.status = 'completed'
        and ((r.owner_id = a and r.borrower_id = b) or (r.borrower_id = a and r.owner_id = b)))
    else false
  end;
$$;
revoke all on function private.finished_deal(text, uuid, uuid, uuid) from public;

alter table public.reviews drop constraint reviews_context_type_check;
alter table public.reviews add constraint reviews_context_type_check
  check (context_type in ('JOB', 'LISTING', 'RENTAL', 'OTHER'));
-- Set once by the trigger. The rating stays verified when the thing is deleted.
alter table public.reviews add column verified boolean not null default false;
-- Taken down by a moderator, kept as evidence.
alter table public.reviews add column hidden_at timestamptz;

update public.reviews r set verified = true
where private.finished_deal(r.context_type, r.context_id, r.reviewer_id, r.reviewed_id);

create or replace function public.guard_reviews_write() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  new.comment := nullif(btrim(new.comment), '');
  if char_length(new.comment) > 1000 then
    raise exception 'The comment is too long' using errcode = '23514';
  end if;

  if tg_op = 'INSERT' then
    if new.reviewer_id is distinct from auth.uid() then
      raise exception 'A review can only be written by the signed-in user'
        using errcode = '42501';
    end if;
    if new.reviewed_id = new.reviewer_id then
      raise exception 'You cannot review yourself' using errcode = '42501';
    end if;
    if private.finished_deal(new.context_type, new.context_id,
                             new.reviewer_id, new.reviewed_id) is not true then
      raise exception 'You can only review somebody you made a deal with'
        using errcode = '42501';
    end if;
    new.verified := true;
    new.hidden_at := null;
    return new;
  end if;

  if (new.id, new.reviewer_id, new.reviewed_id, new.context_id, new.context_type,
      new.verified, new.hidden_at)
     is distinct from
     (old.id, old.reviewer_id, old.reviewed_id, old.context_id, old.context_type,
      old.verified, old.hidden_at) then
    raise exception 'A review cannot be reassigned' using errcode = '42501';
  end if;
  -- What was taken down does not change under the eyes of the moderator.
  if old.hidden_at is not null then
    raise exception 'This review was taken down' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- The table names the deal and the author. Everybody else gets the rating
-- alone, from member_reviews().
drop policy "Anyone can view reviews" on public.reviews;
create policy "Authors can view their reviews" on public.reviews
  for select to authenticated using (reviewer_id = (select auth.uid()));
create policy "Authors can delete their reviews" on public.reviews
  for delete to authenticated
  using (reviewer_id = (select auth.uid()) and hidden_at is null);
revoke all on public.reviews from anon, authenticated;
grant select, delete on public.reviews to authenticated;
grant insert (reviewer_id, reviewed_id, rating, comment, context_type, context_id)
  on public.reviews to authenticated;
grant update (rating, comment) on public.reviews to authenticated;

-- A profile is seen by everybody, by whom its owner deals with, or by nobody.
create function private.sees_member(p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.users u
    where u.id = p_member and u.deleted_at is null
      and (u.is_visible_in_community is true or u.id = (select auth.uid())
           or private.deals_with(u.id)));
$$;
revoke all on function private.sees_member(uuid) from public;

create function public.member_reviews(p_member uuid, p_limit integer default 20)
returns table (id uuid, rating integer, comment text, deal text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.rating, r.comment,
    case r.context_type when 'RENTAL' then 'rental' else 'sale' end, r.created_at
  from public.reviews r
  where r.reviewed_id = p_member and r.verified and r.hidden_at is null
    and private.sees_member(p_member)
  order by r.created_at desc, r.id
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;
revoke all on function public.member_reviews(uuid, integer) from public;
grant execute on function public.member_reviews(uuid, integer)
  to anon, authenticated, service_role;

create or replace function public.get_user_rating(user_uuid uuid)
returns table (average_rating numeric, review_count bigint)
language sql stable security definer set search_path = '' as $$
  select round(avg(r.rating)::numeric, 2), count(r.id)
  from public.reviews r
  where r.reviewed_id = user_uuid and r.verified and r.hidden_at is null
    and private.sees_member(user_uuid);
$$;

-- ---------------------------------------------------------------- 2. signals

-- What a member adds to their public profile. No row: nothing is added.
create table public.profile_visibility (
  user_id uuid primary key references public.users (id) on delete cascade,
  show_deals boolean not null default false
);
alter table public.profile_visibility enable row level security;
revoke all on public.profile_visibility from public, anon, authenticated;
grant select, insert, update on public.profile_visibility to authenticated;
grant all on public.profile_visibility to service_role;
create policy profile_visibility_own on public.profile_visibility
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Every signal is read from where it arises; there is nothing a member could
-- set. No row for a profile the caller may not see.
create function public.member_trust(p_member uuid)
returns table (
  member_since date, email_confirmed boolean,
  -- Null: the member does not show them.
  deals integer, deal_partners integer,
  rating numeric, rating_count integer, stars integer[]
)
language sql stable security definer set search_path = '' as $$
  with done as (
    select case when t.buyer_id = p_member then t.seller_id else t.buyer_id end as partner
    from public.listing_transfers t
    where t.status::text = 'completed' and p_member in (t.buyer_id, t.seller_id)
    union all
    select case when r.borrower_id = p_member then r.owner_id else r.borrower_id end
    from public.rentals r
    where r.status = 'completed' and p_member in (r.borrower_id, r.owner_id)
  ), rated as (
    select r.rating from public.reviews r
    where r.reviewed_id = p_member and r.verified and r.hidden_at is null
  ), shown as (
    select p_member = (select auth.uid()) or exists (
      select 1 from public.profile_visibility v
      where v.user_id = p_member and v.show_deals) as deals
  )
  select date_trunc('month', u.created_at)::date,
    exists (select 1 from auth.users a
            where a.id = u.id and a.email_confirmed_at is not null),
    case when s.deals then (select count(*)::int from done) end,
    case when s.deals then (select count(distinct partner)::int from done) end,
    (select round(avg(rating)::numeric, 1) from rated),
    (select count(*)::int from rated),
    array(select (select count(*)::int from rated x where x.rating = n)
          from generate_series(1, 5) n order by n)
  from public.users u cross join shown s
  where u.id = p_member and private.sees_member(p_member);
$$;
revoke all on function public.member_trust(uuid) from public;
grant execute on function public.member_trust(uuid)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------- 3. reports

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.users (id) on delete set null,
  target_type text not null check (target_type in
    ('member', 'listing', 'job', 'ride', 'member_review', 'employer_review')),
  -- No foreign key: the report outlives what it is about.
  target_id uuid not null,
  target_owner uuid references public.users (id) on delete set null,
  reason text not null check (reason in
    ('scam', 'fake', 'abuse', 'illegal', 'spam', 'other')),
  details text check (char_length(details) <= 1000),
  -- Where it can be seen, and how it looked when it was reported.
  link text not null check (link like '/%' and link not like '//%'),
  evidence jsonb not null,
  status text not null default 'open' check (status in
    ('open', 'escalated', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reports_queue on public.reports (status, created_at);
create index reports_target on public.reports (target_type, target_id);
create index reports_owner on public.reports (target_owner);
create index reports_reporter on public.reports (reporter_id);
create unique index reports_once on public.reports (reporter_id, target_type, target_id)
  where status in ('open', 'escalated');

-- Who decided what and when. Nobody can edit it.
create table public.report_events (
  id bigint generated always as identity primary key,
  report_id uuid not null references public.reports (id) on delete cascade,
  actor_id uuid references public.users (id) on delete set null,
  action text not null check (action in
    ('escalated', 'resolved', 'dismissed', 'reopened', 'taken_down')),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index report_events_report on public.report_events (report_id, id);
create index report_events_actor on public.report_events (actor_id);

alter table public.reports enable row level security;
alter table public.report_events enable row level security;
revoke all on public.reports, public.report_events from public, anon, authenticated;
grant select on public.reports, public.report_events to authenticated;
grant all on public.reports, public.report_events to service_role;
create policy reports_admin on public.reports
  for select to authenticated using (public.is_admin((select auth.uid())));
create policy report_events_admin on public.report_events
  for select to authenticated using (public.is_admin((select auth.uid())));

-- What can be reported: whose it is, where it is seen and how it looks now.
create function private.report_target(p_type text, p_id uuid)
returns table (owner_id uuid, link text, evidence jsonb)
language sql stable security definer set search_path = '' as $$
  select u.id, '/users/' || u.id, jsonb_build_object(
      'title', coalesce(u.display_name, u.name), 'text', u.bio,
      'location', u.location, 'picture', u.profile_picture)
  from public.users u where p_type = 'member' and u.id = p_id and u.deleted_at is null
  union all
  select l.owner_id, '/marketplace/listings/' || l.id, jsonb_build_object(
      'title', l.title, 'text', l.description, 'photos', to_jsonb(l.photos),
      'price', (select s.price || ' ' || s.currency from public.listing_sales s
                where s.listing_id = l.id and s.status::text = 'active' limit 1))
  from public.listings l where p_type = 'listing' and l.id = p_id
  union all
  select j.author_id, '/marketplace/jobs/' || j.id, jsonb_build_object(
      'title', j.title, 'text', j.description, 'company', j.company,
      'location', j.location, 'apply', j.apply_url, 'source', j.source)
  from public.jobs j where p_type = 'job' and j.id = p_id
  union all
  select r.driver_id, '/rides/' || r.id, jsonb_build_object(
      'title', r.from_town || ' - ' || r.to_town, 'text', r.note,
      'date', r.departure_date, 'price', r.contribution || ' ' || r.currency)
  from public.rides r where p_type = 'ride' and r.id = p_id
  union all
  select r.reviewer_id, '/users/' || r.reviewed_id, jsonb_build_object(
      'title', r.rating || '/5', 'text', r.comment)
  from public.reviews r where p_type = 'member_review' and r.id = p_id
    and r.verified and r.hidden_at is null
  union all
  select r.author_id, '/employers/' || e.slug, jsonb_build_object(
      'title', e.name, 'text', r.text, 'reply', r.employer_reply)
  from public.employer_reviews r join public.employers e on e.id = r.employer_id
  where p_type = 'employer_review' and r.id = p_id and r.status = 'approved';
$$;
revoke all on function private.report_target(text, uuid) from public;

/** True: written down. False: the caller has reported it already. */
create function public.create_report(
  p_type text, p_id uuid, p_reason text, p_details text default null
) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  found_target record;
  written uuid;
begin
  if me is null or not exists (select 1 from users u where u.id = me and u.deleted_at is null) then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into found_target from private.report_target(p_type, p_id);
  if found_target.link is null then
    raise exception 'Nothing to report' using errcode = 'P0002';
  end if;
  if found_target.owner_id = me then
    raise exception 'This is yours' using errcode = '42501';
  end if;
  insert into reports (reporter_id, target_type, target_id, target_owner, reason,
                       details, link, evidence)
  values (me, p_type, p_id, found_target.owner_id, p_reason,
          nullif(btrim(p_details), ''), found_target.link, found_target.evidence)
  on conflict (reporter_id, target_type, target_id)
    where status in ('open', 'escalated') do nothing
  returning id into written;
  if written is null then
    return false;
  end if;
  perform count_write(me::text, 'reports', 10, 20);
  -- One unread notice, however many reports wait; it says nothing about them.
  perform notify_member(u.id, 'reports', 'report_new', '{}'::jsonb, '/admin/reports')
  from users u where u.role = 'ADMIN' and u.deleted_at is null;
  return true;
end;
$$;
revoke all on function public.create_report(text, uuid, text, text) from public, anon;
grant execute on function public.create_report(text, uuid, text, text) to authenticated;

/** Takes the reported thing out of sight; nothing is deleted. */
create function private.take_down(p_type text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- From here to the end of the transaction this is the site acting, not a
  -- member: the write guards would refuse changes to what belongs to others.
  perform set_config('request.jwt.claims', '', true),
          set_config('request.jwt.claim.role', '', true);
  if p_type = 'member_review' then
    update public.reviews set hidden_at = now() where id = p_id and hidden_at is null;
  elsif p_type = 'listing' then
    if exists (select 1 from public.listing_transfers t
               where t.listing_id = p_id and t.status::text = 'pending') then
      raise exception 'handover_open' using errcode = '23514';
    end if;
    update public.listing_rentals set active = false where listing_id = p_id and active;
    update public.listing_sales set status = 'cancelled'
    where listing_id = p_id and status::text = 'active';
    update public.listings set status = 'owned' where id = p_id and status::text = 'for_sale';
  elsif p_type = 'ride' then
    update public.rides set cancelled_at = now() where id = p_id and cancelled_at is null;
  elsif p_type = 'job' then
    update public.jobs set listed = false, closed_at = now()
    where id = p_id and closed_at is null;
  else
    raise exception 'cannot_take_down' using errcode = '23514';
  end if;
end;
$$;
revoke all on function private.take_down(text, uuid) from public;

/** One decision of a moderator. p_seen: the report as they read it. */
create function public.decide_report(
  p_report uuid, p_seen timestamptz, p_status text,
  p_note text default null, p_take_down boolean default false
) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  item reports;
begin
  if not is_admin(me) then
    raise exception 'Only for moderators' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('open', 'escalated', 'resolved', 'dismissed') then
    raise exception 'Unknown status' using errcode = '23514';
  end if;
  if p_take_down and p_status <> 'resolved' then
    raise exception 'Taking down resolves the report' using errcode = '23514';
  end if;
  update reports set status = p_status, updated_at = clock_timestamp()
  where id = p_report and updated_at = p_seen and status <> p_status
  returning * into item;
  if item.id is null then
    raise exception 'The report has changed' using errcode = 'P0002';
  end if;
  if p_take_down then
    insert into report_events (report_id, actor_id, action, note)
    values (p_report, me, 'taken_down', nullif(btrim(p_note), ''));
  end if;
  insert into report_events (report_id, actor_id, action, note)
  values (p_report, me, case p_status when 'open' then 'reopened' else p_status end,
          case when not p_take_down then nullif(btrim(p_note), '') end);
  if p_take_down then
    perform private.take_down(item.target_type, item.target_id);
  end if;
end;
$$;
revoke all on function public.decide_report(uuid, timestamptz, text, text, boolean)
  from public, anon;
grant execute on function public.decide_report(uuid, timestamptz, text, text, boolean)
  to authenticated;

-- A decided report is kept for a year, then nobody needs what it says.
create function private.forget_old_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.reports
  where status in ('resolved', 'dismissed') and updated_at < now() - interval '1 year';
  return null;
end;
$$;
revoke all on function private.forget_old_reports() from public;
create trigger forget_old_reports after insert on public.reports
  for each statement execute function private.forget_old_reports();

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared',
    'job_expiring', 'job_closed', 'listing_match',
    'ride_request', 'ride_accepted', 'ride_declined', 'ride_cancelled',
    'ride_withdrawn', 'review_pending', 'report_new',
    'rental_request', 'rental_changed', 'rental_approved', 'rental_declined',
    'rental_cancelled', 'rental_expired', 'rental_active', 'rental_returned',
    'rental_completed', 'rental_starts', 'rental_ends', 'rental_overdue'
  ));

-- ---------------------------------------------------------------- account

-- The copy of the own data. Later additions go into private.export_more, so
-- the long function does not have to be repeated every time.
create function private.export_more(me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'profile_visibility', (select to_jsonb(v) from public.profile_visibility v
                           where v.user_id = me),
    -- Without the evidence, which belongs to somebody else.
    'reports', (select jsonb_agg(jsonb_build_object(
        'about', r.target_type, 'link', r.link, 'reason', r.reason,
        'details', r.details, 'created_at', r.created_at))
      from public.reports r where r.reporter_id = me)
  );
$$;
revoke all on function private.export_more(uuid) from public;
alter function public.export_my_data() rename to export_my_data_base;
alter function public.export_my_data_base() set schema private;
revoke all on function private.export_my_data_base() from public, anon, authenticated;
create function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return private.export_my_data_base() || private.export_more((select auth.uid()));
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
