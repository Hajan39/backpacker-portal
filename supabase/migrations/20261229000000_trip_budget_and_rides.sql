-- What a trip costs and which rides belong to it.
--
-- The budget is what people agree on before they go. It holds no payments, no
-- debts and nothing about single members. A ride is only linked: town, time,
-- seats and price are always read from public.rides, under the rules of that
-- table, so a member sees a linked ride exactly when they could open it.
-- Both are for the people on the plan. A link to read shows them only when the
-- owner says so, and never how the members settle.
--
-- Back: drop the two functions and tables, and put back shared_trip and
-- export_more from 20261226100000 and 20261226550000. The budgets are lost then.

create table public.travel_plan_budgets (
  plan_id uuid primary key references public.travel_plans(id) on delete cascade,
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  total numeric(12, 2) check (total >= 0),
  per_person numeric(12, 2) check (per_person >= 0),
  split text not null check (split in ('equal', 'own', 'agreed')),
  shared_costs text check (char_length(shared_costs) between 1 and 1000),
  own_costs text check (char_length(own_costs) between 1 and 1000),
  deposit numeric(12, 2) check (deposit >= 0),
  deposit_due date,
  -- Account numbers and the like: for members only, never in a link.
  settling text check (char_length(settling) between 1 and 1000),
  note text check (char_length(note) between 1 and 1000),
  in_links boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.travel_plan_rides (
  plan_id uuid not null references public.travel_plans(id) on delete cascade,
  ride_id uuid not null references public.rides(id) on delete cascade,
  in_links boolean not null default false,
  added_at timestamptz not null default now(),
  primary key (plan_id, ride_id)
);
create index travel_plan_rides_ride on public.travel_plan_rides (ride_id);

alter table public.travel_plan_budgets enable row level security;
alter table public.travel_plan_rides enable row level security;
revoke all on public.travel_plan_budgets, public.travel_plan_rides from public, anon, authenticated;
grant select on public.travel_plan_budgets, public.travel_plan_rides to authenticated;
create policy travel_plan_budgets_select on public.travel_plan_budgets
  for select to authenticated using (plan_id in (select private.my_plans()));
create policy travel_plan_rides_select on public.travel_plan_rides
  for select to authenticated using (plan_id in (select private.my_plans()));

create trigger refuse_blocked_account before insert or update or delete on public.travel_plan_budgets
  for each statement execute function private.refuse_blocked_account();
create trigger refuse_blocked_account before insert or update or delete on public.travel_plan_rides
  for each statement execute function private.refuse_blocked_account();
create trigger limit_row_size before insert or update on public.travel_plan_budgets
  for each row execute function private.limit_row_size('20000');

alter table public.travel_plan_changes drop constraint travel_plan_changes_action_check;
alter table public.travel_plan_changes add constraint travel_plan_changes_action_check
  check (action in ('stop_added', 'stop_changed', 'stop_moved', 'stop_removed', 'plan_changed',
    'member_added', 'member_role', 'member_removed', 'member_joined', 'member_left',
    'budget_changed', 'ride_added', 'ride_removed'));

-- p_seen is when the budget the owner was looking at was saved, null for none.
-- With nothing filled in the budget goes away.
create function public.save_plan_budget(
  p_plan uuid, p_seen timestamptz, p_currency text, p_split text,
  p_total numeric default null, p_per_person numeric default null,
  p_shared_costs text default null, p_own_costs text default null,
  p_deposit numeric default null, p_deposit_due date default null,
  p_settling text default null, p_note text default null, p_in_links boolean default false
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  new public.travel_plan_budgets;
begin
  if private.lock_plan(p_plan) is distinct from 'owner' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform public.count_write(auth.uid()::text, 'plan_budget', 60, 200);
  if (select b.updated_at from public.travel_plan_budgets b where b.plan_id = p_plan)
     is distinct from p_seen then
    raise exception 'Changed in another window' using errcode = 'PT409';
  end if;
  new := row(p_plan, p_currency, p_total, p_per_person, p_split,
    nullif(btrim(p_shared_costs), ''), nullif(btrim(p_own_costs), ''),
    p_deposit, case when p_deposit is not null then p_deposit_due end,
    nullif(btrim(p_settling), ''), nullif(btrim(p_note), ''),
    coalesce(p_in_links, false), clock_timestamp())::public.travel_plan_budgets;
  delete from public.travel_plan_budgets b where b.plan_id = p_plan;
  if num_nonnulls(new.total, new.per_person, new.shared_costs, new.own_costs,
                  new.deposit, new.settling, new.note) > 0 then
    insert into public.travel_plan_budgets select (new).*;
  end if;
  perform private.plan_change(p_plan, 'budget_changed', null);
end;
$$;

-- No answer about links takes the ride off the plan, like no role in set_plan_member.
create function public.set_plan_ride(p_plan uuid, p_ride uuid, p_in_links boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.lock_plan(p_plan) is distinct from 'owner' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform public.count_write(auth.uid()::text, 'plan_rides', 100, 300);
  if p_in_links is null then
    delete from public.travel_plan_rides r where r.plan_id = p_plan and r.ride_id = p_ride;
    if found then
      perform private.plan_change(p_plan, 'ride_removed', null);
    end if;
    return;
  end if;
  update public.travel_plan_rides r set in_links = p_in_links
  where r.plan_id = p_plan and r.ride_id = p_ride;
  if found then
    return;
  end if;
  -- Only a ride that is still to come and that the owner can open.
  if not exists (
    select 1 from public.rides r
    where r.id = p_ride and r.cancelled_at is null
      and r.departure_date >= public.earliest_today()
      and public.ride_visible(r.id, r.driver_id, r.departure_date)
      and r.id <> all (private.hidden_ids('ride'))
  ) then
    raise exception 'No such ride' using errcode = 'P0002';
  end if;
  if (select count(*) from public.travel_plan_rides r where r.plan_id = p_plan) >= 20 then
    raise exception 'Too many rides' using errcode = '54000';
  end if;
  insert into public.travel_plan_rides (plan_id, ride_id, in_links)
  values (p_plan, p_ride, p_in_links);
  -- Without its towns: the history outlives the ride.
  perform private.plan_change(p_plan, 'ride_added', null);
end;
$$;

revoke all on function public.save_plan_budget(uuid, timestamptz, text, text, numeric, numeric,
  text, text, numeric, date, text, text, boolean) from public, anon;
grant execute on function public.save_plan_budget(uuid, timestamptz, text, text, numeric, numeric,
  text, text, numeric, date, text, text, boolean) to authenticated;
revoke all on function public.set_plan_ride(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_plan_ride(uuid, uuid, boolean) to authenticated;

-- As in 20261226100000, with the budget and the rides the owner put into links.
create or replace function public.shared_trip(p_secret text)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object(
    'title', p.title, 'by', coalesce(u.display_name, u.name),
    'start_date', p.start_date, 'end_date', p.end_date,
    'destinations', p.destinations, 'notes', p.notes,
    'expires_at', l.expires_at,
    'changed_at', greatest(p.updated_at,
      (select max(s.updated_at) from public.travel_plan_stops s where s.plan_id = p.id),
      (select b.updated_at from public.travel_plan_budgets b
       where b.plan_id = p.id and b.in_links)),
    'budget', (select jsonb_build_object(
        'currency', b.currency, 'total', b.total, 'per_person', b.per_person,
        'split', b.split, 'shared_costs', b.shared_costs, 'own_costs', b.own_costs,
        'deposit', b.deposit, 'deposit_due', b.deposit_due, 'note', b.note)
      from public.travel_plan_budgets b where b.plan_id = p.id and b.in_links),
    -- As it is now, without who drives, the note and the address of the ride.
    'rides', coalesce((select jsonb_agg(jsonb_build_object(
        'from_town', r.from_town, 'to_town', r.to_town, 'country_code', r.country_code,
        'departure_date', r.departure_date, 'departure_time', r.departure_time,
        'seats', r.seats, 'seats_taken', r.seats_taken,
        'contribution', r.contribution, 'currency', r.currency)
        order by r.departure_date, r.departure_time, r.id)
      from public.travel_plan_rides x
      join public.rides r on r.id = x.ride_id
      join public.users d on d.id = r.driver_id and d.deleted_at is null
      where x.plan_id = p.id and x.in_links and r.cancelled_at is null
        and r.departure_date >= public.earliest_today()
        and not public.members_blocked(r.driver_id, p.owner_id)
        and not private.is_account_blocked(r.driver_id)
        and not exists (select 1 from public.hidden_items h
          where h.item_type = 'ride' and h.item_id = r.id)), '[]'::jsonb),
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
$function$;

-- As in 20261226550000, with the budgets and rides of the own plans.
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
    'answer_votes', (select jsonb_agg(x.answer_id) from public.answer_votes x where x.member_id = me)
  );
$function$;
