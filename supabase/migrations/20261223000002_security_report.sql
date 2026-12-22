-- Read-only: prints the access-control metadata of the live database into the
-- migration log (no row data). Changes nothing.
do $$
declare r record;
begin
  for r in
    select c.relname, c.relrowsecurity as rls,
           (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=c.relname) as n
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r' order by 1
  loop raise notice 'T|%|rls=%|policies=%', r.relname, r.rls, r.n; end loop;

  for r in
    select tablename, policyname, cmd, roles::text as roles, permissive,
           left(regexp_replace(coalesce(qual,''), '\s+', ' ', 'g'), 230) as q,
           left(regexp_replace(coalesce(with_check,''), '\s+', ' ', 'g'), 230) as w
    from pg_policies where schemaname in ('public','storage') order by schemaname, tablename, cmd, policyname
  loop raise notice 'P|%|%|%|%|U:%|C:%', r.tablename, r.cmd, r.roles, r.policyname, r.q, r.w; end loop;

  for r in
    select p.proname, p.prosecdef, coalesce(p.proconfig::text,'') as cfg,
           has_function_privilege('anon', p.oid, 'execute') as anon_x,
           has_function_privilege('authenticated', p.oid, 'execute') as auth_x,
           pg_get_function_identity_arguments(p.oid) as args
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prokind='f' order by 1
  loop raise notice 'F|%(%)|secdef=%|cfg=%|anon=%|auth=%', r.proname, r.args, r.prosecdef, r.cfg, r.anon_x, r.auth_x; end loop;

  for r in
    select event_object_schema||'.'||event_object_table as tbl, trigger_name, action_timing, string_agg(event_manipulation, ',') as ev
    from information_schema.triggers where event_object_schema in ('public','auth')
    group by 1,2,3 order by 1,2
  loop raise notice 'G|%|%|%|%', r.tbl, r.trigger_name, r.action_timing, r.ev; end loop;

  for r in
    select conrelid::regclass::text as tbl, conname, contype, left(pg_get_constraintdef(oid), 200) as def
    from pg_constraint where connamespace='public'::regnamespace and contype in ('c','u','f') order by 1,2
  loop raise notice 'C|%|%|%|%', r.tbl, r.contype, r.conname, r.def; end loop;

  for r in
    select tablename, indexname, left(indexdef, 170) as def from pg_indexes where schemaname='public' order by 1,2
  loop raise notice 'I|%|%', r.tablename, r.def; end loop;

  for r in
    select c.relname, a.attname, format_type(a.atttypid, a.atttypmod) as typ, a.attnotnull,
           coalesce(left(pg_get_expr(d.adbin, d.adrelid), 60),'') as dflt
    from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
    left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
    where n.nspname='public' and c.relkind='r' and a.attnum>0 and not a.attisdropped
      and c.relname in ('users','listing_sales','listing_offers','listing_transfers','applications','contact_submissions','messages','conversations','jobs','imported_jobs','newsletter_subscribers','notifications','listings')
    order by 1, a.attnum
  loop raise notice 'A|%|%|%|notnull=%|%', r.relname, r.attname, r.typ, r.attnotnull, r.dflt; end loop;

  if to_regclass('storage.buckets') is not null then
    for r in execute 'select id, public, coalesce(file_size_limit::text,''none'') as lim, coalesce(allowed_mime_types::text,''any'') as mime from storage.buckets order by 1'
    loop raise notice 'B|%|public=%|limit=%|mime=%', r.id, r.public, r.lim, r.mime; end loop;
  end if;

  for r in select upper(coalesce(role::text,'null')) as role, count(*) as n from public.users group by 1
  loop raise notice 'R|%|%', r.role, r.n; end loop;

  for r in
    select table_name, string_agg(privilege_type, ',' order by privilege_type) as privs
    from information_schema.role_table_grants where table_schema='public' and grantee='anon' group by 1 order by 1
  loop raise notice 'X|anon|%|%', r.table_name, r.privs; end loop;

  for r in select c.relname, c.relkind from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('v','m') order by 1
  loop raise notice 'V|%|%', r.relname, r.relkind; end loop;
end;
$$;
