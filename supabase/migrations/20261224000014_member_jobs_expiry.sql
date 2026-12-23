-- A member's ad used to be deleted without warning on the day it expired,
-- together with every application. Now it only leaves the public lists, and the
-- author hears about it a few days earlier.

create or replace function public.job_facets()
returns table (facet text, value text, jobs bigint)
language sql
stable
set search_path = public
as $$
  with open_jobs as (
    select j.country, j.category, j.perks from public.jobs j
    where j.listed and (j.valid_until is null or j.valid_until >= current_date)
  )
  select 'country', o.country, count(*) from open_jobs o
  where o.country is not null group by o.country
  union all
  select 'category', o.category, count(*) from open_jobs o group by o.category
  union all
  select 'perk', p.perk, count(*) from open_jobs o, unnest(o.perks) as p(perk)
  group by p.perk;
$$;

alter table public.member_notifications
  drop constraint if exists member_notifications_kind_check;
alter table public.member_notifications
  add constraint member_notifications_kind_check check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared',
    'job_expiring'
  ));

-- Run daily by the "Cleanup Expired Jobs" workflow. One reminder per expiry
-- date, so an extended ad gets a new one next time.
create or replace function public.remind_expiring_jobs()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  job record;
  reminded integer := 0;
begin
  for job in
    select j.id, j.author_id, left(j.title, 120) as title,
      'job_expiring:' || j.id || ':' || j.valid_until as subject
    from public.jobs j
    where j.source is null and j.author_id is not null
      and j.valid_until between current_date and current_date + 5
  loop
    if not exists (
      select 1 from public.member_notifications n
      where n.user_id = job.author_id and n.subject = job.subject
    ) then
      perform public.notify_member(job.author_id, job.subject, 'job_expiring',
        jsonb_build_object('title', job.title), '/me/jobs');
      reminded := reminded + 1;
    end if;
  end loop;
  return reminded;
end;
$$;
revoke all on function public.remind_expiring_jobs() from public, anon, authenticated;
