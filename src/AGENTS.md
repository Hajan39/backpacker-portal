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

## Website and app

The same code runs in the apps for Android and iOS. What differs is decided in
`src/settings/platform.ts` and nowhere else; code only for the phone is in
`src/app/` and is loaded through `phone` from there. Use `serverUrl("/api/…")` for
our server and `siteOrigin()` for a link that leaves the device. See
[docs/mobile-app.md](../docs/mobile-app.md).

## Data

- Import the one client from `src/settings/supabase.ts`. Do not create another.
- Queries belong in `services/`. New services export plain functions, not classes,
  and throw the error they get. `src/services/referrals/promotion-credits.ts` is a
  good example.
- Server state goes through TanStack Query: `useQuery`, `useMutation`, and
  `invalidateQueries` after a change. Contexts are for the session, the member and
  messages.
- Row types come from `src/types/database.types.ts`. After a migration run
  `npm run db:types`, which writes `src/types/database.generated.ts`. Only what the
  generator cannot see, such as null, is corrected by hand in the first file.
- A query key names everything the result depends on. Pass the `signal` to requests
  that a new search replaces. Update early (`onMutate`) only with a way back.
- Hiding a button protects nothing. The database has to refuse as well.
- Turn a refusal of the database into a text with `dbErrorKey` from
  `src/utils/db-error.ts`. Do not show raw messages.

## Realtime

New code uses private `broadcast` channels fed by a database trigger, not
`postgres_changes`. Remove the channel when the component goes. Details are in
[docs/database-rules.md](../docs/database-rules.md).

## React

- Follow the rules of hooks. Calculate what follows from props and state while
  rendering; `useEffect` is for things outside React, and it cleans up.
- A key in a list is the id of the thing, not its position.
- Every view of data has four states: loading, error with a way to try again,
  empty, and filled.
- Router: `params`, `search` and links are typed. Check `search` with
  `validateSearch`. What does not exist shows the not-found page.

## Forms

- One Zod schema per form gives the rules and the type. The messages are texts from
  `public/locales`. New forms use TanStack Form.
- Block a second submission, keep what was typed after an error, and say what went
  wrong next to the field or above the button.
- The database or `api/` checks again. A form only helps the visitor.

## Accessibility: WCAG 2.2 AA

- A `button` does something, a link goes somewhere. Headings follow in order.
- Everything works with the keyboard, focus is visible and never trapped outside a
  dialog. Components from `src/components/ui` do that; do not rebuild it.
- Every field has a label, and its error is tied to it. An icon alone has an
  `aria-label` from the texts.
- Colour is never the only sign. Respect `prefers-reduced-motion`.
- `tests/e2e/smoke-a11y.spec.ts` checks the main pages with axe.

## Code

- Import from another folder with `@/`, for example
  `import { cn } from "@/lib/utils"`. Use `./` inside the same folder.
- `type`, not `interface`. `ref` is a normal prop, not `forwardRef`.
- No `console.log`; Biome refuses it, and `../` and Radix imports too.
  Errors a person should look at go through `src/settings/sentry.ts`.
- Texts come from `useTranslation`. A feature has its own file in
  `public/locales`, loaded with `useTranslation("rides")`.
- What the browser stores has to be listed on the cookie page.
- A unit test sits next to the code, like `src/utils/db-error.test.ts`, or in
  `__tests__/`.
