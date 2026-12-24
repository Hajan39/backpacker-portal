-- Respect community visibility when resolving a profile by ID.
-- A member may still retrieve their own profile while hidden from the community.
create or replace function public.get_user_profile(p_user_id uuid)
returns setof public.users
language sql
stable
security definer
set search_path = ''
as $function$
  select (public.public_user_row(u)).*
  from public.users u
  where u.id = p_user_id
    and u.deleted_at is null
    and (u.is_visible_in_community is true or u.id = (select auth.uid()));
$function$;

-- A push endpoint is an account-bound credential. Never let another member
-- reassign an endpoint that is already registered to a different account.
create or replace function public.save_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  if p_endpoint is null
     or char_length(p_endpoint) > 1000
     or p_endpoint !~
       '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/[!-~]+$' then
    raise exception 'Unknown push service' using errcode = '23514';
  end if;

  insert into public.push_subscriptions (endpoint, user_id)
  values (p_endpoint, me)
  on conflict (endpoint) do update
    set user_id = excluded.user_id
    where public.push_subscriptions.user_id = me;

  if not found then
    raise exception 'Push endpoint belongs to another account' using errcode = '42501';
  end if;

  delete from public.push_subscriptions p
  where p.user_id = me
    and p.endpoint not in (
      select q.endpoint
      from public.push_subscriptions q
      where q.user_id = me
      order by q.created_at desc
      limit 10
    );
end;
$function$;

revoke all on function public.get_user_profile(uuid) from public;
grant execute on function public.get_user_profile(uuid) to anon, authenticated, service_role;

revoke all on function public.save_push_subscription(text) from public, anon, authenticated;
grant execute on function public.save_push_subscription(text) to authenticated, service_role;
