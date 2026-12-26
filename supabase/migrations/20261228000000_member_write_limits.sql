-- What members may write, after a security review. Deletes and changes no rows.
-- Going back: drop the two triggers, grant the rights on groups again and take
-- the functions from the migration before.

-- 1. A job "from another site" was not checked by moderators and did not belong
-- to its author, and anybody could claim it. Only the import says it now.
create or replace function private.keep_job_origin()
 returns trigger
 language plpgsql
 set search_path to ''
as $function$
begin
  if public.is_end_user_request()
     and not coalesce(public.is_admin(auth.uid()), false) then
    if tg_op = 'INSERT' then
      new.source := null;
      new.closed_at := null;
      new.listed := true;
    else
      new.source := old.source;
      new.listed := old.listed;
    end if;
  end if;
  return new;
end;
$function$;
revoke all on function private.keep_job_origin() from public;
drop trigger if exists a_keep_job_origin on public.jobs;
-- Triggers run by name; this one goes before those that read the source.
create trigger a_keep_job_origin before insert or update on public.jobs
  for each row execute function private.keep_job_origin();

-- 2. The number of writes was limited, their size was not. The forms of the site
-- stay far below; the import is not concerned.
create or replace function private.limit_row_size()
 returns trigger
 language plpgsql
 set search_path to ''
as $function$
begin
  if public.is_end_user_request()
     and octet_length(to_jsonb(new)::text) > tg_argv[0]::integer then
    raise exception 'too_long' using errcode = '22001';
  end if;
  return new;
end;
$function$;
revoke all on function private.limit_row_size() from public;
do $$
declare
  t record;
begin
  for t in
    select c.oid::regclass as name, c.relname
    from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
      and (has_any_column_privilege('authenticated', c.oid, 'insert')
        or has_any_column_privilege('authenticated', c.oid, 'update'))
  loop
    execute format('drop trigger if exists limit_row_size on %s', t.name);
    execute format('create trigger limit_row_size before insert or update on %s
      for each row execute function private.limit_row_size(%L)',
      t.name, case when t.relname in ('messages', 'conversations') then '40000' else '200000' end);
  end loop;
end;
$$;

-- 3. Nothing in the site uses groups, but whoever joined a public one could make
-- themselves its administrator. Nobody writes there until there is a feature.
revoke insert, update, delete on public.groups, public.group_members from anon, authenticated;
drop policy if exists "Users can join public groups" on public.group_members;
create policy "Users can join public groups" on public.group_members for insert to authenticated
  with check (user_id = (select auth.uid()) and role = 'MEMBER' and private.is_group_public(group_id));

-- 4. The newsletter took any number of invented addresses.
create or replace function public.subscribe_newsletter(p_email text, p_source text default NULL::text, p_filters jsonb default NULL::jsonb)
 returns text
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
  if not v_own then
    -- Anybody can ask from anywhere, so all guests share one limit.
    perform public.count_write('guests', 'newsletter', 100, 300);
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
$function$;

create or replace function public.claim_newsletter_confirmation(p_email text)
 returns uuid
 language sql
 security definer
 set search_path to ''
as $function$
  update public.newsletter_subscribers
  set confirm_sent_at = now()
  where lower(email) = lower(btrim(p_email))
    and confirmed_at is null and unsubscribed_at is null
    and (confirm_sent_at is null or confirm_sent_at < now() - interval '1 day')
    -- However many addresses somebody invents, so many letters leave a day.
    and (select count(*) from public.newsletter_subscribers s
         where s.confirm_sent_at > now() - interval '1 day') < 150
  returning unsubscribe_token;
$function$;

-- 5. The name of a member who hides from the community.
create or replace function public.my_blocked_members()
 returns table(id uuid, name text)
 language sql
 stable security definer
 set search_path to ''
as $function$
  -- Blocking a hidden member must not tell their name.
  select u.id, case when private.sees_member(u.id)
    then coalesce(nullif(u.display_name, ''), u.name) end
  from public.member_blocks m join public.users u on u.id = m.blocked_id
  where m.blocker_id = auth.uid()
  order by m.created_at desc;
$function$;

create or replace function public.set_plan_member(p_plan uuid, p_user uuid, p_role text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  before text;
  who text := (select coalesce(u.display_name, u.name) from public.users u
               where u.id = p_user and u.deleted_at is null);
begin
  if private.lock_plan(p_plan) is distinct from 'owner' then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select m.role into before from public.travel_plan_members m
  where m.plan_id = p_plan and m.user_id = p_user;
  if p_role is null then
    if before is not null then
      delete from public.travel_plan_members m where m.plan_id = p_plan and m.user_id = p_user;
      perform private.plan_change(p_plan, 'member_removed', who);
    end if;
    return;
  end if;
  if before is null then
    if who is null or not private.sees_member(p_user) or p_user = auth.uid() or public.members_blocked(p_user, auth.uid()) then
      raise exception 'Not found' using errcode = 'P0002';
    end if;
    if (select count(*) from public.travel_plan_members m where m.plan_id = p_plan) >= 50 then
      raise exception 'Too many members' using errcode = '54000';
    end if;
    perform public.count_write(auth.uid()::text, 'plan_members', 30, 60);
    insert into public.travel_plan_members (plan_id, user_id, role) values (p_plan, p_user, p_role);
    perform private.plan_change(p_plan, 'member_added', who, array[p_role]);
    perform private.tell_plan_member(p_plan, p_user);
  elsif before <> p_role then
    update public.travel_plan_members m set role = p_role
    where m.plan_id = p_plan and m.user_id = p_user;
    perform private.plan_change(p_plan, 'member_role', who, array[p_role]);
  end if;
end;
$function$;

-- 6. Indexes that another one covers. They only slow down writing.
drop index if exists public.idx_user_settings_user_id;
drop index if exists public.idx_users_email;
drop index if exists public.idx_applications_job_applicant;
drop index if exists public.idx_applications_job_id;
drop index if exists public.idx_feedback_votes_feedback_id;
drop index if exists public.idx_group_members_group_id;
drop index if exists public.idx_imported_jobs_external_id;
drop index if exists public.idx_messages_conversation_id;
drop index if exists public.idx_reviews_reviewer_id;
drop index if exists public.travel_log_reactions_log_id_idx;
drop index if exists public.user_favorites_user_id_idx;
