-- Paid promotion of an advert for sale: seven days in a labelled place.
--
-- The payment (boost_orders) and the promotion (listing_promotions) are two
-- things. An order is written before the seller goes to Stripe; a promotion
-- begins only when the server has asked Stripe and the money is there. Members
-- write neither table. How it is switched on: docs/boost.md.

create table public.boost_orders (
  id uuid primary key default gen_random_uuid(),
  -- An order stays for the accounts when the advert or the member is gone.
  listing_id uuid references public.listings(id) on delete set null,
  owner_id uuid references public.users(id) on delete set null,
  title text not null,
  -- What was agreed, whatever the price is later. The amount is in cents.
  days integer not null check (days between 1 and 90),
  amount integer not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  -- False: a trial with a test key of Stripe, no money.
  live boolean not null,
  payment text not null default 'pending' check (payment in
    ('pending', 'processing', 'paid', 'failed', 'expired', 'refunded', 'disputed')),
  refunded_amount integer not null default 0 check (refunded_amount >= 0),
  session_id text unique,
  payment_intent text unique,
  -- Paid, and yet no promotion: somebody has to return the money.
  problem text check (problem in ('amount', 'not_for_sale')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);
create index boost_orders_listing on public.boost_orders (listing_id, created_at);
create index boost_orders_owner on public.boost_orders (owner_id, created_at);
create index boost_orders_newest on public.boost_orders (created_at desc);

create table public.listing_promotions (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  order_id uuid not null unique references public.boost_orders(id),
  live boolean not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at >= starts_at)
);
create index listing_promotions_listing on public.listing_promotions (listing_id, ends_at);

-- What Stripe sent and what came of it. The same message counts once.
create table public.boost_events (
  id text primary key,
  order_id uuid not null references public.boost_orders(id) on delete cascade,
  type text not null,
  payment text not null,
  created_at timestamptz not null default now()
);
create index boost_events_order on public.boost_events (order_id, created_at);

alter table public.boost_orders enable row level security;
alter table public.listing_promotions enable row level security;
alter table public.boost_events enable row level security;
revoke all on public.boost_orders, public.listing_promotions, public.boost_events
  from public, anon, authenticated;
grant select on public.boost_orders, public.boost_events to authenticated;
-- Which order it was is nobody's business.
grant select (listing_id, live, starts_at, ends_at) on public.listing_promotions
  to anon, authenticated;
grant all on public.boost_orders, public.listing_promotions, public.boost_events
  to service_role;

create policy boost_orders_select on public.boost_orders for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin((select auth.uid())));
create policy boost_events_select on public.boost_events for select to authenticated
  using (public.is_admin((select auth.uid())));
-- Only while it runs and the advert is on sale: a promotion never brings back
-- an advert that was sold, withdrawn or taken down. Trials are not shown.
create policy listing_promotions_public on public.listing_promotions
  for select to anon, authenticated
  using (live and starts_at <= now() and ends_at > now() and exists (
    select 1 from public.listings l where l.id = listing_id and l.status = 'for_sale'));
create policy listing_promotions_owner on public.listing_promotions
  for select to authenticated
  using (exists (select 1 from public.listings l
    where l.id = listing_id and l.owner_id = (select auth.uid())));

-- Both functions run with the rights of the caller, and only the server may
-- call them.

-- Writes the order before the seller goes to pay. Asking twice gives the same
-- order while it can still be paid, so two clicks do not make two payments.
create function public.open_boost_order(
  p_owner uuid, p_listing uuid, p_days integer, p_amount integer, p_currency text, p_live boolean
) returns public.boost_orders
language plpgsql set search_path = '' as $$
declare
  advert public.listings;
  found_order public.boost_orders;
