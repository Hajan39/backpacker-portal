-- Stories, articles and tips under guides are published after somebody of the
-- administration has read them. An article may have versions in more languages.
--
-- A story that waits has the visibility WAITING, so everything that reads only
-- PUBLIC ones (search, sitemap, profiles, the previous version of the app) keeps
-- leaving it out. What is public now stays public. No row is changed or deleted.
-- Readers give a story a thumb up or down.
--
-- Back: set WAITING stories to PRIVATE, drop the triggers and functions made here,
-- restore the check of visibility, the policy question_answers_read, the view
-- public_answers, private.site_content and public.admin_overview from the files
-- before. The columns can stay. Delete the thumbs down before the old list of signs
-- comes back, and put back the policy reactions_readable_by_all.

-- Stories and articles ---------------------------------------------------------

create function private.story_versions_ok(p_versions jsonb) returns boolean
language sql immutable set search_path to ''
as $$
  select case when jsonb_typeof(p_versions) is distinct from 'object' then false
    else (select count(*) <= 3 and coalesce(bool_and(
        v.key ~ '^[a-z]{2}$' and jsonb_typeof(v.value) = 'object'
        and v.value - 'title' - 'content' = '{}'::jsonb
        and jsonb_typeof(v.value -> 'title') = 'string'
        and jsonb_typeof(v.value -> 'content') = 'string'
        and char_length(btrim(v.value ->> 'title')) between 1 and 200
        and char_length(btrim(v.value ->> 'content')) between 1 and 20000), true)
      from jsonb_each(p_versions) v) end;
$$;
revoke all on function private.story_versions_ok(jsonb) from public;
-- A check runs with the rights of whoever writes the row.
grant execute on function private.story_versions_ok(jsonb) to anon, authenticated, service_role;

alter table public.travel_logs
  add column kind text not null default 'story' check (kind in ('story', 'article')),
  add column language text check (language ~ '^[a-z]{2}$'),
  add column translations jsonb not null default '{}'
    check (private.story_versions_ok(translations)),
  add column review_note text;
comment on column public.travel_logs.language is 'Language of title and content, null when not said';
comment on column public.travel_logs.translations is
  'The same text in up to three more languages: {"cs": {"title", "content"}}';
comment on column public.travel_logs.review_note is
  'Why it was sent back. Written by the administration, empty when published';

alter table public.travel_logs drop constraint travel_logs_visibility_check;
alter table public.travel_logs add constraint travel_logs_visibility_check
  check (visibility in ('PRIVATE', 'WAITING', 'PUBLIC'));

-- Members ask for publishing; they do not publish. Runs after keep_hidden, which
-- looks at PUBLIC only, so the question about hidden things is asked here again.
create function private.story_waits() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  new.review_note := case when tg_op = 'UPDATE' then old.review_note end;
  if new.visibility is null or new.visibility not in ('PUBLIC', 'WAITING') then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.visibility = 'PUBLIC'
     and (new.title, new.content, new.photos, new.location, new.kind, new.language, new.translations)
       is not distinct from
         (old.title, old.content, old.photos, old.location, old.kind, old.language, old.translations)
  then
    new.visibility := 'PUBLIC';
    return new;
  end if;
  if exists (select 1 from public.hidden_items h
             where h.item_type = 'story' and h.item_id = new.id) then
    raise exception 'hidden_by_moderator' using errcode = '42501';
  end if;
  new.visibility := 'WAITING';
  new.review_note := null;
  return new;
end;
$$;
revoke all on function private.story_waits() from public, anon, authenticated;
create trigger story_waits before insert or update on public.travel_logs
  for each row execute function private.story_waits();

-- Thumbs up and down ---------------------------------------------------------------

