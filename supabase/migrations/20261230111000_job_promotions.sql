-- Highlighted jobs: an employer pays by invoice and an administrator shows the job
-- in a labelled box above the results until a given day. The order of the
-- results does not change. How it is sold: docs/boost.md.
--
-- Only adds things, and nothing is shown until an administrator highlights a job.
-- Back: drop the functions admin_job_promotions, admin_promote_job and the
-- table public.job_promotions.

create table public.job_promotions (
  job_id uuid primary key references public.jobs(id) on delete cascade,
  -- The last day.
  ends_on date not null,
  created_at timestamptz not null default now()
);
comment on table public.job_promotions is
  'Jobs an employer pays for, shown with a label above the results until ends_on';

alter table public.job_promotions enable row level security;
revoke all on public.job_promotions from public, anon, authenticated, service_role;
grant select (job_id, ends_on) on public.job_promotions to anon, authenticated, service_role;
create policy job_promotions_guests on public.job_promotions for select to anon
  using (ends_on >= current_date);
create policy job_promotions_members on public.job_promotions for select to authenticated
  using (ends_on >= current_date);

create trigger refuse_blocked_account before insert or update or delete
  on public.job_promotions for each statement
  execute function private.refuse_blocked_account();

create function public.admin_job_promotions()
returns table (job_id uuid, title text, company text, ends_on date, on_site boolean)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query
  select j.id, j.title::text, j.company::text, p.ends_on,
    p.ends_on >= current_date and j.listed
      and (j.valid_until is null or j.valid_until >= current_date)
  from public.job_promotions p join public.jobs j on j.id = p.job_id
  order by p.ends_on desc, j.id;
end;
$$;

-- Null as the day ends the promotion. The note, such as the number of the
-- invoice, stays only in the log.
create function public.admin_promote_job(p_job uuid, p_until date, p_note text default null)
returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  job public.jobs;
begin
  select * into job from public.jobs j where j.id = p_job for update;
  if not found then
    raise exception 'job_missing' using errcode = '23514';
  end if;
  if p_until is null then
    delete from public.job_promotions p where p.job_id = p_job;
    if not found then
      raise exception 'Changed meanwhile' using errcode = 'P0002';
    end if;
  else
    -- Imported jobs belong to other sites, nobody here can sell their place.
    if job.source is not null then
      raise exception 'job_imported' using errcode = '23514';
    end if;
    if not job.listed or job.valid_until < current_date then
      raise exception 'job_not_listed' using errcode = '23514';
    end if;
    if p_until not between current_date and current_date + 366 then
      raise exception 'job_until' using errcode = '23514';
    end if;
    insert into public.job_promotions (job_id, ends_on) values (p_job, p_until)
    on conflict (job_id) do update set ends_on = excluded.ends_on;
  end if;
  perform private.log_admin(me,
    case when p_until is null then 'job_promotion_ended' else 'job_promoted' end,
    'job', p_job::text, job.author_id, job.title,
    concat_ws(', ', p_until::text, nullif(btrim(p_note), '')));
end;
$$;

revoke all on function public.admin_job_promotions() from public, anon;
revoke all on function public.admin_promote_job(uuid, date, text) from public, anon;
grant execute on function public.admin_job_promotions() to authenticated;
grant execute on function public.admin_promote_job(uuid, date, text) to authenticated;
