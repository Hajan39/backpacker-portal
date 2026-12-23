-- Live updates need the table in the supabase_realtime publication. Row-level
-- security still decides which changes each member receives.
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise notice 'No supabase_realtime publication, nothing to do';
    return;
  end if;
  foreach t in array array['conversations', 'messages', 'listing_offers', 'listing_transfers', 'listing_transfer_notifications']
  loop
    if to_regclass('public.' || t) is not null and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
