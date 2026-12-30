-- Offers of a place to sleep between members: for free, or for a few hours of help
-- a week. Paid places are not here on purpose. Nothing is booked or paid on the
-- site, people agree in messages. No row that exists is changed or deleted.
--
-- Back: take private.report_target, private.site_content, private.content_types and
-- private.export_more from the files before, delete the reports and hidden items of
-- the type 'stay', restore the check of reports, then drop what is made here.

create table public.stay_offers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  kind text not null check (kind in ('free', 'work')),
  title text not null check (char_length(title) between 5 and 100),
  description text not null check (char_length(description) between 20 and 3000),
  -- Never an address. The form says so.
  town text not null check (char_length(town) between 2 and 80),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  place text not null check (place in ('room', 'shared_room', 'couch', 'tent', 'van', 'house')),
  guests smallint not null check (guests between 1 and 8),
  perks text[] not null default '{}' check (
    perks <@ array['meals', 'kitchen', 'shower', 'wifi', 'laundry', 'transport']
    and cardinality(perks) <= 6),
  available_from date,
  available_to date,
  min_nights smallint check (min_nights between 1 and 365),
  max_nights smallint check (max_nights between 1 and 365),
  tasks text check (char_length(tasks) between 10 and 1000),
  hours_per_week smallint check (hours_per_week between 1 and 30),
  days_per_week smallint check (days_per_week between 1 and 6),
  -- Money on top of the place.
  pay_per_week numeric(10, 2) check (pay_per_week > 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  -- Set by the database, so that what nobody looks after goes away.
  listed_until date not null default current_date + 90,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  town_key text generated always as (public.town_key(town)) stored,
  constraint stay_offers_dates check (available_from <= available_to),
  constraint stay_offers_nights check (min_nights <= max_nights),
  constraint stay_offers_pay check ((pay_per_week is null) = (currency is null)),
  constraint stay_offers_work check (case kind
    when 'work' then tasks is not null and hours_per_week is not null and days_per_week is not null
    else num_nonnulls(tasks, hours_per_week, days_per_week, pay_per_week) = 0 end)
);
create index stay_offers_open on public.stay_offers (created_at desc) where ended_at is null;
create index stay_offers_owner on public.stay_offers (owner_id, created_at);
comment on column public.stay_offers.hours_per_week is
  'At most 30. Whoever needs more offers a job, not a place to stay';

-- Who may see one. A definer function, because the policy asks about both members.
create function private.stay_open(p_owner uuid, p_ended timestamptz, p_until date)
returns boolean
language sql stable security definer set search_path to ''
as $$
  select p_ended is null and p_until >= public.earliest_today()
    and exists (select 1 from public.users u where u.id = p_owner and u.deleted_at is null)
    and (auth.uid() is null or not public.members_blocked(p_owner, auth.uid()));
$$;
revoke all on function private.stay_open(uuid, timestamptz, date) from public;
grant execute on function private.stay_open(uuid, timestamptz, date) to anon, authenticated;

alter table public.stay_offers enable row level security;
revoke all on public.stay_offers from public, anon, authenticated;
-- Guests read the offer, not whose it is.
grant select (id, kind, title, description, town, country_code, place, guests, perks,
  available_from, available_to, min_nights, max_nights, tasks, hours_per_week,
  days_per_week, pay_per_week, currency, listed_until, ended_at, created_at, updated_at,
  town_key) on public.stay_offers to anon;
grant select, delete on public.stay_offers to authenticated;
grant insert (owner_id, kind, title, description, town, country_code, place, guests, perks,
  available_from, available_to, min_nights, max_nights, tasks, hours_per_week,
  days_per_week, pay_per_week, currency) on public.stay_offers to authenticated;
grant update (kind, title, description, town, country_code, place, guests, perks,
  available_from, available_to, min_nights, max_nights, tasks, hours_per_week,
  days_per_week, pay_per_week, currency, ended_at) on public.stay_offers to authenticated;
grant all on public.stay_offers to service_role;

create policy stay_offers_guests on public.stay_offers for select to anon
  using (private.stay_open(owner_id, ended_at, listed_until)
    and id <> all ((select private.hidden_ids('stay'))::uuid[]));
create policy stay_offers_members on public.stay_offers for select to authenticated
  using (owner_id = (select auth.uid())
    or (private.stay_open(owner_id, ended_at, listed_until)
      and id <> all ((select private.hidden_ids('stay'))::uuid[])));
create policy stay_offers_add on public.stay_offers for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy stay_offers_change on public.stay_offers for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy stay_offers_remove on public.stay_offers for delete to authenticated
  using (owner_id = (select auth.uid()));

