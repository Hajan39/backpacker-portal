# tests

| What | Where | Command |
| --- | --- | --- |
| Unit tests of server code and of our rules | `tests/unit/` | `npx vitest run tests/unit` |
| Unit tests of the app and the importers | next to the code | `npm run test:run` |
| Public pages, backend mocked in the browser | `tests/e2e/smoke-*.spec.ts` | `npm run e2e:smoke` |
| Members, on a throwaway Supabase | `tests/e2e/signed-in*.spec.ts` | `npm run e2e:signed-in` |

- The signed-in tests run in CI. They create accounts and data: never point them
  at the live project.
- One smoke file:
  `npx playwright test --config playwright.smoke.config.ts tests/e2e/smoke-menu.spec.ts`.
- A test has to fail when the feature breaks. Break it for a moment and look.
- No `waitForTimeout` and no "if the button exists". Wait for what the visitor sees.
- Find elements by role, label or text; `data-testid` when there is no other way.
- Nothing leaves the machine. Use the helpers in `tests/e2e/smoke-helpers.ts` and
  `tests/e2e/signed-in-helpers.ts`, with made-up people and `example.test`.
- For rights, test the owner, another member and a guest. This is from
  `tests/e2e/signed-in-admin.spec.ts`:

```ts
for (const db of [anonymous(), other.db, author.db]) {
  expect(await code(db.rpc(name, args)), name).toBe("42501");
}
```

- Limits in `tests/unit/ui-rules.limits.json` may only go down. After a clean-up
  run `UPDATE_UI_LIMITS=1 npx vitest run tests/unit/ui-rules`.
- Do not commit `.only` or `.skip`.
