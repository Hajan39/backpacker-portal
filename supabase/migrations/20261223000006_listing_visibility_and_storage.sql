-- Remaining access-control gaps found by comparing the live policies with
-- what the application needs.

-- 1. listing_transfers had an INSERT policy with WITH CHECK (true) for every
--    role. The guard trigger already rejects forged transfers; the policy is
--    removed so the rule is also visible where people look for it.
drop policy if exists "System can create transfers" on public.listing_transfers;

-- 2. Listings.
--    * An owner could not read their own listing once it was no longer
--      "owned" or "for sale" (for example while a transfer is pending).
--    * Everyone, signed in or not, could read every member's items that are
--      NOT for sale. Only items offered for sale are public now.
drop policy if exists "listings_select_owner" on public.listings;
create policy "listings_select_owner" on public.listings
  for select to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Users can view all active listings" on public.listings;
drop policy if exists "listings_select_for_sale" on public.listings;
create policy "listings_select_for_sale" on public.listings
  for select
  using (status::text = 'for_sale');

-- 3. Definer functions without a fixed search_path can be redirected to
--    objects in another schema. Pin it for every one that lacks it.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and not exists (
        select 1 from unnest(coalesce(p.proconfig, '{}')) c
        where c like 'search_path=%'
      )
  loop
    execute format('alter function %s set search_path = public, extensions', f.sig);
  end loop;
end;
$$;

-- 4. The public "profiles" bucket accepted files of any type and size, so it
--    could be used to host arbitrary content. Limit it like the other image
--    buckets. Storage is managed by Supabase; if this role may not change it,
--    skip without failing the migration.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets
    set file_size_limit = 5242880,
        allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    where id = 'profiles';
    update storage.buckets
    set file_size_limit = 5242880
    where id = 'travel-logs' and file_size_limit is null;
  end if;
exception when insufficient_privilege then
  raise notice 'Storage bucket limits not changed: insufficient privilege';
end;
$$;
