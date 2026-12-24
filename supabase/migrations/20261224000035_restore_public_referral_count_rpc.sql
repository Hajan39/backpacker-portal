-- Referral badges are public profile metadata. Keep the underlying referral rows private;
-- expose only the aggregate count, as the profile UI intentionally requests it for
-- arbitrary profile IDs (including when viewing another member's profile).
create or replace function public.get_referral_count(uid uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $function$
  select count(*)::int
  from public.referrals
  where referrer_id = uid;
$function$;

revoke all on function public.get_referral_count(uuid) from public;
grant execute on function public.get_referral_count(uuid) to anon, authenticated, service_role;
