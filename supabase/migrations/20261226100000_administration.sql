-- Administration of the whole site: accounts can be blocked, published things
-- hidden and put back, and every step is written down. Only adds tables,
-- functions and triggers; the policies it drops let an administrator write
-- past the log or read private stories, and no page used them.
--
-- Going back: drop the triggers refuse_blocked_account, keep_hidden, keep_id and
-- keep_an_admin, the policies named *_not_hidden and blocked_*_no_files, the functions admin_*
-- and the three tables, then run decide_report and take_down from
-- 20261225100000 again.

-- What administrators did ---------------------------------------------------

create table public.admin_log (
  id bigint generated always as identity primary key,
  -- No reference: whoever deletes the account does not delete the trace.
  actor_id uuid,
  action text not null,
  target_type text not null,
  target_id text,
  -- Whom it concerned.
  member_id uuid references public.users(id) on delete set null,
  title text check (char_length(title) <= 200),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index admin_log_member on public.admin_log (member_id, id desc);
create index admin_log_actor on public.admin_log (actor_id);
alter table public.admin_log enable row level security;
revoke all on public.admin_log from public, anon, authenticated;
-- Not even the key of the server rewrites it.
revoke insert, update, delete, truncate on public.admin_log from service_role;

create table public.account_blocks (
  user_id uuid primary key references public.users(id) on delete cascade,
  -- The member reads it.
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  until timestamptz,
  created_at timestamptz not null default now()
);
alter table public.account_blocks enable row level security;
revoke all on public.account_blocks from public, anon, authenticated;
grant select on public.account_blocks to authenticated, service_role;
create policy account_blocks_own on public.account_blocks
  for select to authenticated using (user_id = (select auth.uid()));

-- What was taken off the site, and what it looked like before.
create table public.hidden_items (
  item_type text not null,
  item_id uuid not null,
  owner_id uuid references public.users(id) on delete cascade,
  title text,
  -- The author reads it.
  reason text check (char_length(reason) <= 500),
  -- True when it went with the whole account and comes back with it.
  with_account boolean not null default false,
  before jsonb not null default '{}'::jsonb,
  -- Its owner wrote in it since, so it may be private now.
  touched boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (item_type, item_id)
);
create index hidden_items_owner on public.hidden_items (owner_id);
alter table public.hidden_items enable row level security;
revoke all on public.hidden_items from public, anon, authenticated;

create function private.require_admin() returns uuid
language plpgsql stable security definer set search_path to ''
as $$
begin
  if public.is_admin((select auth.uid())) is not true then
    raise exception 'Only for administrators' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

create function private.log_admin(p_actor uuid, p_action text, p_type text, p_id text,
  p_member uuid, p_title text default null, p_note text default null)
returns void
language sql security definer set search_path to ''
as $$
  insert into public.admin_log (actor_id, action, target_type, target_id, member_id, title, note)
  values (p_actor, p_action, p_type, p_id,
    (select u.id from public.users u where u.id = p_member),
    left(p_title, 200), left(nullif(btrim(p_note), ''), 1000));
$$;

-- Blocked accounts ------------------------------------------------------------

create function private.is_account_blocked(p_user uuid) returns boolean
language sql stable security definer set search_path to ''
as $$
  select exists (select 1 from public.account_blocks b
                 where b.user_id = p_user and (b.until is null or b.until > now()));
$$;

-- The rental-photo API uploads with the service key after reserving a name.
-- Storage policies therefore cannot enforce account blocks on that path; check
-- the caller inside the reservation RPC before creating a private upload slot.
create or replace function public.reserve_rental_photo(p_rental uuid, p_stage text) returns text
language plpgsql security definer set search_path to '' as $$
declare
  me uuid := auth.uid();
  state text;
  start text := p_rental || '/' || p_stage || '-' || me || '-';
  made text;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if private.is_account_blocked(me) then
    raise exception 'account_blocked' using errcode = '42501';
  end if;
  select r.status into state from public.rentals r
  where r.id = p_rental and me in (r.owner_id, r.borrower_id) for update;
  if state is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  if not coalesce(state = any (case p_stage
      when 'handover' then array['approved', 'active']
      when 'return' then array['active', 'returned'] end), false) then
    raise exception 'rental_state' using errcode = '23514';
  end if;
  perform public.count_write(me::text, 'rental_photos', 60, 120);
  delete from private.rental_photo_slots s where s.created_at < now() - interval '10 minutes';
  if (select count(*) from (
        select o.name from storage.objects o
        where o.bucket_id = 'rental-photos' and o.name like start || '%'
        union
        select s.name from private.rental_photo_slots s where s.name like start || '%'
      ) taken) >= 10 then
    raise exception 'rental_limit' using errcode = '23514';
  end if;
  made := start || gen_random_uuid() || '.jpg';
  insert into private.rental_photo_slots (name) values (made);
  return made;
end;
$$;
revoke all on function public.reserve_rental_photo(uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_rental_photo(uuid, text) to authenticated;

-- A blocked member reads, exports and deletes what is theirs and can write to
-- us. Nothing else is accepted, whichever way it comes.
create function private.refuse_blocked_account() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if not public.is_end_user_request() or auth.uid() is null then
    return null;
  end if;
  -- A block waits for what is being written, and what comes later waits for it.
  perform pg_advisory_xact_lock_shared(hashtextextended('member:' || auth.uid(), 0));
  if private.is_account_blocked(auth.uid())
     and coalesce(current_setting('app.closes_rental', true), '') <> 'yes' then
    raise exception 'account_blocked' using errcode = '42501';
  end if;
  return null;
end;
$$;

do $$
declare name text;
begin
  for name in
    select c.relname from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
      and c.relname not in (
        'admin_log', 'account_blocks', 'hidden_items', 'users',
        -- Their settings, privacy and notifications stay in their hands.
        'user_settings', 'privacy_settings', 'gdpr_consents', 'data_requests',
        'profile_visibility', 'push_subscriptions', 'member_contact',
        'member_notifications', 'newsletter_subscribers', 'contact_submissions',
        -- Written by the site when a member reads or writes to us.
        'write_log')
  loop
    execute format(
      'create trigger refuse_blocked_account before insert or update or delete
         on public.%I for each statement
         execute function private.refuse_blocked_account()', name);
  end loop;
end;
$$;

-- Signing in notes the time in the profile, so that has to pass.
create function private.blocked_keep_profile() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if public.is_end_user_request() and private.is_account_blocked(auth.uid())
     and to_jsonb(new) - 'last_login' - 'updated_at'
         is distinct from to_jsonb(old) - 'last_login' - 'updated_at' then
    raise exception 'account_blocked' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger refuse_blocked_account before update on public.users
  for each row execute function private.blocked_keep_profile();

create policy blocked_add_no_files on storage.objects as restrictive
  for insert to authenticated
  with check (not private.is_account_blocked((select auth.uid())));
create policy blocked_change_no_files on storage.objects as restrictive
  for update to authenticated
  using (not private.is_account_blocked((select auth.uid())));

-- What is lent has to come back, also from and to a blocked member.
create or replace function public.advance_rental(p_rental uuid, p_to text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  me uuid := auth.uid();
  rental public.rentals;
  today date := private.latest_today();
begin
  perform 1 from public.listings l
  join public.rentals r on r.listing_id = l.id
  where r.id = p_rental and me in (r.owner_id, r.borrower_id)
  for no key update of l;
  select * into rental from public.rentals r
  where r.id = p_rental and me in (r.owner_id, r.borrower_id) for update;
  if rental.id is null then
    raise exception 'rental_not_found' using errcode = '42501';
  end if;
  -- A blocked member still gives back and takes back what is lent. Only the
  -- database can set this, and it ends with this request.
  if p_to in ('returned', 'completed') and rental.status in ('active', 'returned') then
    perform set_config('app.closes_rental', 'yes', true);
  end if;

  if p_to = 'active' and rental.status = 'approved' and me = rental.owner_id then
    if rental.first_day > today then
      raise exception 'rental_early' using errcode = '23514';
    end if;
    begin
      update public.rentals set status = 'active', status_since = now() where id = p_rental;
    exception when unique_violation then
      raise exception 'rental_still_out' using errcode = '23514';
    end;
    perform private.log_rental(p_rental, rental.listing_id, 'active');
    perform private.tell_about_rental(rental.borrower_id, p_rental, 'rental_active', rental.title);
  elsif p_to = 'returned' and rental.status = 'active' and me = rental.borrower_id then
    update public.rentals set status = 'returned', status_since = now() where id = p_rental;
    perform private.log_rental(p_rental, rental.listing_id, 'returned');
    perform private.tell_about_rental(rental.owner_id, p_rental, 'rental_returned', rental.title);
  elsif p_to = 'completed' and rental.status in ('active', 'returned') and me = rental.owner_id then
    if rental.status = 'active' then
      perform private.log_rental(p_rental, rental.listing_id, 'returned');
    end if;
    update public.rentals
    set status = 'completed', status_since = now(), handover_note = null
    where id = p_rental;
    perform private.free_rest(p_rental);
    perform private.log_rental(p_rental, rental.listing_id, 'completed');
    perform private.tell_about_rental(rental.borrower_id, p_rental, 'rental_completed', rental.title);
  elsif rental.status = p_to then
    -- The same click again.
    return;
  else
    raise exception 'rental_state' using errcode = '23514';
  end if;
end;
$$;

-- Everything members publish --------------------------------------------------

-- Only what others can see on the site, or could before it was hidden. Private
-- stories, plans, messages and things not on offer are not here.
create function private.site_content(p_type text)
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
    case when a.hidden_at is not null then 'hidden' else 'live' end,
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

create function private.content_types() returns text[]
language sql immutable set search_path to ''
as $$
  select array['listing', 'job', 'imported_job', 'ride', 'story', 'plan', 'question', 'answer',
    'question_comment', 'member_review', 'employer_review', 'experience',
    'feedback', 'feedback_comment'];
$$;

-- From here to the end of the transaction the site acts, not a member: the
-- guards refuse changes to what belongs to others. Ask who it is before.
create function private.act_as_site() returns void
language sql security definer set search_path to ''
as $$
  select set_config('request.jwt.claims', '', true),
         set_config('request.jwt.claim.role', '', true),
         set_config('request.jwt.claim.sub', '', true);
$$;

-- Takes one thing off the site. False when there was nothing to take.
create function private.hide_item(p_actor uuid, p_type text, p_id uuid,
  p_reason text, p_with_account boolean default false) returns boolean
language plpgsql security definer set search_path to ''
as $$
declare
  item record;
  was jsonb := '{}'::jsonb;
begin
  select c.* into item from private.site_content(p_type) c where c.id = p_id;
  if item.id is null or item.state = 'hidden' then
    return false;
  end if;
  perform private.act_as_site();

  if p_type = 'listing' then
    if exists (select 1 from public.listing_transfers t
               where t.listing_id = p_id and t.status::text = 'pending') then
      raise exception 'handover_open' using errcode = '23514';
    end if;
    select jsonb_build_object('owner', l.owner_id, 'status', l.status::text,
        'sales', (select coalesce(jsonb_agg(s.id), '[]'::jsonb) from public.listing_sales s
                  where s.listing_id = p_id and s.status::text = 'active'),
        'rental', exists (select 1 from public.listing_rentals r
                          where r.listing_id = p_id and r.active))
      into was from public.listings l where l.id = p_id for no key update;
    update public.listing_rentals set active = false where listing_id = p_id and active;
    perform private.decline_waiting(p_id, 'offer_off');
    update public.listing_sales set status = 'cancelled'
    where listing_id = p_id and status::text = 'active';
    update public.listings set status = 'owned' where id = p_id and status::text = 'for_sale';
  elsif p_type in ('job', 'imported_job') then
    select jsonb_build_object('listed', j.listed, 'closed_at', j.closed_at) into was
    from public.jobs j where j.id = p_id;
    update public.jobs set listed = false, closed_at = coalesce(closed_at, now()) where id = p_id;
  elsif p_type = 'ride' and item.state = 'live' then
    update public.rides set cancelled_at = now() where id = p_id;
  elsif p_type = 'story' then
    update public.travel_logs set visibility = 'PRIVATE' where id = p_id;
  elsif p_type = 'plan' then
    update public.travel_plans set visibility = 'PRIVATE' where id = p_id;
  elsif p_type = 'question' then
    update public.questions set hidden_at = now() where id = p_id;
  elsif p_type = 'answer' then
    update public.question_answers set hidden_at = now() where id = p_id;
  elsif p_type = 'question_comment' then
    update public.question_comments set hidden_at = now() where id = p_id;
  elsif p_type = 'member_review' then
    update public.reviews set hidden_at = now() where id = p_id;
  elsif p_type = 'employer_review' then
    select jsonb_build_object('status', r.status) into was
    from public.employer_reviews r where r.id = p_id;
    update public.employer_reviews set status = 'rejected',
      moderator_reason = coalesce(nullif(btrim(p_reason), ''), 'Taken down') where id = p_id;
  elsif p_type = 'experience' then
    update public.member_experiences set hidden_at = now() where id = p_id;
  end if;

  insert into public.hidden_items
    (item_type, item_id, owner_id, title, reason, with_account, before)
  values (p_type, p_id, item.owner_id, left(item.title, 200),
          nullif(btrim(p_reason), ''), p_with_account, was)
  on conflict (item_type, item_id) do update
  set reason = excluded.reason, with_account = excluded.with_account,
      before = excluded.before, touched = false, created_at = now();
  perform private.log_admin(p_actor, 'hidden', p_type, p_id::text, item.owner_id,
    item.title, p_reason);
  -- One message says that an account was blocked; not one for every thing.
  if not p_with_account and item.owner_id is distinct from p_actor then
    perform public.notify_member(item.owner_id, 'hidden:' || p_id, 'content_hidden',
      jsonb_build_object('title', left(item.title, 120),
        'reason', coalesce(nullif(btrim(p_reason), ''), '-')), '/contact');
  end if;
  return true;
end;
$$;

create function private.restore_item(p_actor uuid, p_type text, p_id uuid,
  p_note text default null, p_with_account boolean default false) returns boolean
language plpgsql security definer set search_path to ''
as $$
declare
  item record;
  kept public.hidden_items;
  -- Changed by its owner since: nobody else decides that others read it.
  yours boolean;
begin
  select c.* into item from private.site_content(p_type) c where c.id = p_id;
  if item.id is null or item.state <> 'hidden' then
    return false;
  end if;
  -- Its passengers were told that it is off.
  if p_type = 'ride' then
    raise exception 'ride_stays_cancelled' using errcode = '23514';
  end if;
  if not p_with_account and private.is_account_blocked(item.owner_id) then
    raise exception 'owner_blocked' using errcode = '23514';
  end if;
  perform private.act_as_site();
  delete from public.hidden_items h
  where h.item_type = p_type and h.item_id = p_id returning * into kept;
  yours := coalesce(kept.touched, false) or (p_type = 'plan' and exists (
    select 1 from public.travel_plan_stops t
    where t.plan_id = p_id and t.updated_at > kept.created_at));

  if p_type = 'listing' then
    if kept.before ->> 'owner' = item.owner_id::text then
      if kept.before ->> 'status' = 'for_sale' then
        update public.listings set status = 'for_sale' where id = p_id and status::text = 'owned';
        update public.listing_sales set status = 'active'
        where listing_id = p_id and status::text = 'cancelled'
          and kept.before -> 'sales' ? id::text;
      end if;
      if (kept.before ->> 'rental')::boolean then
        update public.listing_rentals set active = true where listing_id = p_id;
      end if;
    end if;
  elsif p_type in ('job', 'imported_job') then
    update public.jobs set listed = coalesce((kept.before ->> 'listed')::boolean, true),
      closed_at = (kept.before ->> 'closed_at')::timestamptz where id = p_id;
  elsif p_type = 'story' and not yours then
    update public.travel_logs set visibility = 'PUBLIC' where id = p_id;
  elsif p_type = 'plan' and not yours then
    update public.travel_plans set visibility = 'PUBLIC' where id = p_id;
  elsif p_type = 'question' then
    update public.questions set hidden_at = null where id = p_id;
  elsif p_type = 'answer' then
    update public.question_answers set hidden_at = null where id = p_id;
  elsif p_type = 'question_comment' then
    update public.question_comments set hidden_at = null where id = p_id;
  elsif p_type = 'member_review' then
    update public.reviews set hidden_at = null where id = p_id;
  elsif p_type = 'employer_review' then
    -- Back to where it was: what nobody approved still waits.
    update public.employer_reviews set
      status = coalesce(kept.before ->> 'status', 'pending'), moderator_reason = null
    where id = p_id;
  elsif p_type = 'experience' then
    update public.member_experiences set hidden_at = null where id = p_id;
  end if;

  perform private.log_admin(p_actor, 'restored', p_type, p_id::text, item.owner_id,
    item.title, p_note);
  if not p_with_account and item.owner_id is distinct from p_actor then
    perform public.notify_member(item.owner_id, 'hidden:' || p_id,
      case when yours then 'content_released' else 'content_restored' end,
      jsonb_build_object('title', left(item.title, 120)), item.link);
  end if;
  return true;
end;
$$;

-- What was hidden stays hidden: its owner cannot publish it again.
create function private.keep_hidden() returns trigger
language plpgsql security definer set search_path to ''
as $$
declare
  row_now jsonb := to_jsonb(new);
  kind text := tg_argv[0];
begin
  if public.is_end_user_request()
     and row_now ->> tg_argv[2] in ('for_sale', 'active', 'true', 'PUBLIC')
     and exists (select 1 from public.hidden_items h
                 where h.item_type = kind and h.item_id = (row_now ->> tg_argv[1])::uuid) then
    raise exception 'hidden_by_moderator' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and kind in ('story', 'plan') and public.is_end_user_request() then
    update public.hidden_items h set touched = true
    where h.item_type = kind and h.item_id = (row_now ->> tg_argv[1])::uuid and not h.touched;
  end if;
  return new;
end;
$$;
create trigger keep_hidden before insert or update on public.listings
  for each row execute function private.keep_hidden('listing', 'id', 'status');
create trigger keep_hidden before insert or update on public.listing_sales
  for each row execute function private.keep_hidden('listing', 'listing_id', 'status');
create trigger keep_hidden before insert or update on public.listing_rentals
  for each row execute function private.keep_hidden('listing', 'listing_id', 'active');
create trigger keep_hidden before insert or update on public.travel_logs
  for each row execute function private.keep_hidden('story', 'id', 'visibility');
create trigger keep_hidden before insert or update on public.travel_plans
  for each row execute function private.keep_hidden('plan', 'id', 'visibility');

-- A thing with another number would be another thing, past the lines above.
create function private.keep_id() returns trigger
language plpgsql set search_path to ''
as $$
begin
  if new.id is distinct from old.id and public.is_end_user_request() then
    raise exception 'The id stays' using errcode = '42501';
  end if;
  return new;
end;
$$;
do $$
declare name text;
begin
  foreach name in array array['listings', 'listing_sales', 'jobs', 'rides', 'travel_logs',
    'travel_plans', 'questions', 'question_answers', 'question_comments', 'reviews',
    'employer_reviews', 'member_experiences', 'feedback', 'feedback_comments'] loop
    execute format('create trigger keep_id before update on public.%I
      for each row execute function private.keep_id()', name);
  end loop;
end;
$$;

-- The programs that sort imported jobs do not know what was hidden.
create function private.keep_job_hidden() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if new.listed and exists (select 1 from public.hidden_items h
      where h.item_type in ('job', 'imported_job') and h.item_id = new.id) then
    new.listed := false;
  end if;
  return new;
end;
$$;
create trigger keep_hidden before update on public.jobs
  for each row execute function private.keep_job_hidden();

-- Feedback has no state of its own to switch off, so readers do not get it.
-- And whoever keeps the address of a job or a ride could still open it.
-- Its owner and those who already deal with them go on seeing it.
create function private.hidden_ids(p_type text) returns uuid[]
language sql stable security definer set search_path to ''
as $$
  select coalesce(array_agg(h.item_id), '{}'::uuid[])
  from public.hidden_items h
  where (h.item_type = p_type or (p_type = 'job' and h.item_type = 'imported_job'))
    and (h.owner_id = (select auth.uid())) is not true
    and not (p_type = 'job' and exists (select 1 from public.applications a
      where a.job_id = h.item_id and a.applicant_id = (select auth.uid())))
    and not (p_type = 'ride' and exists (select 1 from public.ride_requests q
      where q.ride_id = h.item_id and q.member_id = (select auth.uid())));
$$;
create policy feedback_not_hidden on public.feedback as restrictive for select
  using (id <> all ((select private.hidden_ids('feedback'))::uuid[]));
create policy feedback_comments_not_hidden on public.feedback_comments as restrictive for select
  using (id <> all ((select private.hidden_ids('feedback_comment'))::uuid[]));
create policy jobs_not_hidden on public.jobs as restrictive for select
  using (id <> all ((select private.hidden_ids('job'))::uuid[]));
create policy rides_not_hidden on public.rides as restrictive for select
  using (id <> all ((select private.hidden_ids('ride'))::uuid[]));

-- Reports use the same way of hiding -------------------------------------------

drop function private.take_down(text, uuid);
drop function public.decide_report(uuid, timestamptz, text, text, boolean);
create function public.decide_report(p_report uuid, p_seen timestamptz, p_status text,
  p_note text default null, p_take_down boolean default false, p_reason text default null)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  item public.reports;
  kind text;
begin
  if p_status is null or p_status not in ('open', 'escalated', 'resolved', 'dismissed') then
    raise exception 'Unknown status' using errcode = '23514';
  end if;
  if p_take_down and p_status <> 'resolved' then
    raise exception 'Taking down resolves the report' using errcode = '23514';
  end if;
  update public.reports set status = p_status, updated_at = clock_timestamp()
  where id = p_report and updated_at = p_seen and status <> p_status
  returning * into item;
  if item.id is null then
    raise exception 'The report has changed' using errcode = 'P0002';
  end if;
  if p_take_down then
    insert into public.report_events (report_id, actor_id, action, note)
    values (p_report, me, 'taken_down', nullif(btrim(p_note), ''));
  end if;
  insert into public.report_events (report_id, actor_id, action, note)
  values (p_report, me, case p_status when 'open' then 'reopened' else p_status end,
          case when not p_take_down then nullif(btrim(p_note), '') end);
  perform private.log_admin(me, 'report_' || p_status, 'report', p_report::text,
    item.target_owner, item.target_type || ': ' || item.reason, p_note);
  if p_take_down then
    if item.target_type = 'employer_review'
       or item.target_type <> all (private.content_types()) then
      raise exception 'cannot_take_down' using errcode = '23514';
    end if;
    kind := case when item.target_type = 'job' and exists (select 1 from public.jobs j
      where j.id = item.target_id and j.source is not null)
      then 'imported_job' else item.target_type end;
    -- Never written down as taken down when it was not.
    if not private.hide_item(me, kind, item.target_id, p_reason)
       and not exists (select 1 from private.site_content(kind) c
                       where c.id = item.target_id and c.state = 'hidden') then
      raise exception 'nothing_to_hide' using errcode = '23514';
    end if;
  end if;
end;
$$;
revoke all on function public.decide_report(uuid, timestamptz, text, text, boolean, text)
  from public, anon;
grant execute on function public.decide_report(uuid, timestamptz, text, text, boolean, text)
  to authenticated, service_role;

-- Decisions made on the older pages belong to the log as well.
create function private.log_decision() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if tg_table_name = 'employer_verification_events' then
    if new.action in ('approved', 'rejected', 'revoked') and new.actor_id is not null then
      perform private.log_admin(new.actor_id, 'employer_' || new.action, 'employer_check',
        new.verification_id::text,
        (select v.member_id from public.employer_verifications v where v.id = new.verification_id),
        new.business, new.reason);
    end if;
  elsif public.is_end_user_request() and new.status is distinct from old.status
        and new.status in ('approved', 'rejected') then
    perform private.log_admin(auth.uid(), 'review_' || new.status, 'employer_review',
      new.id::text, new.author_id,
      (select e.name from public.employers e where e.id = new.employer_id), new.moderator_reason);
  end if;
  return null;
end;
$$;
create trigger log_decision after insert on public.employer_verification_events
  for each row execute function private.log_decision();
create trigger log_decision after update of status on public.employer_reviews
  for each row execute function private.log_decision();

-- What the pages of the administration call -------------------------------------

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'waiting', jsonb_build_object(
      'reports', (select count(*) from public.reports where status in ('open', 'escalated')),
      'employer_checks', (select count(*) from public.employer_verifications where status = 'pending'),
      'employer_reviews', (select count(*) from public.employer_reviews where status = 'pending'),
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

-- An address is found only when it is typed whole, and shown only in the
-- detail of one member.
create function public.admin_members(p_search text default null, p_filter text default 'all',
  p_page integer default 0)
returns table (id uuid, name text, picture text, role text, created_at timestamptz,
               last_login timestamptz, blocked boolean, blocked_until timestamptz,
               open_reports bigint, total bigint)
language plpgsql stable security definer set search_path to ''
as $$
declare q text := lower(nullif(btrim(p_search), ''));
begin
  perform private.require_admin();
  return query
  select u.id, coalesce(nullif(u.display_name, ''), u.name)::text, u.profile_picture::text,
    u.role::text, u.created_at at time zone 'UTC', u.last_login, b.user_id is not null, b.until,
    (select count(*) from public.reports r
     where r.target_owner = u.id and r.status in ('open', 'escalated')),
    count(*) over ()
  from public.users u
  left join public.account_blocks b
    on b.user_id = u.id and (b.until is null or b.until > now())
  where u.deleted_at is null
    and (q is null
         or position(q in lower(concat_ws(' ', u.display_name, u.name))) > 0
         or u.id::text = q
         or exists (select 1 from auth.users a where a.id = u.id and lower(a.email) = q))
    and case p_filter
      when 'blocked' then b.user_id is not null
      when 'admins' then u.role = 'ADMIN'
      when 'reported' then exists (select 1 from public.reports r
        where r.target_owner = u.id and r.status in ('open', 'escalated'))
      when 'new' then u.created_at > now() - interval '7 days'
      else true end
  order by u.created_at desc, u.id
  limit 25 offset 25 * greatest(coalesce(p_page, 0), 0)::bigint;
end;
$$;

create function public.admin_member(p_member uuid) returns jsonb
language plpgsql stable security definer set search_path to ''
as $$
declare found_member jsonb;
begin
  perform private.require_admin();
  select jsonb_build_object(
    'id', u.id,
    'name', coalesce(nullif(u.display_name, ''), u.name),
    'picture', u.profile_picture, 'bio', u.bio, 'location', u.location,
    'role', u.role, 'visible', u.is_visible_in_community,
    'created_at', u.created_at at time zone 'UTC', 'last_login', u.last_login,
    'email', a.email, 'email_confirmed', a.email_confirmed_at is not null,
    'block', (select jsonb_build_object('reason', b.reason, 'until', b.until,
                'created_at', b.created_at)
              from public.account_blocks b
              where b.user_id = u.id and (b.until is null or b.until > now())),
    'content', (select jsonb_object_agg(t, (
        select jsonb_build_object('live', count(*) filter (where c.state in ('live', 'waiting')),
          'hidden', count(*) filter (where c.state = 'hidden'), 'total', count(*))
        from private.site_content(t) c where c.owner_id = u.id))
      from unnest(private.content_types()) t),
    'reports', (select jsonb_build_object('total', count(*),
        'open', count(*) filter (where r.status in ('open', 'escalated')))
      from public.reports r where r.target_owner = u.id),
    'reports_sent', (select count(*) from public.reports r where r.reporter_id = u.id),
    -- Others wait for these, so they have to be known before a block.
    'open_deals', (select count(*) from public.rentals r
        where u.id in (r.owner_id, r.borrower_id)
          and r.status in ('pending', 'approved', 'active', 'returned'))
      + (select count(*) from public.listing_transfers t
         where u.id in (t.seller_id, t.buyer_id) and t.status::text = 'pending'))
  into found_member
  from public.users u left join auth.users a on a.id = u.id
  where u.id = p_member and u.deleted_at is null;
  if found_member is null then
    raise exception 'No such member' using errcode = 'P0002';
  end if;
  return found_member;
end;
$$;

create function public.admin_content(p_type text, p_state text default 'all',
  p_search text default null, p_member uuid default null, p_page integer default 0)
returns table (id uuid, owner_id uuid, owner_name text, title text, body text,
               created_at timestamptz, state text, link text, reason text, total bigint)
language plpgsql stable security definer set search_path to ''
as $$
declare q text := lower(nullif(btrim(p_search), ''));
begin
  perform private.require_admin();
  if p_type is null or p_type <> all (private.content_types()) then
    raise exception 'Unknown type' using errcode = '22023';
  end if;
  return query
  select c.id, c.owner_id, coalesce(nullif(u.display_name, ''), u.name)::text,
    c.title, left(c.body, 2000), c.created_at, c.state, c.link, h.reason, count(*) over ()
  from private.site_content(p_type) c
  left join public.users u on u.id = c.owner_id
  left join public.hidden_items h on h.item_type = p_type and h.item_id = c.id
  where (p_state = 'all' or c.state = p_state)
    and (p_member is null or c.owner_id = p_member)
    and (q is null or position(q in lower(concat_ws(' ', c.title, c.body))) > 0)
  order by c.created_at desc, c.id
  limit 25 offset 25 * greatest(coalesce(p_page, 0), 0)::bigint;
end;
$$;

create function public.admin_hide(p_type text, p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path to ''
as $$
declare me uuid := private.require_admin();
begin
  if p_type is null or p_type <> all (private.content_types()) then
    raise exception 'Unknown type' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) not between 3 and 500 then
    raise exception 'reason_needed' using errcode = '23514';
  end if;
  if not private.hide_item(me, p_type, p_id, btrim(p_reason)) then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
end;
$$;

create function public.admin_restore(p_type text, p_id uuid, p_note text default null)
returns void
language plpgsql security definer set search_path to ''
as $$
declare me uuid := private.require_admin();
begin
  if p_type is null or p_type <> all (private.content_types()) then
    raise exception 'Unknown type' using errcode = '22023';
  end if;
  if not private.restore_item(me, p_type, p_id, p_note) then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
end;
$$;

-- Two administrators at once must not take the rights from each other, so all
-- of this happens one after another, and the caller is asked again inside.
create function private.member_to_manage(p_member uuid) returns public.users
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid;
  them public.users;
begin
  perform private.require_admin();
  perform pg_advisory_xact_lock(hashtextextended('admin_members', 0));
  perform pg_advisory_xact_lock(hashtextextended('member:' || p_member, 0));
  me := auth.uid();
  if not exists (select 1 from public.users u where u.id = me and u.role = 'ADMIN') then
    raise exception 'Only for administrators' using errcode = '42501';
  end if;
  select * into them from public.users u
  where u.id = p_member and u.deleted_at is null for no key update;
  if them.id is null then
    raise exception 'No such member' using errcode = 'P0002';
  end if;
  if them.id = me then
    raise exception 'not_yourself' using errcode = '42501';
  end if;
  return them;
end;
$$;

create function public.admin_block_member(p_member uuid, p_reason text,
  p_days integer default null, p_note text default null, p_hide_content boolean default true)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  them public.users := private.member_to_manage(p_member);
  me uuid := auth.uid();
  why text := btrim(coalesce(p_reason, ''));
  ends timestamptz := case when p_days is not null then now() + make_interval(days => p_days) end;
  kind text;
  item record;
begin
  if them.role = 'ADMIN' then
    raise exception 'is_admin' using errcode = '42501';
  end if;
  if char_length(why) not between 3 and 500 then
    raise exception 'reason_needed' using errcode = '23514';
  end if;
  if p_days is not null and p_days not between 1 and 365 then
    raise exception 'days' using errcode = '23514';
  end if;
  insert into public.account_blocks as b (user_id, reason, until)
  values (p_member, why, ends)
  on conflict (user_id) do update
  set reason = excluded.reason, until = excluded.until, created_at = now();
  perform private.log_admin(me, 'blocked', 'member', p_member::text, p_member,
    coalesce(p_days::text, 'permanent'), concat_ws(' / ', why, nullif(btrim(p_note), '')));

  perform private.act_as_site();
  -- Nobody should wait for somebody who cannot answer. What is lent already
  -- goes on, the other side can close it.
  update public.listing_transfers set status = 'cancelled'
  where status::text = 'pending' and p_member in (buyer_id, seller_id);
  update public.listing_offers set status = 'cancelled'
  where buyer_id = p_member and status::text = 'pending';
  for item in
    select r.id, case when r.owner_id = p_member then r.borrower_id else r.owner_id end as other
    from public.rentals r
    where p_member in (r.owner_id, r.borrower_id) and r.status in ('pending', 'approved')
    order by r.id
  loop
    perform private.drop_rental(item.id, 'cancelled', 'rental_cancelled', array[item.other]);
  end loop;
  update public.ride_requests set status = 'withdrawn'
  where member_id = p_member and status in ('pending', 'accepted');

  if p_hide_content then
    foreach kind in array private.content_types() loop
      for item in
        select c.id from private.site_content(kind) c
        where c.owner_id = p_member and c.state in ('live', 'waiting') order by c.id
      loop
        perform private.hide_item(me, kind, item.id, why, true);
      end loop;
    end loop;
    if them.is_visible_in_community then
      update public.users set is_visible_in_community = false where id = p_member;
      insert into public.hidden_items (item_type, item_id, owner_id, reason, with_account)
      values ('member', p_member, p_member, why, true)
      on conflict (item_type, item_id) do nothing;
    end if;
  end if;
  perform public.notify_member(p_member, 'account_block', 'account_blocked',
    jsonb_build_object('reason', why), '/contact');
end;
$$;

create function private.lift_block(p_actor uuid, p_member uuid, p_note text) returns void
language plpgsql security definer set search_path to ''
as $$
declare item record;
begin
  delete from public.account_blocks where user_id = p_member;
  if not found then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  perform private.log_admin(p_actor, 'unblocked', 'member', p_member::text, p_member, null, p_note);
  perform private.act_as_site();
  for item in
    select h.item_type, h.item_id from public.hidden_items h
    where h.owner_id = p_member and h.with_account and h.item_type not in ('member', 'ride')
    order by h.item_type, h.item_id
  loop
    perform private.restore_item(p_actor, item.item_type, item.item_id, null, true);
  end loop;
  delete from public.hidden_items where item_type = 'member' and item_id = p_member;
  if found then
    update public.users set is_visible_in_community = true where id = p_member;
  end if;
  update public.hidden_items set with_account = false
  where owner_id = p_member and with_account;
  perform public.notify_member(p_member, 'account_block', 'account_unblocked', '{}'::jsonb, '/');
end;
$$;

create function public.admin_unblock_member(p_member uuid, p_note text default null)
returns void
language plpgsql security definer set search_path to ''
as $$
declare me uuid;
begin
  perform private.member_to_manage(p_member);
  me := auth.uid();
  perform private.lift_block(me, p_member, p_note);
end;
$$;

-- Once a day: blocks that ran out, and the oldest part of the log.
create function public.run_admin_schedule() returns integer
language plpgsql security definer set search_path to ''
as $$
declare
  member uuid;
  done integer := 0;
begin
  for member in select b.user_id from public.account_blocks b
                where b.until <= now() order by b.user_id for update skip locked
  loop
    perform private.lift_block(null, member, null);
    done := done + 1;
  end loop;
  delete from public.admin_log where created_at < now() - interval '3 years';
  return done;
end;
$$;

create function public.admin_set_role(p_member uuid, p_role text, p_note text default null)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  them public.users := private.member_to_manage(p_member);
  me uuid := auth.uid();
begin
  if p_role is null or p_role not in ('USER', 'ADMIN') then
    raise exception 'Unknown role' using errcode = '22023';
  end if;
  if them.role = p_role then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  if p_role = 'ADMIN' and (private.is_account_blocked(p_member) or not exists (
       select 1 from auth.users a where a.id = p_member and a.email_confirmed_at is not null)) then
    raise exception 'not_trusted' using errcode = '23514';
  end if;
  perform private.log_admin(me, 'role_changed', 'member', p_member::text, p_member,
    them.role || ' > ' || p_role, p_note);
  perform private.act_as_site();
  update public.users set role = p_role where id = p_member;
  -- The others learn about a new administrator, in case it was not one of them.
  perform public.notify_member(u.id, 'admin_role', 'admin_role', '{}'::jsonb, '/admin/log')
  from public.users u where u.role = 'ADMIN' and u.deleted_at is null and u.id <> me;
end;
$$;

-- Somebody has to remain, also when administrators delete their accounts.
create function private.keep_an_admin() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('admin_members', 0));
  if not exists (select 1 from public.users u
                 where u.role = 'ADMIN' and u.deleted_at is null and u.id <> old.id) then
    raise exception 'last_admin' using errcode = '23514';
  end if;
  return old;
end;
$$;
create trigger keep_an_admin before delete on public.users
  for each row when (old.role = 'ADMIN') execute function private.keep_an_admin();

-- An offensive picture or text of a profile. It cannot be put back.
create function public.admin_clean_profile(p_member uuid, p_parts text[], p_reason text)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  them public.users := private.member_to_manage(p_member);
  me uuid := auth.uid();
begin
  if p_parts is null or cardinality(p_parts) = 0
     or not p_parts <@ array['picture', 'bio', 'name'] then
    raise exception 'Unknown part' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) not between 3 and 500 then
    raise exception 'reason_needed' using errcode = '23514';
  end if;
  perform private.log_admin(me, 'profile_cleaned', 'member', p_member::text, p_member,
    array_to_string(p_parts, ', '), p_reason);
  perform private.act_as_site();
  update public.users u set
    profile_picture = case when 'picture' = any (p_parts) then null else u.profile_picture end,
    bio = case when 'bio' = any (p_parts) then null else u.bio end,
    display_name = case when 'name' = any (p_parts) then null else u.display_name end,
    first_name = case when 'name' = any (p_parts) then null else u.first_name end,
    last_name = case when 'name' = any (p_parts) then null else u.last_name end,
    name = case when 'name' = any (p_parts) then 'Member' else u.name end
  where u.id = p_member;
  perform public.notify_member(p_member, 'profile_cleaned', 'profile_cleaned',
    jsonb_build_object('reason', btrim(p_reason)), '/me/profile');
end;
$$;

create function public.admin_messages(p_status text default 'pending', p_page integer default 0)
returns table (id uuid, name text, email text, subject text, message text, status text,
               user_id uuid, created_at timestamptz, total bigint)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query
  select c.id, c.name, c.email, c.subject, c.message, c.status,
    (select u.id from public.users u where u.id = c.user_id), c.created_at, count(*) over ()
  from public.contact_submissions c
  where p_status = 'all' or c.status = p_status
  order by c.created_at desc, c.id
  limit 25 offset 25 * greatest(coalesce(p_page, 0), 0)::bigint;
end;
$$;

-- 'deleted' removes the message with the address in it.
create function public.admin_set_message(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  sender uuid;
begin
  if p_status = 'deleted' then
    delete from public.contact_submissions c where c.id = p_id returning c.user_id into sender;
  elsif p_status in ('pending', 'read', 'responded') then
    update public.contact_submissions c set status = p_status
    where c.id = p_id and c.status is distinct from p_status returning c.user_id into sender;
  else
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  if not found then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  perform private.log_admin(me, 'message_' || p_status, 'message', p_id::text, sender);
end;
$$;

create function public.admin_feedback(p_state text default 'open', p_page integer default 0)
returns table (id uuid, user_id uuid, user_name text, type text, category text, title text,
               description text, status text, page_url text, created_at timestamptz,
               votes bigint, comments bigint, hidden boolean, total bigint)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query
  select f.id, f.user_id, coalesce(nullif(u.display_name, ''), u.name)::text, f.type,
    f.category, f.title, f.description, lower(f.status), f.url, f.created_at,
    (select count(*) from public.feedback_votes v where v.feedback_id = f.id),
    (select count(*) from public.feedback_comments c where c.feedback_id = f.id),
    exists (select 1 from public.hidden_items h
            where h.item_type = 'feedback' and h.item_id = f.id),
    count(*) over ()
  from public.feedback f left join public.users u on u.id = f.user_id
  where p_state = 'all'
     or (lower(f.status) in ('completed', 'rejected', 'duplicate', 'resolved', 'closed'))
        = (p_state = 'closed')
  order by f.created_at desc, f.id
  limit 25 offset 25 * greatest(coalesce(p_page, 0), 0)::bigint;
end;
$$;

create function public.admin_set_feedback(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  item record;
begin
  if p_status is null or p_status not in ('open', 'under-review', 'planned', 'in-progress',
       'completed', 'rejected', 'duplicate') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  update public.feedback f set status = p_status
  where f.id = p_id and lower(f.status) is distinct from p_status
  returning f.user_id, f.title into item;
  if not found then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  perform private.log_admin(me, 'feedback_status', 'feedback', p_id::text, item.user_id,
    item.title, p_status);
end;
$$;

create function public.admin_history(p_member uuid default null, p_page integer default 0)
returns table (id bigint, actor_id uuid, actor_name text, action text, target_type text,
               target_id text, member_id uuid, member_name text, title text, note text,
               created_at timestamptz, total bigint)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query
  select l.id, l.actor_id, coalesce(nullif(a.display_name, ''), a.name)::text, l.action,
    l.target_type, l.target_id, l.member_id,
    coalesce(nullif(m.display_name, ''), m.name)::text, l.title, l.note, l.created_at,
    count(*) over ()
  from public.admin_log l
  left join public.users a on a.id = l.actor_id
  left join public.users m on m.id = l.member_id
  where p_member is null or l.member_id = p_member
  order by l.id desc
  limit 50 offset 50 * greatest(coalesce(p_page, 0), 0)::bigint;
end;
$$;

-- A secret link to a trip is a way to publish too.
create or replace function public.shared_trip(p_secret text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
  select jsonb_build_object(
    'title', p.title, 'by', coalesce(u.display_name, u.name),
    'start_date', p.start_date, 'end_date', p.end_date,
    'destinations', p.destinations, 'notes', p.notes,
    'expires_at', l.expires_at,
    'changed_at', greatest(p.updated_at, (select max(s.updated_at)
      from public.travel_plan_stops s where s.plan_id = p.id)),
    'stops', coalesce((select jsonb_agg(jsonb_build_object(
        'day', s.day, 'title', s.title, 'place', s.place, 'note', s.note)
        order by s.position, s.id)
      from public.travel_plan_stops s where s.plan_id = p.id), '[]'::jsonb))
  from private.link_of(p_secret, 'share') l
  join public.travel_plans p on p.id = l.plan_id
  join public.users u on u.id = p.owner_id and u.deleted_at is null
  where not private.is_account_blocked(p.owner_id)
    and not exists (select 1 from public.hidden_items h
      where h.item_type = 'plan' and h.item_id = p.id);
$$;

-- Rights ----------------------------------------------------------------------

-- A new function is open to everybody until it is closed.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as name, n.nspname, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and (p.proname like 'admin\_%' or p.proname = 'run_admin_schedule'))
       or (n.nspname = 'private' and p.proname in ('require_admin', 'log_admin',
             'is_account_blocked', 'refuse_blocked_account', 'blocked_keep_profile',
             'site_content', 'content_types', 'act_as_site', 'hide_item', 'restore_item',
             'keep_hidden', 'keep_id', 'keep_job_hidden', 'hidden_ids', 'keep_an_admin', 'log_decision', 'member_to_manage',
             'lift_block'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.name);
    if f.proname like 'admin\_%' then
      execute format('grant execute on function %s to authenticated', f.name);
    end if;
  end loop;
end;
$$;
-- The policies above ask these two.
grant execute on function private.hidden_ids(text) to anon, authenticated;
grant execute on function private.is_account_blocked(uuid) to authenticated;
revoke all on function public.run_admin_schedule() from service_role;

-- Nobody changes a role past admin_set_role, not even an administrator.
create or replace function public.guard_users_write() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.id is distinct from auth.uid() then
      raise exception 'A profile can only be created for the signed-in user'
        using errcode = '42501';
    end if;
    -- Nobody starts with elevated rights.
    if new.role is not null and upper(new.role::text) <> 'USER' then
      raise exception 'A new profile cannot request an elevated role'
        using errcode = '42501';
    end if;
    return new;
  end if;
  if new.id is distinct from old.id then
    raise exception 'The profile id cannot be changed' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    raise exception 'A role is changed in the administration' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop policy if exists "Admins can update all profiles" on public.users;
drop policy if exists "Admins can manage all travel logs" on public.travel_logs;
drop policy if exists "Admins can manage reviews" on public.reviews;
drop policy if exists "Admins can update feedback" on public.feedback;

-- Notifications ------------------------------------------------------------------

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in ('offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected', 'transfer_confirmed',
    'transfer_completed', 'transfer_cancelled', 'message_new', 'application_new',
    'application_status', 'plan_shared', 'job_expiring', 'job_closed', 'listing_match',
    'ride_request', 'ride_accepted', 'ride_declined', 'ride_cancelled', 'ride_withdrawn',
    'review_pending', 'report_new', 'rental_request', 'rental_changed', 'rental_approved',
    'rental_declined', 'rental_cancelled', 'rental_expired', 'rental_active',
    'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends', 'rental_overdue',
    'rental_match', 'job_match', 'ride_match', 'verification_new', 'verification_done',
    'answer_new', 'answer_accepted', 'content_hidden', 'content_restored', 'content_released',
    'account_blocked', 'account_unblocked', 'profile_cleaned', 'admin_role'));

-- A member gets what was decided about them, with the reasons they were told.
create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path to ''
as $$
begin
  return private.export_my_data_base()
    || private.export_more((select auth.uid()))
    || jsonb_build_object(
      'listing_vins', (
        select jsonb_agg(to_jsonb(v)) from public.listing_vins v
        join public.listings l on l.id = v.listing_id
        where l.owner_id = (select auth.uid())),
      'account_block', (select to_jsonb(b) from public.account_blocks b
        where b.user_id = (select auth.uid())),
      'hidden_by_moderators', (
        select jsonb_agg(jsonb_build_object('type', h.item_type, 'title', h.title,
          'reason', h.reason, 'created_at', h.created_at))
        from public.hidden_items h where h.owner_id = (select auth.uid())));
end;
$$;
