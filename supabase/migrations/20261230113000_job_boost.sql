-- An employer can pay for the highlighted place of a job through Stripe, like a
-- seller for an advert. The payment is an order of the same kind, so refunds,
-- disputes, trials and the overview of the administration work the same way.
-- How it is switched on: docs/boost.md.
--
-- Orders and promotions that exist stay as they are. Back: the three functions
-- as they were in 20261225160000 and 20261230111000, drop open_job_boost_order and
-- private.job_for_boost, delete the promotions with an order.

alter table public.boost_orders
  add column kind text not null default 'listing' check (kind in ('listing', 'job')),
  add column job_id uuid references public.jobs(id) on delete set null,
  add constraint boost_orders_what check
    (case kind when 'job' then listing_id is null else job_id is null end);
create index boost_orders_job on public.boost_orders (job_id, created_at);

-- Until now one row for a job, set by an administrator. An order has its own.
alter table public.job_promotions
  drop constraint job_promotions_pkey,
  add column id uuid primary key default gen_random_uuid(),
  add column order_id uuid unique references public.boost_orders(id) on delete cascade,
  -- False: a trial with a test key of Stripe, only the author sees it.
  add column live boolean not null default true,
  add column starts_on date not null default current_date,
  add constraint job_promotions_days check (ends_on >= starts_on);
create unique index job_promotions_by_hand on public.job_promotions (job_id)
  where order_id is null;
create index job_promotions_job on public.job_promotions (job_id, ends_on);
comment on column public.job_promotions.order_id is 'Null: set by an administrator';

-- Which order it was is nobody's business.
grant select (live, starts_on) on public.job_promotions to anon, authenticated, service_role;
grant insert, delete on public.job_promotions to service_role;
grant select on public.job_promotions to service_role;

drop policy job_promotions_guests on public.job_promotions;
drop policy job_promotions_members on public.job_promotions;
create policy job_promotions_guests on public.job_promotions for select to anon
  using (live and current_date between starts_on and ends_on);
create policy job_promotions_members on public.job_promotions for select to authenticated
  using ((live and current_date between starts_on and ends_on) or exists (
    select 1 from public.jobs j where j.id = job_id and j.author_id = (select auth.uid())));

-- A job of this member that visitors see now. Imported ones belong to other sites.
create function private.job_for_boost(p_job public.jobs, p_owner uuid) returns boolean
language sql stable set search_path to ''
as $$
  select p_job.id is not null and p_job.author_id is not distinct from p_owner
    and p_job.source is null and p_job.listed
    and (p_job.valid_until is null or p_job.valid_until >= current_date);
$$;
revoke all on function private.job_for_boost(public.jobs, uuid) from public, anon, authenticated;
grant execute on function private.job_for_boost(public.jobs, uuid) to service_role;

-- Like open_boost_order: asking twice gives the same order while it can still
-- be paid, so two clicks do not make two payments.
create function public.open_job_boost_order(
  p_owner uuid, p_job uuid, p_days integer, p_amount integer, p_currency text, p_live boolean
) returns public.boost_orders
language plpgsql set search_path = '' as $$
declare
  job public.jobs;
  found_order public.boost_orders;
begin
  select * into job from public.jobs j where j.id = p_job for update;
  if job.id is null or job.author_id is distinct from p_owner then
    raise exception 'not_yours' using errcode = '42501';
  end if;
  if not private.job_for_boost(job, p_owner) then
    raise exception 'not_for_sale' using errcode = '23514';
  end if;
  if exists (select 1 from public.job_promotions p
    where p.job_id = p_job and p.ends_on >= current_date and p.live = p_live) then
    raise exception 'already_promoted' using errcode = '23514';
  end if;
  if exists (select 1 from public.boost_orders o
    where o.job_id = p_job and o.payment = 'processing' and o.live = p_live) then
    raise exception 'payment_in_progress' using errcode = '23514';
  end if;
  -- The same times as in open_boost_order, see api/_boost.ts.
  select * into found_order from public.boost_orders o
  where o.job_id = p_job and o.owner_id = p_owner and o.payment = 'pending'
    and o.days = p_days and o.amount = p_amount and o.currency = p_currency
    and o.live = p_live
    and o.created_at > now() - case when o.session_id is null
      then interval '25 minutes' else interval '55 minutes' end
  order by o.created_at desc limit 1;
  if found_order.id is not null then
    return found_order;
  end if;
  perform public.count_write(p_owner::text, 'boost_orders', 10, 20);
  insert into public.boost_orders (kind, job_id, owner_id, title, days, amount, currency, live)
  values ('job', p_job, p_owner, job.title, p_days, p_amount, p_currency, p_live)
  returning * into found_order;
  return found_order;
