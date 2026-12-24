-- Scope browser-triggered notification delivery to the authenticated member.
-- The service-role cron may still pass NULL to drain the global queue.
drop function if exists public.claim_notifications(integer);

create function public.claim_notifications(
  p_limit integer default 50,
  p_user_id uuid default null
)
returns table (
  id uuid,
  kind text,
  params jsonb,
  link text,
  email text,
  language text,
  unsubscribe_token uuid,
  endpoints text[]
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed uuid[];
begin
  with ranked as (
    select n.id, n.user_id,
      row_number() over (partition by n.user_id order by n.created_at, n.id) as place
    from public.member_notifications n
    where n.delivered_at is null
      and n.read_at is null
      and n.attempts < 3
      and n.created_at > pg_catalog.now() - interval '3 days'
      and (p_user_id is null or n.user_id = p_user_id)
  ), waiting as (
    select n.id
    from public.member_notifications n
    where n.delivered_at is null
      and n.id in (
        select r.id
        from ranked r
        where r.place + (
          select count(*)
          from public.member_notifications d
          where d.user_id = r.user_id
            and d.delivered_at > pg_catalog.now() - interval '1 day'
        ) <= 20
      )
    order by n.created_at
    limit pg_catalog.least(pg_catalog.greatest(p_limit, 1), 100)
    for update skip locked
  ), done as (
    update public.member_notifications n
    set delivered_at = pg_catalog.now(), attempts = n.attempts + 1
    from waiting w
    where n.id = w.id
    returning n.id
  )
  select pg_catalog.array_agg(done.id) into claimed from done;

  insert into public.member_contact (user_id)
  select distinct n.user_id
  from public.member_notifications n
  where n.id = any (claimed)
  on conflict do nothing;

  return query
  select n.id, n.kind, n.params, n.link,
    case when (s.notifications ->> 'email') is distinct from 'false'
         then account.email::text end,
    c.language, c.unsubscribe_token,
    array(
      select p.endpoint
      from public.push_subscriptions p
      where p.user_id = n.user_id
    )
  from public.member_notifications n
  join public.users u on u.id = n.user_id and u.deleted_at is null
  join public.member_contact c on c.user_id = n.user_id
  left join auth.users account
    on account.id = n.user_id and account.email_confirmed_at is not null
  left join public.user_settings s on s.user_id = n.user_id
  where n.id = any (claimed);
end;
$$;

revoke all on function public.claim_notifications(integer, uuid)
  from public, anon, authenticated;
grant execute on function public.claim_notifications(integer, uuid)
  to service_role;
