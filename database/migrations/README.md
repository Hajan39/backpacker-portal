# Historical SQL (do not apply)

This directory is historical: it holds hand-applied SQL from before migrations
were automated, and nothing runs it. The source of truth for the database schema
is `supabase/migrations`, applied by `.github/workflows/db-migrate.yml`. Do not
run these files against production; to change the schema, add a new migration to
`supabase/migrations`.
