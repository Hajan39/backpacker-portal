-- A listing hidden by moderation is not a public listing, even though its
-- status is restored to 'owned' so that the owner keeps the item.
-- hidden_ids deliberately omits the caller's own hidden items, preserving the
-- owner's ability to manage and inspect their listing.
-- Changes no rows. Going back: drop the four policies and create the two
-- from schema.sql.
drop policy if exists "Anyone can view locations of active listings"
  on public.listing_locations;

create policy "Guests can view locations of visible listings"
  on public.listing_locations
  for select to anon
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_locations.listing_id
        and l.status::text = any (array['owned', 'for_sale'])
        and l.id <> all ((select private.hidden_ids('listing'))::uuid[])
    )
  );

create policy "Members can view locations of visible listings"
  on public.listing_locations
  for select to authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_locations.listing_id
        and l.status::text = any (array['owned', 'for_sale'])
        and l.id <> all ((select private.hidden_ids('listing'))::uuid[])
    )
  );

drop policy if exists "Anyone can view vehicle details of visible listings"
  on public.listing_vehicle_details;

create policy "Guests can view vehicle details of visible listings"
  on public.listing_vehicle_details
  for select to anon
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_vehicle_details.listing_id
        and l.status::text = any (array['owned', 'for_sale'])
        and l.id <> all ((select private.hidden_ids('listing'))::uuid[])
    )
  );

create policy "Members can view vehicle details of visible listings"
  on public.listing_vehicle_details
  for select to authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_vehicle_details.listing_id
        and l.status::text = any (array['owned', 'for_sale'])
        and l.id <> all ((select private.hidden_ids('listing'))::uuid[])
    )
  );
