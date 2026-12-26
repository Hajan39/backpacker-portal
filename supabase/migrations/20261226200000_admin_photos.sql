-- Administrators see the photos of what members publish and can delete them for
-- good. Until now hiding a thing left its photos at their public address.
-- Changes no existing rows.
--
-- Going back: drop the policies admin_*_photos, the functions
-- admin_remove_photos and admin_photos_to_delete and the table
-- private.photos_to_delete; admin_content and admin_clean_profile are in
-- 20261226100000.

-- The database cannot delete a file, only allow it: the files named here, and no
-- others, can be deleted by any administrator.
create table private.photos_to_delete (
  bucket text not null,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (bucket, name)
);
revoke all on private.photos_to_delete from public, anon, authenticated;

-- Only from the folders of these members: a thing can show a photo that belongs
-- to somebody else, who must not lose it.
create function private.queue_photos(p_urls text[], p_owners uuid[]) returns void
language sql security definer set search_path to ''
as $$
  insert into private.photos_to_delete (bucket, name)
  select found[1], found[2]
  from unnest(p_urls) url,
    regexp_match(url, '/storage/v1/object/public/(profiles|listings|travel-logs)/([0-9a-f-]{36}/[^/?#]+)$') found
  where found is not null and split_part(found[2], '/', 1) = any (p_owners::text[])
  on conflict do nothing;
$$;

create function private.may_delete_photo(p_bucket text, p_name text) returns boolean
language sql stable security definer set search_path to ''
as $$
  select public.is_admin((select auth.uid())) and exists (
    select 1 from private.photos_to_delete d where d.bucket = p_bucket and d.name = p_name);
$$;
revoke all on function private.queue_photos(text[], uuid[]) from public, anon, authenticated;
revoke all on function private.may_delete_photo(text, text) from public, anon;
grant execute on function private.may_delete_photo(text, text) to authenticated;

-- Deleting a file needs both.
create policy admin_find_photos on storage.objects for select to authenticated
  using (bucket_id in ('profiles', 'listings', 'travel-logs')
         and private.may_delete_photo(bucket_id, name));
create policy admin_delete_photos on storage.objects for delete to authenticated
  using (bucket_id in ('profiles', 'listings', 'travel-logs')
         and private.may_delete_photo(bucket_id, name));

create function public.admin_remove_photos(p_type text, p_id uuid, p_photos text[], p_reason text)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  item record;
  owners uuid[];
  had text[];
  why text := btrim(coalesce(p_reason, ''));
begin
  if p_type is null or p_type not in ('listing', 'story') then
    raise exception 'Unknown type' using errcode = '22023';
  end if;
  if char_length(why) not between 3 and 500 then
    raise exception 'reason_needed' using errcode = '23514';
  end if;
  select c.* into item from private.site_content(p_type) c where c.id = p_id;
  if item.id is null or exists (select 1 from public.hidden_items h
      where h.item_type = p_type and h.item_id = p_id and h.touched) then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  owners := array[item.owner_id];
  if p_type = 'listing' then
    select l.photos into had from public.listings l where l.id = p_id for no key update;
    -- A thing that changed hands keeps the photos of whoever sold it.
    owners := owners || array(select t.seller_id from public.listing_transfers t
                              where t.listing_id = p_id);
  else
    select g.photos into had from public.travel_logs g where g.id = p_id for no key update;
  end if;
  if cardinality(p_photos) is null or cardinality(p_photos) = 0
     or not p_photos <@ coalesce(had, '{}') then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;

  perform private.queue_photos(p_photos, owners);
  perform private.log_admin(me, 'photos_removed', p_type, p_id::text, item.owner_id,
    item.title, cardinality(p_photos) || ' / ' || why);
  perform private.act_as_site();
  had := array(select p from unnest(had) with ordinality x(p, n)
               where p <> all (p_photos) order by n);
  if p_type = 'listing' then
    update public.listings set photos = had where id = p_id;
  else
    update public.travel_logs set photos = had where id = p_id;
  end if;
  if item.owner_id is distinct from me then
    perform public.notify_member(item.owner_id, 'photos:' || p_id, 'photos_removed',
      jsonb_build_object('title', left(item.title, 120), 'reason', why), '/contact');
  end if;
