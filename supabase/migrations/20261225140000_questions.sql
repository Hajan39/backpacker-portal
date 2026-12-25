-- Questions about a place and answers by people who were there.
--
-- Everybody reads what no moderator took down, but not the column with the
-- author: three views add the name when the profile may be seen. Writing goes
-- through functions only.

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  -- Empty when the author deleted their account and others had answered.
  author_id uuid references public.users(id) on delete set null,
  title text not null check (title = btrim(title) and char_length(title) between 10 and 150),
  body text check (char_length(body) between 1 and 5000),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  place text check (char_length(place) between 1 and 80),
  context text check (char_length(context) between 1 and 200),
  tags text[] not null default '{}'
    check (cardinality(tags) <= 5 and array_position(tags, null) is null),
  language text not null check (language ~ '^[a-z]{2}$'),
  accepted_answer_id uuid,
  answer_count integer not null default 0,
  search text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz,
  hidden_at timestamptz
);
create index questions_newest on public.questions (created_at desc, id) where hidden_at is null;
create index questions_country on public.questions (country_code, created_at desc) where hidden_at is null;
create index questions_author on public.questions (author_id);

create table public.question_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  body text not null check (body = btrim(body) and char_length(body) between 20 and 5000),
  -- A public story of the author that says more.
  log_id uuid references public.travel_logs(id) on delete set null,
  helpful integer not null default 0,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  hidden_at timestamptz,
  unique (question_id, author_id)
);
create index question_answers_author on public.question_answers (author_id);
create index question_answers_log on public.question_answers (log_id);
alter table public.questions add constraint questions_accepted_fkey
  foreign key (accepted_answer_id) references public.question_answers(id) on delete set null;
create index questions_accepted on public.questions (accepted_answer_id);

