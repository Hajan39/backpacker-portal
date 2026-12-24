-- One line of JSON for each stored file.
select jsonb_build_object('bucket', bucket_id, 'name', name, 'owner', owner_id,
  'created', created_at, 'type', metadata ->> 'mimetype',
  'cache', metadata ->> 'cacheControl')::text
from storage.objects order by bucket_id, name;
