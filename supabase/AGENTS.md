# supabase: the database

Row level security is the only thing between a visitor and the data. Details and
examples are in [docs/database-rules.md](../docs/database-rules.md). Rules marked
(T) are checked by `tests/unit/dev-rules.test.ts` for migrations from
27 December 2026 on.

## Migrations

- A change is a new file in `supabase/migrations/`. Never edit, rename or delete
  one that is on `main`: production has already run it.
- (T) The name is `YYYYMMDDHHmmss_short_description` and `.sql`, with a real time
  in UTC. It has to sort after every file on `main`.
- **Merging to `main` applies it to production** through
  `.github/workflows/db-migrate.yml`. That needs the approval of the owner.
- The file runs in one transaction. What cannot, such as
  `create index concurrently`, is applied by hand by the owner.
- The app and the database are deployed separately, so the previous version of the
  app has to work with the new schema.
- There is no way down. The pull request says how to reverse the change.
- We do not use declarative schemas. `supabase/schema.sql` is a dump for building a
  test database, not the source.

## The way of a change

1. `npm run db:new -- add_trip_notes` makes the file. `npm run db:start` once.
2. `npm run db:reset` builds the local database from `supabase/schema.sql` and the
   migrations. It is empty, runs in Docker and cannot reach another one.
3. `npm run db:lint` and `npm run db:test`. `supabase/tests/access.test.sql`
   shows how to ask as owner, other member and guest.
4. `npm run db:types`, and commit `src/types/database.generated.ts`.
5. CI does the same. `npm run db:migrations` checks that nothing on `main` was
   edited and that new files come last. After the merge CI applies them.

## SQL

- Lowercase keywords (T: the first word of a statement), snake_case names, plural
  tables, names with the schema.
- Start with a comment on what the migration is for. Explain anything that deletes
  or rewrites data.

## Tables

- (T) Row level security on every new table, in `private` too.
- Revoke everything, then grant only what each role needs.
- A table members write to needs the trigger `refuse_blocked_account`, see
  [docs/administration.md](../docs/administration.md).
- Personal data belongs in `private.export_more` and has to go with the account.

## Policies

- (T) One policy per action and per role: no `for all`, always `to`.
- (T) `(select auth.uid())`, never a bare `auth.uid()`.
- An index on every column a policy uses.

```sql
create policy promotion_credits_own on public.promotion_credits for select to authenticated
  using (member_id = (select auth.uid()));
```

## Functions

- `security invoker` unless there is a reason. A `security definer` function
  decides by itself who may do what, from `auth.uid()`.
- (T) `set search_path = ''`, so every name in the body has its schema.
- (T) A `security definer` function is listed in
  [docs/security-definer-functions.md](../docs/security-definer-functions.md).
- Revoke `execute` from `public` and `anon`, then grant it by name.
- A new bucket for photos of members is added to the three `own_folder_*` policies.
  When the address must not tell whose a photo is, follow the policies
  `stay_photos_*` instead.
- A new table that members write to gets the trigger `private.limit_row_size`, so
  that nobody can store megabytes in one row.
- Lock what you check and change. Test that a stranger and a guest are refused, in
  `tests/e2e/signed-in-privacy.spec.ts` or the file of the feature.

Never connect to the production database, and do not run `supabase db push`.
