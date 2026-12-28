-- Questions the administrators add to the page of frequent questions, next to the
-- fixed ones in the texts of the app. Everybody reads the published ones; writing
-- goes only through the functions below, which ask for an administrator and write
-- into the log.
--
-- Only adds things, so the previous version of the app does not notice, and the
-- new one shows the fixed questions alone when the table is not there.
-- Back: drop the four functions admin_*faq*, private.log_faq, the table
-- public.faq_entries and the
-- function private.faq_texts_ok. The added questions are lost with the table.

create function private.faq_texts_ok(p_texts jsonb) returns boolean
language sql immutable set search_path to ''
as $$
  select case when jsonb_typeof(p_texts) is distinct from 'object' then false
    else (select count(*) between 1 and 16 and coalesce(bool_and(
        case when jsonb_typeof(v.value) = 'object' then
          v.value - 'question' - 'answer' = '{}'::jsonb
          and jsonb_typeof(v.value -> 'question') is not distinct from 'string'
          and jsonb_typeof(v.value -> 'answer') is not distinct from 'string'
          and char_length(btrim(v.value ->> 'question')) between 1 and 300
          and char_length(btrim(v.value ->> 'answer')) between 1 and 3000
        else false end
        and v.key in ('en', 'cs', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'nl', 'pl',
                      'pt', 'ru', 'th', 'tr', 'vi', 'zh')), false)
      from jsonb_each(p_texts) v) end;
$$;
revoke all on function private.faq_texts_ok(jsonb) from public, anon, authenticated;

create table public.faq_entries (
  id uuid primary key default gen_random_uuid(),
  position integer not null,
  published boolean not null default false,
  texts jsonb not null check (private.faq_texts_ok(texts)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint faq_entries_languages check (not published or texts ?| array['cs', 'en'])
);
comment on table public.faq_entries is
  'Frequent questions added in the administration, shown on /faq after the fixed ones';
comment on column public.faq_entries.texts is
  'Plain text in each language: {"cs": {"question", "answer"}}';

alter table public.faq_entries enable row level security;
revoke all on public.faq_entries from public, anon, authenticated, service_role;
grant select on public.faq_entries to anon, authenticated, service_role;
create policy faq_entries_guests on public.faq_entries for select to anon
  using (published);
create policy faq_entries_members on public.faq_entries for select to authenticated
  using (published);

create trigger refuse_blocked_account before insert or update or delete
  on public.faq_entries for each statement
  execute function private.refuse_blocked_account();

-- Only what everybody could read goes into the log: a draft may still hold the
-- words of the person who asked.
create function private.log_faq(p_actor uuid, p_action text, p_entry public.faq_entries)
returns void
language sql security definer set search_path to ''
as $$
  select private.log_admin(p_actor, p_action, 'faq', p_entry.id::text, null,
    case when p_entry.published then
      coalesce(p_entry.texts -> 'cs', p_entry.texts -> 'en') ->> 'question' end);
$$;
revoke all on function private.log_faq(uuid, text, public.faq_entries)
  from public, anon, authenticated;

create function public.admin_faq()
returns table (id uuid, "position" integer, published boolean, texts jsonb, updated_at timestamptz)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query
  select f.id, f.position, f.published, f.texts, f.updated_at
  from public.faq_entries f order by f.position, f.id;
end;
$$;

-- Without an id a new question at the end, not published.
create function public.admin_save_faq(p_texts jsonb, p_id uuid default null,
  p_seen timestamptz default null) returns uuid
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  entry public.faq_entries;
begin
  if private.faq_texts_ok(p_texts) is not true then
    raise exception 'faq_texts' using errcode = '23514';
  end if;
  if p_id is null then
    -- One at a time, so that two new ones do not share a place.
    perform pg_advisory_xact_lock(hashtextextended('faq_entries', 0));
    if (select count(*) from public.faq_entries) >= 100 then
      raise exception 'faq_full' using errcode = '23514';
    end if;
    insert into public.faq_entries (position, texts)
    values ((select coalesce(max(f.position), 0) + 1 from public.faq_entries f), p_texts)
    returning * into entry;
  else
    if exists (select 1 from public.faq_entries f where f.id = p_id and f.published)
       and not p_texts ?| array['cs', 'en'] then
      raise exception 'faq_language' using errcode = '23514';
    end if;
    update public.faq_entries f set texts = p_texts, updated_at = clock_timestamp()
    where f.id = p_id and f.updated_at = p_seen
    returning * into entry;
    if not found then
      raise exception 'Changed meanwhile' using errcode = 'P0002';
    end if;
  end if;
  perform private.log_faq(me, 'faq_saved', entry);
  return entry.id;
end;
$$;

create function public.admin_set_faq(p_id uuid, p_seen timestamptz, p_action text) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  entry public.faq_entries;
begin
  if p_action is null or p_action not in ('published', 'hidden', 'deleted') then
    raise exception 'Unknown action' using errcode = '22023';
  end if;
  select * into entry from public.faq_entries f
  where f.id = p_id and f.updated_at = p_seen for update;
  if not found
     or (p_action <> 'deleted' and entry.published = (p_action = 'published')) then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  if p_action = 'deleted' then
    delete from public.faq_entries f where f.id = p_id;
  elsif p_action = 'published' and not entry.texts ?| array['cs', 'en'] then
    raise exception 'faq_language' using errcode = '23514';
  else
    update public.faq_entries f
    set published = (p_action = 'published'), updated_at = clock_timestamp()
    where f.id = p_id;
    -- Before or after this step everybody could read it.
    entry.published := true;
  end if;
  perform private.log_faq(me, 'faq_' || p_action, entry);
end;
$$;

-- Changes places with the one before or after it. At the end nothing happens.
create function public.admin_move_faq(p_id uuid, p_up boolean) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  entry public.faq_entries;
  other public.faq_entries;
begin
  perform pg_advisory_xact_lock(hashtextextended('faq_entries', 0));
  select * into entry from public.faq_entries f where f.id = p_id;
  if not found then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  select * into other from public.faq_entries f
  where case when p_up then f.position < entry.position else f.position > entry.position end
  order by abs(f.position - entry.position) limit 1;
  if not found then
    return;
  end if;
  update public.faq_entries f
  set position = case when f.id = entry.id then other.position else entry.position end
  where f.id in (entry.id, other.id);
  perform private.log_faq(me, 'faq_moved', entry);
end;
$$;

revoke all on function public.admin_faq() from public, anon;
revoke all on function public.admin_save_faq(jsonb, uuid, timestamptz) from public, anon;
revoke all on function public.admin_set_faq(uuid, timestamptz, text) from public, anon;
revoke all on function public.admin_move_faq(uuid, boolean) from public, anon;
grant execute on function public.admin_faq() to authenticated;
grant execute on function public.admin_save_faq(jsonb, uuid, timestamptz) to authenticated;
grant execute on function public.admin_set_faq(uuid, timestamptz, text) to authenticated;
grant execute on function public.admin_move_faq(uuid, boolean) to authenticated;
