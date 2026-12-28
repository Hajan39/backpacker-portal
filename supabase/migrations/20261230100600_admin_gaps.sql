-- Three gaps of the administration:
-- 1. Who read a story also read its photos. The author could then put another file at
--    the same address, or show one from a site they control. Now a story sent for
--    approval shows only files from the author's own folder, a stored photo cannot be
--    overwritten, and a name shown by a story cannot be used again after the file is
--    deleted.
-- 2. Taking or deleting a record of an import was not in the log.
-- 3. An administrator could not take the links off a profile.
-- Changes and deletes no row that exists.
--
-- Back: drop the triggers story_with_own_photos, log_import and log_import_taken, the policies
-- shown_photo_add and member_photos_no_update, the four functions made here, and take
-- public.admin_clean_profile from 20261226200000_admin_photos.sql.

-- Photos ----------------------------------------------------------------------------

-- "bucket/folder/file" of a photo stored by this site, or null. The second address is
-- the database on the computer of a developer and in CI.
create function private.photo_path(p_url text) returns text
language sql immutable set search_path to ''
as $$
  select (regexp_match(p_url,
    '^(?:https://ywxpegrotohnswhlhjyg\.supabase\.co|http://(?:127\.0\.0\.1|localhost):54321)/storage/v1/object/public/((?:profiles|listings|travel-logs)/[0-9a-f-]{36}/[A-Za-z0-9_-][A-Za-z0-9._-]*)$'))[1];
$$;
revoke all on function private.photo_path(text) from public;

create function private.check_story_photos() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  if not public.is_end_user_request() or new.visibility is distinct from 'WAITING'
     or (tg_op = 'UPDATE' and old.visibility = 'WAITING'
         and new.photos is not distinct from old.photos) then
    return new;
  end if;
  if exists (
    select 1 from unnest(new.photos) p(url)
    cross join lateral (select private.photo_path(p.url) as path) f
    where f.path is null
      or split_part(f.path, '/', 2) <> new.user_id::text
      or not exists (select 1 from storage.objects o
                     where o.bucket_id = split_part(f.path, '/', 1)
                       and o.name = substr(f.path, strpos(f.path, '/') + 1))
  ) then
    raise exception 'bad_photo' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_story_photos() from public, anon, authenticated;
-- Runs after story_waits, by name, so WAITING is what the member asked to publish.
create trigger story_with_own_photos before insert or update on public.travel_logs
  for each row execute function private.check_story_photos();

create function private.photo_is_shown(p_bucket text, p_name text) returns boolean
language sql stable security definer set search_path to ''
as $$
  select exists (
    select 1 from public.travel_logs l
    where l.user_id = (select auth.uid()) and l.visibility in ('WAITING', 'PUBLIC')
      and exists (select 1 from unnest(l.photos) p(url)
                  where private.photo_path(p.url) = p_bucket || '/' || p_name));
$$;
revoke all on function private.photo_is_shown(text, text) from public, anon;
grant execute on function private.photo_is_shown(text, text) to authenticated;

create policy shown_photo_add on storage.objects as restrictive
  for insert to authenticated
  with check (bucket_id not in ('profiles', 'listings', 'travel-logs')
              or not private.photo_is_shown(bucket_id, name));

-- The app gives every photo a new name and never changes one.
create policy member_photos_no_update on storage.objects as restrictive
  for update to public
  using (bucket_id not in ('profiles', 'listings', 'travel-logs'))
  with check (bucket_id not in ('profiles', 'listings', 'travel-logs'));

-- Records of imports ------------------------------------------------------------------

create function private.log_import() returns trigger
language plpgsql security definer set search_path to ''
as $$
begin
  -- The programs that import have no member behind them.
  if public.is_end_user_request() then
    perform private.log_admin(auth.uid(),
      case when tg_op = 'DELETE' then 'import_deleted' else 'import_taken' end,
      'import', old.id::text, null, concat_ws(', ', old.title, old.company), old.source);
  end if;
  return null;
end;
$$;
revoke all on function private.log_import() from public, anon, authenticated;
create trigger log_import after delete on public.imported_jobs
  for each row execute function private.log_import();
create trigger log_import_taken after update on public.imported_jobs
  for each row when (new.status = 'imported' and old.status is distinct from 'imported')
  execute function private.log_import();

-- Profiles ------------------------------------------------------------------------------

-- As before, with the links.
create or replace function public.admin_clean_profile(p_member uuid, p_parts text[], p_reason text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $$
declare
  them public.users := private.member_to_manage(p_member);
  me uuid := auth.uid();
begin
  if p_parts is null or cardinality(p_parts) = 0
     or not p_parts <@ array['picture', 'bio', 'name', 'links'] then
    raise exception 'Unknown part' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) not between 3 and 500 then
    raise exception 'reason_needed' using errcode = '23514';
  end if;
  perform private.log_admin(me, 'profile_cleaned', 'member', p_member::text, p_member,
    array_to_string(p_parts, ', '), p_reason);
  perform private.act_as_site();
  if 'picture' = any (p_parts) then
    perform private.queue_photos(array[them.profile_picture], array[p_member]);
  end if;
  update public.users u set
    profile_picture = case when 'picture' = any (p_parts) then null else u.profile_picture end,
    bio = case when 'bio' = any (p_parts) then null else u.bio end,
    display_name = case when 'name' = any (p_parts) then null else u.display_name end,
    first_name = case when 'name' = any (p_parts) then null else u.first_name end,
    last_name = case when 'name' = any (p_parts) then null else u.last_name end,
    name = case when 'name' = any (p_parts) then 'Member' else u.name end,
    profile_data = case when 'links' = any (p_parts)
      then u.profile_data - 'social_media' - 'links_under_stories' else u.profile_data end
  where u.id = p_member;
  perform public.notify_member(p_member, 'profile_cleaned', 'profile_cleaned',
    jsonb_build_object('reason', btrim(p_reason)), '/me/profile');
end;
$$;
