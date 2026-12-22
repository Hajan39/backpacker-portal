-- Cache of Nominatim lookups made by the importer. Service role only: RLS is
-- enabled and there are deliberately no policies.

create table if not exists public.geocode_cache (
  query text primary key,
  latitude double precision,
  longitude double precision,
  found boolean not null,
  created_at timestamptz default now()
);

alter table public.geocode_cache enable row level security;
