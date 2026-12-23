-- People on a travel plan are members, not typed e-mail addresses.
--
-- The form stored whatever was typed. An address never gave its owner access
-- to the plan, and on a public plan everybody could read it. Addresses of
-- members become those members; the rest is removed from public plans here
-- and refused from now on.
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
    order by 1 limit 50
  );
  return new;
end;
$$;

update public.travel_plans p
set participant_ids = array(
  select distinct coalesce(u.id::text, entry)
  from unnest(p.participant_ids::text[]) entry
  left join public.users u on lower(u.email) = lower(btrim(entry))
  where u.id is not null or entry not like '%@%' or p.visibility <> 'PUBLIC'
)
where exists (select 1 from unnest(p.participant_ids::text[]) e where e like '%@%');

drop trigger if exists guard_travel_plan_participants on public.travel_plans;
create trigger guard_travel_plan_participants
  before insert or update of participant_ids, visibility on public.travel_plans
  for each row execute function public.guard_travel_plan_participants();

-- Tell them. The kind joins the ones from migration 20261224000009.
alter table public.member_notifications
  drop constraint if exists member_notifications_kind_check;
alter table public.member_notifications
  add constraint member_notifications_kind_check check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected',
    'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared'
  ));

create or replace function public.notify_plan_shared()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare member text;
begin
  foreach member in array coalesce(new.participant_ids::text[], '{}')
  loop
    if tg_op = 'INSERT' or not (member = any (coalesce(old.participant_ids::text[], '{}'))) then
      perform public.notify_member(member::uuid, 'plan:' || new.id, 'plan_shared',
        jsonb_build_object('title', left(new.title, 120)), '/travel/' || new.id);
    end if;
  end loop;
  return null;
end;
$$;
drop trigger if exists notify_plan_shared on public.travel_plans;
create trigger notify_plan_shared
  after insert or update of participant_ids on public.travel_plans
  for each row execute function public.notify_plan_shared();

revoke all on function public.guard_travel_plan_participants() from public, anon, authenticated;
revoke all on function public.notify_plan_shared() from public, anon, authenticated;
