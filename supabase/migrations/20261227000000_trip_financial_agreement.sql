-- Financial expectations for a trip. Actual expenses and member balances are
-- deliberately out of scope here and must never be exposed by a public share link.
create table public.travel_plan_finances (
  plan_id uuid primary key references public.travel_plans(id) on delete cascade,
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  estimated_total numeric(12, 2) check (estimated_total is null or estimated_total >= 0),
  estimated_per_person numeric(12, 2) check (estimated_per_person is null or estimated_per_person >= 0),
  split_method text not null default 'equal'
    check (split_method in ('equal', 'individual', 'agreed')),
  shared_costs text check (shared_costs is null or char_length(shared_costs) <= 1000),
  individual_costs text check (individual_costs is null or char_length(individual_costs) <= 1000),
  deposit_amount numeric(12, 2) check (deposit_amount is null or deposit_amount >= 0),
  deposit_due date,
  settlement_note text check (settlement_note is null or char_length(settlement_note) <= 1000),
  public_note text check (public_note is null or char_length(public_note) <= 1000),
  share_budget boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.travel_plan_finances enable row level security;
revoke all on public.travel_plan_finances from public, anon, authenticated;
grant select on public.travel_plan_finances to authenticated;
create policy travel_plan_finances_members_select on public.travel_plan_finances
  for select to authenticated using (plan_id in (select private.my_plans()));

alter table public.travel_plan_changes
  drop constraint if exists travel_plan_changes_action_check;
alter table public.travel_plan_changes
  add constraint travel_plan_changes_action_check check (action in (
    'stop_added', 'stop_changed', 'stop_moved', 'stop_removed', 'plan_changed',
    'member_added', 'member_role', 'member_removed', 'member_joined', 'member_left',
    'finance_changed'
  ));

create function public.save_trip_finances(
  p_plan uuid,
  p_currency text,
  p_estimated_total numeric default null,
  p_estimated_per_person numeric default null,
  p_split_method text default 'equal',
  p_shared_costs text default null,
  p_individual_costs text default null,
  p_deposit_amount numeric default null,
  p_deposit_due date default null,
  p_settlement_note text default null,
  p_public_note text default null,
  p_share_budget boolean default false
) returns void
language plpgsql security definer set search_path = '' as $$
declare access text;
begin
  access := private.lock_plan(p_plan);
  -- Financial commitments and anonymous sharing are controlled by the plan owner.
  if access is distinct from 'owner' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if p_currency !~ '^[A-Z]{3}$'
     or p_split_method not in ('equal', 'individual', 'agreed')
     or p_estimated_total < 0 or p_estimated_per_person < 0
     or p_deposit_amount < 0
     or char_length(coalesce(p_shared_costs, '')) > 1000
     or char_length(coalesce(p_individual_costs, '')) > 1000
     or char_length(coalesce(p_settlement_note, '')) > 1000
     or char_length(coalesce(p_public_note, '')) > 1000 then
    raise exception 'Invalid trip finances' using errcode = '22023';
  end if;
  perform public.count_write(auth.uid()::text, 'trip_finances', 100, 300);
  insert into public.travel_plan_finances (
    plan_id, currency, estimated_total, estimated_per_person, split_method,
    shared_costs, individual_costs, deposit_amount, deposit_due,
    settlement_note, public_note, share_budget, updated_at
  ) values (
    p_plan, p_currency, p_estimated_total, p_estimated_per_person, p_split_method,
    nullif(btrim(p_shared_costs), ''), nullif(btrim(p_individual_costs), ''),
    p_deposit_amount, p_deposit_due, nullif(btrim(p_settlement_note), ''),
    nullif(btrim(p_public_note), ''), coalesce(p_share_budget, false), now()
  )
  on conflict (plan_id) do update set
    currency = excluded.currency,
    estimated_total = excluded.estimated_total,
    estimated_per_person = excluded.estimated_per_person,
    split_method = excluded.split_method,
    shared_costs = excluded.shared_costs,
    individual_costs = excluded.individual_costs,
    deposit_amount = excluded.deposit_amount,
    deposit_due = excluded.deposit_due,
    settlement_note = excluded.settlement_note,
    public_note = excluded.public_note,
    share_budget = excluded.share_budget,
    updated_at = now();
  perform private.plan_change(p_plan, 'finance_changed', 'Trip finances',
    array['budget', 'cost_agreement', 'sharing']);
end;
$$;

revoke all on function public.save_trip_finances(
  uuid, text, numeric, numeric, text, text, text, numeric, date, text, text, boolean
) from public, anon;
grant execute on function public.save_trip_finances(
  uuid, text, numeric, numeric, text, text, text, numeric, date, text, text, boolean
) to authenticated;

-- The anonymous response includes only a deliberately opted-in summary.
-- Private notes/expense records/member balances and payment recipient details
-- are not part of this table's public projection.
create or replace function public.shared_trip(p_secret text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'title', p.title, 'by', coalesce(u.display_name, u.name),
    'start_date', p.start_date, 'end_date', p.end_date,
    'destinations', p.destinations, 'notes', p.notes,
    'expires_at', l.expires_at,
    'changed_at', greatest(
      p.updated_at,
      (select max(s.updated_at) from public.travel_plan_stops s where s.plan_id = p.id),
      (select f.updated_at from public.travel_plan_finances f where f.plan_id = p.id)
    ),
    'budget', (
      select case when f.share_budget then jsonb_build_object(
        'currency', f.currency,
        'estimated_total', f.estimated_total,
        'estimated_per_person', f.estimated_per_person,
        'split_method', f.split_method,
        'shared_costs', f.shared_costs,
        'individual_costs', f.individual_costs,
        'deposit_amount', f.deposit_amount,
        'deposit_due', f.deposit_due,
        'public_note', f.public_note
      ) else null end
      from public.travel_plan_finances f where f.plan_id = p.id
    ),
    'stops', coalesce((select jsonb_agg(jsonb_build_object(
        'day', s.day, 'title', s.title, 'place', s.place, 'note', s.note)
        order by s.position, s.id)
      from public.travel_plan_stops s where s.plan_id = p.id), '[]'::jsonb))
  from private.link_of(p_secret, 'share') l
  join public.travel_plans p on p.id = l.plan_id
  join public.users u on u.id = p.owner_id and u.deleted_at is null;
$$;
revoke all on function public.shared_trip(text) from public, anon, authenticated;
grant execute on function public.shared_trip(text) to anon, authenticated;


-- Include the owner's financial agreement in their personal data export.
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
    'travel_plan_finances', (select jsonb_agg(to_jsonb(f)) from public.travel_plan_finances f
      join public.travel_plans p on p.id = f.plan_id where p.owner_id = me),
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
      join public.travel_plans p on p.id = c.plan_id where p.owner_id = me)
  );
$function$;
