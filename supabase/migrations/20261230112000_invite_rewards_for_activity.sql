-- Rewards for inviting go only to people who take part. A second e-mail address
-- is not enough any more:
--
--   the friend gets the 3 days together with the inviter, not for signing up;
--   an advert, application or public plan has to last 7 days instead of one, and
--   the advert needs a photo;
--   three friends in 30 days count for one member instead of five.
--
-- Rewards already given stay. Back: the two functions as they are in
-- 20261226550000_invite_rewards.sql.

create or replace function public.accept_invite(p_code uuid default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  account auth.users;
  inviter uuid := p_code;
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
  on conflict (referred_user_id) do nothing;
  return found;
end;
$$;

-- Once a day, by .github/workflows/cleanup-jobs.yml. It may run any number of
-- times: a friend counts once and a reward is given once.
create or replace function public.settle_invites() returns integer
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
    select r.id, r.referrer_id, r.referred_user_id
    from public.referrals r
    join public.users friend on friend.id = r.referred_user_id and friend.deleted_at is null
    join public.users inviter on inviter.id = r.referrer_id and inviter.deleted_at is null
    where r.qualified_at is null
      and not private.is_account_blocked(friend.id)
      and not private.is_account_blocked(inviter.id)
      and (
        exists (select 1 from public.listings l
          where l.owner_id = friend.id and l.status in ('for_sale', 'pending_transfer', 'sold')
            and l.created_at < now() - interval '7 days'
            and coalesce(cardinality(l.photos), 0) > 0
            and not exists (select 1 from public.hidden_items h
              where h.item_type = 'listing' and h.item_id = l.id))
        or exists (select 1 from public.applications a
          join public.jobs j on j.id = a.job_id
          where a.applicant_id = friend.id and upper(a.status::text) <> 'WITHDRAWN'
            and a.created_at < now() - interval '7 days'
            and j.author_id is distinct from inviter.id)
        or exists (select 1 from public.travel_plans p
          where p.owner_id = friend.id and p.visibility = 'PUBLIC'
            and p.created_at < now() - interval '7 days'
            and not exists (select 1 from public.hidden_items h
              where h.item_type = 'plan' and h.item_id = p.id))
      )
    order by r.created_at, r.id
  loop
    -- The friend does not wait for the turn of the inviter. Who signed up before
    -- 20261230112000 has these days already.
    insert into public.promotion_credits (member_id, days, reason, referral_id)
    values (waiting.referred_user_id, 3, 'invited', waiting.id)
    on conflict do nothing;
    if (select count(*) from public.referrals r
        where r.referrer_id = waiting.referrer_id and r.rewarded
          and r.qualified_at > now() - interval '30 days') >= 3 then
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
