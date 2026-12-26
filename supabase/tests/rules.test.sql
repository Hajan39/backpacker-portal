-- What supabase/AGENTS.md asks of the whole schema, whatever the migration.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select plan(6);

select is_empty($$
  select c.oid::regclass::text
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind in ('r', 'p') and not c.relrowsecurity
    -- From before the rule: in private, and no role of the API has any right to them.
    and c.oid::regclass::text not in
      ('private.address_key', 'private.kept_blocks', 'private.photos_to_delete')
$$, 'every table has row level security');

select is_empty($$
  select t.table_schema || '.' || t.table_name || ' ' || t.grantee
  from information_schema.role_table_grants t
  where t.table_schema = 'private' and t.grantee in ('anon', 'authenticated', 'PUBLIC')
$$, 'nobody reaches a table in private over the API');

select is_empty($$
  select p.oid::regprocedure::text
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prosecdef
    and not coalesce(p.proconfig && array['search_path=""', 'search_path=public, pg_temp'], false)
$$, 'every security definer function has a safe search_path');

select is_empty($$
  select policyname || ' on ' || tablename from pg_policies
  where schemaname in ('public', 'storage')
    and replace(concat(qual, with_check), '( SELECT auth.uid() AS uid)', '') like '%auth.uid()%'
$$, 'every policy asks who it is once, not for every row');

select is_empty($$
  select c.conrelid::regclass || '.' || a.attname
  from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace
    and not exists (select 1 from pg_index i
      where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
$$, 'every foreign key has an index');

-- Old tables got every right by default. The API has no way to truncate, so the
-- number is only not allowed to grow. Lower it when a migration takes some away.
select cmp_ok((
  select count(*)::int from information_schema.role_table_grants t
  where t.table_schema = 'public' and t.grantee = 'anon' and t.privilege_type = 'TRUNCATE'
), '<=', 30, 'no further table lets a guest truncate it');

select * from finish();
rollback;
