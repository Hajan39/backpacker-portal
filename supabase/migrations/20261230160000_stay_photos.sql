-- Photos of a place to stay, six at most. No row that exists is changed or deleted.
--
-- Guests may not learn who offers a place, and the folders of the other buckets are
-- named after the member. So these photos have a bucket of their own and a random
-- name. Whose a file is, says the column owner_id, which the storage fills in from the
-- session and gives to nobody.
--
-- Back: take private.photo_path and the policies member_photos_no_update and
-- guest_delete from 20261230100600 and 20261229200000, private.queue_photos,
-- public.admin_content and public.admin_remove_photos and the policies admin_*_photos
-- from 20261226200000 (with /info/contact for /contact) and private.report_target from
-- 20261230140000. Then drop what is made here, the column last. The files and the
-- bucket are deleted in the dashboard.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stays', 'stays', true, 5242880, array['image/jpeg'])
on conflict (id) do update
set public = true, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- The files ------------------------------------------------------------------------

create policy stay_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'stays' and owner_id = (select auth.uid())::text);
create policy stay_photos_add on storage.objects for insert to authenticated
  with check (bucket_id = 'stays' and owner_id = (select auth.uid())::text);
create policy stay_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'stays' and owner_id = (select auth.uid())::text);

-- Policies add up, so a wide one made by hand in the dashboard must not open these.
create policy stay_photos_only_read on storage.objects as restrictive
  for select to authenticated
  using (bucket_id is distinct from 'stays' or owner_id = (select auth.uid())::text
    or private.may_delete_photo(bucket_id, name));
create policy stay_photos_only_add on storage.objects as restrictive
  for insert to authenticated
  with check (bucket_id is distinct from 'stays'
    or (owner_id = (select auth.uid())::text
      and name ~ '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$'));
create policy stay_photos_only_delete on storage.objects as restrictive
  for delete to authenticated
  using (bucket_id is distinct from 'stays' or owner_id = (select auth.uid())::text
    or private.may_delete_photo(bucket_id, name));
create policy stay_photos_no_guest_read on storage.objects as restrictive
  for select to anon using (bucket_id is distinct from 'stays');
create policy stay_photos_no_guest_add on storage.objects as restrictive
  for insert to anon with check (bucket_id is distinct from 'stays');

alter policy guest_delete on storage.objects
  using (bucket_id not in ('profiles', 'listings', 'travel-logs', 'stays'));
alter policy member_photos_no_update on storage.objects
  using (bucket_id not in ('profiles', 'listings', 'travel-logs', 'stays'))
  with check (bucket_id not in ('profiles', 'listings', 'travel-logs', 'stays'));
alter policy admin_find_photos on storage.objects
  using (bucket_id in ('profiles', 'listings', 'travel-logs', 'stays')
         and private.may_delete_photo(bucket_id, name));
alter policy admin_delete_photos on storage.objects
  using (bucket_id in ('profiles', 'listings', 'travel-logs', 'stays')
         and private.may_delete_photo(bucket_id, name));

-- The offers -----------------------------------------------------------------------

alter table public.stay_offers add column photos text[] not null default '{}'
  constraint stay_offers_photos
    check (cardinality(photos) <= 6 and array_position(photos, null) is null);
comment on column public.stay_offers.photos is
  'Addresses of files in the bucket stays, the first one is on the card';
grant select (photos) on public.stay_offers to anon;
grant insert (photos), update (photos) on public.stay_offers to authenticated;

-- As before, with the bucket stays, where a file has no folder.
create or replace function private.photo_path(p_url text) returns text
language sql immutable set search_path to ''
as $$
  select (regexp_match(p_url,
    '^(?:https://ywxpegrotohnswhlhjyg\.supabase\.co|http://(?:127\.0\.0\.1|localhost):54321)/storage/v1/object/public/((?:profiles|listings|travel-logs)/[0-9a-f-]{36}/[A-Za-z0-9_-][A-Za-z0-9._-]*|stays/[0-9a-f-]{36}\.jpg)$'))[1];
$$;

-- A new photo is a file the owner uploaded here, each only once, and not one an
-- administrator is just deleting.
create function private.check_stay_photos() returns trigger
language plpgsql security definer set search_path to ''
as $$
declare
  had text[] := case when tg_op = 'UPDATE' then old.photos else '{}' end;
begin
  if not public.is_end_user_request() or new.photos is not distinct from had then
    return new;
  end if;
  if (select count(*) <> count(distinct p.url) from unnest(new.photos) p(url)) or exists (
    select 1 from unnest(new.photos) p(url)
    where p.url <> all (had) and not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'stays' and o.owner_id = new.owner_id::text
        and 'stays/' || o.name = private.photo_path(p.url)
        and not exists (select 1 from private.photos_to_delete d
                        where d.bucket = 'stays' and d.name = o.name))
  ) then
    raise exception 'bad_photo' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_stay_photos() from public, anon, authenticated;
create trigger check_stay_photos before insert or update on public.stay_offers
  for each row execute function private.check_stay_photos();

-- The administration ---------------------------------------------------------------
-- These are as before, with places to stay.

