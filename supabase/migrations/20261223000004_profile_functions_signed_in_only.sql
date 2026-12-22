-- The member directory functions run with definer rights and return whole
-- user rows. They were callable with the public anon key, so anyone on the
-- internet could read members' email addresses and dates of birth.
-- Stopgap: only signed-in users may call them. The next migration stops
-- them returning contact data at all.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('get_public_profiles', 'search_users',
                        'mark_messages_read', 'mark_offer_read_by_buyer',
                        'mark_offer_read_by_seller')
  loop
    execute format('revoke all on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated, service_role', f.sig);
  end loop;
end;
$$;
