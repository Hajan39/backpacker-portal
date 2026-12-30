-- Saved searches for places to stay: the same table, limits and notifications as for
-- things, jobs and rides. No row that exists is changed or deleted.
--
-- A search takes the filters of the page /stays: country, town (in place) and what for
-- (in category).
--
-- Back: delete the searches of the kind 'stay' and the notifications of the kind
-- 'stay_match', drop the triggers and functions made here, and take the three checks and
-- private.match_preview from 20261230100900 and 20261225110000, the kinds of
-- notifications from 20261230100300 and public.report_jobs_to_watches from 20261225110000.

alter table public.listing_watches
  drop constraint listing_watches_kind_check,
  drop constraint listing_watches_category_check,
  drop constraint listing_watches_fields_check,
  add constraint listing_watches_kind_check
    check (kind in ('listing', 'rental', 'job', 'ride', 'stay')),
  add constraint listing_watches_category_check check (case kind
    when 'job' then char_length(category) between 1 and 60
    when 'stay' then category in ('free', 'work')
    else category in ('vehicle', 'camping_gear', 'electronics', 'clothing',
      'tools', 'sports', 'books', 'other') end),
  add constraint listing_watches_fields_check check (case kind
    when 'ride' then
      num_nonnulls(place, to_place) > 0
      and num_nonnulls(search, category, min_price, max_price, condition, country, duration) = 0
      and perks = '{}'
    when 'job' then
      (num_nonnulls(search, category, place, country, duration) > 0 or perks <> '{}')
      and num_nonnulls(min_price, max_price, condition, to_place, date_from, date_to) = 0
    when 'stay' then
      num_nonnulls(category, place, country) > 0
      and num_nonnulls(search, min_price, max_price, condition, duration, to_place,
        date_from, date_to) = 0
      and perks = '{}'
    else
      num_nonnulls(search, category, min_price, max_price, condition, place) > 0
      and num_nonnulls(country, duration, to_place, date_from, date_to) = 0
      and perks = '{}'
  end);

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter', 'counter_accepted',
    'offer_accepted', 'offer_rejected', 'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared', 'job_expiring',
    'job_closed', 'listing_match', 'ride_request', 'ride_accepted', 'ride_declined',
    'ride_cancelled', 'ride_withdrawn', 'review_pending', 'report_new', 'rental_request',
    'rental_changed', 'rental_approved', 'rental_declined', 'rental_cancelled', 'rental_expired',
    'rental_active', 'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends',
    'rental_overdue', 'rental_match', 'job_match', 'ride_match', 'stay_match', 'verification_new',
    'verification_done', 'answer_new', 'answer_accepted', 'content_hidden', 'content_restored',
    'content_released', 'photos_removed', 'account_blocked', 'account_unblocked', 'profile_cleaned',
    'admin_role', 'invite_reward', 'report_resolved',
    'report_dismissed',
    'post_waiting', 'content_approved', 'content_returned'));

-- On the site for others. private.stay_open answers for whoever asks, this for nobody
-- in particular.
create function private.stay_is_shown(p_stay public.stay_offers) returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_stay.ended_at is null and p_stay.listed_until >= public.earliest_today()
    and exists (select 1 from public.users u
                where u.id = p_stay.owner_id and u.deleted_at is null)
    and not exists (select 1 from public.hidden_items h
                    where h.item_type = 'stay' and h.item_id = p_stay.id);
$$;
revoke all on function private.stay_is_shown(public.stay_offers) from public, anon, authenticated;

-- The same as the filters of the page.
create function private.stay_fits(p_watch public.listing_watches, p_stay public.stay_offers)
returns boolean
language sql stable set search_path = ''
as $$
  select p_watch.kind = 'stay'
    and (p_watch.country is null or p_watch.country = p_stay.country_code)
    and (p_watch.category is null or p_watch.category = p_stay.kind)
    and (p_watch.place is null
         or strpos(p_stay.town_key, public.town_key(p_watch.place)) > 0);
$$;
revoke all on function private.stay_fits(public.listing_watches, public.stay_offers)
  from public, anon, authenticated;

create function private.report_stay_to_watches() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  hit record;
  was_on_site boolean := false;
