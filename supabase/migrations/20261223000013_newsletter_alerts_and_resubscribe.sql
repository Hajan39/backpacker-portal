-- Weekly alert idempotency, and resubscribing after an unsubscribe.

alter table public.newsletter_subscribers
  add column if not exists last_alert_sent_at timestamptz;

create or replace function public.subscribe_newsletter(
  p_email text,
  p_source text default null
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(btrim(p_email));
begin
  if v_email is null
    or char_length(v_email) > 254
    or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  insert into public.newsletter_subscribers (email, source, user_id)
  values (
    v_email,
    left(p_source, 100),
    (select u.id from public.users u where u.id = auth.uid())
  )
  on conflict (email) do nothing;

  if found then
    return 'subscribed';
  end if;

  update public.newsletter_subscribers
  set unsubscribed_at = null
  where email = v_email and unsubscribed_at is not null;

  if found then
    return 'resubscribed';
  end if;
  return 'already';
end;
$$;

revoke all on function public.subscribe_newsletter(text, text) from public;
grant execute on function public.subscribe_newsletter(text, text)
  to anon, authenticated;
