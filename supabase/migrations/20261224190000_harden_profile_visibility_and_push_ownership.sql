-- Members the caller has something in common with: a conversation, a deal, a
-- rental, a ride, a plan or an application. They need to know who the other
-- person is, also when that person hides from the community. Everybody else
-- does not get to know a hidden member by guessing or keeping their id.
create or replace function private.deals_with(p_member uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null and (
    exists (select 1 from public.conversations c
            where c.participant_ids @> array[(select auth.uid())::text, p_member::text])
    or exists (select 1 from public.listing_offers o
               where (o.buyer_id = (select auth.uid()) and o.seller_id = p_member)
                  or (o.seller_id = (select auth.uid()) and o.buyer_id = p_member))
    or exists (select 1 from public.listing_transfers t
               where (t.buyer_id = (select auth.uid()) and t.seller_id = p_member)
                  or (t.seller_id = (select auth.uid()) and t.buyer_id = p_member))
    or exists (select 1 from public.ride_requests q
               join public.rides r on r.id = q.ride_id
               where (r.driver_id = (select auth.uid()) and q.member_id = p_member)
                  or (q.member_id = (select auth.uid()) and r.driver_id = p_member))
    or exists (select 1 from public.applications a
               join public.jobs j on j.id = a.job_id
               where (j.author_id = (select auth.uid()) and a.applicant_id = p_member)
                  or (a.applicant_id = (select auth.uid()) and j.author_id = p_member))
    or exists (select 1 from public.travel_plans p
               where (p.owner_id = (select auth.uid()) or (select auth.uid())::text = any (p.participant_ids))
                 and (p.owner_id = p_member or p_member::text = any (p.participant_ids)))
    or exists (select 1 from public.rentals r
               where (r.owner_id = (select auth.uid()) and r.borrower_id = p_member)
                  or (r.borrower_id = (select auth.uid()) and r.owner_id = p_member))
  );
$function$;
revoke all on function private.deals_with(uuid) from public;

-- Respect community visibility when resolving a profile by ID.
-- A hidden member is still known to themselves and to whom they deal with.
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
    and (u.is_visible_in_community is true or u.id = (select auth.uid())
         or private.deals_with(u.id));
$function$;

-- Aggregate ratings follow the same community visibility rule as profiles.
-- Keep the one-row aggregate shape so existing callers need no changes.
create or replace function public.get_user_rating(user_uuid uuid)
returns table (average_rating numeric, review_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    round(avg(r.rating)::numeric, 2) as average_rating,
    count(r.id) as review_count
  from public.reviews r
  where r.reviewed_id = user_uuid
    and exists (
      select 1
      from public.users u
      where u.id = user_uuid
        and u.deleted_at is null
        and (u.is_visible_in_community is true or u.id = (select auth.uid())
             or private.deals_with(u.id))
    );
$function$;

revoke all on function public.get_user_rating(uuid) from public;
grant execute on function public.get_user_rating(uuid) to anon, authenticated, service_role;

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
