-- Job alerts for a saved search instead of one digest for everybody.

alter table public.newsletter_subscribers
  add column if not exists filters jsonb;

-- Keep only known keys with short text values.
create or replace function public.clean_alert_filters(p jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case when jsonb_typeof(p) = 'object' then (
    select jsonb_object_agg(e.key, left(btrim(e.value #>> '{}'), 100))
    from jsonb_each(p) e
    where e.key in ('q', 'country', 'category', 'location', 'perks')
      and jsonb_typeof(e.value) = 'string'
      and btrim(e.value #>> '{}') <> ''
  ) end;
$$;

drop function if exists public.subscribe_newsletter(text, text);
create or replace function public.subscribe_newsletter(
  p_email text,
  p_source text default null,
  p_filters jsonb default null
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(btrim(p_email));
  v_filters jsonb := public.clean_alert_filters(p_filters);
begin
  if v_email is null
    or char_length(v_email) > 254
    or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  insert into public.newsletter_subscribers (email, source, user_id, filters)
  values (
    v_email,
    left(p_source, 100),
    (select u.id from public.users u where u.id = auth.uid()),
    v_filters
  )
  on conflict (email) do nothing;

  if found then
    return 'subscribed';
  end if;

  update public.newsletter_subscribers
  set unsubscribed_at = null, filters = coalesce(v_filters, filters)
  where email = v_email and unsubscribed_at is not null;

  if found then
    return 'resubscribed';
  end if;

  if v_filters is not null then
    update public.newsletter_subscribers set filters = v_filters
    where email = v_email;
  end if;
  return 'already';
end;
$$;

revoke all on function public.subscribe_newsletter(text, text, jsonb) from public;
grant execute on function public.subscribe_newsletter(text, text, jsonb)
  to anon, authenticated;