create table public.question_comments (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  answer_id uuid references public.question_answers(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  body text not null check (body = btrim(body) and char_length(body) between 2 and 1000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  hidden_at timestamptz
);
create index question_comments_question on public.question_comments (question_id, created_at);
create index question_comments_answer on public.question_comments (answer_id);
create index question_comments_author on public.question_comments (author_id, created_at);

create table public.answer_votes (
  answer_id uuid not null references public.question_answers(id) on delete cascade,
  member_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, member_id)
);
create index answer_votes_member on public.answer_votes (member_id);

-- What it said before. For the author and moderators: what somebody took out
-- of a public text should not stay public in its history.
create table public.question_revisions (
  id bigint generated always as identity primary key,
  question_id uuid not null references public.questions(id) on delete cascade,
  post_id uuid not null,
  author_id uuid references public.users(id) on delete cascade,
  title text,
  body text,
  created_at timestamptz not null default now()
);
create index question_revisions_post on public.question_revisions (post_id, id desc);
create index question_revisions_question on public.question_revisions (question_id);
create index question_revisions_author on public.question_revisions (author_id);

alter table public.questions enable row level security;
alter table public.question_answers enable row level security;
alter table public.question_comments enable row level security;
alter table public.answer_votes enable row level security;
alter table public.question_revisions enable row level security;
revoke all on public.questions, public.question_answers, public.question_comments,
  public.answer_votes, public.question_revisions from public, anon, authenticated;
grant all on public.questions, public.question_answers, public.question_comments,
  public.answer_votes, public.question_revisions to service_role;
grant select on public.question_revisions to authenticated;
create policy question_revisions_select on public.question_revisions
  for select to authenticated
  using (author_id = (select auth.uid()) or public.is_admin((select auth.uid())));

grant select (id, title, body, country_code, place, context, tags, language, accepted_answer_id,
  answer_count, search, created_at, updated_at, edited_at) on public.questions to anon, authenticated;
grant select (id, question_id, body, helpful, created_at, edited_at)
  on public.question_answers to anon, authenticated;
grant select (id, question_id, answer_id, body, created_at, edited_at)
  on public.question_comments to anon, authenticated;
create policy questions_read on public.questions
  for select to anon, authenticated using (hidden_at is null);
create policy question_answers_read on public.question_answers
  for select to anon, authenticated using (
    hidden_at is null and exists (select 1 from public.questions q where q.id = question_id));
create policy question_comments_read on public.question_comments
  for select to anon, authenticated using (
    hidden_at is null and exists (select 1 from public.questions q where q.id = question_id)
    and (answer_id is null
         or exists (select 1 from public.question_answers a where a.id = answer_id)));

-- Who wrote it, for whoever may see their profile, and what is the caller's.
create function private.post_details(p_kind text, p_id uuid)
returns table (author_id uuid, author_name text, mine boolean, voted boolean,
  log_id uuid, log_title text)
language sql stable security definer set search_path = '' as $$
  with post as (
    select q.author_id, null::uuid as log from public.questions q
    where p_kind = 'question' and q.id = p_id
    union all
    select a.author_id, a.log_id from public.question_answers a
    where p_kind = 'answer' and a.id = p_id
    union all
    select c.author_id, null from public.question_comments c
    where p_kind = 'question_comment' and c.id = p_id
  )
  -- A name may be the address somebody signed up with.
  select u.id, case when u.name like '%@%' then split_part(u.name, '@', 1) else u.name end,
    coalesce(p.author_id = (select auth.uid()), false),
    exists (select 1 from public.answer_votes v
            where v.answer_id = p_id and v.member_id = (select auth.uid())),
    l.id, l.title
  from post p
  left join lateral (
    select x.id, coalesce(x.display_name, x.name) as name from public.users x
    where x.id = p.author_id and private.sees_member(x.id)) u on true
  left join public.travel_logs l
    on l.id = p.log and l.visibility = 'PUBLIC' and l.user_id = p.author_id;
$$;

create view public.public_questions with (security_invoker = on) as
select q.id, q.title, q.body, q.country_code, q.place, q.context, q.tags, q.language,
  q.accepted_answer_id, q.answer_count, q.search, q.created_at, q.updated_at, q.edited_at,
  d.author_id, d.author_name, d.mine,
  -- For search engines, which read the page without running it.
  (select coalesce(jsonb_agg(jsonb_build_object('body', x.body, 'helpful', x.helpful,
      'accepted', x.id = q.accepted_answer_id, 'created_at', x.created_at)), '[]'::jsonb)
   from (select a.id, a.body, a.helpful, a.created_at from public.question_answers a
         where a.question_id = q.id
         order by a.id = q.accepted_answer_id desc nulls last, a.helpful desc, a.created_at
         limit 10) x) as top_answers
from public.questions q left join lateral private.post_details('question', q.id) d on true;

create view public.public_answers with (security_invoker = on) as
select a.id, a.question_id, a.body, a.helpful, a.created_at, a.edited_at,
  d.author_id, d.author_name, d.mine, d.voted, d.log_id, d.log_title
from public.question_answers a left join lateral private.post_details('answer', a.id) d on true;

create view public.public_question_comments with (security_invoker = on) as
select c.id, c.question_id, c.answer_id, c.body, c.created_at, c.edited_at,
  d.author_id, d.author_name, d.mine
from public.question_comments c
left join lateral private.post_details('question_comment', c.id) d on true;

revoke all on public.public_questions, public.public_answers, public.public_question_comments
  from public, anon, authenticated;
grant select on public.public_questions, public.public_answers, public.public_question_comments
  to anon, authenticated, service_role;

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in ('offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter', 'counter_accepted', 'offer_accepted', 'offer_rejected', 'transfer_confirmed', 'transfer_completed', 'transfer_cancelled', 'message_new', 'application_new', 'application_status', 'plan_shared', 'job_expiring', 'job_closed', 'listing_match', 'ride_request', 'ride_accepted', 'ride_declined', 'ride_cancelled', 'ride_withdrawn', 'review_pending', 'report_new', 'rental_request', 'rental_changed', 'rental_approved', 'rental_declined', 'rental_cancelled', 'rental_expired', 'rental_active', 'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends', 'rental_overdue', 'rental_match', 'job_match', 'ride_match', 'verification_new', 'verification_done', 'answer_new', 'answer_accepted'));
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('member', 'listing', 'job', 'ride', 'member_review', 'employer_review',
    'question', 'answer', 'question_comment'));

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
  where p_type = 'question_comment' and c.id = p_id and c.hidden_at is null;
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
    'questions', (select jsonb_agg(to_jsonb(x) - 'search') from public.questions x where x.author_id = me),
    'answers', (select jsonb_agg(to_jsonb(x)) from public.question_answers x where x.author_id = me),
    'question_comments', (select jsonb_agg(to_jsonb(x)) from public.question_comments x where x.author_id = me),
    'answer_votes', (select jsonb_agg(x.answer_id) from public.answer_votes x where x.member_id = me)
  );
