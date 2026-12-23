-- 1. The preview of a conversation comes from its messages, not from members.
--    Before, either side could write any text there, even a blocked one.
create or replace function public.conversation_follows_messages()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations c
  set last_message = new.text,
      last_message_sender_id = new.sender_id,
      last_message_at = new.created_at,
      unread_by = array_remove(c.participant_ids, new.sender_id::text)
  where c.id = new.conversation_id;
  return null;
end;
$$;
revoke all on function public.conversation_follows_messages() from public, anon, authenticated;
drop trigger if exists conversation_follows_messages on public.messages;
create trigger conversation_follows_messages
  after insert on public.messages
  for each row execute function public.conversation_follows_messages();

create or replace function public.guard_conversations_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Depth 2 is the trigger above.
  if not public.is_end_user_request() or pg_trigger_depth() > 1 then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not (auth.uid()::text = any (new.participant_ids::text[])) then
      raise exception 'You can only start a conversation you take part in'
        using errcode = '42501';
    end if;
    new.last_message := '';
    new.last_message_sender_id := null;
    new.last_message_at := now();
    new.unread_by := '{}';
    return new;
  end if;

  if new.participant_ids is distinct from old.participant_ids then
    raise exception 'The participants of a conversation cannot be changed'
      using errcode = '42501';
  end if;
  -- Members may only mark it as read for themselves. Anything else is put
  -- back quietly: open tabs with the previous version still send it.
  if not (auth.uid()::text = any (coalesce(new.unread_by, '{}'))) then
    old.unread_by := array_remove(old.unread_by, auth.uid()::text);
  end if;
  old.updated_at := new.updated_at;
  return old;
end;
$$;