-- The table of reactions stays; the site shows two of the signs now. One of them
-- for each member, never for what they wrote themselves.
alter table public.travel_log_reactions drop constraint travel_log_reactions_emoji_check;
alter table public.travel_log_reactions add constraint travel_log_reactions_emoji_check
  check (emoji in ('👍', '👎', '❤️', '😄', '🌍'));
create unique index travel_log_reactions_one_thumb on public.travel_log_reactions (log_id, user_id)
  where emoji in ('👍', '👎');

create function private.one_thumb() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if not exists (select 1 from public.travel_logs l
                 where l.id = new.log_id and l.visibility = 'PUBLIC' and l.user_id <> new.user_id
                   and not public.members_blocked(l.user_id, new.user_id)) then
    raise exception 'Not a public story of somebody else' using errcode = '42501';
  end if;
  if new.emoji in ('👍', '👎') then
    delete from public.travel_log_reactions r
    where r.log_id = new.log_id and r.user_id = new.user_id and r.id <> new.id
      and r.emoji in ('👍', '👎') and r.emoji <> new.emoji;
  end if;
  return new;
end;
$$;
revoke all on function private.one_thumb() from public, anon, authenticated;
create trigger one_thumb before insert or update on public.travel_log_reactions
  for each row execute function private.one_thumb();

-- Who gave a thumb down is nobody's business: members read their own rows, by the
-- policy users_own_reactions, and everybody reads the numbers.
drop policy reactions_readable_by_all on public.travel_log_reactions;
create function public.story_ratings(p_logs uuid[])
returns table (log_id uuid, up integer, down integer)
language sql stable security definer set search_path to ''
as $$
  select l.id, count(*) filter (where r.emoji = '👍')::integer,
    count(*) filter (where r.emoji = '👎')::integer
  from public.travel_logs l join public.travel_log_reactions r on r.log_id = l.id
  where l.id = any (p_logs[1:100]) and l.visibility = 'PUBLIC'
  group by l.id;
$$;
revoke all on function public.story_ratings(uuid[]) from public;
grant execute on function public.story_ratings(uuid[]) to anon, authenticated, service_role;

-- Tips under guides --------------------------------------------------------------

alter table public.question_answers add column waiting_since timestamptz;
comment on column public.question_answers.waiting_since is
  'A tip under a guide nobody approved yet. Answers to questions do not wait';
grant select (waiting_since) on public.question_answers to anon, authenticated;
create index question_answers_waiting on public.question_answers (waiting_since)
  where waiting_since is not null;

create function private.tip_waits() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if public.is_end_user_request()
     and (tg_op = 'INSERT' or (new.body, new.log_id) is distinct from (old.body, old.log_id))
     and exists (select 1 from public.questions q
                 where q.id = new.question_id and q.guide_slug is not null) then
    new.waiting_since := clock_timestamp();
  end if;
  return new;
end;
$$;
revoke all on function private.tip_waits() from public, anon, authenticated;
create trigger tip_waits before insert or update on public.question_answers
  for each row execute function private.tip_waits();

-- Its author sees that it waits, nobody else sees it.
alter policy question_answers_read on public.question_answers using (
  hidden_at is null
  and (waiting_since is null or author_id = (select auth.uid()))
  and exists (select 1 from public.questions q where q.id = question_id));

create or replace view public.public_answers with (security_invoker = on) as
select a.id, a.question_id, a.body, a.helpful, a.created_at, a.edited_at,
  d.author_id, d.author_name, d.mine, d.voted, d.log_id, d.log_title,
  a.waiting_since is not null as waiting
from public.question_answers a left join lateral private.post_details('answer', a.id) d on true;

-- Stories can be reported, as everything else ----------------------------------------

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('member', 'listing', 'job', 'ride', 'member_review', 'employer_review',
    'question', 'answer', 'question_comment', 'experience', 'story'));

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
  from public.travel_logs l where p_type = 'story' and l.id = p_id and l.visibility = 'PUBLIC';
$function$;