$function$;

-- The same rules for every text: signed in, not too fast, no links from an
-- account of today, not the same text twice.
create function private.may_post(p_kind text, p_body text, p_hour integer, p_day integer)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  links integer := (select count(*) from regexp_matches(coalesce(p_body, ''), '(https?://|www\.)', 'gi'));
begin
  if me is null or not exists (
    select 1 from public.users u where u.id = me and u.deleted_at is null) then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if links > 3 or (links > 0 and private.new_account(me)) then
    raise exception 'too_many_links' using errcode = '23514';
  end if;
  perform public.count_write(me::text, p_kind, p_hour, p_day);
  return me;
end;
$$;

create function private.new_account(p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select a.created_at > now() - interval '1 day'
                   from auth.users a where a.id = p_member), true);
$$;

create function private.said_before(p_author uuid, p_body text, p_except uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from (
      select q.id, q.body from public.questions q where q.author_id = p_author
      union all select a.id, a.body from public.question_answers a where a.author_id = p_author
      union all select c.id, c.body from public.question_comments c
        where c.author_id = p_author and char_length(c.body) > 40
    ) x where x.body = p_body and x.id is distinct from p_except);
$$;

create function private.question_search() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.search := public.employer_name_key(concat_ws(' ',
    new.title, new.body, new.place, new.context, array_to_string(new.tags, ' ')));
  return new;
end;
$$;
create trigger question_search before insert or update on public.questions
  for each row execute function private.question_search();

create function private.count_answers() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  p_question uuid := coalesce(new.question_id, old.question_id);
begin
  update public.questions q
  set answer_count = (select count(*) from public.question_answers a
                      where a.question_id = p_question and a.hidden_at is null),
      accepted_answer_id = (select a.id from public.question_answers a
                            where a.id = q.accepted_answer_id and a.hidden_at is null),
      updated_at = now()
  where q.id = p_question;
  return null;
end;
$$;
create trigger count_answers after insert or delete or update of hidden_at, body
  on public.question_answers for each row execute function private.count_answers();

create function private.count_votes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.question_answers a
  set helpful = (select count(*) from public.answer_votes v where v.answer_id = a.id)
  where a.id = coalesce(new.answer_id, old.answer_id);
  return null;
end;
$$;
create trigger count_votes after insert or delete on public.answer_votes
  for each row execute function private.count_votes();

-- When an account goes, a question others answered stays without its author
-- and without its text; everything else they wrote goes with them.
create function private.questions_of_deleted_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.questions q
  where q.author_id = old.id and not exists (
    select 1 from public.question_answers a where a.question_id = q.id and a.author_id <> old.id);
  delete from public.question_revisions r
  where r.question_id in (select q.id from public.questions q where q.author_id = old.id)
    and r.author_id = old.id;
  update public.questions q set author_id = null, body = null, context = null
  where q.author_id = old.id;
  return old;
end;
$$;
create trigger questions_of_deleted_member before delete on public.users
  for each row execute function private.questions_of_deleted_member();

