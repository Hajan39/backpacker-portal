-- GROWTH: expose a referral COUNT (not the rows) for any user, so public
-- profiles can show a referral status badge as social proof.
--
-- The referrals RLS only lets participants read their own rows, so a viewer
-- cannot count someone else's referrals directly. This SECURITY DEFINER
-- function returns just the aggregate count — no row details leak.

create or replace function public.get_referral_count(uid uuid)
returns integer
language sql
security definer
stable
set search_path = public
as $$
  select count(*)::int from public.referrals where referrer_id = uid;
$$;

grant execute on function public.get_referral_count(uuid) to anon, authenticated;