begin
  if not private.stay_is_shown(new) then
    return null;
  end if;
  if tg_op = 'UPDATE' then
    was_on_site := old.ended_at is null and old.listed_until >= public.earliest_today();
  end if;
  for hit in
    select w.id, w.owner_id from public.listing_watches w
    where w.kind = 'stay' and w.paused_at is null and w.owner_id <> new.owner_id
      and private.stay_fits(w, new)
      -- Changed words are no news to a search the offer fitted before.
      and not (was_on_site and private.stay_fits(w, old))
      and not public.members_blocked(w.owner_id, new.owner_id)
      and not exists (select 1 from public.watch_hits h
                      where h.watch_id = w.id and h.item_id = new.id)
    order by w.owner_id, w.id
  loop
    perform pg_advisory_xact_lock(hashtextextended('listing_watches:' || hit.owner_id, 0));
    -- Another search of the same member may have found it already.
    if not exists (
      select 1 from public.watch_hits h
      join public.listing_watches w on w.id = h.watch_id
      where w.owner_id = hit.owner_id and h.item_id = new.id
    ) then
      continue when not private.may_alert(hit.owner_id, new.owner_id);
      perform public.notify_member(hit.owner_id, 'watch_stay:' || new.id, 'stay_match',
        jsonb_build_object('title', new.title || ', ' || new.town), '/stays/' || new.id);
    end if;
    insert into public.watch_hits (watch_id, item_id)
    values (hit.id, new.id) on conflict do nothing;
    update public.listing_watches set last_used_at = now() where id = hit.id;
  end loop;
  return null;
exception when others then
  -- An offer is saved even when telling others about it fails.
  raise warning 'report_stay_to_watches: %', sqlerrm;
  return null;
end;
$$;
revoke all on function private.report_stay_to_watches() from public, anon, authenticated;
create trigger report_to_watches after insert or update on public.stay_offers
  for each row execute function private.report_stay_to_watches();

-- An unread alert goes with the offer: ended, deleted or hidden by an administrator.
create function private.forget_stay_alerts() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  stay uuid;
begin
  if tg_table_name = 'hidden_items' then
    stay := new.item_id;
  else
    stay := old.id;
  end if;
  delete from public.member_notifications n
  using public.watch_hits h
  join public.listing_watches w on w.id = h.watch_id
  where h.item_id = stay and n.user_id = w.owner_id
    and n.subject = 'watch_stay:' || stay and n.read_at is null;
  return case when tg_op = 'DELETE' then old else new end;
exception when others then
  raise warning 'forget_stay_alerts: %', sqlerrm;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function private.forget_stay_alerts() from public, anon, authenticated;
create trigger forget_ended_alerts after update on public.stay_offers
  for each row when (old.ended_at is null and new.ended_at is not null)
  execute function private.forget_stay_alerts();
create trigger forget_alerts before delete on public.stay_offers
  for each row execute function private.forget_stay_alerts();
create trigger forget_stay_alerts after insert on public.hidden_items
  for each row when (new.item_type = 'stay')
  execute function private.forget_stay_alerts();

-- The next two are as before, with places to stay ---------------------------------------

create or replace function private.match_preview(p_note public.member_notifications)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  item uuid := substring(p_note.subject from '^watch[a-z_]*:([0-9a-f-]{36})$')::uuid;
begin
  if p_note.kind in ('listing_match', 'rental_match') then
    return (
      select jsonb_strip_nulls(jsonb_build_object(
        'photo', l.photos[1],
        'condition', l.condition,
        'place', (select concat_ws(', ', nullif(p.city, ''), nullif(p.country, ''))
                  from public.listing_locations p where p.listing_id = l.id
                  order by p.is_primary desc nulls last limit 1),
        'text', left(l.description, 400),
        'watch', (select w.name from public.listing_watch_hits h
                  join public.listing_watches w on w.id = h.watch_id
                  where h.listing_id = l.id and w.owner_id = p_note.user_id
                    and w.kind || '_match' = p_note.kind
                  order by h.created_at desc, w.id limit 1)))
      from public.listings l where l.id = item and l.status = 'for_sale');
  elsif p_note.kind = 'ride_match' then
    return (
      select jsonb_strip_nulls(jsonb_build_object(
        'date', r.departure_date,
        'time', to_char(r.departure_time, 'HH24:MI'),
        'text', left(r.note, 400),
        'watch', (select w.name from public.watch_hits h
                  join public.listing_watches w on w.id = h.watch_id
                  where h.item_id = r.id and w.owner_id = p_note.user_id
                  order by h.created_at desc, w.id limit 1)))
      from public.rides r where r.id = item and r.cancelled_at is null);
  elsif p_note.kind = 'stay_match' then
    return (
      select jsonb_strip_nulls(jsonb_build_object(
        'place', s.town,
        'text', left(s.description, 400),
        'watch', (select w.name from public.watch_hits h
                  join public.listing_watches w on w.id = h.watch_id
                  where h.item_id = s.id and w.owner_id = p_note.user_id
                  order by h.created_at desc, w.id limit 1)))
      from public.stay_offers s
      where s.id = item and private.stay_is_shown(s)
        and not public.members_blocked(s.owner_id, p_note.user_id));
  elsif p_note.kind = 'job_match' then
    return jsonb_build_object('jobs', (
      select coalesce(jsonb_agg(to_jsonb(newest) - 'found'), '[]')
      from (
        select j.id, left(j.title, 120) as title, j.company, j.location, h.created_at as found
        from public.watch_hits h join public.jobs j on j.id = h.item_id
        where h.watch_id = item and j.listed and j.closed_at is null
        order by h.created_at desc, j.relevant_at desc, j.id
        -- No more than were announced; the others the member knows already.
        limit least((p_note.params ->> 'total')::integer, 5)
      ) newest));
  end if;
  return null;