create function private.guard_stay_offers() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  new.updated_at := now();
  if not public.is_end_user_request() then
    return new;
  end if;
  new.title := btrim(new.title);
  new.town := btrim(new.town);
  new.description := btrim(new.description);
  new.tasks := nullif(btrim(new.tasks), '');
  if new.ended_at is not null then
    new.ended_at := case when tg_op = 'UPDATE' then coalesce(old.ended_at, now()) else now() end;
    return new;
  end if;
  if new.available_to < public.earliest_today()
     or new.available_from > public.earliest_today() + 366 then
    raise exception 'stay_date' using errcode = '23514';
  end if;
  -- Saving it again keeps it on the site for the next 90 days.
  new.listed_until := least(new.available_to, public.earliest_today() + 90);
  perform pg_advisory_xact_lock(hashtextextended('stay:' || new.owner_id, 0));
  if (select count(*) from public.stay_offers s
      where s.owner_id = new.owner_id and s.id <> new.id and s.ended_at is null
        and s.listed_until >= public.earliest_today()) >= 5 then
    raise exception 'stay_limit' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_stay_offers() from public, anon, authenticated;
create trigger guard_stay_offers before insert or update on public.stay_offers
  for each row execute function private.guard_stay_offers();
create trigger server_sets_created_at before insert or update on public.stay_offers
  for each row execute function public.server_sets_created_at();
create trigger keep_id before update on public.stay_offers
  for each row execute function private.keep_id();
create trigger limit_row_size before insert or update on public.stay_offers
  for each row execute function private.limit_row_size('20000');
create trigger refuse_blocked_account before insert or update or delete on public.stay_offers
  for each statement execute function private.refuse_blocked_account();

-- The name and picture of whoever offers it, for members who may see the offer.
create function public.stay_host(p_stay uuid)
returns table (member_id uuid, name text, picture text)
language sql stable security definer set search_path to ''
as $$
  select u.id, coalesce(nullif(u.display_name, ''), u.name)::text, u.profile_picture::text
  from public.stay_offers s join public.users u on u.id = s.owner_id
  where s.id = p_stay and auth.uid() is not null
    and (s.owner_id = auth.uid()
      or (private.stay_open(s.owner_id, s.ended_at, s.listed_until)
        and s.id <> all (private.hidden_ids('stay'))));
$$;
revoke all on function public.stay_host(uuid) from public, anon;
grant execute on function public.stay_host(uuid) to authenticated, service_role;

-- Reports, the administration and the export know about them ----------------------

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('member', 'listing', 'job', 'ride', 'member_review', 'employer_review',
    'question', 'answer', 'question_comment', 'experience', 'story', 'stay'));

create or replace function private.content_types() returns text[]
language sql immutable set search_path to ''
as $$
  select array['listing', 'job', 'imported_job', 'ride', 'story', 'plan', 'question', 'answer',
    'question_comment', 'member_review', 'employer_review', 'experience',
    'feedback', 'feedback_comment', 'stay'];
$$;

