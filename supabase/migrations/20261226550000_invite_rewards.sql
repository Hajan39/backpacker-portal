-- Inviting a friend pays off: days of promotion for an advert, free of charge.
--
--   the friend, once the e-mail is confirmed            3 days
--   who invited them, once the friend did something     7 days
--   three and ten such friends                          14 and 30 days more
--
-- "Did something" is an advert for sale, an application for a job or a public
-- travel plan, at least a day old and still there. A member writes none of it:
-- the invitation goes through accept_invite, the rewards are counted once a day
-- by settle_invites. At most five friends in 30 days count for one member, the
-- others wait. How it works: docs/invites.md.

-- Until now anybody could say at any time who had invited them.
alter table public.referrals
  add column qualified_at timestamptz,
  add column rewarded boolean not null default true;
comment on column public.referrals.qualified_at is 'When the invited member counted';
comment on column public.referrals.rewarded is 'False: from the time before rewards';
-- They keep their badges and get no days.
update public.referrals set qualified_at = created_at, rewarded = false;
create index referrals_waiting on public.referrals (created_at) where qualified_at is null;

drop policy "referrals_insert_self" on public.referrals;
revoke insert, update, delete, truncate on public.referrals from anon, authenticated;

create table public.promotion_credits (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.users(id) on delete cascade,
  days integer not null check (days between 1 and 90),
  reason text not null check (reason in ('invited', 'friend', 'three', 'ten')),
  -- The friend may delete the account; the reward stays.
  referral_id uuid references public.referrals(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '1 year',
  used_at timestamptz,
  listing_id uuid references public.listings(id) on delete set null,
  unique (referral_id, reason)
);
create index promotion_credits_member on public.promotion_credits (member_id, expires_at);
create index promotion_credits_listing on public.promotion_credits (listing_id);
create unique index promotion_credits_once on public.promotion_credits (member_id, reason)
  where reason <> 'friend';

alter table public.promotion_credits enable row level security;
revoke all on public.promotion_credits from public, anon, authenticated;
grant select on public.promotion_credits to authenticated;
grant all on public.promotion_credits to service_role;
create policy promotion_credits_own on public.promotion_credits for select to authenticated
  using (member_id = (select auth.uid()));

-- A promotion is paid for or a reward, never both.
alter table public.listing_promotions
  alter column order_id drop not null,
  add column credit_id uuid unique references public.promotion_credits(id) on delete cascade,
  add constraint listing_promotions_origin check (num_nonnulls(order_id, credit_id) = 1);

-- A new member says who invited them. The code comes with the request or was
-- kept with the account when the e-mail was confirmed on another device. It
-- answers whether the invitation counts and says nothing more.
create function public.accept_invite(p_code uuid default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  account auth.users;
  inviter uuid := p_code;
  invitation uuid;
begin
  select * into account from auth.users a where a.id = me;
  if account.id is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if inviter is null and account.raw_user_meta_data->>'invited_by'
      ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    inviter := (account.raw_user_meta_data->>'invited_by')::uuid;
  end if;
  if inviter is null or inviter = me or account.created_at < now() - interval '14 days'
    or account.email_confirmed_at is null
    -- Two new members cannot have invited each other.
    or exists (select 1 from public.referrals r
      where r.referrer_id = me and r.referred_user_id = inviter)
    or not exists (select 1 from public.users u where u.id = me and u.deleted_at is null)
    or not exists (select 1 from public.users u where u.id = inviter and u.deleted_at is null)
    or private.is_account_blocked(inviter) then
    return false;
  end if;
  insert into public.referrals (referrer_id, referred_user_id) values (inviter, me)
  on conflict (referred_user_id) do nothing
  returning id into invitation;
  if invitation is null then
    return false;
  end if;
  insert into public.promotion_credits (member_id, days, reason, referral_id)
  values (me, 3, 'invited', invitation)
  on conflict do nothing;
  return true;
end;
$$;

-- Once a day, by .github/workflows/cleanup-jobs.yml. It may run any number of
-- times: a friend counts once and a reward is given once.
create function public.settle_invites() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  waiting record;
  friends integer;
  given integer;
  extra integer;
  done integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended('settle_invites', 0));
  for waiting in
    select r.id, r.referrer_id
    from public.referrals r
    join public.users friend on friend.id = r.referred_user_id and friend.deleted_at is null
    join public.users inviter on inviter.id = r.referrer_id and inviter.deleted_at is null
    where r.qualified_at is null
      and not private.is_account_blocked(friend.id)
      and not private.is_account_blocked(inviter.id)
      and (
        exists (select 1 from public.listings l
          where l.owner_id = friend.id and l.status in ('for_sale', 'pending_transfer', 'sold')
            and l.created_at < now() - interval '1 day'
            and not exists (select 1 from public.hidden_items h
              where h.item_type = 'listing' and h.item_id = l.id))
        or exists (select 1 from public.applications a
          join public.jobs j on j.id = a.job_id
          where a.applicant_id = friend.id and upper(a.status::text) <> 'WITHDRAWN'
            and a.created_at < now() - interval '1 day'
            and j.author_id is distinct from inviter.id)
        or exists (select 1 from public.travel_plans p
          where p.owner_id = friend.id and p.visibility = 'PUBLIC'
            and p.created_at < now() - interval '1 day'
            and not exists (select 1 from public.hidden_items h
              where h.item_type = 'plan' and h.item_id = p.id))
      )
    order by r.created_at, r.id
  loop
    if (select count(*) from public.referrals r
        where r.referrer_id = waiting.referrer_id and r.rewarded
          and r.qualified_at > now() - interval '30 days') >= 5 then
      continue;
    end if;
    update public.referrals r set qualified_at = now() where r.id = waiting.id;
    insert into public.promotion_credits (member_id, days, reason, referral_id)
    values (waiting.referrer_id, 7, 'friend', waiting.id);
    select count(*) into friends from public.referrals r
    where r.referrer_id = waiting.referrer_id and r.qualified_at is not null;
    with more as (
      insert into public.promotion_credits (member_id, days, reason)
      select waiting.referrer_id, t.days, t.reason
      from (values (3, 14, 'three'), (10, 30, 'ten')) t (needed, days, reason)
      where friends >= t.needed
      on conflict do nothing
      returning days
    )
    select coalesce(sum(more.days), 0) into extra from more;
    given := 7 + extra;
    perform public.notify_member(waiting.referrer_id, 'invite:' || waiting.id,
      'invite_reward', jsonb_build_object('days', given), '/me/invite');
    done := done + 1;
  end loop;
  return done;
end;
$$;

-- The same conditions as for a paid promotion, see open_boost_order. Answers
-- until when the advert is promoted.
create function public.use_promotion_credit(p_credit uuid, p_listing uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  advert public.listings;
  credit public.promotion_credits;
  until timestamptz;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into advert from public.listings l where l.id = p_listing for update;
  if advert.id is null or advert.owner_id is distinct from me then
    raise exception 'not_yours' using errcode = '42501';
  end if;
  select * into credit from public.promotion_credits c
  where c.id = p_credit and c.member_id = me for update;
  if credit.id is null or credit.used_at is not null or credit.expires_at <= now() then
    raise exception 'no_credit' using errcode = '23514';
  end if;
  if advert.status is distinct from 'for_sale' or not exists (
    select 1 from public.listing_sales s
    where s.listing_id = p_listing and s.status = 'active') then
    raise exception 'not_for_sale' using errcode = '23514';
  end if;
  if exists (select 1 from public.listing_promotions p
    where p.listing_id = p_listing and p.live and p.ends_at > now()) then
    raise exception 'already_promoted' using errcode = '23514';
  end if;
  if exists (select 1 from public.boost_orders o
    where o.listing_id = p_listing and o.live and o.payment = 'processing') then
    raise exception 'payment_in_progress' using errcode = '23514';
  end if;
  until := now() + make_interval(days => credit.days);
  insert into public.listing_promotions (listing_id, credit_id, live, starts_at, ends_at)
  values (p_listing, credit.id, true, now(), until);
  update public.promotion_credits c set used_at = now(), listing_id = p_listing
  where c.id = credit.id;
  return until;
end;
$$;

-- A blocked member uses no rewards.
create trigger refuse_blocked_account before insert or update or delete
  on public.promotion_credits for each statement
  execute function private.refuse_blocked_account();

revoke all on function public.accept_invite(uuid) from public, anon;
revoke all on function public.use_promotion_credit(uuid, uuid) from public, anon;
revoke all on function public.settle_invites() from public, anon, authenticated;
grant execute on function public.accept_invite(uuid) to authenticated;
grant execute on function public.use_promotion_credit(uuid, uuid) to authenticated;
grant execute on function public.settle_invites() to service_role;

-- The badge counts friends who did something, the same number as the rewards.
create or replace function public.get_referral_count(uid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int
  from public.referrals r
  join public.users u on u.id = r.referrer_id
  where r.referrer_id = uid and r.qualified_at is not null and u.deleted_at is null
    and (u.is_visible_in_community is true or u.id = (select auth.uid())
         or private.deals_with(u.id));
$$;

alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check
  check (kind in (
    'offer_new', 'offer_changed', 'offer_withdrawn', 'offer_counter', 'counter_accepted',
    'offer_accepted', 'offer_rejected', 'transfer_confirmed', 'transfer_completed', 'transfer_cancelled',
    'message_new', 'application_new', 'application_status', 'plan_shared', 'job_expiring',
    'job_closed', 'listing_match', 'ride_request', 'ride_accepted', 'ride_declined',
    'ride_cancelled', 'ride_withdrawn', 'review_pending', 'report_new', 'rental_request',
    'rental_changed', 'rental_approved', 'rental_declined', 'rental_cancelled', 'rental_expired',
    'rental_active', 'rental_returned', 'rental_completed', 'rental_starts', 'rental_ends',
    'rental_overdue', 'rental_match', 'job_match', 'ride_match', 'verification_new',
    'verification_done', 'answer_new', 'answer_accepted', 'content_hidden', 'content_restored',
    'content_released', 'photos_removed', 'account_blocked', 'account_unblocked', 'profile_cleaned',
    'admin_role', 'invite_reward'));

-- As in 20261225160000, plus invitations and rewards.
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
    'invites', (select jsonb_agg(jsonb_build_object(
        'by', case when r.referrer_id = me then 'me' else 'another member' end,
        'created_at', r.created_at, 'counted_at', r.qualified_at))
      from public.referrals r where me in (r.referrer_id, r.referred_user_id)),
    'promotion_credits', (select jsonb_agg(to_jsonb(c) - 'referral_id')
      from public.promotion_credits c where c.member_id = me),
    'experience', (select jsonb_agg(to_jsonb(x)) from public.member_experiences x where x.member_id = me),
    'questions', (select jsonb_agg(to_jsonb(x) - 'search') from public.questions x where x.author_id = me),
    'answers', (select jsonb_agg(to_jsonb(x)) from public.question_answers x where x.author_id = me),
    'question_comments', (select jsonb_agg(to_jsonb(x)) from public.question_comments x where x.author_id = me),
    'answer_votes', (select jsonb_agg(x.answer_id) from public.answer_votes x where x.member_id = me)
  );
$function$;