begin
  select * into advert from public.listings l where l.id = p_listing for update;
  if advert.id is null or advert.owner_id is distinct from p_owner then
    raise exception 'not_yours' using errcode = '42501';
  end if;
  if advert.status is distinct from 'for_sale' or not exists (
    select 1 from public.listing_sales s
    where s.listing_id = p_listing and s.status = 'active') then
    raise exception 'not_for_sale' using errcode = '23514';
  end if;
  if exists (select 1 from public.listing_promotions p
    where p.listing_id = p_listing and p.ends_at > now() and p.live = p_live) then
    raise exception 'already_promoted' using errcode = '23514';
  end if;
  if exists (select 1 from public.boost_orders o
    where o.listing_id = p_listing and o.payment = 'processing' and o.live = p_live) then
    raise exception 'payment_in_progress' using errcode = '23514';
  end if;
  -- The page of Stripe is open for an hour. It cannot be made for an order
  -- older than half an hour, see api/_boost.ts.
  select * into found_order from public.boost_orders o
  where o.listing_id = p_listing and o.owner_id = p_owner and o.payment = 'pending'
    and o.days = p_days and o.amount = p_amount and o.currency = p_currency
    and o.live = p_live
    and o.created_at > now() - case when o.session_id is null
      then interval '25 minutes' else interval '55 minutes' end
  order by o.created_at desc limit 1;
  if found_order.id is not null then
    return found_order;
  end if;
  perform public.count_write(p_owner::text, 'boost_orders', 10, 20);
  insert into public.boost_orders (listing_id, owner_id, title, days, amount, currency, live)
  values (p_listing, p_owner, advert.title, p_days, p_amount, p_currency, p_live)
  returning * into found_order;
  return found_order;
end;
$$;

-- Takes over what Stripe says about the order now. It may be called any number
-- of times and in any order: what was returned does not become paid again, and
-- one order starts one promotion.
create function public.settle_boost_order(
  p_order uuid, p_payment text, p_session text, p_intent text, p_amount integer,
  p_currency text, p_live boolean, p_refunded integer default 0,
  p_event text default null, p_type text default null
) returns text
language plpgsql set search_path = '' as $$
declare
  o public.boost_orders;
  advert public.listings;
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
    if p_amount is distinct from o.amount or upper(p_currency) is distinct from o.currency then
      o.problem := 'amount';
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

revoke all on function public.open_boost_order(uuid, uuid, integer, integer, text, boolean)
  from public, anon, authenticated;
revoke all on function public.settle_boost_order(uuid, text, text, text, integer, text, boolean, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.open_boost_order(uuid, uuid, integer, integer, text, boolean)
  to service_role;
grant execute on function public.settle_boost_order(uuid, text, text, text, integer, text, boolean, integer, text, text)
  to service_role;

-- As in 20261225150000, plus the orders.
CREATE OR REPLACE FUNCTION private.export_more(me uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'profile_visibility', (select to_jsonb(v) from public.profile_visibility v
                           where v.user_id = me),
    -- Without the evidence, which belongs to somebody else.
    'reports', (select jsonb_agg(jsonb_build_object(
        'about', r.target_type, 'link', r.link, 'reason', r.reason,
        'details', r.details, 'created_at', r.created_at))
      from public.reports r where r.reporter_id = me),
    'employer_checks', (select jsonb_agg(to_jsonb(v) - 'name_key' - 'town_key')
      from public.employer_verifications v where v.member_id = me),
    'travel_plan_stops', (select jsonb_agg(to_jsonb(s)) from public.travel_plan_stops s
      join public.travel_plans p on p.id = s.plan_id where p.owner_id = me),
    'travel_plans_joined', (select jsonb_agg(jsonb_build_object(
        'plan_id', m.plan_id, 'role', m.role, 'joined_at', m.joined_at))
      from public.travel_plan_members m where m.user_id = me),
    'travel_plan_changes', (select jsonb_agg(jsonb_build_object(
        'plan_id', c.plan_id, 'action', c.action, 'subject', c.subject,
        'created_at', c.created_at))
      from public.travel_plan_changes c where c.actor_id = me),
    'travel_plan_links', (select jsonb_agg(to_jsonb(l) - 'token_hash')
      from public.travel_plan_links l
      join public.travel_plans p on p.id = l.plan_id where p.owner_id = me),
    'trip_contacts', (select jsonb_agg(to_jsonb(c)) from public.trip_contacts c
      join public.travel_plans p on p.id = c.plan_id where p.owner_id = me),
    'boosts', (select jsonb_agg(to_jsonb(o) - 'session_id' - 'payment_intent')
      from public.boost_orders o where o.owner_id = me),
    'experience', (select jsonb_agg(to_jsonb(x)) from public.member_experiences x where x.member_id = me),
    'questions', (select jsonb_agg(to_jsonb(x) - 'search') from public.questions x where x.author_id = me),
    'answers', (select jsonb_agg(to_jsonb(x)) from public.question_answers x where x.author_id = me),
    'question_comments', (select jsonb_agg(to_jsonb(x)) from public.question_comments x where x.author_id = me),
    'answer_votes', (select jsonb_agg(x.answer_id) from public.answer_votes x where x.member_id = me)
  );
$function$;
