-- GROWTH: email capture for job alerts / newsletter (lead gen).
--
-- Lets anonymous visitors leave an email so they can be re-engaged. New table,
-- no impact on existing flows. Subscriber emails are never exposed to clients:
-- there is no SELECT policy, so reads happen only via the service role.

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text,
  user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

-- Anyone (including anonymous visitors) may subscribe.
drop policy if exists "newsletter_insert_anyone" on public.newsletter_subscribers;
create policy "newsletter_insert_anyone" on public.newsletter_subscribers
  for insert to anon, authenticated
  with check (char_length(email) > 3);