exception when others then
  -- The e-mail goes out without it.
  raise warning 'match_preview: %', sqlerrm;
  return null;
end;
$$;

create or replace function public.report_jobs_to_watches()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  watch public.listing_watches;
  started timestamptz := now();
  found_now integer;
  told integer := 0;
begin
  -- Two runs at once would count the same jobs twice.
  perform pg_advisory_xact_lock(hashtextextended('report_jobs_to_watches', 0));
  for watch in
    select w.* from public.listing_watches w
    join public.users u on u.id = w.owner_id and u.deleted_at is null
    where w.kind = 'job' and w.paused_at is null and w.checked_at < started
    order by w.id
  loop
    begin
      with fresh as (
        insert into public.watch_hits (watch_id, item_id)
        select watch.id, j.id from public.jobs j
        -- An hour back for what was being saved during the last run.
        where j.relevant_at > greatest(watch.armed_at, watch.checked_at - interval '1 hour')
          and j.listed and j.closed_at is null
          and (j.valid_until is null or j.valid_until >= public.earliest_today())
          and j.author_id <> watch.owner_id
          and (watch.country is null or j.country = watch.country)
          and j.perks @> watch.perks
          and (watch.duration is null or j.duration = watch.duration)
          and (watch.category is null
               or strpos(lower(j.category), lower(watch.category)) > 0)
          and (watch.place is null or strpos(lower(j.location), lower(watch.place)) > 0)
          and (watch.search is null
               or strpos(lower(j.title), lower(watch.search)) > 0
               or strpos(lower(j.location), lower(watch.search)) > 0
               or strpos(lower(j.company), lower(watch.search)) > 0
               or strpos(lower(j.description), lower(watch.search)) > 0)
          and not public.members_blocked(watch.owner_id, j.author_id)
        on conflict do nothing
        returning 1
      )
      select count(*) into found_now from fresh;

      if found_now > 0 then
        perform public.notify_member(watch.owner_id, 'watch_jobs:' || watch.id, 'job_match',
          jsonb_build_object(
            'title', coalesce(watch.name, watch.search, watch.place, watch.category,
                              watch.country, watch.duration, watch.perks[1]),
            -- Together with what the member has not opened yet.
            'total', found_now + coalesce((
              select (n.params ->> 'total')::integer from public.member_notifications n
              where n.user_id = watch.owner_id and n.read_at is null
                and n.subject = 'watch_jobs:' || watch.id), 0)
          ),
          '/marketplace/jobs?' || concat_ws('&',
            'q=' || private.url_part(watch.search),
            'category=' || private.url_part(watch.category),
            'location=' || private.url_part(watch.place),
            'country=' || watch.country,
            'duration=' || private.url_part(watch.duration),
            'perks=' || private.url_part(nullif(array_to_string(watch.perks, ','), ''))));
        told := told + 1;
      end if;
      update public.listing_watches
      set checked_at = started,
          last_used_at = case when found_now > 0 then started else last_used_at end
      where id = watch.id;
    exception when others then
      -- The next run tries this one again.
      raise warning 'report_jobs_to_watches %: %', watch.id, sqlerrm;
    end;
  end loop;

  -- Rides that have left are no news any more.
  delete from public.member_notifications n
  using public.watch_hits h
  join public.listing_watches w on w.id = h.watch_id
  join public.rides r on r.id = h.item_id
  where r.departure_date < public.earliest_today()
    and n.user_id = w.owner_id and n.subject = 'watch_ride:' || r.id
    and n.read_at is null;
  -- So are places that nobody offers any more.
  delete from public.member_notifications n
  using public.watch_hits h
  join public.listing_watches w on w.id = h.watch_id
  join public.stay_offers s on s.id = h.item_id
  where s.listed_until < public.earliest_today()
    and n.user_id = w.owner_id and n.subject = 'watch_stay:' || s.id
    and n.read_at is null;
  delete from public.watch_hits where created_at < now() - interval '1 year';
  return told;
end;
$$;