create or replace function private.queue_photos(p_urls text[], p_owners uuid[]) returns void
language sql security definer set search_path to ''
as $$
  insert into private.photos_to_delete (bucket, name)
  select found[1], found[2]
  from unnest(p_urls) url,
    regexp_match(url, '/storage/v1/object/public/(profiles|listings|travel-logs)/([0-9a-f-]{36}/[^/?#]+)$') found
  where found is not null and split_part(found[2], '/', 1) = any (p_owners::text[])
  union all
  select o.bucket_id, o.name
  from unnest(p_urls) url
  join storage.objects o on o.bucket_id = 'stays'
    and 'stays/' || o.name = private.photo_path(url)
  where o.owner_id = any (p_owners::text[])
  on conflict do nothing;
$$;

create or replace function public.admin_remove_photos(p_type text, p_id uuid, p_photos text[], p_reason text)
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
  if p_type is null or p_type not in ('listing', 'story', 'stay') then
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
  elsif p_type = 'stay' then
    select s.photos into had from public.stay_offers s where s.id = p_id for no key update;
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
  elsif p_type = 'stay' then
    update public.stay_offers set photos = had where id = p_id;
  else
    update public.travel_logs set photos = had where id = p_id;
  end if;
  if item.owner_id is distinct from me then
    perform public.notify_member(item.owner_id, 'photos:' || p_id, 'photos_removed',
      jsonb_build_object('title', left(item.title, 120), 'reason', why), '/info/contact');
  end if;
end;
$$;

create or replace function public.admin_content(p_type text, p_state text DEFAULT 'all'::text, p_search text DEFAULT NULL::text, p_member uuid DEFAULT NULL::uuid, p_page integer DEFAULT 0)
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
      when p_type = 'stay' then (select s.photos from public.stay_offers s where s.id = c.id)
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

create or replace function private.report_target(p_type text, p_id uuid)
 RETURNS TABLE(owner_id uuid, link text, evidence jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select u.id, '/users/' || u.id, jsonb_build_object(
      'title', coalesce(u.display_name, u.name), 'text', u.bio,
      'location', u.location, 'picture', u.profile_picture)
  from public.users u where p_type = 'member' and u.id = p_id and u.deleted_at is null
  union all
  select l.owner_id, '/marketplace/listings/' || l.id, jsonb_build_object(
      'title', l.title, 'text', l.description, 'photos', to_jsonb(l.photos),
      'price', (select s.price || ' ' || s.currency from public.listing_sales s
                where s.listing_id = l.id and s.status::text = 'active' limit 1))
  from public.listings l where p_type = 'listing' and l.id = p_id
  union all
  select j.author_id, '/marketplace/jobs/' || j.id, jsonb_build_object(
      'title', j.title, 'text', j.description, 'company', j.company,
      'location', j.location, 'apply', j.apply_url, 'source', j.source)
  from public.jobs j where p_type = 'job' and j.id = p_id
  union all
  select r.driver_id, '/rides/' || r.id, jsonb_build_object(
      'title', r.from_town || ' - ' || r.to_town, 'text', r.note,
      'date', r.departure_date, 'price', r.contribution || ' ' || r.currency)
  from public.rides r where p_type = 'ride' and r.id = p_id
  union all
  select r.reviewer_id, '/users/' || r.reviewed_id, jsonb_build_object(
      'title', r.rating || '/5', 'text', r.comment)
  from public.reviews r where p_type = 'member_review' and r.id = p_id
    and r.verified and r.hidden_at is null
  union all
  select r.author_id, '/employers/' || e.slug, jsonb_build_object(
      'title', e.name, 'text', r.text, 'reply', r.employer_reply)
  from public.employer_reviews r join public.employers e on e.id = r.employer_id
  where p_type = 'employer_review' and r.id = p_id and r.status = 'approved'
  union all
  select p.author_id, '/questions/' || p.id, jsonb_build_object(
      'title', p.title, 'text', p.body, 'location', p.place)
  from public.questions p where p_type = 'question' and p.id = p_id and p.hidden_at is null
  union all
  select a.author_id, '/questions/' || a.question_id, jsonb_build_object('text', a.body)
  from public.question_answers a
  where p_type = 'answer' and a.id = p_id and a.hidden_at is null
  union all
  select c.author_id, '/questions/' || c.question_id, jsonb_build_object('text', c.body)
  from public.question_comments c
  where p_type = 'question_comment' and c.id = p_id and c.hidden_at is null
  union all
  select e.member_id, '/users/' || e.member_id, jsonb_build_object(
      'title', e.title, 'text', e.details)
  from public.member_experiences e
  where p_type = 'experience' and e.id = p_id and e.hidden_at is null
  union all
  select l.user_id, '/travel-logs/' || l.id, jsonb_build_object(
      'title', l.title, 'location', l.location, 'photos', to_jsonb(l.photos),
      'text', concat_ws(E'\n\n', l.content,
        (select string_agg((v.value ->> 'title') || E'\n' || (v.value ->> 'content'), E'\n\n')
         from jsonb_each(l.translations) v)))
  from public.travel_logs l where p_type = 'story' and l.id = p_id and l.visibility = 'PUBLIC'
  union all
  select s.owner_id, '/stays/' || s.id, jsonb_build_object(
      'title', s.title, 'location', s.town, 'photos', to_jsonb(s.photos),
      'text', concat_ws(E'\n\n', s.description, s.tasks))
  from public.stay_offers s where p_type = 'stay' and s.id = p_id;
$function$;