-- The next three are as before, with stays at the end.
create or replace function private.report_target(p_type text, p_id uuid)
 RETURNS TABLE(owner_id uuid, link text, evidence jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  where p_type = 'employer_review' and r.id = p_id and r.status = 'approved'
  union all
  select p.author_id, '/questions/' || p.id, jsonb_build_object(
      'title', p.title, 'text', p.body, 'location', p.place)
  from public.questions p where p_type = 'question' and p.id = p_id and p.hidden_at is null
  union all
  select a.author_id, '/questions/' || a.question_id, jsonb_build_object('text', a.body)
  from public.question_answers a
  where p_type = 'answer' and a.id = p_id and a.hidden_at is null
  union all
  select c.author_id, '/questions/' || c.question_id, jsonb_build_object('text', c.body)
  from public.question_comments c
  where p_type = 'question_comment' and c.id = p_id and c.hidden_at is null
  union all
  select e.member_id, '/users/' || e.member_id, jsonb_build_object(
      'title', e.title, 'text', e.details)
  from public.member_experiences e
  where p_type = 'experience' and e.id = p_id and e.hidden_at is null
  union all
  select l.user_id, '/travel-logs/' || l.id, jsonb_build_object(
      'title', l.title, 'location', l.location, 'photos', to_jsonb(l.photos),
      'text', concat_ws(E'\n\n', l.content,
        (select string_agg((v.value ->> 'title') || E'\n' || (v.value ->> 'content'), E'\n\n')
         from jsonb_each(l.translations) v)))
  from public.travel_logs l where p_type = 'story' and l.id = p_id and l.visibility = 'PUBLIC'
  union all
  select s.owner_id, '/stays/' || s.id, jsonb_build_object(
      'title', s.title, 'location', s.town, 'text', concat_ws(E'\n\n', s.description, s.tasks))
  from public.stay_offers s where p_type = 'stay' and s.id = p_id;
$function$;

create or replace function private.site_content(p_type text)
returns table (id uuid, owner_id uuid, title text, body text,
               created_at timestamptz, state text, link text)
language sql stable security definer set search_path to ''
as $$
  select l.id, l.owner_id, l.title::text, l.description, l.created_at,
    case when h.item_id is not null then 'hidden' else 'live' end,
    '/marketplace/listings/' || l.id
  from public.listings l
  left join public.hidden_items h on h.item_type = 'listing' and h.item_id = l.id
  where p_type = 'listing' and (h.item_id is not null
    or l.status::text in ('for_sale', 'pending_transfer')
    or exists (select 1 from public.listing_rentals r where r.listing_id = l.id and r.active))
  union all
  -- Jobs from other sites belong to no member.
  select j.id, case when j.source is null then j.author_id end, j.title || ', ' || j.company, j.description, j.created_at,
    case when h.item_id is not null then 'hidden'
         when j.closed_at is not null or j.valid_until < current_date then 'ended'
         else 'live' end,
    '/marketplace/jobs/' || j.id
  from public.jobs j
  left join public.hidden_items h on h.item_type = p_type and h.item_id = j.id
  where p_type = case when j.source is null then 'job' else 'imported_job' end
  union all
  select r.id, r.driver_id, r.from_town || ' - ' || r.to_town || ', ' || r.departure_date,
    r.note, r.created_at,
    case when h.item_id is not null then 'hidden'
         when r.cancelled_at is not null or r.departure_date < current_date then 'ended'
         else 'live' end,
    '/rides/' || r.id
  from public.rides r
  left join public.hidden_items h on h.item_type = 'ride' and h.item_id = r.id
  where p_type = 'ride'
  union all
  select g.id, g.user_id, case when h.touched then h.title else g.title end,
    case when not coalesce(h.touched, false) then g.content end, g.created_at,
    case when h.item_id is not null then 'hidden' else 'live' end, '/travel-logs/' || g.id
  from public.travel_logs g
  left join public.hidden_items h on h.item_type = 'story' and h.item_id = g.id
  where p_type = 'story' and (g.visibility = 'PUBLIC' or h.item_id is not null)
  union all
  select p.id, p.owner_id, case when h.touched then h.title else p.title end,
    case when not coalesce(h.touched, false) then p.notes end, p.created_at,
    case when h.item_id is not null then 'hidden' else 'live' end, '/travel/' || p.id
  from public.travel_plans p
  left join public.hidden_items h on h.item_type = 'plan' and h.item_id = p.id
  where p_type = 'plan' and (p.visibility = 'PUBLIC' or h.item_id is not null)
  union all
  select q.id, q.author_id, q.title, q.body, q.created_at,
    case when q.hidden_at is not null then 'hidden' else 'live' end, '/questions/' || q.id
  from public.questions q where p_type = 'question'
  union all
  select a.id, a.author_id, left(a.body, 80), a.body, a.created_at,
    case when a.hidden_at is not null then 'hidden'
         when a.waiting_since is not null then 'waiting' else 'live' end,
    '/questions/' || a.question_id
  from public.question_answers a where p_type = 'answer'
  union all
  select c.id, c.author_id, left(c.body, 80), c.body, c.created_at,
    case when c.hidden_at is not null then 'hidden' else 'live' end,
    '/questions/' || c.question_id
  from public.question_comments c where p_type = 'question_comment'
  union all
  select r.id, r.reviewer_id, r.rating || '/5', r.comment, r.created_at,
    case when r.hidden_at is not null then 'hidden' else 'live' end,
    '/users/' || r.reviewed_id
  from public.reviews r where p_type = 'member_review' and r.verified
  union all
  select r.id, r.author_id, e.name || ', ' || e.town, r.text, r.created_at,
    case r.status when 'approved' then 'live' when 'pending' then 'waiting' else 'hidden' end,
    '/employers/' || e.slug
  from public.employer_reviews r join public.employers e on e.id = r.employer_id
  where p_type = 'employer_review'
  union all
  -- Sections of a profile are private until their member opens them.
  select x.id, x.member_id, x.title, x.details, x.created_at,
    case when x.hidden_at is not null then 'hidden' else 'live' end, '/users/' || x.member_id
  from public.member_experiences x
  left join public.profile_visibility v on v.user_id = x.member_id
  where p_type = 'experience' and (x.hidden_at is not null or case x.section
    when 'travel' then v.show_travel when 'work' then v.show_work
    when 'volunteer' then v.show_volunteer else v.show_skills end)
  union all
  select f.id, f.user_id, f.title, f.description, f.created_at,
    case when h.item_id is not null then 'hidden' else 'live' end, '/feedback'
  from public.feedback f
  left join public.hidden_items h on h.item_type = 'feedback' and h.item_id = f.id
  where p_type = 'feedback'
  union all
  select c.id, c.user_id, left(c.text, 80), c.text, c.created_at,
    case when h.item_id is not null then 'hidden' else 'live' end, '/feedback'
  from public.feedback_comments c
  left join public.hidden_items h on h.item_type = 'feedback_comment' and h.item_id = c.id
  where p_type = 'feedback_comment'
  union all
  select s.id, s.owner_id, s.title || ', ' || s.town,
    concat_ws(E'\n\n', s.description, s.tasks), s.created_at,
    case when h.item_id is not null then 'hidden'
         when s.ended_at is not null or s.listed_until < current_date then 'ended'
         else 'live' end,
    '/stays/' || s.id
  from public.stay_offers s
  left join public.hidden_items h on h.item_type = 'stay' and h.item_id = s.id
  where p_type = 'stay';
$$;

create or replace function private.export_more(me uuid)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object(
    'profile_visibility', (select to_jsonb(v) from public.profile_visibility v
                           where v.user_id = me),
    -- Without the evidence, which belongs to somebody else.
    'reports', (select jsonb_agg(jsonb_build_object(
        'about', r.target_type, 'link', r.link, 'reason', r.reason,
        'details', r.details, 'created_at', r.created_at))
      from public.reports r where r.reporter_id = me),
    'employer_checks', (select jsonb_agg(to_jsonb(v) - 'name_key' - 'town_key')
      from public.employer_verifications v where v.member_id = me),
    'travel_plan_stops', (select jsonb_agg(to_jsonb(s)) from public.travel_plan_stops s
      join public.travel_plans p on p.id = s.plan_id where p.owner_id = me),
    'travel_plan_budgets', (select jsonb_agg(to_jsonb(b)) from public.travel_plan_budgets b
      join public.travel_plans p on p.id = b.plan_id where p.owner_id = me),
    'travel_plan_rides', (select jsonb_agg(to_jsonb(r)) from public.travel_plan_rides r
      join public.travel_plans p on p.id = r.plan_id where p.owner_id = me),
    'travel_plans_joined', (select jsonb_agg(jsonb_build_object(
        'plan_id', m.plan_id, 'role', m.role, 'joined_at', m.joined_at))
      from public.travel_plan_members m where m.user_id = me),
    'travel_plan_changes', (select jsonb_agg(jsonb_build_object(
        'plan_id', c.plan_id, 'action', c.action, 'subject', c.subject,
        'created_at', c.created_at))
      from public.travel_plan_changes c where c.actor_id = me),
    'travel_plan_links', (select jsonb_agg(to_jsonb(l) - 'token_hash')
      from public.travel_plan_links l
      join public.travel_plans p on p.id = l.plan_id where p.owner_id = me),
    'trip_contacts', (select jsonb_agg(to_jsonb(c)) from public.trip_contacts c
      join public.travel_plans p on p.id = c.plan_id where p.owner_id = me),
    'boosts', (select jsonb_agg(to_jsonb(o) - 'session_id' - 'payment_intent')
      from public.boost_orders o where o.owner_id = me),
    'invites', (select jsonb_agg(jsonb_build_object(
        'by', case when r.referrer_id = me then 'me' else 'another member' end,
        'created_at', r.created_at, 'counted_at', r.qualified_at))
      from public.referrals r where me in (r.referrer_id, r.referred_user_id)),
    'promotion_credits', (select jsonb_agg(to_jsonb(c) - 'referral_id')
      from public.promotion_credits c where c.member_id = me),
    'experience', (select jsonb_agg(to_jsonb(x)) from public.member_experiences x where x.member_id = me),
    'questions', (select jsonb_agg(to_jsonb(x) - 'search') from public.questions x where x.author_id = me),
    'answers', (select jsonb_agg(to_jsonb(x)) from public.question_answers x where x.author_id = me),
    'question_comments', (select jsonb_agg(to_jsonb(x)) from public.question_comments x where x.author_id = me),
    'answer_votes', (select jsonb_agg(x.answer_id) from public.answer_votes x where x.member_id = me),
    'story_writing', (select jsonb_agg(to_jsonb(w)) from private.story_writing w
      join public.travel_logs l on l.id = w.log_id where l.user_id = me),
    'stay_offers', (select jsonb_agg(to_jsonb(s) - 'town_key') from public.stay_offers s
      where s.owner_id = me)
  );
$function$;
