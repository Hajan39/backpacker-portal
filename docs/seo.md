# What hurts us in search engines

`/admin/seo` says what on our own pages keeps them out of search engines or weakens
them, why, and what to do. It is a list of work, not a set of charts.

## How it works

1. `.github/workflows/seo-check.yml` runs on Sundays. Nothing on the site can start
   it; a person can, in GitHub under Actions, "SEO check".
2. `scripts/seo/check-pages.ts` opens every page of the sitemap as our own bot, three
   at a time. `page-facts.ts` reads what a search engine reads, `page-rules.ts` decides
   what is wrong.
3. `save_seo_pages` stores the whole run or nothing. The same run again changes
   nothing, an older one is refused.

Try it without storing anything: `node scripts/seo/check-pages.ts --dry-run --most=25`.

| Table | What is in it |
| --- | --- |
| `seo_runs` | Every run, and a short code when it failed |
| `seo_pages` | The last state of each page in the sitemap |
| `seo_findings` | One row for a problem, for all pages of a section that share it |
| `seo_changes` | Title, description and availability of our own pages, before and after |

Administrators read the tables, only the key of the server writes them. A finding that
is not found again is resolved by itself. One put aside stays aside.

## Search Console

`.github/workflows/seo-search.yml` runs `scripts/seo/search-console.ts` on Sundays. It
has two sources, and when one fails the other is still stored:

| Source | What it brings | Limits |
| --- | --- | --- |
| `search` | Clicks, views and position by page and day for nine weeks, the 500 main searches of four weeks | Google returns the main rows, not all, and finishes a day after about three |
| `index` | Whether Google has a page and why not | 2000 addresses a day; we ask about 1800, first those never asked, then the oldest |

Tables: `seo_search_days` (sixteen months), `seo_search_queries` (replaced each run),
`seo_index`. `seo_search_summary()` adds up the last four weeks for the page. Google
leaves out rare searches by itself.

### Access

No key is stored anywhere. GitHub vouches for the workflow, and Google lends it the
rights of one service account for an hour. Google believes only `seo-search.yml` on
`main` of this repository. The account has no role in Google Cloud, only a place as a
reader in Search Console. Another service gets its own pool, account and workflow.

Set it up once, as an owner of the property in Search Console:

1. Open <https://shell.cloud.google.com> and paste:

```bash
PROJECT="bpp-seo-$RANDOM$RANDOM"
WORKFLOW="Hajan39/backpacker-portal/.github/workflows/seo-search.yml@refs/heads/main"
gcloud projects create "$PROJECT" --name="Backpacker SEO" &&
gcloud config set project "$PROJECT" &&
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com \
  sts.googleapis.com searchconsole.googleapis.com &&
gcloud iam service-accounts create search-console --display-name="Search Console, read only" &&
gcloud iam workload-identity-pools create search-console --location=global &&
gcloud iam workload-identity-pools providers create-oidc github \
  --location=global --workload-identity-pool=search-console \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.workflow_ref=assertion.workflow_ref" \
  --attribute-condition="assertion.repository_id == '950071826' && assertion.workflow_ref == '$WORKFLOW'" &&
POOL="projects/$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')/locations/global/workloadIdentityPools/search-console" &&
ACCOUNT="search-console@$PROJECT.iam.gserviceaccount.com" &&
gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$POOL/attribute.repository_id/950071826" &&
printf '\nGOOGLE_SEARCH_PROVIDER = %s\nGOOGLE_SEARCH_ACCOUNT  = %s\n' "$POOL/providers/github" "$ACCOUNT"
```

2. In GitHub, Settings → Secrets and variables → Actions → **Variables**, add both
   values it prints. They are names, not secrets.
3. In Search Console, Settings → Users and permissions → Add user: the address of the
   account, permission **Restricted**. If the run then says `index_403`, change it to
   Full; the scope of the token still allows reading only.
4. Run Actions → SEO search. New rights may take some minutes.

To end the access, remove the user in Search Console or delete the project.

| Code of a problem | Look at |
| --- | --- |
| `google_identity_…` | The condition of the provider, `GOOGLE_SEARCH_PROVIDER` |
| `google_account_…` | `GOOGLE_SEARCH_ACCOUNT` and the role on the account |
| `search_403`, `search_site_missing` | The user in Search Console, the enabled API |
| `index_403` | The permission of the user |
| `…_429` | Nothing, the next run goes on |

## Areas and priorities

The areas are technical, search, content and conversion. Search needs Search Console
and conversion Google Analytics. Each says so until it is connected.

| Effect | Meaning | Priority |
| --- | --- | --- |
| `blocks` | Keeps pages out of search engines | P0 from a fifth of our own pages on, otherwise P1; single adverts P2 |
| `loses` | Costs visits | P1 or P2 by the same share |
| `gains` | Could bring more | P2 |
| `unsure` | No data that it matters | Always P3, the database refuses anything else |

Against false alarms:

- A page is tried twice. If more than a tenth of the site cannot be reached, the run
  fails and the old findings stay.
- Adverts end while the check runs. Less than two hundredths of them is no finding.
- The browser draws the rest of the static pages, so their words are not counted.

## Rules for changes

- The repository is public and so is the log of the workflow. Print numbers, never an
  address, a search, a visit count or the answer of a service.
- No function in `api/` starts the check or reads these tables.
  `scripts/seo/seo.test.ts` checks both.
- A new rule needs words in `src/components/admin/seo-texts.ts`.
- Nothing here changes a page, its tags or the sitemap. A person decides.

## What comes next

Rules over the numbers of Search Console, Google Analytics, speed. Each source gets
access of its own, for reading only.
A change in `seo_changes` can then be compared 28 days before and after. Data about
visits of adverts come first: they are most of the sitemap.
