-- Two findings of the audit of 27 December (#136, #140).
--
-- Guests delete no photos, whatever a rule made by hand in the dashboard
-- allows. own_folder_delete is for members only, because a guest may not call
-- the function in it.
--
-- A link to a trip said an old date after a ride, the budget or a stop left it.
-- The date is kept with the link: travel_plans.updated_at tells an open form
-- that somebody else saved the plan, so it must not move for this.
--
-- Back: drop the policy, the three triggers, their function and the column, and
-- put back shared_trip from 20261229000000.

create policy guest_delete on storage.objects as restrictive
  for delete to anon
  using (bucket_id not in ('profiles', 'listings', 'travel-logs'));

alter table public.travel_plan_links add column content_changed_at timestamptz;

create function private.touch_plan_links() returns trigger
language plpgsql security definer set search_path to ''
as $$
declare
  -- A stop is always in the link, a ride and the budget when the owner says so.
  was boolean := tg_op <> 'INSERT' and coalesce((to_jsonb(old) ->> 'in_links')::boolean, true);
  is_now boolean := tg_op <> 'DELETE' and coalesce((to_jsonb(new) ->> 'in_links')::boolean, true);
begin
  if (was or is_now) and old is distinct from new then
    update public.travel_plan_links l set content_changed_at = now()
    where l.kind = 'share' and l.plan_id = coalesce(new.plan_id, old.plan_id);
  end if;
  return null;
end;
$$;

revoke all on function private.touch_plan_links() from public, anon, authenticated;

create trigger touch_plan_links after insert or update or delete on public.travel_plan_rides
for each row execute function private.touch_plan_links();
create trigger touch_plan_links after insert or update or delete on public.travel_plan_budgets
for each row execute function private.touch_plan_links();
create trigger touch_plan_links after insert or update or delete on public.travel_plan_stops
for each row execute function private.touch_plan_links();

-- As in 20261229000000, with the date kept with the link.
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
    'changed_at', greatest(p.updated_at, l.content_changed_at,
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
