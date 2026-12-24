-- Prints what belongs to the site but lies outside its own schemas, so that
-- pg_dump leaves it out: buckets, their rules, triggers and live updates.
select format('insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values (%L, %L, %L, %L, %L) on conflict (id) do nothing;',
  id, name, public, file_size_limit, allowed_mime_types)
from storage.buckets order by id;

select format('create policy %I on storage.objects as %s for %s to %s%s%s;',
  policyname, permissive, cmd,
  (select string_agg(quote_ident(r), ', ') from unnest(roles) r),
  ' using (' || qual || ')', ' with check (' || with_check || ')')
from pg_policies where schemaname = 'storage' and tablename = 'objects' order by policyname;

select pg_get_triggerdef(t.oid) || ';'
from pg_trigger t
join pg_proc p on p.oid = t.tgfoid
where t.tgrelid in ('auth.users'::regclass, 'storage.objects'::regclass)
  and not t.tgisinternal
  and p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
order by t.tgname;

select format('alter publication supabase_realtime add table %I.%I;', schemaname, tablename)
from pg_publication_tables
where pubname = 'supabase_realtime' and schemaname = 'public' order by tablename;
