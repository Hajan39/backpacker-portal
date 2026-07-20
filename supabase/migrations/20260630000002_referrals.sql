-- GROWTH: referral attribution.
--
-- Records who invited whom so we can grow via existing users' invite links
-- (?ref=<referrer user id>). Attribution only — no rewards yet; those can be
-- layered on later without schema changes. A user can be attributed to at most
-- one referrer (unique referred_user_id).

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.users(id) on delete cascade,
  referred_user_id uuid not null references public.users(id) on delete cascade,
  code text,
  created_at timestamptz not null default now(),
  unique (referred_user_id)
);

create index if not exists referrals_referrer_idx
  on public.referrals(referrer_id);

alter table public.referrals enable row level security;

-- The referred user records their own attribution right after signup.
-- Cannot refer yourself; referrer_id must be a real user (enforced by the FK).
drop policy if exists "referrals_insert_self" on public.referrals;
create policy "referrals_insert_self" on public.referrals
  for insert to authenticated
  with check (
    referred_user_id = auth.uid() and referrer_id <> auth.uid()
  );

-- Either party may read the rows they are part of.
drop policy if exists "referrals_select_participant" on public.referrals;
create policy "referrals_select_participant" on public.referrals
  for select to authenticated
  using (
    referrer_id = auth.uid() or referred_user_id = auth.uid()
  );
