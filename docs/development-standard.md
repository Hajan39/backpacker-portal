# Development standard: tools behind the rules

The rules are in [AGENTS.md](../AGENTS.md). This page says how the tools that keep
them work, and what has to be set up by hand.

## Set up

1. Node 22 (`engines` in `package.json`) and `npm ci`.
2. Copy the variables described in [README.md](../README.md) into `.env.local`.
3. Docker, only for the database commands.
4. `npm run check` has to pass before you change anything.

## Where things run

| When | What | Where |
| --- | --- | --- |
| An agent starts | Branch, uncommitted changes, reminder of the rules | `SessionStart` |
| An agent runs a command or edits | Refuses or asks for what cannot be taken back | `PreToolUse` |
| An agent has edited | What else belongs to such a file, once in a session | `PostToolUse` |
| An agent stops | Reminds when the code changed and `check` did not pass for it | `Stop` |
| Commit | Biome with safe fixes on staged files | `pre-commit` |
| Commit | Conventional Commits | `commit-msg` |
| Push | Types and build, unit tests, side by side | `pre-push` |
| Pull request | `check:ci`, unit tests with coverage, database, build, browser tests | `ci.yml` |
| Pull request | Signed-in browser tests | `signed-in-tests.yml` |
| Push to the branch of the apps, tag `app-v*` | Builds and starts the apps | `mobile.yml` |

A check that passed for exactly the same content does not run again before a push.
The results are in `node_modules/.cache/checks`.

## Hooks of git

[lefthook.yml](../lefthook.yml), installed by `npm ci`. Where `CI` is set, as on
GitHub and Vercel, nothing is installed. Install again with `npx lefthook install`,
look at them with `npx lefthook dump`. All worktrees of one clone share
`.git/hooks`, but each uses its own `lefthook.yml`.

## Hooks of Claude Code

`.claude/settings.json` calls `scripts/agents/hook.mjs`, which reads the event from
standard input. The format is described at
<https://code.claude.com/docs/en/hooks>.

- `scripts/agents/guard.mjs` holds what is refused and what a person has to allow.
  It is a net for mistakes and not a wall: a command can be written in a way it does
  not see. What really protects production are the rights in the database, on
  GitHub and on Vercel.
- `scripts/agents/reminders.mjs` holds the reminders.
- No hook runs the test suite or changes a file. `Stop` speaks once per state of
  the code and never while it is already the reason for going on.
- Add an example to `tests/unit/dev-scripts.test.ts` with every new rule.
- Personal settings go into `.claude/settings.local.json`, which git ignores.

Other agents read `AGENTS.md` through `.github/copilot-instructions.md` and
`.cursor/rules/instructions.md`.

## Database

`npm run db:start` starts Postgres in Docker on 127.0.0.1:54322 and loads
`supabase/schema.sql` and the migrations after it. The migrations alone cannot build
the database, the first tables are older. The commands take no address and refuse a
Docker on another machine.

`npm run db:types` writes `src/types/database.generated.ts`. The generator says that
every column of a view may be null and that no argument may be, so
`src/types/database.types.ts` corrects that by hand. Correct only what the SQL
guarantees.

## Limits that only go in one direction

| What | Where |
| --- | --- |
| Hand-made elements in the interface | `tests/unit/ui-rules.limits.json` |
| Unused texts | `tests/unit/unused-texts.test.ts` |
| Coverage | `vite.config.ts` |

## Set by hand

These are settings of accounts and not part of the repository. The owner decides.

- GitHub, rules for `main`, on since 27 December 2026: a pull request and the
  checks `Lint & Type Check`, `Unit Tests`, `Database`, `Build`,
  `E2E smoke (mocked backend)` and `Signed-in flows`. Nobody can go around them.
  No approval is required, because one account opens all pull requests. Whoever
  renames a check in a workflow has to rename it in the rules too, or nothing can
  be merged.
- The secrets of GitHub and the variables of Vercel, see [README.md](../README.md).
