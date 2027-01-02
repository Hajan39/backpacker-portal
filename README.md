# Backpacker Portal

A travel job board, marketplace and community for backpackers: seasonal,
working-holiday and remote jobs (imported daily and posted by members), buy/sell
listings (vehicles and gear), lending of gear between members, travel plans, travel logs and in-app messaging.
Production: <https://www.backpackerportal.com>.

## Architecture

- **SPA**: React 19, Vite 8, TanStack Router and Query, Tailwind v4, i18next.
- **Data**: the SPA talks to Supabase (Postgres, Auth, Storage, Realtime)
  directly. Row level security is the access boundary.
- **Vercel edge functions** (`api/`): meta tags for detail pages
  and the text of the lists of jobs and things for sale (`render.ts`), job pages and JSON/Markdown/RSS search (`jobs-landing.ts`),
  guides (`guides.ts`), sitemaps (`sitemap.ts`), a read-only MCP server for AI
  assistants at `/mcp` (`mcp.ts`), email and job alerts, unsubscribe, health
  and photos of rentals (`rental-photo.ts`, the only one on Node). What assistants can use is described in `public/llms.txt`.
  `src/utils/web-mcp.ts` offers the same tools to assistants built into the
  browser (WebMCP), where the browser has such a thing.
- **Search engines** are not offered imported adverts nobody travels for, such
  as shop help or office work; `isWorthASearchResult` in `api/_jobs.ts` decides.
- **GitHub Actions**: job import, cleanup, database migrations, schema
  backup and CI.
- **Apps** for Android and iOS: the same pages in Capacitor, see
  [docs/mobile-app.md](docs/mobile-app.md).
- **Static data**: city lists per country in `public/data/cities/`.

## Prerequisites

- Node.js 24, 22 works too (see `.nvmrc`) and npm
- A Supabase project (URL and anon key) for local development

## Setup

```bash
npm ci
cp env.production.example .env.local   # then fill in the values
npm run dev
```

Never commit real secrets. Anything prefixed `VITE_` is compiled into the public
JavaScript bundle, so it must never hold a secret.

### Environment variables

**Browser build** (`.env.local` locally, variables in hPanel in production):

| Name | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Required. Also read by the edge functions. |
| `VITE_SENTRY_DSN` | Error reporting; off when unset. |
| `VITE_APP_ENV`, `VITE_APP_VERSION` | Sentry environment and fallback release. |
| `VITE_MEASUREMENT_ID` or `VITE_GA_MEASUREMENT_ID` | Google Analytics property override. |
| `VITE_VAPID_PUBLIC_KEY` | Public key for push notifications; the switch is hidden when unset. |
| `VITE_APP_PUSH` | Only for `npm run build:app`: phones with push in the app, such as `android,ios`. |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile on the sign-in forms; off when unset. |
| `VITE_GOOGLE_CLIENT_ID` | Google shows our address when signing in, not the one of Supabase; the old way when unset. |
| `VITE_PASSKEYS` | `0` switches off signing in with a passkey; on when unset. See [docs/passkeys.md](docs/passkeys.md). |
| `VITE_JOB_PROMOTION_OFFER` | `1` offers those who posted a job to write about paid promotion, until the administration puts it on sale; see `docs/boost.md`. |
| `VITE_DISABLED_FEATURES` | Features to switch off, such as `rides,employers`; see `src/settings/features.ts`. |

`/admin/setup` shows a signed-in admin what is still missing, with the steps. It
says only whether a value is set.

Turnstile needs two switches, in this order: deploy with the site key, check
that signing in works, then enable CAPTCHA with the secret key in the Supabase
dashboard. The other way round nobody can sign in with a password.
The key is part of the build, so it needs a new deployment. Once CAPTCHA is on,
signing in with a password on a preview or on localhost against the live project
works only when the widget in Cloudflare lists that host and the build has the key.

