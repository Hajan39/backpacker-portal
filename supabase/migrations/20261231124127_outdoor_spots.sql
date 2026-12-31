-- Places outside where somebody can sleep in a tent or a car, find a roof or water,
-- put on the map by members. The point is exact on purpose: it is a place, not
-- somebody's home, and the form says so. No row that exists is changed or deleted.
--
-- Back: take private.site_content, private.content_types and private.export_more
-- from 20261230140000 and private.report_target from 20261230160000, delete the
-- reports and hidden items of the type 'spot', restore the check of reports, then
-- drop what is made here.

create table public.outdoor_spots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  kind text not null check (kind in ('tent', 'vehicle', 'shelter', 'water')),
  name text not null check (char_length(name) between 3 and 80),
  note text not null check (char_length(note) between 10 and 1000),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  access text not null check (access in ('allowed', 'asked', 'unknown')),
  free boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index outdoor_spots_place on public.outdoor_spots (lat, lng);
create index outdoor_spots_owner on public.outdoor_spots (owner_id, created_at);
comment on column public.outdoor_spots.access is
  'allowed: official, or a sign says so. asked: the owner agreed. unknown: nobody knows';
comment on column public.outdoor_spots.free is 'Null when nobody knows';

-- Who may see one. A definer function, because the policy asks about both members.
create function private.spot_open(p_owner uuid) returns boolean
language sql stable security definer set search_path to ''
as $$
  select exists (select 1 from public.users u where u.id = p_owner and u.deleted_at is null)
    and (auth.uid() is null or not public.members_blocked(p_owner, auth.uid()));
$$;
revoke all on function private.spot_open(uuid) from public;
grant execute on function private.spot_open(uuid) to anon, authenticated;

alter table public.outdoor_spots enable row level security;
revoke all on public.outdoor_spots from public, anon, authenticated;
-- Guests see the place, not who put it there.
grant select (id, kind, name, note, lat, lng, access, free, created_at, updated_at)
  on public.outdoor_spots to anon;
grant select, delete on public.outdoor_spots to authenticated;
grant insert (owner_id, kind, name, note, lat, lng, access, free)
  on public.outdoor_spots to authenticated;
grant update (kind, name, note, lat, lng, access, free)
  on public.outdoor_spots to authenticated;
grant all on public.outdoor_spots to service_role;

create policy outdoor_spots_guests on public.outdoor_spots for select to anon
  using (private.spot_open(owner_id)
    and id <> all ((select private.hidden_ids('spot'))::uuid[]));
create policy outdoor_spots_members on public.outdoor_spots for select to authenticated
  using (owner_id = (select auth.uid())
    or (private.spot_open(owner_id)
      and id <> all ((select private.hidden_ids('spot'))::uuid[])));
create policy outdoor_spots_add on public.outdoor_spots for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy outdoor_spots_change on public.outdoor_spots for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy outdoor_spots_remove on public.outdoor_spots for delete to authenticated
  using (owner_id = (select auth.uid()));

create function private.guard_outdoor_spots() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  new.updated_at := now();
  if not public.is_end_user_request() then
    return new;
  end if;
  new.name := btrim(new.name);
  new.note := btrim(new.note);
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended('spot:' || new.owner_id, 0));
    if (select count(*) from public.outdoor_spots o where o.owner_id = new.owner_id) >= 100 then
      raise exception 'spot_limit' using errcode = '23514';
    end if;
    if (select count(*) from public.outdoor_spots o where o.owner_id = new.owner_id
          and o.created_at > now() - interval '1 day') >= 10 then
      raise exception 'spot_daily' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_outdoor_spots() from public, anon, authenticated;
create trigger guard_outdoor_spots before insert or update on public.outdoor_spots
  for each row execute function private.guard_outdoor_spots();
create trigger server_sets_created_at before insert or update on public.outdoor_spots
  for each row execute function public.server_sets_created_at();
create trigger keep_id before update on public.outdoor_spots
  for each row execute function private.keep_id();
create trigger limit_row_size before insert or update on public.outdoor_spots
  for each row execute function private.limit_row_size('8000');
create trigger refuse_blocked_account before insert or update or delete on public.outdoor_spots
  for each statement execute function private.refuse_blocked_account();
-- Also counts what was deleted meanwhile.
create trigger limit_writes after insert on public.outdoor_spots
  for each row execute function public.limit_writes('20', '40');

-- The name and picture of whoever added it, for members who may see the place.
create function public.spot_author(p_spot uuid)
returns table (member_id uuid, name text, picture text)
language sql stable security definer set search_path to ''
as $$
  select u.id, coalesce(nullif(u.display_name, ''), u.name)::text, u.profile_picture::text
  from public.outdoor_spots o join public.users u on u.id = o.owner_id
  where o.id = p_spot and auth.uid() is not null
    and (o.owner_id = auth.uid()
      or (private.spot_open(o.owner_id)
        and o.id <> all (private.hidden_ids('spot'))));
$$;
revoke all on function public.spot_author(uuid) from public, anon;
grant execute on function public.spot_author(uuid) to authenticated, service_role;

-- Reports, the administration and the export know about them ----------------------

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('member', 'listing', 'job', 'ride', 'member_review', 'employer_review',
    'question', 'answer', 'question_comment', 'experience', 'story', 'stay', 'spot'));

create or replace function private.content_types() returns text[]
language sql immutable set search_path to ''
as $$
  select array['listing', 'job', 'imported_job', 'ride', 'story', 'plan', 'question', 'answer',
    'question_comment', 'member_review', 'employer_review', 'experience',
    'feedback', 'feedback_comment', 'stay', 'spot'];
$$;

-- The next three are as before, with these places at the end.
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
      'title', s.title, 'location', s.town, 'photos', to_jsonb(s.photos),
      'text', concat_ws(E'\n\n', s.description, s.tasks))
  from public.stay_offers s where p_type = 'stay' and s.id = p_id
  union all
  select o.owner_id, '/stays/outdoors?spot=' || o.id, jsonb_build_object(
      'title', o.name, 'location', o.lat || ', ' || o.lng, 'text', o.note)
  from public.outdoor_spots o where p_type = 'spot' and o.id = p_id;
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
  where p_type = 'stay'
  union all
  select o.id, o.owner_id, o.name, o.note, o.created_at,
    case when h.item_id is not null then 'hidden' else 'live' end,
    '/stays/outdoors?spot=' || o.id
  from public.outdoor_spots o
  left join public.hidden_items h on h.item_type = 'spot' and h.item_id = o.id
  where p_type = 'spot';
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
      where s.owner_id = me),
    'outdoor_spots', (select jsonb_agg(to_jsonb(o)) from public.outdoor_spots o
      where o.owner_id = me)
  );
$function$;
