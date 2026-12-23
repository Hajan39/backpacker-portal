-- =====================================================================
-- Blocking: neither side can contact the other any more
-- =====================================================================
create table if not exists public.member_blocks (
  blocker_id uuid not null references public.users(id) on delete cascade,
  blocked_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists member_blocks_blocked on public.member_blocks (blocked_id);
alter table public.member_blocks enable row level security;
revoke all on public.member_blocks from public, anon, authenticated;
grant select, insert, delete on public.member_blocks to authenticated;
grant all on public.member_blocks to service_role;

-- Only the one who blocks can see it. The other side is never told.
drop policy if exists member_blocks_own on public.member_blocks;
create policy member_blocks_own on public.member_blocks
  for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

create or replace function public.members_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.member_blocks m
    where (m.blocker_id = a and m.blocked_id = b)
       or (m.blocker_id = b and m.blocked_id = a)
  );
$$;
revoke all on function public.members_blocked(uuid, uuid) from public, anon, authenticated;

-- Names for the list in the settings, also of members who hide their profile.
create or replace function public.my_blocked_members()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, coalesce(nullif(u.display_name, ''), u.name)
  from public.member_blocks m join public.users u on u.id = m.blocked_id
  where m.blocker_id = auth.uid()
  order by m.created_at desc;
$$;
revoke all on function public.my_blocked_members() from public, anon;
grant execute on function public.my_blocked_members() to authenticated;

create or replace function public.refuse_blocked_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  others uuid[];
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  if tg_table_name = 'messages' then
    select array_agg(p::uuid) into others
    from public.conversations c, unnest(c.participant_ids::text[]) p
    where c.id = new.conversation_id;
  elsif tg_table_name = 'conversations' then
    others := new.participant_ids::text[]::uuid[];
  elsif tg_table_name = 'listing_offers' then
    others := array[new.buyer_id]
      || array(select l.owner_id from public.listings l where l.id = new.listing_id);
  elsif tg_table_name = 'applications' then
    others := array(select j.author_id from public.jobs j where j.id = new.job_id);
  end if;
  if exists (
    select 1 from unnest(others) o where o <> me and public.members_blocked(me, o)
  ) then
    raise exception 'You cannot contact this member' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.refuse_blocked_contact() from public, anon, authenticated;

drop trigger if exists refuse_blocked_contact on public.messages;
create trigger refuse_blocked_contact
  before insert or update of text, attachments on public.messages
  for each row execute function public.refuse_blocked_contact();
drop trigger if exists refuse_blocked_contact on public.conversations;
create trigger refuse_blocked_contact
  before insert on public.conversations
  for each row execute function public.refuse_blocked_contact();
-- Rejecting or withdrawing an offer stays possible.
drop trigger if exists refuse_blocked_contact on public.listing_offers;
create trigger refuse_blocked_contact
  before insert or update of offered_price, currency, message, counter_price, counter_message
  on public.listing_offers
  for each row execute function public.refuse_blocked_contact();
drop trigger if exists refuse_blocked_contact on public.applications;
create trigger refuse_blocked_contact
  before insert or update of cover_letter, resume_url on public.applications
  for each row execute function public.refuse_blocked_contact();

create or replace function public.guard_travel_plan_participants()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.participant_ids := array(
    select distinct u.id::text from public.users u
    where u.deleted_at is null and u.id <> new.owner_id
      and u.id::text = any (new.participant_ids::text[])
      and not public.members_blocked(u.id, new.owner_id)
    order by 1 limit 50
  );
  return new;
end;
$$;

-- =====================================================================
-- Removing a job somebody applied for
-- =====================================================================
alter table public.jobs add column if not exists closed_at timestamptz;
comment on column public.jobs.closed_at is
  'The author removed the ad. It stays for its applicants until the cleanup.';

alter table public.member_notifications
  drop constraint if exists member_notifications_kind_check;
alter table public.member_notifications
  add constraint member_notifications_kind_check check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared',
    'job_expiring', 'job_closed'
  ));

create or replace function public.remove_job(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  job record;
  applicant uuid;
begin
  select j.id, j.author_id, j.closed_at, left(j.title, 120) as title into job
  from public.jobs j
  where j.id = p_job_id and (
    j.author_id = auth.uid()
    or exists (select 1 from public.users u
               where u.id = auth.uid() and upper(u.role::text) = 'ADMIN')
  )
  for update;
  if job.id is null then
    raise exception 'Job not found' using errcode = '42501';
  end if;

  if not exists (select 1 from public.applications a where a.job_id = job.id) then
    delete from public.jobs j where j.id = job.id;
    return;
  end if;
  if job.closed_at is not null then
    return;
  end if;
  -- The date takes the ad off every public list.
  update public.jobs j
  set closed_at = now(), valid_until = current_date - 1
  where j.id = job.id;
  for applicant in
    select a.applicant_id from public.applications a
    where a.job_id = job.id and upper(a.status) = 'PENDING'
  loop
    perform public.notify_member(applicant, 'job_closed:' || job.id, 'job_closed',
      jsonb_build_object('title', job.title), '/me/applications');
  end loop;
end;
$$;
revoke all on function public.remove_job(uuid) from public, anon;
grant execute on function public.remove_job(uuid) to authenticated;

-- The same promise for whoever calls the database directly.
create or replace function public.jobs_keep_applications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_end_user_request()
     and exists (select 1 from public.applications a where a.job_id = old.id) then
    raise exception 'A job with applications can only be closed' using errcode = '42501';
  end if;
  return old;
end;
$$;
revoke all on function public.jobs_keep_applications() from public, anon, authenticated;
drop trigger if exists jobs_keep_applications on public.jobs;
create trigger jobs_keep_applications
  before delete on public.jobs
  for each row execute function public.jobs_keep_applications();

create or replace function public.jobs_stay_closed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_end_user_request() then
    raise exception 'This job was removed' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.jobs_stay_closed() from public, anon, authenticated;
drop trigger if exists jobs_stay_closed on public.jobs;
create trigger jobs_stay_closed
  before update on public.jobs
  for each row when (old.closed_at is not null)
  execute function public.jobs_stay_closed();

create or replace function public.applications_need_open_job()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_end_user_request() and exists (
    select 1 from public.jobs j
    where j.id = new.job_id
      and (j.closed_at is not null or j.valid_until < current_date)
  ) then
    raise exception 'This job is no longer open' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.applications_need_open_job() from public, anon, authenticated;
drop trigger if exists applications_need_open_job on public.applications;
create trigger applications_need_open_job
  before insert on public.applications
  for each row execute function public.applications_need_open_job();