-- Who hears about it --------------------------------------------------------------

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter', 'counter_accepted',
    'offer_accepted', 'offer_rejected', 'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared', 'job_expiring',
    'job_closed', 'listing_match', 'ride_request', 'ride_accepted', 'ride_declined',
    'ride_cancelled', 'ride_withdrawn', 'review_pending', 'report_new', 'rental_request',
    'rental_changed', 'rental_approved', 'rental_declined', 'rental_cancelled', 'rental_expired',
    'rental_active', 'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends',
    'rental_overdue', 'rental_match', 'job_match', 'ride_match', 'verification_new',
    'verification_done', 'answer_new', 'answer_accepted', 'content_hidden', 'content_restored',
    'content_released', 'photos_removed', 'account_blocked', 'account_unblocked', 'profile_cleaned',
    'admin_role', 'invite_reward', 'report_resolved',
    'report_dismissed',
    'post_waiting', 'content_approved', 'content_returned'));

-- One notification until they read it, not one for every post.
create function private.tell_admins_about_post() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  perform public.notify_member(u.id, 'posts_waiting', 'post_waiting', '{}'::jsonb,
    '/admin/approvals')
  from public.users u where u.role = 'ADMIN' and u.deleted_at is null;
  return null;
end;
$$;
revoke all on function private.tell_admins_about_post() from public, anon, authenticated;
create trigger tell_admins_about_new_post after insert on public.travel_logs
  for each row when (new.visibility = 'WAITING')
  execute function private.tell_admins_about_post();
create trigger tell_admins_about_post after update on public.travel_logs
  for each row when (new.visibility = 'WAITING' and old.visibility is distinct from 'WAITING')
  execute function private.tell_admins_about_post();
create trigger tell_admins_about_new_post after insert on public.question_answers
  for each row when (new.waiting_since is not null)
  execute function private.tell_admins_about_post();
create trigger tell_admins_about_post after update on public.question_answers
  for each row when (new.waiting_since is not null and old.waiting_since is null)
  execute function private.tell_admins_about_post();

-- The administration ----------------------------------------------------------------

-- What waits. Posts of a blocked member wait until the end of the block.
create function private.waiting_posts()
returns table (type text, id uuid, owner_id uuid, title text, body text, kind text,
               language text, translations jsonb, photos text[], location text,
               seen timestamptz, link text)
language sql stable security definer set search_path to ''
as $$
  select 'story', l.id, l.user_id, l.title, l.content, l.kind, l.language, l.translations,
    coalesce(l.photos, '{}'), l.location, l.updated_at, '/travel-logs/' || l.id
  from public.travel_logs l
  where l.visibility = 'WAITING' and not private.is_account_blocked(l.user_id)
  union all
  select 'answer', a.id, a.author_id, q.title, a.body, 'tip', null, '{}'::jsonb,
    '{}', null, a.waiting_since, '/guides/' || q.guide_slug || '#tips'
  from public.question_answers a join public.questions q on q.id = a.question_id
  where a.waiting_since is not null and a.hidden_at is null and q.guide_slug is not null
    and not private.is_account_blocked(a.author_id);
$$;
revoke all on function private.waiting_posts() from public, anon, authenticated;

create function public.admin_waiting_posts()
returns table (type text, id uuid, owner_id uuid, owner_name text, title text, body text,
               kind text, language text, translations jsonb, photos text[], location text,
               seen timestamptz, link text)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query
  select w.type, w.id, w.owner_id, coalesce(nullif(u.display_name, ''), u.name)::text,
    w.title, w.body, w.kind, w.language, w.translations, w.photos, w.location, w.seen, w.link
  from private.waiting_posts() w left join public.users u on u.id = w.owner_id
  order by w.seen, w.id limit 50;
end;
$$;
revoke all on function public.admin_waiting_posts() from public, anon;
grant execute on function public.admin_waiting_posts() to authenticated;

