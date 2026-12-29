-- Notifications in the apps for Android and iOS. A phone with the app has a token
-- of Firebase instead of the address a browser gets, so each row says which of
-- the two it is, and the server gets them apart. Nothing existing changes: every
-- row there is belongs to a browser, and the server that is running now goes on
-- reading `endpoints`.
--
-- Way back: delete the rows whose kind is not 'web', restore claim_notifications
-- from 20261230100900_watch_filters_and_previews.sql, drop save_push_token and
-- then the column.

alter table public.push_subscriptions
  add column kind text not null default 'web'
    constraint push_subscriptions_kind_check check (kind in ('web', 'android', 'ios'));

comment on column public.push_subscriptions.kind is
  'web: endpoint is an address of a push service. android, ios: it is a token of Firebase.';

-- The same rules as save_push_subscription: a token somebody else has is refused,
-- the app then asks Firebase for a new one, and a member keeps the ten newest.
create function public.save_push_token(p_token text, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  if p_kind is null or p_kind not in ('android', 'ios')
     or p_token is null or char_length(p_token) not between 20 and 1000
     or p_token !~ '^[A-Za-z0-9_:-]+$' then
    raise exception 'Unknown push token' using errcode = '23514';
  end if;

  insert into public.push_subscriptions (endpoint, user_id, kind)
  values (p_token, me, p_kind)
  on conflict (endpoint) do update
    set kind = excluded.kind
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
$$;

revoke all on function public.save_push_token(text, text) from public, anon, authenticated;
grant execute on function public.save_push_token(text, text) to authenticated, service_role;

-- Same as before, with the tokens of the apps in a column of their own.
drop function public.claim_notifications(integer, uuid, boolean);

create function public.claim_notifications(
  p_limit integer default 50,
  p_user_id uuid default null,
  p_fresh_only boolean default false
)
returns table (
  id uuid,
  kind text,
  params jsonb,
  link text,
  email text,
  language text,
  unsubscribe_token uuid,
  endpoints text[],
  preview jsonb,
  app_tokens text[]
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
      and n.attempts < case when p_fresh_only then 1 else 3 end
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
    limit least(greatest(p_limit, 1), 100)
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
      where p.user_id = n.user_id and p.kind = 'web'
    ),
    private.match_preview(n),
    array(
      select p.endpoint
      from public.push_subscriptions p
      where p.user_id = n.user_id and p.kind <> 'web'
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

revoke all on function public.claim_notifications(integer, uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.claim_notifications(integer, uuid, boolean)
  to service_role;
