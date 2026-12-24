-- Photos of a lent thing at the handover and at the return. Only the two people
-- of that rental can see them, through links that expire.
--
-- A file is called <rental>/<handover|return>-<member>-<random>.jpg. The name is
-- the only thing the rules read, and only after it has exactly this form.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rental-photos', 'rental-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create function private.rental_photo(p_name text, p_action text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  part text[] := regexp_match(p_name,
    '^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/(handover|return)-([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$');
  state text;
begin
  if me is null or part is null then
    return false;
  end if;
  select r.status into state from public.rentals r
  where r.id = part[1]::uuid and me in (r.owner_id, r.borrower_id);
  if state is null then
    return false;
  end if;
  if p_action = 'read' then
    return true;
  end if;
  if part[3] <> me::text then
    return false;
  end if;
  if p_action = 'add' then
    -- Serialize the count-and-upload check for this member and stage. Without
    -- the transaction lock, parallel uploads could all observe the same count.
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        'rental-photo:' || part[1] || ':' || part[2] || ':' || part[3], 0
      )
    );
    return state = any (case part[2]
        when 'handover' then array['approved', 'active']
        else array['active', 'returned'] end)
      -- Counted for each side and stage, so nobody uses up the other's space.
      and (select count(*) from storage.objects o
           where o.bucket_id = 'rental-photos'
             and o.name like part[1] || '/' || part[2] || '-' || part[3] || '-%') < 10;
  end if;
  -- Not while they may still be needed to settle the return.
  return p_action = 'delete' and state not in ('active', 'returned');
end;
$$;
revoke all on function private.rental_photo(text, text) from public;
grant execute on function private.rental_photo(text, text) to anon, authenticated, service_role;

create policy rental_photos_read on storage.objects
  for select to authenticated
  using (bucket_id = 'rental-photos' and private.rental_photo(name, 'read'));
create policy rental_photos_add on storage.objects
  for insert to authenticated
  with check (bucket_id = 'rental-photos' and private.rental_photo(name, 'add'));
create policy rental_photos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'rental-photos' and private.rental_photo(name, 'delete'));

-- Policies add up, so a broad one for another bucket must not open this one.
-- Nobody replaces a photo that is already there.
create policy rental_photos_only_read on storage.objects as restrictive
  for select to anon, authenticated
  using (bucket_id is distinct from 'rental-photos' or private.rental_photo(name, 'read'));
create policy rental_photos_only_add on storage.objects as restrictive
  for insert to anon, authenticated
  with check (bucket_id is distinct from 'rental-photos' or private.rental_photo(name, 'add'));
create policy rental_photos_only_delete on storage.objects as restrictive
  for delete to anon, authenticated
  using (bucket_id is distinct from 'rental-photos' or private.rental_photo(name, 'delete'));
create policy rental_photos_no_update on storage.objects as restrictive
  for update to anon, authenticated
  using (bucket_id is distinct from 'rental-photos')
  with check (bucket_id is distinct from 'rental-photos');