create or replace function public.mark_messages_read(p_conversation_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare me text := auth.uid()::text;
begin
  if p_user_id is distinct from auth.uid() or not exists (
    select 1 from conversations c
    where c.id = p_conversation_id and me = any (c.participant_ids)
  ) then
    raise exception 'You are not part of this conversation' using errcode = '42501';
  end if;
  update messages set read_by = array_append(coalesce(read_by, '{}'), me)
  where conversation_id = p_conversation_id
    and not (me = any (coalesce(read_by, '{}')));
  update conversations set unread_by = array_remove(unread_by, me)
  where id = p_conversation_id and me = any (unread_by);
end;
$$;
revoke all on function public.mark_messages_read(uuid, uuid) from public, anon;
grant execute on function public.mark_messages_read(uuid, uuid) to authenticated, service_role;

-- 2. When something was created is not for its author to say. A date in the
--    future kept an ad on top of the lists and in every weekly alert.
create or replace function public.server_sets_created_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.is_end_user_request() then
    new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
  end if;
  return new;
end;
$$;
do $$
declare tbl text;
begin
  foreach tbl in array array['jobs', 'listings', 'listing_sales', 'messages', 'applications',
    'reviews', 'travel_plans', 'travel_logs', 'feedback', 'feedback_comments']
  loop
    if exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = tbl
                 and column_name = 'created_at') then
      execute format('drop trigger if exists server_sets_created_at on public.%I', tbl);
      execute format('create trigger server_sets_created_at before insert or update on public.%I
        for each row execute function public.server_sets_created_at()', tbl);
    end if;
  end loop;
end;
$$;
update public.jobs set created_at = now() where created_at > now();

-- 3. Travel plans: ten invitations a day, and a way out for the invited.
create or replace function public.notify_plan_shared()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  member text;
  sent integer;
begin
  select count(*) into sent from public.member_notifications n
  where n.kind = 'plan_shared' and n.params ->> 'by' = new.owner_id::text
    and n.created_at > now() - interval '1 day';
  foreach member in array coalesce(new.participant_ids::text[], '{}')
  loop
    if tg_op = 'INSERT' or not (member = any (coalesce(old.participant_ids::text[], '{}'))) then
      exit when sent >= 10;
      sent := sent + 1;
      perform public.notify_member(member::uuid, 'plan:' || new.id, 'plan_shared',
        jsonb_build_object('title', left(new.title, 120), 'by', new.owner_id),
        '/travel/' || new.id);
    end if;
  end loop;
  return null;
end;
$$;
create index if not exists member_notifications_plan_sender
  on public.member_notifications ((params ->> 'by'), created_at) where kind = 'plan_shared';

create or replace function public.leave_travel_plan(p_plan_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.travel_plans
  set participant_ids = array_remove(participant_ids, auth.uid()::text)
  where id = p_plan_id and auth.uid()::text = any (participant_ids);
$$;
revoke all on function public.leave_travel_plan(uuid) from public, anon;
grant execute on function public.leave_travel_plan(uuid) to authenticated;

-- 4. Newsletter: only through the function, and only after a confirmation
--    from the address itself.
drop policy if exists "newsletter_insert_anyone" on public.newsletter_subscribers;
revoke insert, update, delete on public.newsletter_subscribers from anon, authenticated;

do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'newsletter_subscribers'
                   and column_name = 'confirmed_at') then
    alter table public.newsletter_subscribers
      add column confirmed_at timestamptz,
      add column confirm_sent_at timestamptz;
    -- They signed up before a confirmation was asked for.
    update public.newsletter_subscribers set confirmed_at = coalesce(created_at, now());
  end if;
end;
$$;
delete from public.newsletter_subscribers a
using public.newsletter_subscribers b
where lower(btrim(a.email)) = lower(btrim(b.email))
  and (a.created_at, a.id) > (b.created_at, b.id);
update public.newsletter_subscribers set email = lower(btrim(email))
where email <> lower(btrim(email));
create unique index if not exists newsletter_subscribers_address
  on public.newsletter_subscribers (lower(email));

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
  -- A member's own verified address needs no second confirmation.
  v_confirmed timestamptz := (
    select now() from auth.users a
    where a.id = auth.uid() and a.email_confirmed_at is not null
      and lower(a.email) = lower(btrim(p_email))
  );
  v_row public.newsletter_subscribers;
begin
  if v_email is null
    or char_length(v_email) > 254
    or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  insert into public.newsletter_subscribers (email, source, user_id, filters, confirmed_at)
  values (
    v_email,
    left(p_source, 100),
    (select u.id from public.users u where u.id = auth.uid()),
    v_filters,
    v_confirmed
  )
  on conflict do nothing;
  if found then
    return case when v_confirmed is null then 'confirm' else 'subscribed' end;
  end if;

  select * into v_row from public.newsletter_subscribers n where lower(n.email) = v_email;
  if v_row.unsubscribed_at is not null or v_row.confirmed_at is null then
    update public.newsletter_subscribers n
    set unsubscribed_at = null, filters = v_filters, confirmed_at = v_confirmed
    where n.id = v_row.id;
    return case when v_confirmed is null then 'confirm' else 'resubscribed' end;
  end if;

  if v_filters is not null and v_row.user_id = auth.uid() then
    update public.newsletter_subscribers n set filters = v_filters where n.id = v_row.id;
    return 'subscribed';
  end if;
  return 'already';
end;
$$;

-- Hands out the link for the confirmation e-mail, once a day per address.
create or replace function public.claim_newsletter_confirmation(p_email text)
returns uuid
language sql
security definer
set search_path = public
as $$
  update public.newsletter_subscribers
  set confirm_sent_at = now()
  where lower(email) = lower(btrim(p_email))
    and confirmed_at is null and unsubscribed_at is null
    and (confirm_sent_at is null or confirm_sent_at < now() - interval '1 day')
  returning unsubscribe_token;
$$;
revoke all on function public.claim_newsletter_confirmation(text) from public, anon, authenticated;
grant execute on function public.claim_newsletter_confirmation(text) to service_role;

-- 5. Names are readable by every member, so they must not be addresses.
create or replace function public.users_name_is_no_address()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.name := split_part(new.name, '@', 1);
  new.display_name := split_part(new.display_name, '@', 1);
  return new;
end;
$$;
drop trigger if exists users_name_is_no_address on public.users;
create trigger users_name_is_no_address
  before insert or update of name, display_name on public.users
  for each row when (new.name like '%_@_%.%' or new.display_name like '%_@_%.%')
  execute function public.users_name_is_no_address();
update public.users set name = name
where name like '%_@_%.%' or display_name like '%_@_%.%';

-- 6. Comments follow the visibility of what they comment on.
do $$
begin
  if to_regclass('public.feedback_comments') is not null then
    drop policy if exists "Anyone can read feedback comments" on public.feedback_comments;
    drop policy if exists feedback_comments_follow_feedback on public.feedback_comments;
    create policy feedback_comments_follow_feedback on public.feedback_comments
      for select to authenticated
      using (exists (select 1 from public.feedback f where f.id = feedback_id));
  end if;
end;
$$;
