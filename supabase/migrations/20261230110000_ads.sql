-- Labelled adverts of partners in the guides, among jobs and in the marketplace. The
-- operator adds them in the administration; members and guests only read those
-- that run now. Writing goes only through the functions below, which ask for an
-- administrator and write into the log.
--
-- Only adds things, and nothing is shown until an advert is published.
-- Back: drop the three functions admin_*ad*, private.log_ad, the table public.ads
-- and the function private.ad_texts_ok.

create function private.ad_texts_ok(p_texts jsonb) returns boolean
language sql immutable set search_path to ''
as $$
  select case when jsonb_typeof(p_texts) is distinct from 'object' then false
    else (select count(*) between 1 and 16 and coalesce(bool_and(
        case when jsonb_typeof(v.value) = 'object' then
          v.value - 'title' - 'text' - 'button' = '{}'::jsonb
          and jsonb_typeof(v.value -> 'title') is not distinct from 'string'
          and jsonb_typeof(v.value -> 'text') is not distinct from 'string'
          and jsonb_typeof(v.value -> 'button') is not distinct from 'string'
          and char_length(btrim(v.value ->> 'title')) between 1 and 80
          and char_length(btrim(v.value ->> 'text')) between 1 and 300
          and char_length(btrim(v.value ->> 'button')) between 1 and 40
        else false end
        and v.key in ('en', 'cs', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'nl', 'pl',
                      'pt', 'ru', 'th', 'tr', 'vi', 'zh')), false)
      from jsonb_each(p_texts) v) end;
$$;
revoke all on function private.ad_texts_ok(jsonb) from public, anon, authenticated;

create table public.ads (
  id uuid primary key default gen_random_uuid(),
  -- Whose advert it is. Everybody sees the name.
  advertiser text not null check (char_length(btrim(advertiser)) between 1 and 80),
  kind text not null check (kind in ('commission', 'paid', 'own')),
  place text not null check (place in ('everywhere', 'guides', 'jobs', 'market')),
  -- A theme of guides, a kind of work or a kind of goods. Null: all of them.
  category text check (category ~ '^[a-z_]{1,40}$' and place <> 'everywhere'),
  -- Null: every country.
  country text check (country ~ '^[A-Z]{2}$'),
  url text not null check (char_length(url) <= 1000
    and url ~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+([/?#][!-~]*)?$'),
  texts jsonb not null check (private.ad_texts_ok(texts)),
  starts_on date not null default current_date,
  -- The last day. Null: until somebody hides it.
  ends_on date check (ends_on >= starts_on),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.ads is
  'Adverts of partners, written in the administration and always shown with a label';
comment on column public.ads.kind is
  'commission: we may get a share of a purchase, paid: paid for the place, own: our own project';
comment on column public.ads.texts is
  'Plain text in each language: {"cs": {"title", "text", "button"}}';

alter table public.ads enable row level security;
revoke all on public.ads from public, anon, authenticated, service_role;
grant select on public.ads to anon, authenticated, service_role;
create policy ads_guests on public.ads for select to anon
  using (published and starts_on <= current_date and (ends_on is null or ends_on >= current_date));
create policy ads_members on public.ads for select to authenticated
  using (published and starts_on <= current_date and (ends_on is null or ends_on >= current_date));

create trigger refuse_blocked_account before insert or update or delete
  on public.ads for each statement
  execute function private.refuse_blocked_account();

-- A contract that was only being prepared does not go into the log by name.
create function private.log_ad(p_actor uuid, p_action text, p_ad public.ads) returns void
language sql security definer set search_path to ''
as $$
  select private.log_admin(p_actor, p_action, 'ad', p_ad.id::text, null,
    case when p_ad.published then p_ad.advertiser end);
$$;
revoke all on function private.log_ad(uuid, text, public.ads) from public, anon, authenticated;

create function public.admin_ads() returns setof public.ads
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query select * from public.ads a order by a.created_at desc, a.id;
end;
$$;

-- Without an id a new advert, not published.
create function public.admin_save_ad(p_advertiser text, p_kind text, p_place text,
  p_category text, p_country text, p_url text, p_texts jsonb, p_starts_on date, p_ends_on date,
  p_id uuid default null, p_seen timestamptz default null) returns uuid
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  ad public.ads;
begin
  if p_id is null then
    perform pg_advisory_xact_lock(hashtextextended('ads', 0));
    if (select count(*) from public.ads) >= 200 then
      raise exception 'ads_full' using errcode = '23514';
    end if;
    insert into public.ads (advertiser, kind, place, category, country, url, texts, starts_on, ends_on)
    values (btrim(p_advertiser), p_kind, p_place, p_category, p_country, btrim(p_url),
      p_texts, p_starts_on, p_ends_on)
    returning * into ad;
  else
    update public.ads a set advertiser = btrim(p_advertiser), kind = p_kind,
      place = p_place, category = p_category, country = p_country, url = btrim(p_url), texts = p_texts,
      starts_on = p_starts_on, ends_on = p_ends_on, updated_at = clock_timestamp()
    where a.id = p_id and a.updated_at = p_seen
    returning * into ad;
    if not found then
      raise exception 'Changed meanwhile' using errcode = 'P0002';
    end if;
  end if;
  perform private.log_ad(me, 'ad_saved', ad);
  return ad.id;
end;
$$;

create function public.admin_set_ad(p_id uuid, p_seen timestamptz, p_action text) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  ad public.ads;
begin
  if p_action is null or p_action not in ('published', 'hidden', 'deleted') then
    raise exception 'Unknown action' using errcode = '22023';
  end if;
  select * into ad from public.ads a where a.id = p_id and a.updated_at = p_seen for update;
  if not found or (p_action <> 'deleted' and ad.published = (p_action = 'published')) then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  if p_action = 'deleted' then
    delete from public.ads a where a.id = p_id;
  else
    update public.ads a
    set published = (p_action = 'published'), updated_at = clock_timestamp()
    where a.id = p_id;
    -- Before or after this step everybody could see it.
    ad.published := true;
  end if;
  perform private.log_ad(me, 'ad_' || p_action, ad);
end;
$$;

revoke all on function public.admin_ads() from public, anon;
revoke all on function public.admin_save_ad(text, text, text, text, text, text, jsonb, date, date, uuid, timestamptz)
  from public, anon;
revoke all on function public.admin_set_ad(uuid, timestamptz, text) from public, anon;
grant execute on function public.admin_ads() to authenticated;
grant execute on function public.admin_save_ad(text, text, text, text, text, text, jsonb, date, date, uuid, timestamptz)
  to authenticated;
grant execute on function public.admin_set_ad(uuid, timestamptz, text) to authenticated;
