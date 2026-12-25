-- Two things the interface got right and the database did not.
--
-- 1. The VIN was shown to the owner only, but anybody could read it from the
--    API. Row policies cannot hide one column, so it moves to its own table.
--    The site still writes it to listing_vehicle_details; a trigger puts it
--    aside, so the version of the site before this migration keeps working.
-- 2. "Member since" is a sign of trust, and members could change the date.
--
-- Rollback:
--   drop trigger keep_vin_private on public.listing_vehicle_details;
--   update public.listing_vehicle_details d set vin = v.vin
--     from public.listing_vins v where v.listing_id = d.listing_id;
--   drop trigger server_sets_created_at on public.users;
--   restore export_my_data() from 20261225160000, then
--   drop table public.listing_vins; drop function private.keep_vin_private();

create table public.listing_vins (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  vin varchar(17) not null check (vin <> '')
);
alter table public.listing_vins enable row level security;
revoke all on public.listing_vins from public, anon, authenticated;
grant select on public.listing_vins to authenticated;
grant all on public.listing_vins to service_role;

create policy listing_vins_owner on public.listing_vins
  for select to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_id and l.owner_id = (select auth.uid())
  ));

create function private.keep_vin_private() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  -- Null says nothing about the VIN, an empty text removes it. Whether the
  -- caller may write this row at all is decided by the policies of the table:
  -- when they refuse, this is undone with the rest.
  if new.vin is null then
    return new;
  end if;
  if btrim(new.vin) = '' then
    delete from public.listing_vins where listing_id = new.listing_id;
  else
    insert into public.listing_vins (listing_id, vin)
    values (new.listing_id, btrim(new.vin))
    on conflict (listing_id) do update set vin = excluded.vin;
  end if;
  new.vin := null;
  return new;
end;
$$;
revoke all on function private.keep_vin_private() from public, anon, authenticated;

create trigger keep_vin_private
  before insert or update on public.listing_vehicle_details
  for each row execute function private.keep_vin_private();

-- Moves what is there.
update public.listing_vehicle_details set vin = vin where vin is not null;

create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path to ''
as $$
begin
  return private.export_my_data_base()
    || private.export_more((select auth.uid()))
    || jsonb_build_object('listing_vins', (
      select jsonb_agg(to_jsonb(v)) from public.listing_vins v
      join public.listings l on l.id = v.listing_id
      where l.owner_id = (select auth.uid())));
end;
$$;

create trigger server_sets_created_at
  before insert or update on public.users
  for each row execute function public.server_sets_created_at();
