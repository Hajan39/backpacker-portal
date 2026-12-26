# Database rules

For new migrations. Applied ones are never edited, so older files differ. The short
version is [supabase/AGENTS.md](../supabase/AGENTS.md).

The basis is Supabase's own
[AI prompts](https://supabase.com/docs/guides/ai-tools/ai-prompts) for SQL style,
migrations, functions, policies and realtime, adapted to this project. Where they
and a stricter rule of ours differ, ours holds. We left out the prompts for
declarative schemas, Edge Functions and Next.js, because we use none of them.

## Where we differ from Supabase

| Supabase | Here | Why |
| --- | --- | --- |
| `id` is a `bigint` identity | `uuid default gen_random_uuid()` for anything with an address or a link; identity for logs | Ids are in addresses and must not be countable |
| Discourage restrictive policies | Allowed for a ban that holds whatever other policies say, such as a blocked account | A permissive policy can only add rights |
| No comments in SQL of policies | Comments are welcome | The migration is the documentation |
| Policy name is a sentence in quotes | Either a sentence or `table_who_action` | Both are in use |

## Tables

```sql
create table public.trip_notes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
comment on table public.trip_notes is 'Notes a member keeps about a trip';
create index trip_notes_author on public.trip_notes (author_id);

alter table public.trip_notes enable row level security;
revoke all on public.trip_notes from public, anon, authenticated;
grant select, insert on public.trip_notes to authenticated;
grant all on public.trip_notes to service_role;

create trigger refuse_blocked_account before insert or update or delete
  on public.trip_notes for each statement
  execute function private.refuse_blocked_account();
```

- A table has a comment. A column that refers to another table ends in `_id`.
- Limits of length and allowed values are constraints, not only checks in the app.
- Every foreign key has an index.

## Policies

```sql
create policy trip_notes_read on public.trip_notes for select to authenticated
  using (author_id = (select auth.uid()));
create policy trip_notes_add on public.trip_notes for insert to authenticated
  with check (author_id = (select auth.uid()));
```

- `select` and `delete` have `using`, `insert` has `with check`, `update` has both.
- One policy for each action and role. Two permissive policies for the same action
  and role are both evaluated; put the conditions into one.
- `(select auth.uid())` is evaluated once for the statement, a bare call for every
  row. The same goes for other functions that do not depend on the row.
- Avoid joins to the table itself. Use `id in (select … where member = …)`.
- Rights never come from `raw_user_meta_data`: members can change it.
- No policy means no access. That is right for tables only the server uses.

## Functions

```sql
create function public.rename_trip_note(p_note uuid, p_body text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.trip_notes set body = p_body where id = p_note;
end;
$$;
revoke all on function public.rename_trip_note(uuid, text) from public, anon;
grant execute on function public.rename_trip_note(uuid, text) to authenticated;
```

- `security definer` skips row level security. Use it when a member has to do
  something the policies cannot express, say why in a comment, take the person from
  `auth.uid()` and add the function to
  [security-definer-functions.md](security-definer-functions.md).
- `stable` or `immutable` when the function changes nothing.
- Refuse with a short code the app knows, such as `raise exception 'not_yours'`.
- No text from the caller goes into SQL put together at run time.

## Realtime

`postgres_changes` checks the rights of every listener for every change in one
thread, so it does not grow well. New code uses `broadcast`:

- A trigger calls `realtime.broadcast_changes` or `realtime.send`.
- The channel is private (`config: { private: true }`), with a policy on
  `realtime.messages` that says who may listen.
- Topics are `scope:id:entity`, such as `room:123:messages`. Events are
  `entity_action`, such as `message_created`.
- Send only what the listener needs, and remove the channel at the end.

Three older places still use `postgres_changes`: conversations and messages in
`src/services/messages/messages-service.ts`, notifications in
`src/components/common/notifications-sync.tsx`. They stay until the owner decides.
