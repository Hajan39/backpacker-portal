-- Knowing somebody's address must not be enough to change what they receive:
-- the filter of an active subscription changes only for its signed-in owner.
-- After unsubscribing (link in every email) a new filter can be chosen.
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
  set unsubscribed_at = null, filters = v_filters
  where email = v_email and unsubscribed_at is not null;

  if found then
    return 'resubscribed';
  end if;

  update public.newsletter_subscribers set filters = v_filters
  where email = v_email and user_id is not null and user_id = auth.uid()
    and v_filters is not null;

  if found then
    return 'subscribed';
  end if;
  return 'already';
end;
$$;