end;
$$;
revoke all on function public.open_job_boost_order(uuid, uuid, integer, integer, text, boolean)
  from public, anon, authenticated;
grant execute on function public.open_job_boost_order(uuid, uuid, integer, integer, text, boolean)
  to service_role;

-- As in 20261225160000, plus orders for jobs.
create or replace function public.settle_boost_order(
  p_order uuid, p_payment text, p_session text, p_intent text, p_amount integer,
  p_currency text, p_live boolean, p_refunded integer default 0,
  p_event text default null, p_type text default null
) returns text
language plpgsql set search_path = '' as $$
declare
  o public.boost_orders;
  advert public.listings;
  job public.jobs;
  begins timestamptz;
begin
  select * into o from public.boost_orders x where x.id = p_order for update;
  if o.id is null then
    raise exception 'Unknown order' using errcode = 'P0002';
  end if;
  if o.live <> p_live then
    raise exception 'A trial is not a payment' using errcode = '22023';
  end if;
  if not (o.payment = 'refunded' and p_payment <> 'refunded')
    and not (o.payment in ('paid', 'disputed')
      and p_payment in ('pending', 'processing', 'failed', 'expired')) then
    o.payment := p_payment;
  end if;
  o.refunded_amount := greatest(o.refunded_amount, coalesce(p_refunded, 0));
  o.session_id := coalesce(o.session_id, p_session);
  o.payment_intent := coalesce(o.payment_intent, p_intent);

  if o.payment = 'paid' and o.paid_at is null then
    o.paid_at := now();
    select * into advert from public.listings l where l.id = o.listing_id for update;
    select * into job from public.jobs j where j.id = o.job_id for update;
    if p_amount is distinct from o.amount or upper(p_currency) is distinct from o.currency then
      o.problem := 'amount';
    elsif o.kind = 'job' then
      if private.job_for_boost(job, o.owner_id) then
        insert into public.job_promotions (job_id, order_id, live, starts_on, ends_on)
        select o.job_id, o.id, o.live, s.day, s.day + o.days
        -- Paid twice by accident: the second one follows the first.
        from (select greatest(current_date, max(p.ends_on) + 1) as day
          from public.job_promotions p where p.job_id = o.job_id and p.live = o.live) s;
      else
        o.problem := 'not_for_sale';
      end if;
    elsif advert.id is null or advert.status is distinct from 'for_sale'
      or advert.owner_id is distinct from o.owner_id then
      o.problem := 'not_for_sale';
    else
      -- Paid twice by accident: the second one follows the first.
      select greatest(now(), max(p.ends_at)) into begins
      from public.listing_promotions p
      where p.listing_id = o.listing_id and p.live = o.live;
      insert into public.listing_promotions (listing_id, order_id, live, starts_at, ends_at)
      values (o.listing_id, o.id, o.live, begins, begins + make_interval(days => o.days));
    end if;
  elsif o.payment in ('refunded', 'disputed') then
    update public.listing_promotions p set ends_at = greatest(p.starts_at, least(p.ends_at, now()))
    where p.order_id = o.id;
    delete from public.job_promotions p where p.order_id = o.id;
  end if;

  update public.boost_orders x set
    payment = o.payment, refunded_amount = o.refunded_amount, session_id = o.session_id,
    payment_intent = o.payment_intent, paid_at = o.paid_at,
    problem = case when o.payment = 'refunded' then null else o.problem end,
    updated_at = now()
  where x.id = o.id;
  if p_event is not null then
    insert into public.boost_events (id, order_id, type, payment)
    values (p_event, o.id, coalesce(p_type, ''), o.payment)
    on conflict (id) do nothing;
  end if;
  return o.payment;
end;
$$;

-- As in 20261230111000, but only what an administrator set. A paid promotion ends
-- with the return of the money in Stripe.
create or replace function public.admin_job_promotions()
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
  where p.order_id is null
  order by p.ends_on desc, j.id;
end;
$$;

create or replace function public.admin_promote_job(p_job uuid, p_until date, p_note text default null)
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
    delete from public.job_promotions p where p.job_id = p_job and p.order_id is null;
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
    on conflict (job_id) where order_id is null do update set ends_on = excluded.ends_on;
  end if;
  perform private.log_admin(me,
    case when p_until is null then 'job_promotion_ended' else 'job_promoted' end,
    'job', p_job::text, job.author_id, job.title,
    concat_ws(', ', p_until::text, nullif(btrim(p_note), '')));
end;
$$;
