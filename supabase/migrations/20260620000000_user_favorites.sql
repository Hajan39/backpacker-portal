-- User favorites/bookmarks for listings and jobs
create table if not exists public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('listing', 'job')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

-- Enable RLS
alter table public.user_favorites enable row level security;

-- Users can only see and manage their own favorites
create policy "users_own_favorites" on public.user_favorites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Index for fast lookups
create index if not exists user_favorites_user_id_idx on public.user_favorites(user_id);
create index if not exists user_favorites_item_idx on public.user_favorites(item_type, item_id);