end;
$$;

-- What is still in the storage; the browser of the administrator deletes it.
create function public.admin_photos_to_delete()
returns table (bucket text, name text)
language plpgsql security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  delete from private.photos_to_delete d
  where not exists (select 1 from storage.objects o
                    where o.bucket_id = d.bucket and o.name = d.name);
  return query select d.bucket, d.name from private.photos_to_delete d
  order by d.created_at limit 100;
end;
$$;

drop function public.admin_content(text, text, text, uuid, integer);
create function public.admin_content(p_type text, p_state text DEFAULT 'all'::text, p_search text DEFAULT NULL::text, p_member uuid DEFAULT NULL::uuid, p_page integer DEFAULT 0)
 RETURNS TABLE(id uuid, owner_id uuid, owner_name text, title text, body text, created_at timestamp with time zone, state text, link text, reason text, total bigint, photos text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
declare q text := lower(nullif(btrim(p_search), ''));
begin
  perform private.require_admin();
  if p_type is null or p_type <> all (private.content_types()) then
    raise exception 'Unknown type' using errcode = '22023';
  end if;
  return query
  select c.id, c.owner_id, coalesce(nullif(u.display_name, ''), u.name)::text,
    c.title, left(c.body, 2000), c.created_at, c.state, c.link, h.reason, count(*) over (),
    -- What the author changed since it was hidden is not shown, nor its photos.
    case when h.touched is true then null
      when p_type = 'listing' then (select l.photos from public.listings l where l.id = c.id)
      when p_type = 'story' then (select g.photos from public.travel_logs g where g.id = c.id)
    end
  from private.site_content(p_type) c
  left join public.users u on u.id = c.owner_id
  left join public.hidden_items h on h.item_type = p_type and h.item_id = c.id
  where (p_state = 'all' or c.state = p_state)
    and (p_member is null or c.owner_id = p_member)
    and (q is null or position(q in lower(concat_ws(' ', c.title, c.body))) > 0)
  order by c.created_at desc, c.id
  limit 25 offset 25 * greatest(coalesce(p_page, 0), 0)::bigint;
end;
$$;

create or replace function public.admin_clean_profile(p_member uuid, p_parts text[], p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  them public.users := private.member_to_manage(p_member);
  me uuid := auth.uid();
begin
  if p_parts is null or cardinality(p_parts) = 0
     or not p_parts <@ array['picture', 'bio', 'name'] then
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
    name = case when 'name' = any (p_parts) then 'Member' else u.name end
  where u.id = p_member;
  perform public.notify_member(p_member, 'profile_cleaned', 'profile_cleaned',
    jsonb_build_object('reason', btrim(p_reason)), '/me/profile');
end;
$$;

revoke all on function public.admin_content(text, text, text, uuid, integer),
  public.admin_remove_photos(text, uuid, text[], text),
  public.admin_photos_to_delete() from public, anon;
grant execute on function public.admin_content(text, text, text, uuid, integer),
  public.admin_remove_photos(text, uuid, text[], text),
  public.admin_photos_to_delete() to authenticated;

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in ('offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter',
    'counter_accepted', 'offer_accepted', 'offer_rejected', 'transfer_confirmed',
    'transfer_completed', 'transfer_cancelled', 'message_new', 'application_new',
    'application_status', 'plan_shared', 'job_expiring', 'job_closed', 'listing_match',
    'ride_request', 'ride_accepted', 'ride_declined', 'ride_cancelled', 'ride_withdrawn',
    'review_pending', 'report_new', 'rental_request', 'rental_changed', 'rental_approved',
    'rental_declined', 'rental_cancelled', 'rental_expired', 'rental_active',
    'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends', 'rental_overdue',
    'rental_match', 'job_match', 'ride_match', 'verification_new', 'verification_done',
    'answer_new', 'answer_accepted', 'content_hidden', 'content_restored', 'content_released', 'photos_removed',
    'account_blocked', 'account_unblocked', 'profile_cleaned', 'admin_role'));