create function public.save_question(
  p_id uuid, p_title text, p_country text, p_body text default null,
  p_place text default null, p_context text default null, p_tags text[] default '{}',
  p_language text default 'en'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid;
  old public.questions;
  v_body text := nullif(btrim(p_body), '');
  v_title text := btrim(regexp_replace(p_title, '\s+', ' ', 'g'));
  v_tags text[] := array(
    select distinct x.tag from (
      select left(public.employer_name_key(t.tag), 30) as tag from unnest(p_tags) t(tag)) x
    where char_length(x.tag) >= 2 order by 1);
  saved uuid;
begin
  me := private.may_post('questions', concat_ws(' ', p_title, p_body, p_context, p_place), 5, 15);
  if p_id is null then
    if private.said_before(me, v_body, null) or exists (
      select 1 from public.questions q where q.author_id = me and lower(q.title) = lower(v_title)) then
      raise exception 'said_before' using errcode = '23505';
    end if;
    insert into public.questions (author_id, title, body, country_code, place, context, tags, language, search)
    values (me, v_title, v_body, upper(p_country), nullif(btrim(p_place), ''),
      nullif(btrim(p_context), ''), v_tags, p_language, '')
    returning id into saved;
    return saved;
  end if;
  select * into old from public.questions q
  where q.id = p_id and q.author_id = me and q.hidden_at is null for update;
  if old.id is null then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  insert into public.question_revisions (question_id, post_id, author_id, title, body)
  values (old.id, old.id, me, old.title, old.body);
  update public.questions q
  set title = v_title, body = v_body, country_code = upper(p_country),
      place = nullif(btrim(p_place), ''), context = nullif(btrim(p_context), ''),
      tags = v_tags, language = p_language, edited_at = now(), updated_at = now()
  where q.id = p_id;
  return p_id;
end;
$$;

create function public.save_answer(
  p_id uuid, p_question uuid, p_body text, p_log uuid default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid;
  asked public.questions;
  old public.question_answers;
  v_body text := btrim(p_body);
begin
  me := private.may_post('answers', p_body, 15, 50);
  if p_log is not null and not exists (
    select 1 from public.travel_logs l
    where l.id = p_log and l.user_id = me and l.visibility = 'PUBLIC') then
    raise exception 'Not a public story of yours' using errcode = '42501';
  end if;
  if private.said_before(me, v_body, p_id) then
    raise exception 'said_before' using errcode = '23505';
  end if;
  if p_id is not null then
    select * into old from public.question_answers a
    where a.id = p_id and a.author_id = me and a.hidden_at is null for update;
    if old.id is null then
      raise exception 'Not allowed' using errcode = '42501';
    end if;
    if old.body <> v_body then
      insert into public.question_revisions (question_id, post_id, author_id, body)
      values (old.question_id, old.id, me, old.body);
    end if;
    update public.question_answers a
    set body = v_body, log_id = p_log, edited_at = case when a.body <> v_body then now() else a.edited_at end
    where a.id = p_id;
    return;
  end if;
  select * into asked from public.questions q where q.id = p_question and q.hidden_at is null for share;
  if asked.id is null or (asked.author_id is not null and public.members_blocked(asked.author_id, me)) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  insert into public.question_answers (question_id, author_id, body, log_id)
  values (p_question, me, v_body, p_log);
  if asked.author_id is distinct from me and asked.author_id is not null then
    perform public.notify_member(asked.author_id, 'question:' || asked.id, 'answer_new',
      jsonb_build_object('title', left(asked.title, 120)), '/questions/' || asked.id);
  end if;
end;
$$;

create function public.save_question_comment(
  p_id uuid, p_question uuid, p_answer uuid, p_body text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid;
  old public.question_comments;
  owner uuid;
  v_body text := btrim(p_body);
begin
  me := private.may_post('question_comments', p_body, 30, 100);
  if private.said_before(me, v_body, p_id) then
    raise exception 'said_before' using errcode = '23505';
  end if;
  if p_id is not null then
    select * into old from public.question_comments c
    where c.id = p_id and c.author_id = me and c.hidden_at is null for update;
    if old.id is null then
      raise exception 'Not allowed' using errcode = '42501';
    end if;
    insert into public.question_revisions (question_id, post_id, author_id, body)
    values (old.question_id, old.id, me, old.body);
    update public.question_comments c set body = v_body, edited_at = now() where c.id = p_id;
    return;
  end if;
  if not exists (select 1 from public.questions q where q.id = p_question and q.hidden_at is null) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if p_answer is null then
    select q.author_id into owner from public.questions q where q.id = p_question;
  else
    select a.author_id into owner from public.question_answers a
    where a.id = p_answer and a.question_id = p_question and a.hidden_at is null;
    if owner is null then
      raise exception 'Not found' using errcode = 'P0002';
    end if;
  end if;
  if owner is not null and public.members_blocked(owner, me) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  insert into public.question_comments (question_id, answer_id, author_id, body)
  values (p_question, p_answer, me, v_body);
end;
$$;

create function public.delete_question_post(p_kind text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if p_kind = 'question' then
    -- The answers belong to others.
    if exists (select 1 from public.question_answers a
               join public.questions q on q.id = a.question_id
               where q.id = p_id and q.author_id = me and a.author_id <> me) then
      raise exception 'has_answers' using errcode = '23514';
    end if;
    delete from public.questions q where q.id = p_id and q.author_id = me;
  elsif p_kind = 'answer' then
    delete from public.question_answers a where a.id = p_id and a.author_id = me;
  elsif p_kind = 'question_comment' then
    delete from public.question_comments c where c.id = p_id and c.author_id = me;
  end if;
  if not found then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  delete from public.question_revisions r where r.post_id = p_id;
end;
$$;

-- One vote per member, none for oneself, none from an account of today.
create function public.vote_answer(p_answer uuid, p_helpful boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  author uuid := (select a.author_id from public.question_answers a
                  where a.id = p_answer and a.hidden_at is null);
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if not p_helpful then
    delete from public.answer_votes v where v.answer_id = p_answer and v.member_id = me;
    return;
  end if;
  if author is null or author = me or public.members_blocked(author, me) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if private.new_account(me) then
    raise exception 'new_account' using errcode = '23514';
  end if;
  perform public.count_write(me::text, 'answer_votes', 60, 200);
  insert into public.answer_votes (answer_id, member_id) values (p_answer, me)
  on conflict do nothing;
end;
$$;

-- By whoever asked, and never one's own answer. No answer takes it back.
create function public.accept_answer(p_question uuid, p_answer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  asked public.questions;
  author uuid;
begin
  select * into asked from public.questions q
  where q.id = p_question and q.author_id = auth.uid() and q.hidden_at is null for update;
  if asked.id is null then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if p_answer is not null then
    select a.author_id into author from public.question_answers a
    where a.id = p_answer and a.question_id = p_question and a.hidden_at is null;
    if author is null or author = auth.uid() then
      raise exception 'Not allowed' using errcode = '42501';
    end if;
  end if;
  if asked.accepted_answer_id is not distinct from p_answer then
    return;
  end if;
  update public.questions q set accepted_answer_id = p_answer, updated_at = now()
  where q.id = p_question;
  if p_answer is not null then
    perform public.notify_member(author, 'accepted:' || p_question, 'answer_accepted',
      jsonb_build_object('title', left(asked.title, 120)), '/questions/' || p_question);
  end if;
end;
$$;

revoke all on function private.may_post(text, text, integer, integer), private.new_account(uuid),
  private.said_before(uuid, text, uuid), private.question_search(), private.count_answers(),
  private.count_votes(), private.questions_of_deleted_member()
  from public, anon, authenticated;
-- The views run it as whoever reads them; the schema is not part of the API.
revoke all on function private.post_details(text, uuid) from public;
grant execute on function private.post_details(text, uuid) to anon, authenticated, service_role;
revoke all on function
  public.save_question(uuid, text, text, text, text, text, text[], text),
  public.save_answer(uuid, uuid, text, uuid), public.save_question_comment(uuid, uuid, uuid, text),
  public.delete_question_post(text, uuid), public.vote_answer(uuid, boolean),
  public.accept_answer(uuid, uuid)
  from public, anon;
grant execute on function
  public.save_question(uuid, text, text, text, text, text, text[], text),
  public.save_answer(uuid, uuid, text, uuid), public.save_question_comment(uuid, uuid, uuid, text),
  public.delete_question_post(text, uuid), public.vote_answer(uuid, boolean),
  public.accept_answer(uuid, uuid)
  to authenticated;