`VITE_GOOGLE_CLIENT_ID` is the public ID of the client that Supabase uses for
Google too (Authentication, Sign In / Providers, Google). Before setting it, add
`https://www.backpackerportal.com` to its JavaScript origins and
`https://www.backpackerportal.com/auth/google` to its redirect URIs in
[Google Cloud](https://console.cloud.google.com/auth/clients), and leave the
address of Supabase there. The key is part of the build. To go back, remove the
variable and deploy again. Another host needs its own two addresses there.

**Edge functions only** (variables in hPanel, secret):
`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ADMIN_EMAIL`, `CRON_SECRET`,
`VAPID_PRIVATE_KEY`, and optionally `MAIL_FROM`
(`BackpackerPortal <noreply@backpackerportal.com>` when unset) and
`SEND_EMAIL_HOOK_SECRET` (see [Sign-in e-mails](docs/administration.md#sign-in-e-mails)).

E-mail goes through [Resend](https://resend.com) (`api/_mail.ts`); the domain
of the sender must be verified there. Until `RESEND_API_KEY` is set, the old
`BREVO_API_KEY`, `BREVO_SENDER_EMAIL` and `BREVO_SENDER_NAME` still work.
`/health` says which one is in use and `/health?mail` whether Resend accepts
the sender. Sign-up and password e-mails are sent by
Supabase with its own SMTP settings (Authentication), unless its Send Email hook
is on. The words of all e-mails can be changed in `/admin/emails`.

Their texts are in `public/locales/*/auth-mail.json`. Supabase has one template
for everybody, so `npm run i18n:auth-mails` writes all languages into
`supabase/templates`, and Supabase chooses by the language saved with the account
(`user_metadata.language`), or English. The links hold a one-time token, so they
work on another device than the one that asked for the e-mail.

After such a change is merged, run Actions → Sync Supabase Auth email templates. It
puts the templates and subjects into production and needs the secret
`SUPABASE_ACCESS_TOKEN`, a token of Supabase that may change the Auth settings of
this project. Give it a short life and remove it afterwards.

Create the push key pair once with the button in `/admin/setup` or with
`npx web-push generate-vapid-keys`, and put both halves straight into the variables
of the host. After a new pair each browser subscribes again when its member next
opens the site; until then it gets no push.

**Apps for Android and iOS** (Vercel, all optional, see
[docs/mobile-app.md](docs/mobile-app.md)): `FCM_SERVICE_ACCOUNT` is a secret and lets
the server send push to the apps. `ANDROID_CERT_SHA256` and `APPLE_TEAM_ID` are
public values; the build writes them into `/.well-known`, so that links open in the
apps.

`VERCEL_GIT_COMMIT_SHA` is provided by Vercel and becomes the Sentry release.

**GitHub Actions secrets**: `SUPABASE_DB_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
`IMPORT_AUTHOR_ID`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`. The workflows set `SUPABASE_URL` and `SITE_URL`
themselves.

**Scripts** (`scripts/`): `SUPABASE_URL` (or `VITE_SUPABASE_URL`),
`SUPABASE_SERVICE_ROLE_KEY`, `IMPORT_AUTHOR_ID`, `SITE_URL`, `ADZUNA_APP_ID`,
`ADZUNA_APP_KEY`.

**Local tooling**: `ANALYZE`, `PW_CHROMIUM_PATH`, `PW_PORT`, `MIGRATIONS_BASE`, `CI`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type-check and production build into `dist/` |
| `npm run preview` | Serve the built app |
| `ANALYZE=1 npm run build` | Also write `node_modules/.cache/bundle-stats.html` |
| `npm run check` | Lint, format, types and unit tests |
| `npm run lint` / `npm run format:check` | Biome (`npm run lint:fix`, `npm run format` fix) |
| `npm run typecheck` | Type-check `src/`, `api/`, `scripts/` and `tests/e2e/` |
| `npm test` | Unit tests (Vitest); `npm run test:watch` watches |
| `npm run test:e2e` | Browser smoke tests on the build, backend mocked (see `tests/e2e/README.md`) |
| `npm run verify` | All of the above with the build |
| `npm run db:start` | Local database in Docker, without data; see [docs/development-standard.md](docs/development-standard.md) |
| `npm run test:e2e:signed-in` | Sign-in, jobs, messages, sales and feedback on a local Supabase (`scripts/e2e/start-supabase.sh`; runs in CI) |

The importers have their own `package.json`.

The rules for changing the code are in [AGENTS.md](AGENTS.md).

## Deployment

The free plan of Vercel allows 100 deployments a day, previews included. Branches
`claude/*` and `dependabot/*` therefore get no preview, see `git.deploymentEnabled`
in `vercel.json`. To look at one of them on a phone, add its name there with `true`.

- Pushing to `main` deploys to Vercel (`vercel.json`: rewrites and headers) and to Hostinger, which runs the site.
- Pushing a change under `supabase/migrations/**` to `main` runs
  `db-migrate.yml`. Each migration and its entry in `_migrations.applied` commit
  in one transaction. Use a new, timestamped file name for every change.
  Statements that cannot run in a transaction (for example
  `CREATE INDEX CONCURRENTLY`) must be applied by hand.
- If the ledger table is missing, the workflow stops. Run it manually with
  `baseline_through` set to the last file already present in the database, then
  run it again. Choose the branch `main`; on any other the job is skipped.

To run the site on another host than Vercel, see [docs/hosting.md](docs/hosting.md).

The two deployments are independent, so keep schema changes compatible with the
previous app version.

## Scheduled jobs (UTC)

| Schedule | Job | Where |
| --- | --- | --- |
| daily 03:00 | Import jobs | `scrape-jobs.yml` |
| daily 04:00 | Delete expired and stale imported jobs, remind about rentals and expire unanswered requests, delete what the privacy policy promises to delete, look for photos of deleted accounts | `cleanup-jobs.yml` |
| Sundays 12:20 | Look for what hurts our pages in search engines, see [docs/seo.md](docs/seo.md) | `seo-check.yml` |
| Sundays 14:40 | Read visits and the state of our pages from Search Console, once it is set up | `seo-search.yml` |
| Sundays 15:50 | Read what visitors from search engines do, from Google Analytics, once it is set up | `seo-analytics.yml` |
| Sundays 16:50 | Measure how fast a few of our pages open, once it is set up | `seo-speed.yml` |
| Sundays 18:20 | Tell administrators what search engines need; the e-mail goes out with the next notifications | `seo-report.yml` |
| Sunday 02:17 | Schema backup | `db-backup.yml` |
| Daily 01:41 | Encrypted backup of data and files, when set up | `data-backup.yml` |
| Monthly, 1st 04:23 | Restore drill with made-up data | `backup-drill.yml` |
| daily 08:00 | Database keep-alive | Cron in hPanel `/api/health` |
| daily 16:00 | Notifications that were not delivered at once, or were refused | Cron in hPanel `/api/notify` |
| Monday 09:00 | Job alert emails | Cron in hPanel `/api/send-job-alerts` |

## Member notifications

Database triggers write to `member_notifications` when somebody makes or answers
an offer, confirms a handover, sends a message, applies for a job or shares a
travel plan. The bell reads that table live. The member who caused it also calls
`POST /api/notify`, which sends the e-mail and the push; whatever is missed goes
out with the daily run. Texts live under `activity` in `public/locales`: run
`npm run i18n:notifications` after changing them.

## Lending between members

One thing is one row in `listings`, whether it is for sale, for rent or both.
`listing_rentals` holds the terms, `rentals` one row per request, `rental_periods`
the taken days and `rental_events` who did what and when.

- Members never write to `rentals` or `rental_events`. Everything goes through
  functions (`request_rental`, `answer_rental`, `cancel_rental`,
  `advance_rental` and others) that take the person from `auth.uid()`, check the
  whole situation again and lock the listing first.
- Two approved rentals cannot share a day: an exclusion constraint on
  `rental_periods` refuses it, whatever the application does. Both the first and
  the last day count.
- `pending → approved → active → returned → completed`; `rejected`, `cancelled`
  and `expired` are ends. Only the owner confirms the handover and the end.
- Price, deposit and currency are copied into the request, so a later change of
  the offer does not touch it. No money goes through the site.
- An approved rental blocks selling and deleting the thing. A sale declines
  whoever still waits.
- Photos of the condition are in the private bucket `rental-photos`, read
  through links that expire in five minutes. Nobody can write to the bucket
  directly: `api/rental-photo.ts` asks the database whether the member may add
  one, draws the photo again without metadata and stores the result.

Turn it off with `ready: false` for `rentals` in `src/settings/features.ts`.

## Operations

- **Health**: `GET /health` returns 200 `{"ok":true}` when the database answers
  a query and 503 `{"ok":false}` otherwise. Point an uptime monitor at it.
- **Errors**: browser errors go to Sentry. Logs of the server are in hPanel,
  job logs in GitHub Actions.
- **Roll back the app**: revert the commit on `main`. Going back to Vercel is in
  [docs/hosting.md](docs/hosting.md).
- **Roll back the database**: migrations are forward-only. Write a new migration
  that reverses the change, or restore from a backup.

## Backup and restore

`db-backup.yml` stores only the `public` and `private` schemas and the storage
rules, as a 90-day artifact. It deliberately holds no rows: artifacts of a public
repository can be downloaded by any signed-in GitHub user.

`data-backup.yml` backs up rows, accounts and files every day at 01:41 UTC,
**once the owner has set it up**. Until then it only warns that nothing is backed
up. The file is encrypted before it leaves the machine, for a public key; the
private one is never on GitHub.

| | |
| --- | --- |
| In the backup | Schemas `public` and `private`, `auth.users`, `auth.identities`, files with owners, buckets and their rules, triggers, live updates |
| Not in it | Settings of the Supabase project (sign-in providers, e-mail texts, keys), secrets of GitHub and Vercel, linked second factors. Members sign in again |
| Lost at worst | One day |
| Kept | The newest three. Damage nobody notices for three days is then in all of them |
| Where | In `~/backups` of the owner's hosting at Hostinger, outside the public folders and apart from Supabase |
| Space | The script stops at 2 GB, so that backups never fill the space of the websites |
| The key on GitHub | Can only list, store, read and remove backups. It opens no shell and no other file, see `scripts/backup/gate.sh` |
| When it fails | GitHub e-mails whoever last changed the schedule; the runs are under Actions → Data Backup |

#### Setting it up

1. On your own computer run `age-keygen -o backup-key.txt`
   ([age](https://github.com/FiloSottile/age)). Keep the file in the password
   manager and in a second place. **Without it no backup can be opened.**
2. In hPanel under Advanced → SSH Access switch SSH on, set a password and note the
   user, the address and the port.
3. On your own computer, on Windows in Git Bash, run
   `scripts/backup/setup-store.sh user@address:port` and type the password. It
   prepares the folder and a key for backups alone.
4. In GitHub under Settings → Secrets and variables → Actions add the variable
   `BACKUP_AGE_RECIPIENT` (the line `age1...`, which is public) and the secrets the
   script names: `BACKUP_SSH_ADDRESS`, `BACKUP_SSH_KEY`, `BACKUP_SSH_KNOWN_HOSTS`.
   Then delete the folder `backup-store`.
5. Start Actions → Data Backup by hand and check that a file arrived.

#### Restoring

Download the newest file from the folder `backups` in the file manager of hPanel.

Restore only into a **new, empty** Supabase project or a local stack; the script refuses
anything else. With `DB_URL`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` of
the target in the environment, and `pg_restore` 17, `age` and Node 24 installed:

```bash
scripts/backup/restore.sh 20270101T014100Z.tar.age backup-key.txt
```

Then set up sign-in and e-mail in the new project, point Vercel and the GitHub
secrets at it, and check sign-in and the job list. `backup-drill.yml` does all of
this monthly with made-up data and compares every row, rule and file. It cannot
show that *your* key and store work: restore a real backup now and then.

### Schema baseline

`supabase/migrations` cannot build the database alone: the first tables predate
it. `supabase/schema.sql` is the whole schema as of the migration named at its
top. For a new database load it and then the later migrations. Storage rules and
the realtime publication are not in it; `scripts/e2e/start-supabase.sh` shows
the full order. Replace the file with a fresh dump when it falls far behind.

### Manual dump

Use PostgreSQL client tools at least as new as the server. Provide the
connection string (the value of the `SUPABASE_DB_URL` secret) through the
environment from your password manager; do not paste it into files or chat.
Dumps contain personal data: keep them encrypted and private.

```bash
# schema only
pg_dump "$SUPABASE_DB_URL" --schema-only --schema=public --schema=private --no-owner -Fc -f schema.dump
# application schema and data
pg_dump "$SUPABASE_DB_URL" --schema=public --schema=private --no-owner -Fc -f public.dump
# accounts (public tables reference them)
pg_dump "$SUPABASE_DB_URL" --data-only -t auth.users -t auth.identities -Fc -f auth.dump
```

Files in Supabase Storage are not part of any database dump.
