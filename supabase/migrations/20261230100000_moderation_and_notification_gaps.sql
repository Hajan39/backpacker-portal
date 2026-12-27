-- Gaps found in the review before the launch: a member could look deleted and
-- escape the moderation, a new plan could collect hidden members, notifications
-- to others waited for the daily run, and some columns took what only the
-- server or the other side should write.

-- 1. deleted_at belongs to the server. Whoever could set it was invisible to
-- reports, blocks and the administration, and still able to write.
create or replace function public.guard_users_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_end_user_request() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.id is distinct from auth.uid() then
      raise exception 'A profile can only be created for the signed-in user'
        using errcode = '42501';
    end if;
    -- Nobody starts with elevated rights.
    if new.role is not null and upper(new.role::text) <> 'USER' then
      raise exception 'A new profile cannot request an elevated role'
        using errcode = '42501';
    end if;
    new.deleted_at := null;
    return new;
  end if;
  if new.id is distinct from old.id then
    raise exception 'The profile id cannot be changed' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    raise exception 'A role is changed in the administration' using errcode = '42501';
  end if;
  if new.deleted_at is distinct from old.deleted_at then
    raise exception 'An account is deleted in the settings' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.is_admin(user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and user_id = (select auth.uid())
    and exists (select 1 from public.users u
                where u.id = (select auth.uid()) and u.role = 'ADMIN'
                  and u.deleted_at is null)
    and private.second_step_done();
$$;

-- 2. A new plan takes the same members, and as many, as adding them one by one.
create or replace function public.guard_travel_plan_participants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.participant_ids := coalesce(new.participant_ids, '{}');
  new.itinerary := coalesce(new.itinerary, '[]');
  if tg_op = 'UPDATE' then
    if new.participant_ids <> '{}' or new.itinerary <> '[]' then
      -- A page opened before the two moved. Better an error than a lost change.
      raise exception 'Load the page again' using errcode = 'PT409';
    end if;
    return new;
  end if;
  if jsonb_typeof(new.itinerary) <> 'array' or jsonb_array_length(new.itinerary) > 200 then
    raise exception 'Too many stops' using errcode = '54000';
  end if;
  new.participant_ids := array(
    select distinct u.id::text from public.users u
    where u.deleted_at is null and u.id <> new.owner_id
      and u.id::text = any (new.participant_ids::text[])
      and not public.members_blocked(u.id, new.owner_id)
      and (not public.is_end_user_request() or private.sees_member(u.id))
    order by 1 limit 50
  );
  return new;
end;
$$;

create or replace function private.split_new_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  who text;
begin
  perform private.take_itinerary(new.id, new.itinerary);
  foreach who in array new.participant_ids loop
    if public.is_end_user_request() then
      perform public.count_write(auth.uid()::text, 'plan_members', 30, 60);
    end if;
    insert into public.travel_plan_members (plan_id, user_id) values (new.id, who::uuid);
    perform private.tell_plan_member(new.id, who::uuid);
  end loop;
  update public.travel_plans set participant_ids = '{}', itinerary = '[]' where id = new.id;
  return null;
end;
$$;

-- 3. Every new price tells the other side again.
create trigger limit_new_prices
after update of offered_price, currency, counter_price on public.listing_offers
for each row
when ((old.offered_price, old.currency, old.counter_price)
      is distinct from (new.offered_price, new.currency, new.counter_price))
execute function public.limit_writes('20', '50');

-- 4. The driver and the day have to be those of the ride. Asked about a ride
-- that does not exist, the answer told who had blocked the caller.
create or replace function public.ride_visible(p_ride uuid, p_driver uuid, p_date date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_driver = auth.uid()
    or exists (
      select 1 from public.ride_requests q
      where q.ride_id = p_ride and q.member_id = auth.uid() and q.status = 'accepted'
    )
    or (
      p_date >= public.earliest_today()
      and exists (select 1 from public.rides r
                  where r.id = p_ride and r.driver_id = p_driver
                    and r.departure_date = p_date)
      and not public.members_blocked(p_driver, auth.uid())
      and exists (select 1 from public.users u
                  where u.id = p_driver and u.deleted_at is null)
    );
$$;

-- 5. Messages: the id stays, and members say only for themselves who has read.
create trigger keep_id before update on public.messages
for each row execute function private.keep_id();

create or replace function public.guard_messages_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me text := auth.uid()::text;
begin
  if not public.is_end_user_request() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.sender_id is distinct from auth.uid() then
      raise exception 'A message can only be sent as the signed-in user'
        using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.conversations c
      where c.id = new.conversation_id
        and me = any (c.participant_ids::text[])
    ) then
      raise exception 'You are not part of this conversation'
        using errcode = '42501';
    end if;
    new.read_by := array[me];
    return new;
  end if;

  if new.conversation_id is distinct from old.conversation_id
     or new.sender_id is distinct from old.sender_id then
    raise exception 'A message cannot be moved or reassigned'
      using errcode = '42501';
  end if;

  -- Other participants may mark a message as read, nothing more.
  if auth.uid() is distinct from old.sender_id
     and (new.text is distinct from old.text
          or to_jsonb(new.attachments) is distinct from to_jsonb(old.attachments)
          or new.created_at is distinct from old.created_at) then
    raise exception 'Only the sender can edit a message'
      using errcode = '42501';
  end if;

  new.read_by := case
    when me = any (new.read_by) and not me = any (coalesce(old.read_by, '{}'))
      then array_append(coalesce(old.read_by, '{}'), me)
    else old.read_by
  end;
  return new;
end;
$$;

-- 6. Feedback starts as submitted; promotion is not in the hands of the seller.
create function private.feedback_starts_new()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_end_user_request() then
    new.status := 'submitted';
  end if;
  return new;
end;
$$;
revoke all on function private.feedback_starts_new() from public, anon, authenticated;

create trigger feedback_starts_new before insert on public.feedback
for each row execute function private.feedback_starts_new();

revoke insert, update on public.listing_sales from anon, authenticated;
grant insert (id, listing_id, price, currency, status),
      update (listing_id, price, currency, status)
  on public.listing_sales to authenticated;

-- 7. A member's browser says that something is waiting. It used to get only the
-- notifications of that member, while the ones it had just caused belong to
-- somebody else and waited for the daily run. Now it sends out whatever has not
-- been tried yet; what an e-mail service refused is left to the daily run, or a
-- short outage would use up all three attempts. The caller learns nothing.
-- The previous version of the app still sends p_user_id.
drop function public.claim_notifications(integer, uuid);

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

revoke all on function public.claim_notifications(integer, uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.claim_notifications(integer, uuid, boolean)
  to service_role;

-- 8. The contact form is at /info/contact. Notices about a block or a hidden
-- advert led to a page that does not exist. Only the address changes in them.
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prokind = 'f'
      and p.prosrc like '%''/contact''%'
  loop
    execute replace(pg_catalog.pg_get_functiondef(f), '''/contact''', '''/info/contact''');
  end loop;
end;
$$;
update public.member_notifications set link = '/info/contact' where link = '/contact';
