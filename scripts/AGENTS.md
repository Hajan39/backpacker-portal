# scripts: import, backup, build

- `scripts/job-scrapers`, `scripts/backpackerboard-scraper` and `scripts/backup`
  have their own `package.json`. Install there with `npm ci`. Shared code is in
  `scripts/shared`.
- Never run an import, a clean-up or a restore against production by hand. The
  workflows in `.github/workflows` do that with their own secrets.
- Try an import with `--dry-run`, which writes nothing:
  `import:dry` in `scripts/job-scrapers/package.json`.
- The scheduled import uses official APIs only. A scraper runs on request, once the
  owner of that site agreed. Keep our own bot name, do not get around a block, and
  stay at one geocoding request a second.
- Use `fetchWithRetry` and `fetchWithTimeout` from `scripts/shared/http.ts`.
- A run that did nothing useful has to fail. From `scripts/shared/results.ts`:

```ts
/** Zero items is abnormal for every feed we read, so it fails the run too. */
export function isSourceFailure(result: SourceResult): boolean {
  return result.errors.length > 0 || result.failed > 0 || result.fetched === 0;
}
```

- Scripts may run twice. Do not create a second copy or lose data when they do.
- Secrets come from the environment. Print names and counts, no values and no
  personal data. Artifacts of the repository can be read by others.
- Imports of TypeScript files end in `.ts`. Check with `npm run typecheck`; tests
  are in `scripts/__tests__/` or next to the code.
- `scripts/dev` and `scripts/agents` are the checks behind the hooks, `scripts/db`
  the local database. They are plain JavaScript without packages, so they start
  fast. `tests/unit/dev-scripts.test.ts` tests them.
- `scripts/mobile/` is called by `.github/workflows/mobile.yml` only, see
  [docs/mobile-app.md](../docs/mobile-app.md).
- `scripts/build/` runs as part of the build, `scripts/marketing/` by hand after a
  change of the logo, see [docs/design-system.md](../docs/design-system.md).
