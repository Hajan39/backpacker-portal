-- The answer to a sign-up told whether a typed address already subscribes. Now it
-- is always 'confirm', except to a member who types their own confirmed address.
-- Only that member changes a confirmed subscription, and only then it is linked
-- to the account: an address typed for somebody else was, so its filters could be
-- changed after the owner had confirmed it.
-- Changes no existing rows. Going back: run the function from
-- 20261224000018_review_fixes_2.sql.
create or replace function public.subscribe_newsletter(
  p_email text, p_source text default null, p_filters jsonb default null
) returns text
language plpgsql security definer set search_path to ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_filters jsonb := public.clean_alert_filters(p_filters);
  v_own boolean := exists (
    select 1 from auth.users a
    where a.id = auth.uid() and a.email_confirmed_at is not null
      and lower(a.email) = lower(btrim(p_email)));
  v_member uuid;
  v_row public.newsletter_subscribers;
begin
  if v_email is null
    or char_length(v_email) > 254
    or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'invalid email' using errcode = '22023';
  end if;
  if v_own then
    v_member := (select u.id from public.users u where u.id = auth.uid());
  end if;

  insert into public.newsletter_subscribers (email, source, user_id, filters, confirmed_at)
  values (v_email, left(p_source, 100), v_member, v_filters, case when v_own then now() end)
  on conflict do nothing;
  if found then
    return case when v_own then 'subscribed' else 'confirm' end;
  end if;

  if not v_own then
    -- A confirmed subscription stays as its owner set it.
    update public.newsletter_subscribers n
    set unsubscribed_at = null, filters = v_filters, confirmed_at = null
    where lower(n.email) = v_email
      and (n.unsubscribed_at is not null or n.confirmed_at is null);
    return 'confirm';
  end if;

  select * into v_row from public.newsletter_subscribers n
  where lower(n.email) = v_email for update;
  update public.newsletter_subscribers n
  set unsubscribed_at = null, confirmed_at = coalesce(n.confirmed_at, now()), user_id = v_member,
      filters = case when v_row.unsubscribed_at is null and v_row.confirmed_at is not null
                then coalesce(v_filters, n.filters) else v_filters end
  where n.id = v_row.id;
  if v_row.unsubscribed_at is not null or v_row.confirmed_at is null then
    return 'resubscribed';
  end if;
  return case when v_filters is null then 'already' else 'subscribed' end;
end;
$$;
