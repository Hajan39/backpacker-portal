-- Prints what has to exist before the tables are restored.
select format('create extension if not exists %I with schema extensions;', e.extname)
from pg_extension e join pg_namespace n on n.oid = e.extnamespace
where n.nspname = 'extensions' order by 1;
