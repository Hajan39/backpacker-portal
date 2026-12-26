# src: the browser app

## Structure

- `routes/` only declares addresses. The page is in `pages/`, parts of it in
  `components/<feature>/`, calls to the backend in `services/<feature>/`.
- A route that needs a member has `beforeLoad: requireAuth`. A feature that can be
  switched off has `requireFeature`, see `src/settings/features.ts`.
- A new route also needs a rewrite in `vercel.json`, or a direct visit gets 404.
  `tests/unit/agents.test.ts` checks it. The router writes `src/routeTree.gen.ts`
  during `npm run dev` or `npm run build`; commit the result.

```tsx
export const Route = createFileRoute("/me/invite")({
  beforeLoad: requireAuth,
  component: InvitePage,
});
```

## Data

- Import the one client from `src/settings/supabase.ts`. Do not create another.
- Queries belong in `services/`. New services export plain functions, not classes,
  and throw the error they get. `src/services/referrals/promotion-credits.ts` is a
  good example.
- Server state goes through TanStack Query: `useQuery`, `useMutation`, and
  `invalidateQueries` after a change. Contexts are for the session, the member and
  messages.
- Take row types from `src/types/database.types.ts`. After a migration it has to
  match; `npm run regenerate:database` reads the live project, so ask the owner.
- Hiding a button protects nothing. The database has to refuse as well.
- Turn a refusal of the database into a text with `dbErrorKey` from
  `src/utils/db-error.ts`. Do not show raw messages.

## Realtime

New code uses private `broadcast` channels fed by a database trigger, not
`postgres_changes`. Remove the channel when the component goes. Details are in
[docs/database-rules.md](../docs/database-rules.md).

## Code

- Import from another folder with `@/`, for example
  `import { cn } from "@/lib/utils"`. Use `./` inside the same folder.
- `type`, not `interface`. No `any`. `ref` is a normal prop, not `forwardRef`.
- No `console.log`. Errors a person should look at go through
  `src/settings/sentry.ts`.
- Texts come from `useTranslation`. A feature has its own file in
  `public/locales`, loaded with `useTranslation("rides")`.
- What the browser stores has to be listed on the cookie page.
- A unit test sits next to the code, like `src/utils/db-error.test.ts`, or in
  `__tests__/`.
