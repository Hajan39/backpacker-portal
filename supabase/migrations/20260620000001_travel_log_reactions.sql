-- Emoji reactions on travel logs
create table if not exists public.travel_log_reactions (
  id uuid primary key default gen_random_uuid(),
  log_id uuid not null references public.travel_logs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('👍', '❤️', '😄', '🌍')),
  created_at timestamptz not null default now(),
  unique (log_id, user_id, emoji)
);

alter table public.travel_log_reactions enable row level security;

-- Anyone can read reactions (for public logs)
create policy "reactions_readable_by_all" on public.travel_log_reactions
  for select using (true);

-- Authenticated users can manage their own reactions
create policy "users_own_reactions" on public.travel_log_reactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists travel_log_reactions_log_id_idx on public.travel_log_reactions(log_id);
create index if not exists travel_log_reactions_user_id_idx on public.travel_log_reactions(user_id);
