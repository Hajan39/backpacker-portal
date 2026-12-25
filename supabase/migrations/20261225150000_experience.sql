-- What a member did on the road, for whoever thinks of working or travelling
-- with them. Nothing is public until the member switches the section on.

create table public.member_experiences (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references public.users(id) on delete cascade,
  section text not null check (section in ('travel', 'work', 'volunteer', 'skills')),
  title text not null check (title = btrim(title) and char_length(title) between 2 and 100),
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  from_year smallint check (from_year between 1950 and 2100),
  to_year smallint check (to_year between 1950 and 2100),
  details text check (char_length(details) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Set by a moderator.
  hidden_at timestamptz,
  check (to_year >= from_year)
);
create index member_experiences_member on public.member_experiences (member_id, section);

alter table public.member_experiences enable row level security;
revoke all on public.member_experiences from public, anon, authenticated;
grant all on public.member_experiences to service_role;
grant select, delete on public.member_experiences to authenticated;
grant insert (section, title, country_code, from_year, to_year, details),
  update (section, title, country_code, from_year, to_year, details)
  on public.member_experiences to authenticated;
create policy member_experiences_own on public.member_experiences
  for all to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()));

create function private.check_experience() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and auth.uid() is not null then
    perform public.count_write(new.member_id::text, 'experience', 40, 100);
    if (select count(*) from public.member_experiences e
        where e.member_id = new.member_id) >= 60 then
      raise exception 'too_many' using errcode = '54000';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.check_experience() from public, anon, authenticated;
create trigger check_experience before insert or update on public.member_experiences
  for each row execute function private.check_experience();

alter table public.profile_visibility
  add column show_travel boolean not null default false,
  add column show_work boolean not null default false,
  add column show_volunteer boolean not null default false,
  add column show_skills boolean not null default false,
  -- Stories that are public already, listed on the profile.
  add column show_logs boolean not null default false,
  -- Businesses the site has checked the member acts for.
  add column show_checked boolean not null default false,
  -- May search engines keep the profile.
  add column in_search boolean not null default false;

-- What others see, the same for the member: a preview that cannot differ.
create function public.member_portfolio(p_member uuid)
returns table (entries jsonb, logs jsonb, checked jsonb, in_search boolean)
language sql stable security definer set search_path = '' as $$
  select
    (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'section', e.section,
        'title', e.title, 'country_code', e.country_code, 'from_year', e.from_year,
        'to_year', e.to_year, 'details', e.details)
        order by coalesce(e.to_year, e.from_year) desc nulls last, e.created_at desc), '[]'::jsonb)
     from public.member_experiences e
     where e.member_id = p_member and e.hidden_at is null and case e.section
       when 'travel' then v.show_travel when 'work' then v.show_work
       when 'volunteer' then v.show_volunteer when 'skills' then v.show_skills end),
    (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title)
        order by l.created_at desc), '[]'::jsonb)
     from (select * from public.travel_logs t
           where t.user_id = p_member and t.visibility = 'PUBLIC'
           order by t.created_at desc limit 20) l
     where v.show_logs),
    (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'town', c.town,
        'country_code', c.country_code, 'position', c.position) order by c.name), '[]'::jsonb)
     from public.employer_verifications c
     where c.member_id = p_member and c.status = 'approved' and v.show_checked),
    v.in_search and u.is_visible_in_community is true
  from public.profile_visibility v join public.users u on u.id = v.user_id
  where v.user_id = p_member and private.sees_member(p_member);
$$;
revoke all on function public.member_portfolio(uuid) from public;
grant execute on function public.member_portfolio(uuid) to anon, authenticated, service_role;

-- Profiles whose members let search engines keep them. Only what they show.
create function private.open_portfolios()
returns table (id uuid, title text, bio text, entries jsonb, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select u.id,
    case when n.name like '%@%' then split_part(n.name, '@', 1) else n.name end,
    u.bio, p.entries,
    (select max(e.updated_at) from public.member_experiences e where e.member_id = u.id)
  from public.profile_visibility v
  join public.users u on u.id = v.user_id
  cross join lateral (select coalesce(u.display_name, u.name) as name) n
  cross join lateral public.member_portfolio(u.id) p
  where v.in_search and u.is_visible_in_community is true and u.deleted_at is null
    and jsonb_array_length(p.entries) > 0;
$$;
revoke all on function private.open_portfolios() from public;
grant execute on function private.open_portfolios() to anon, authenticated, service_role;
create view public.public_portfolios with (security_invoker = on) as
select * from private.open_portfolios();
revoke all on public.public_portfolios from public, anon, authenticated;
grant select on public.public_portfolios to anon, authenticated, service_role;

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('member', 'listing', 'job', 'ride', 'member_review', 'employer_review',
    'question', 'answer', 'question_comment', 'experience'));

CREATE OR REPLACE FUNCTION private.report_target(p_type text, p_id uuid)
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
  where p_type = 'experience' and e.id = p_id and e.hidden_at is null;
$function$;

CREATE OR REPLACE FUNCTION private.take_down(p_type text, p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  -- From here to the end of the transaction this is the site acting, not a
  -- member: the write guards would refuse changes to what belongs to others.
  perform set_config('request.jwt.claims', '', true),
          set_config('request.jwt.claim.role', '', true);
  if p_type = 'member_review' then
    update public.reviews set hidden_at = now() where id = p_id and hidden_at is null;
  elsif p_type = 'question' then
    update public.questions set hidden_at = now() where id = p_id and hidden_at is null;
  elsif p_type = 'answer' then
    update public.question_answers set hidden_at = now() where id = p_id and hidden_at is null;
  elsif p_type = 'question_comment' then
    update public.question_comments set hidden_at = now() where id = p_id and hidden_at is null;
  elsif p_type = 'experience' then
    update public.member_experiences set hidden_at = now() where id = p_id and hidden_at is null;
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
$function$;

CREATE OR REPLACE FUNCTION private.export_more(me uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    'experience', (select jsonb_agg(to_jsonb(x)) from public.member_experiences x where x.member_id = me),
    'questions', (select jsonb_agg(to_jsonb(x) - 'search') from public.questions x where x.author_id = me),
    'answers', (select jsonb_agg(to_jsonb(x)) from public.question_answers x where x.author_id = me),
    'question_comments', (select jsonb_agg(to_jsonb(x)) from public.question_comments x where x.author_id = me),
    'answer_votes', (select jsonb_agg(x.answer_id) from public.answer_votes x where x.member_id = me)
  );
$function$;

-- The badge on a profile: meant for everybody (20261224000035), yet guests are
-- refused by the live database. The function checks who may see the profile.
grant execute on function public.get_referral_count(uuid) to anon, authenticated, service_role;
