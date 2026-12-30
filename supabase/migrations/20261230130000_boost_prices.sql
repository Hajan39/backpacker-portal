-- Prices of promotion and discounts are set in the administration, not in the
-- variables of the server. A discount is for everybody or behind a code, for
-- goods, jobs or both, for so many people and until a day. One member uses one
-- discount once. The best one counts, they do not add up.
--
-- The server only asks: the price is always worked out here. How it is used:
-- docs/boost.md.
--
-- The prices start as they are on the site now. Orders that exist stay as they
-- are. Back: drop the functions below, both tables and the two new columns of
-- boost_orders.

create table public.boost_prices (
  kind text primary key check (kind in ('listing', 'job')),
  -- In cents. The lowest payment Stripe takes is around half a euro.
  amount integer not null check (amount between 100 and 10000000),
  currency text not null check (currency in ('CZK', 'EUR', 'GBP', 'USD', 'AUD', 'NZD', 'CAD')),
  days integer not null check (days between 1 and 90),
  on_sale boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.boost_prices (kind, amount, currency, days, on_sale)
values ('listing', 9900, 'CZK', 7, true), ('job', 99000, 'CZK', 30, false);

create table public.boost_discounts (
  id uuid primary key default gen_random_uuid(),
  -- Null: everybody gets it without asking.
  code text check (code ~ '^[A-Z0-9-]{3,30}$'),
  -- A hundred: free, without Stripe.
  percent integer not null check (percent between 1 and 100),
  kind text check (kind in ('listing', 'job')),
  -- The first so many people. Null: anybody.
  people integer check (people between 1 and 100000),
  -- The last day.
  ends_on date,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index boost_discounts_code on public.boost_discounts (code) where ended_at is null;

alter table public.boost_prices enable row level security;
alter table public.boost_discounts enable row level security;
revoke all on public.boost_prices, public.boost_discounts from public, anon, authenticated, service_role;
grant select on public.boost_prices to authenticated;
grant select on public.boost_prices, public.boost_discounts to service_role;
create policy boost_prices_admin on public.boost_prices for select to authenticated
  using (public.is_admin((select auth.uid())));

create trigger refuse_blocked_account before insert or update or delete
  on public.boost_prices for each statement execute function private.refuse_blocked_account();
create trigger refuse_blocked_account before insert or update or delete
  on public.boost_discounts for each statement execute function private.refuse_blocked_account();

alter table public.boost_orders
  drop constraint boost_orders_amount_check,
  add constraint boost_orders_amount_check check (amount >= 0),
  add column full_amount integer check (full_amount >= amount),
  add column discount_id uuid references public.boost_discounts(id) on delete set null;
comment on column public.boost_orders.full_amount is 'The price before the discount, if there was one';
create index boost_orders_discount on public.boost_orders (discount_id) where discount_id is not null;

-- Whether this member can still use the discount. An order holds its place for
-- the hour it can be paid in; the one for the same thing is the same purchase.
create function private.discount_left(p_discount public.boost_discounts, p_owner uuid,
  p_item uuid, p_live boolean) returns boolean
language sql stable set search_path to ''
as $$
  select count(*) filter (where o.owner_id = p_owner) = 0
    and (p_discount.people is null
      or count(distinct coalesce(o.owner_id, o.id)) < p_discount.people)
  from public.boost_orders o
  where o.discount_id = p_discount.id and o.live = p_live
    and (o.payment in ('paid', 'processing', 'disputed')
      or (o.payment = 'pending' and o.created_at > now() - interval '1 hour'
        and not (o.owner_id = p_owner and coalesce(o.listing_id, o.job_id) = p_item)));
$$;

-- What this member pays now. No row when it is not on sale.
create function private.boost_price(p_owner uuid, p_kind text, p_item uuid, p_code text, p_live boolean)
returns table (amount integer, full_amount integer, percent integer, currency text,
  days integer, discount_id uuid, code_ok boolean, codes boolean)
language sql stable set search_path to ''
as $$
  with usable as (
    select d.* from public.boost_discounts d
    where d.ended_at is null and (d.ends_on is null or d.ends_on >= current_date)
      and (d.kind is null or d.kind = p_kind)
      and private.discount_left(d, p_owner, p_item, p_live)
  ), best as (
    select u.id, u.percent from usable u
    where u.code is null or u.code = upper(btrim(p_code))
    order by u.percent desc, u.code nulls first, u.created_at limit 1
  )
  select case
      when b.percent is null then p.amount
      when b.percent = 100 then 0
      -- Stripe refuses less than this.
      else least(p.amount, greatest(round(p.amount * (100 - b.percent) / 100.0)::integer,
        case p.currency when 'CZK' then 1500 else 50 end))
    end,
    p.amount, coalesce(b.percent, 0), p.currency, p.days, b.id,
    nullif(btrim(p_code), '') is null
      or exists (select 1 from usable u where u.code = upper(btrim(p_code))),
    exists (select 1 from usable u where u.code is not null)
  from public.boost_prices p left join best b on true
  where p.kind = p_kind and p.on_sale;
$$;

-- For the page before paying.
create function public.boost_quote(p_owner uuid, p_kind text, p_item uuid, p_code text, p_live boolean)
returns table (amount integer, full_amount integer, percent integer, currency text,
  days integer, code_ok boolean, codes boolean)
language sql stable set search_path to ''
as $$
  select q.amount, q.full_amount, q.percent, q.currency, q.days, q.code_ok, q.codes
  from private.boost_price(p_owner, p_kind, p_item, p_code, p_live) q;
$$;

-- Writes the order for the price the member saw. What costs nothing is settled
-- at once, Stripe is not asked.
create function public.buy_boost(p_owner uuid, p_kind text, p_item uuid, p_code text,
  p_live boolean, p_amount integer) returns public.boost_orders
language plpgsql set search_path to ''
as $$
declare
  price record;
  o public.boost_orders;
begin
  -- Two people cannot take the last place at once.
  perform pg_advisory_xact_lock(hashtextextended('boost_discounts', 0));
  select * into price from private.boost_price(p_owner, p_kind, p_item, p_code, p_live);
  if not found then
    raise exception 'not_available' using errcode = '23514';
  end if;
  if not price.code_ok then
    raise exception 'bad_code' using errcode = '23514';
  end if;
  if price.amount is distinct from p_amount then
    raise exception 'price_changed' using errcode = '23514';
  end if;
  if p_kind = 'job' then
    o := public.open_job_boost_order(p_owner, p_item, price.days, price.amount, price.currency, p_live);
  else
    o := public.open_boost_order(p_owner, p_item, price.days, price.amount, price.currency, p_live);
  end if;
  update public.boost_orders x set discount_id = price.discount_id,
    full_amount = case when price.discount_id is not null then price.full_amount end
  where x.id = o.id;
  if price.amount = 0 then
    perform public.settle_boost_order(o.id, 'paid', null, null, 0, price.currency, p_live);
  end if;
  select * into o from public.boost_orders x where x.id = o.id;
  return o;
end;
$$;

revoke all on function private.discount_left(public.boost_discounts, uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function private.boost_price(uuid, text, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.boost_quote(uuid, text, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.buy_boost(uuid, text, uuid, text, boolean, integer) from public, anon, authenticated;
grant execute on function private.discount_left(public.boost_discounts, uuid, uuid, boolean) to service_role;
grant execute on function private.boost_price(uuid, text, uuid, text, boolean) to service_role;
grant execute on function public.boost_quote(uuid, text, uuid, text, boolean) to service_role;
grant execute on function public.buy_boost(uuid, text, uuid, text, boolean, integer) to service_role;

-- The administration --------------------------------------------------------------

create function public.admin_save_boost_price(p_kind text, p_amount integer, p_currency text,
  p_days integer, p_on_sale boolean, p_seen timestamptz) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
begin
  update public.boost_prices p set amount = p_amount, currency = p_currency, days = p_days,
    on_sale = p_on_sale, updated_at = clock_timestamp()
  where p.kind = p_kind and p.updated_at = p_seen;
  if not found then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  perform private.log_admin(me, 'boost_price_saved', 'boost', p_kind, null, null,
    concat_ws(' ', to_char(p_amount / 100.0, 'FM999990.00'), p_currency, p_days::text || ' d',
      case when p_on_sale then 'on' else 'off' end));
end;
$$;

-- The used places are counted without trials.
create function public.admin_boost_discounts()
returns table (id uuid, code text, percent integer, kind text, people integer, ends_on date,
  ended_at timestamptz, used bigint)
language plpgsql stable security definer set search_path to ''
as $$
begin
  perform private.require_admin();
  return query
  select d.id, d.code, d.percent, d.kind, d.people, d.ends_on, d.ended_at,
    (select count(*) from public.boost_orders o where o.discount_id = d.id and o.live
      and o.payment in ('paid', 'processing', 'disputed'))
  from public.boost_discounts d
  order by d.ended_at desc nulls first, d.created_at desc, d.id limit 200;
end;
$$;

create function public.admin_add_boost_discount(p_percent integer, p_code text, p_kind text,
  p_people integer, p_ends_on date) returns uuid
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  d public.boost_discounts;
begin
  if p_ends_on < current_date then
    raise exception 'discount_until' using errcode = '23514';
  end if;
  insert into public.boost_discounts (percent, code, kind, people, ends_on)
  values (p_percent, nullif(upper(btrim(p_code)), ''), p_kind, p_people, p_ends_on)
  returning * into d;
  perform private.log_admin(me, 'boost_discount_added', 'boost', d.id::text, null,
    d.code, d.percent || ' %');
  return d.id;
exception when unique_violation then
  raise exception 'discount_taken' using errcode = '23514';
end;
$$;

-- Who has an order already pays the price they saw.
create function public.admin_end_boost_discount(p_id uuid) returns void
language plpgsql security definer set search_path to ''
as $$
declare
  me uuid := private.require_admin();
  d public.boost_discounts;
begin
  update public.boost_discounts x set ended_at = clock_timestamp()
  where x.id = p_id and x.ended_at is null returning * into d;
  if not found then
    raise exception 'Changed meanwhile' using errcode = 'P0002';
  end if;
  perform private.log_admin(me, 'boost_discount_ended', 'boost', d.id::text, null,
    d.code, d.percent || ' %');
end;
$$;

revoke all on function public.admin_save_boost_price(text, integer, text, integer, boolean, timestamptz) from public, anon;
revoke all on function public.admin_boost_discounts() from public, anon;
revoke all on function public.admin_add_boost_discount(integer, text, text, integer, date) from public, anon;
revoke all on function public.admin_end_boost_discount(uuid) from public, anon;
grant execute on function public.admin_save_boost_price(text, integer, text, integer, boolean, timestamptz) to authenticated;
grant execute on function public.admin_boost_discounts() to authenticated;
grant execute on function public.admin_add_boost_discount(integer, text, text, integer, date) to authenticated;
grant execute on function public.admin_end_boost_discount(uuid) to authenticated;
