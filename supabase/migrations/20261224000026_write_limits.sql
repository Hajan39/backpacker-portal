-- How much one member may write. Without it one script could flood the board or
-- write to everybody. The numbers are far above what a person needs.
--
-- Writes are counted in their own table: counting the rows themselves would
-- forget whatever was deleted in between.
create table if not exists public.write_log (
  -- A member, or for guests a fingerprint of the address they write from.
  writer text not null,
  action text not null,
  created_at timestamptz not null default now()
);
create index if not exists write_log_writer
  on public.write_log (writer, action, created_at);
create index if not exists write_log_created_at
  on public.write_log (created_at);
alter table public.write_log enable row level security;
revoke all on public.write_log from public, anon, authenticated;
grant all on public.write_log to service_role;

-- Raises PT429, which the API turns into "429 Too Many Requests".
create or replace function public.count_write(
  p_writer text, p_action text, p_per_hour integer, p_per_day integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  hour_count integer;
  day_count integer;
begin
  -- Two requests at once must not both be the last one allowed.
  perform pg_advisory_xact_lock(hashtextextended(p_writer || ':' || p_action, 0));
  delete from public.write_log w
  where w.writer = p_writer and w.created_at < now() - interval '1 day';
  select count(*) filter (where w.created_at > now() - interval '1 hour'), count(*)
    into hour_count, day_count
  from public.write_log w
  where w.writer = p_writer and w.action = p_action;
  if hour_count >= p_per_hour or day_count >= p_per_day then
    raise exception 'too_many_writes' using errcode = 'PT429';
  end if;
  insert into public.write_log (writer, action) values (p_writer, p_action);
end;
$$;
revoke all on function public.count_write(text, text, integer, integer)
  from public, anon, authenticated;

-- Arguments: per hour, per day.
create or replace function public.limit_writes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_end_user_request() and auth.uid() is not null
     and not public.is_admin(auth.uid()) then
    perform public.count_write(
      auth.uid()::text, tg_table_name, tg_argv[0]::integer, tg_argv[1]::integer);
  end if;
  return null;
end;
$$;
revoke all on function public.limit_writes() from public, anon, authenticated;

do $$
declare item record;
begin
  for item in
    select * from (values
      -- Writing to somebody new is what spam needs.
      ('conversations', 15, 40),
      ('messages', 200, 800),
      ('jobs', 10, 20),
      -- Selling everything before the flight home is a normal day.
      ('listings', 20, 40),
      ('listing_offers', 20, 50),
      ('applications', 30, 80),
      ('feedback', 5, 15),
      ('feedback_comments', 20, 60),
      ('travel_logs', 10, 20),
      ('travel_plans', 15, 30),
      ('groups', 5, 10)
    ) as v(tbl, per_hour, per_day)
  loop
    if to_regclass('public.' || item.tbl) is not null then
      execute format('drop trigger if exists limit_writes on public.%I', item.tbl);
      execute format(
        'create trigger limit_writes after insert on public.%I
         for each row execute function public.limit_writes(%L, %L)',
        item.tbl, item.per_hour, item.per_day);
    end if;
  end loop;
end;
$$;

-- The contact form is open to guests, and every message is also e-mailed.
create or replace function public.limit_contact_submissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  headers jsonb;
  address text;
begin
  if not public.is_end_user_request() then
    return null;
  end if;
  if new.user_id is not null and new.user_id is distinct from auth.uid() then
    raise exception 'Not in the name of somebody else' using errcode = '42501';
  end if;
  if length(new.name) > 200 or length(new.email) > 320
     or length(new.subject) > 300 or length(new.message) > 10000 then
    raise exception 'The message is too long' using errcode = '22001';
  end if;
  headers := nullif(current_setting('request.headers', true), '')::jsonb;
  -- Set by the network in front of the API; the sender cannot choose it.
  address := coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-real-ip');
  if auth.uid() is not null then
    perform public.count_write(auth.uid()::text, 'contact', 5, 10);
  elsif address is not null then
    perform public.count_write('guest:' || md5(address), 'contact', 5, 10);
  end if;
  -- And all guests together, for whoever changes addresses.
  if auth.uid() is null then
    perform public.count_write('guests', 'contact', 60, 200);
  end if;
  return null;
end;
$$;
revoke all on function public.limit_contact_submissions()
  from public, anon, authenticated;
do $$
begin
  if to_regclass('public.contact_submissions') is not null then
    drop trigger if exists limit_contact_submissions on public.contact_submissions;
    create trigger limit_contact_submissions
      after insert on public.contact_submissions
      for each row execute function public.limit_contact_submissions();
  end if;
end;
$$;

-- Members who stop writing leave rows behind, and guests a fingerprint. About
-- every fiftieth write removes whatever is older than a day.
create or replace function public.forget_old_writes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if random() < 0.02 then
    delete from public.write_log where ctid = any (array(
      select w.ctid from public.write_log w
      where w.created_at < now() - interval '1 day'
      for update skip locked));
  end if;
  return null;
end;
$$;
revoke all on function public.forget_old_writes() from public, anon, authenticated;
drop trigger if exists forget_old_writes on public.write_log;
create trigger forget_old_writes after insert on public.write_log
  for each statement execute function public.forget_old_writes();

-- Nothing stays behind a deleted account.
create or replace function public.forget_writes_of_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.write_log where writer = old.id::text;
  return null;
end;
$$;
revoke all on function public.forget_writes_of_member() from public, anon, authenticated;
drop trigger if exists forget_writes_of_member on public.users;
create trigger forget_writes_of_member after delete on public.users
  for each row execute function public.forget_writes_of_member();
