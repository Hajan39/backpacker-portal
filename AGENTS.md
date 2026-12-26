# Rules for working on Backpacker Portal

These rules are binding for people and for coding agents. The `AGENTS.md` closest
to the file you change applies in addition to this one. Read it before you edit:

| Folder | Rules |
| --- | --- |
| `src/` | [src/AGENTS.md](src/AGENTS.md) |
| `src/components/ui/` | [src/components/ui/AGENTS.md](src/components/ui/AGENTS.md) |
| `api/` | [api/AGENTS.md](api/AGENTS.md) |
| `supabase/` | [supabase/AGENTS.md](supabase/AGENTS.md) |
| `tests/` | [tests/AGENTS.md](tests/AGENTS.md) |
| `scripts/` | [scripts/AGENTS.md](scripts/AGENTS.md) |

`tests/unit/dev-rules.test.ts` checks some of these rules and that the commands
and paths named in these files exist.

## The project

A job board, marketplace and community for backpackers, at
<https://www.backpackerportal.com>. The browser app talks to Supabase directly, so
row level security in the database is what protects the data. Server pages, mail
and webhooks run on Vercel. [README.md](README.md) describes setup, environment
variables, deployment, scheduled jobs and backups.

Node 22, TypeScript 5, React 19, Vite 8, TanStack Router 1 and Query 5,
Tailwind CSS 4 with shadcn/ui, i18next 27, Supabase JS 2, Zod 4, Biome 2.3 with
Ultracite, Vitest 5, Playwright 1.

| Folder | What is in it |
| --- | --- |
| `src/` | The browser app |
| `api/`, `middleware.ts` | Vercel functions and middleware |
| `supabase/migrations/` | The only place where the database changes |
| `public/locales/` | Texts in 16 languages |
| `scripts/` | Job import, backups, build steps, test database |
| `tests/` | Unit tests of rules and server code, browser tests |
| `docs/` | How single features and processes work |
| `database/`, `supabase/policies/` | Old SQL. Do not run or extend it |

## Commands

```bash
npm ci                     # install
npm run dev                # development server
npx biome check .          # lint and format check
npx biome check --write .  # the same with fixes
npx tsc -b                 # types of src/, api/ and the build
npm run tsc:scripts        # types of scripts/ and tests/e2e/
npm run test:run           # all unit tests
npx vitest run tests/unit/mail.test.ts   # one unit test file
npm run build              # types and production build
npm run e2e:smoke          # browser tests, backend mocked
```

`npm run e2e:signed-in` needs a throwaway Supabase and runs in CI.

## Conventions

- Files have names in kebab-case. Comments and documentation are in English,
  short, and say why.
- Biome decides about format. Fix the cause of a warning. A `biome-ignore` needs
  a reason on the same line.
- Do not edit generated files: `src/routeTree.gen.ts`,
  `src/types/database.types.ts`, `api/_notification-texts.ts`.
- Do not add a dependency when the project already has one for the job.
- A change of behaviour that a document describes changes the document too.

## Texts and translations

- Every text a visitor sees comes from `public/locales`. New texts go into all 16
  languages in the same change, with the same keys and placeholders, and with the
  plural forms each language needs. `src/settings/locales.test.ts` checks it.
- No emojis in texts. Use an icon from lucide next to the text.
- Czech uses the formal address (vykání).
- After changing `activity` in `public/locales/*/translation.json` run
  `npm run i18n:notifications`. It writes the texts for e-mails and push.
- Privacy and terms are translated as a whole or not at all.
- `/admin` is in Czech only, for the operator.
- `public/` is published on the web and every folder in `public/locales` counts as
  a language. Put no notes there.

## Always

- Read the code, tests, migrations and documents concerned before you propose a
  design. Keep the architecture and conventions unless the issue changes them.
- Keep the change to the linked issue. Do not widen it silently and do not rewrite
  unrelated code.
- Follow [docs/ui-rules.md](docs/ui-rules.md) for anything visible: Tailwind and
  shadcn/ui from `src/components/ui`, no hand-made buttons, fields, cards or
  dialogs. The counts of exceptions in old code may only go down.
- Add a regression test for a fixed bug. For a change of rights, test that access
  is allowed to the right member and denied to another one.
- For database changes check the order of migrations, constraints, indexes, RLS
  policies, grants, security and `search_path` of functions, and the way back.
- For uploads check the real content, not the file name or the type the browser
  sends. Limit the size and store files safely.
- For anything that can run twice or at once, think through repeated requests,
  races, idempotency and transaction boundaries.

## Ask the owner first

Each of these needs explicit approval by a person before it happens:

- applying a migration to production, which includes merging one to `main`
- deploying to production
- changing paid plans or services
- rotating credentials
- anything destructive, such as deleting data or dropping a column

Also ask before adding a dependency, changing workflows in `.github/workflows`, or
switching a feature on or off.

## Never

- Read, change, seed or test against production data.
- Print secrets or commit environment files. Name a variable, never its value.
  A name starting with `VITE_` is public and must not hold a secret.
- Approve or merge your own pull request, or go around a failing check.
- Weaken a test, a limit or a rule to make a change pass.
- Say that a check passed when it was not run.

## Before a commit

1. Run `npx biome check .`, `npx tsc -b` and the unit tests for what you changed.
   Add `npm run tsc:scripts` for `scripts/` and `tests/e2e/`.
2. For a visible change also run the smoke test that covers the page.
3. Keep the exact commands and results for the pull request.

`npm ci` installs a hook that formats staged files. Do not skip it.

## Git and pull requests

- Work on a branch, never on `main`. Pushing to `main` deploys the app and applies
  new migrations.
- The commit subject is a short English sentence in the imperative, such as "Add
  UI rules and a test that keeps them". The body says why, when it is not obvious.
- Link the issue and complete `.github/pull_request_template.md`: behaviour before
  and after, choices made, tests, risks, migration and deployment steps, rollback.
- Write down what was not tested and what a person has to check by hand.
- The owner gives the final approval and decides about production. The review
  process is in [docs/DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md).
