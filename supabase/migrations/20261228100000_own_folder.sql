-- Every photo belongs in the folder named after its member. The rules of the
-- older buckets were made by hand in the dashboard and are in no migration, so
-- these hold whatever those allow: a restrictive policy only takes away.
--
-- Back: drop the three policies. The limits of the buckets may stay.

create policy own_folder_add on storage.objects as restrictive
  for insert to public
  with check (
    bucket_id not in ('profiles', 'listings', 'travel-logs')
    or split_part(name, '/', 1) = (select auth.uid())::text
  );

create policy own_folder_change on storage.objects as restrictive
  for update to public
  using (
    bucket_id not in ('profiles', 'listings', 'travel-logs')
    or split_part(name, '/', 1) = (select auth.uid())::text
  )
  with check (
    bucket_id not in ('profiles', 'listings', 'travel-logs')
    or split_part(name, '/', 1) = (select auth.uid())::text
  );

create policy own_folder_delete on storage.objects as restrictive
  for delete to authenticated
  using (
    bucket_id not in ('profiles', 'listings', 'travel-logs')
    or split_part(name, '/', 1) = (select auth.uid())::text
    -- What an administrator took down.
    or private.may_delete_photo(bucket_id, name)
  );

-- The same limits as for profile photos.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id in ('listings', 'travel-logs');