-- p_seen is the time the administrator read, so nothing changed since is published.
create function public.admin_decide_post(
  p_type text, p_id uuid, p_seen timestamptz, p_approve boolean, p_reason text default null)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  reason text := nullif(btrim(p_reason), '');
  post record;
begin
  if p_approve is null or (not p_approve and char_length(coalesce(reason, '')) not between 3 and 500) then
    raise exception 'reason_needed' using errcode = '23514';
  end if;
  if p_type = 'story' then
    perform 1 from public.travel_logs l where l.id = p_id for no key update;
  else
    perform 1 from public.question_answers a where a.id = p_id for no key update;
  end if;
  select w.* into post from private.waiting_posts() w
  where w.type = p_type and w.id = p_id and w.seen = p_seen;
  if post.id is null then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  -- A tip has no private state: sent back means hidden, with the reason.
  if p_type = 'answer' and not p_approve then
    perform private.hide_item(me, 'answer', p_id, reason);
    return;
  end if;
  perform private.act_as_site();
  if p_type = 'answer' then
    update public.question_answers set waiting_since = null where id = p_id;
  else
    update public.travel_logs
    set visibility = case when p_approve then 'PUBLIC' else 'PRIVATE' end,
        review_note = case when not p_approve then reason end
    where id = p_id;
  end if;
  perform private.log_admin(me, case when p_approve then 'post_approved' else 'post_returned' end,
    p_type, p_id::text, post.owner_id, post.title, reason);
  if post.owner_id is distinct from me then
    perform public.notify_member(post.owner_id, 'post:' || p_id,
      case when p_approve then 'content_approved' else 'content_returned' end,
      jsonb_strip_nulls(jsonb_build_object(
        'title', left(case when p_type = 'answer' then post.body else post.title end, 120),
        'reason', case when not p_approve then reason end)),
      case when p_approve then post.link else post.link || '/edit' end);
  end if;
end;
$$;
revoke all on function public.admin_decide_post(text, uuid, timestamptz, boolean, text)
  from public, anon;
grant execute on function public.admin_decide_post(text, uuid, timestamptz, boolean, text)
  to authenticated;

-- As before, with tips that wait shown as waiting.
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
  where p_type = 'feedback_comment';
$$;

-- As before, with the number of posts that wait.
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'waiting', jsonb_build_object(
      'reports', (select count(*) from public.reports where status in ('open', 'escalated')),
      'employer_checks', (select count(*) from public.employer_verifications where status = 'pending'),
      'employer_reviews', (select count(*) from public.employer_reviews where status = 'pending'),
      'posts', (select count(*) from private.waiting_posts()),
      'messages', (select count(*) from public.contact_submissions where status = 'pending'),
      'feedback', (select count(*) from public.feedback
                   where lower(status) in ('open', 'submitted')),
      'payments', (select count(*) from public.boost_orders where problem is not null)),
    'members', jsonb_build_object(
      'total', (select count(*) from public.users where deleted_at is null),
      'week', (select count(*) from public.users
               where deleted_at is null and created_at > now() - interval '7 days'),
      'active', (select count(*) from public.users
                 where deleted_at is null and last_login > now() - interval '30 days'),
      'blocked', (select count(*) from public.account_blocks
                  where until is null or until > now()),
      'admins', (select count(*) from public.users where role = 'ADMIN')),
    'newsletter', (select count(*) from public.newsletter_subscribers
                   where confirmed_at is not null and unsubscribed_at is null),
    'imported_jobs', (select count(*) from public.jobs
                      where source is not null and closed_at is null),
    'content', (select jsonb_object_agg(t, (
        select jsonb_build_object(
          'live', count(*) filter (where c.state = 'live'),
          'hidden', count(*) filter (where c.state = 'hidden'),
          'week', count(*) filter (where c.created_at > now() - interval '7 days'))
        from private.site_content(t) c))
      from unnest(private.content_types()) t)
  );
end;
$$;
