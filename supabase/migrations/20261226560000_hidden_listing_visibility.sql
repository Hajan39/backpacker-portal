-- A listing hidden by moderation is not a public listing, even though its
-- status is restored to 'owned' so that the owner keeps the item.
-- hidden_ids deliberately omits the caller's own hidden items, preserving the
-- owner's ability to manage and inspect their listing.
drop policy if exists "Anyone can view locations of active listings"
  on public.listing_locations;

create policy "Anyone can view locations of active listings"
  on public.listing_locations
  for select
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_locations.listing_id
        and l.status::text = any (array['owned', 'for_sale'])
        and l.id <> all (private.hidden_ids('listing'))
    )
  );

drop policy if exists "Anyone can view vehicle details of visible listings"
  on public.listing_vehicle_details;

create policy "Anyone can view vehicle details of visible listings"
  on public.listing_vehicle_details
  for select
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_vehicle_details.listing_id
        and l.status::text = any (array['owned', 'for_sale'])
        and l.id <> all (private.hidden_ids('listing'))
    )
  );
