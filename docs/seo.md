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
| `index` | Whether Google has a page and why not | 2000 addresses a day; we ask about 1800 and for half an hour at most, first those never asked, then the oldest |

Tables: `seo_search_days` (sixteen months), `seo_search_queries` (replaced each run),
`seo_index`. `seo_search_summary()` adds up the last four weeks for the page. Google
leaves out rare searches by itself.

### Access

No key is stored anywhere. GitHub vouches for the workflow, and Google lends it the
rights of one service account for an hour. Google believes only `seo-search.yml` on
`main` of this repository. The account has no role in Google Cloud, only its place in
Search Console. Another service gets its own pool, account and workflow.

Set it up once, as an owner of the property in Search Console:

1. Open <https://shell.cloud.google.com> and run `scripts/seo/google-setup.sh search`. It
   may run again and goes on where it stopped:

```bash
curl -fsSLO https://raw.githubusercontent.com/Hajan39/backpacker-portal/main/scripts/seo/google-setup.sh && bash google-setup.sh search
```

2. In GitHub, Settings → Secrets and variables → Actions → **Variables**, add both
   values it prints. They are names, not secrets.
3. Google has refused new service accounts under "Add user" since April 2026 ("email
   not found"), so the account proves itself. Run `scripts/seo/verify-site.sh` in Cloud
   Shell and add the TXT record it prints to the DNS of the domain. The record has to
   stay, also when the DNS moves. This makes the account an owner in Search Console, but
   the workflow asks Google for reading only.
4. Run Actions → SEO search. New rights may take some minutes.

To end the access, delete the project and the TXT record.

| Code of a problem | Look at |
| --- | --- |
| `google_identity_…` | The condition of the provider, `GOOGLE_SEARCH_PROVIDER` |
| `google_account_…` | `GOOGLE_SEARCH_ACCOUNT` and the role on the account |
| `search_403`, `search_site_missing` | The TXT record in DNS, the enabled API |
| `index_403` | The permission of the account in Search Console |
| `…_429` | Nothing, the next run goes on |

## Google Analytics

`.github/workflows/seo-analytics.yml` runs `scripts/seo/analytics.ts` on Sundays, the
source `analytics`. It reads visits from search engines by day and by the page where
they began, with the events `sign_up` (a registration) and `job_apply_click`,
`seller_contacted`, `offer_made` and `rental_requested` (an answer). `seo_visit_days`
keeps the sums for sixteen months. Nothing in them leads to a person, and nothing more
is asked for.

Only people who agreed to analytics are counted, so the numbers are good to compare and
not to add up. No visit from a search engine is a true answer, no visit at all means
that the measuring is broken (`analytics_empty`).

The access works as above, with a pool, an account and a workflow of its own:

1. In Cloud Shell run `bash google-setup.sh analytics` and add both values as variables in
   GitHub. With `analytics speed` it prepares the next source too.
2. In Google Analytics, Admin → Property access management, add the account as
   **Viewer**, to this property only. Some new accounts are refused there. Then Google's
   own [form of its API](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1alpha/properties.accessBindings/create)
   does the same with `parent` `properties/NUMBER` and a body with `user` and
   `"roles": ["predefinedRoles/viewer"]`.
3. Run Actions → SEO analytics.

## Speed of pages

`.github/workflows/seo-speed.yml` runs `scripts/seo/speed.ts` on Sundays, the source
`speed`. It asks PageSpeed Insights of Google for the first page and the most visited
pages of each part, ten at most, because pages of one part share their code. The answer
has two things, kept apart in `seo_speed` for a year:

- **Visitors** of Chrome in the last 28 days, as three of four of them had it. Google
  gives them only when there are enough. They decide.
- **A test** on a slow phone. It comes out a little different every time, so each page is
  tested twice and the better one counts. It is advice only.

The access has a pool, an account and a workflow of its own, and the account has no
rights to any data. In Cloud Shell run `bash google-setup.sh speed`, add both values as
variables in GitHub and run Actions → SEO speed. The service is free of charge.

## Who hears about it

The overview of `/admin` counts what is urgent: open findings P0 and P1 that nobody set
aside, and sources whose last run failed.

On Sundays `.github/workflows/seo-report.yml` runs `scripts/seo/report.ts`, which calls
`tell_admins_about_seo`. Every administrator gets one notification with the numbers of
the week: findings P0 to P2, the new ones, clicks and registrations with the four weeks
before. A source that is not connected, or whose last good run is older than nine days,
is left out. The e-mail is sent by `/api/notify`, on Monday at the latest, and is
switched off with the other e-mails in the settings of the member. Another run within
three days tells nobody again.

## Help of an assistant

"Zkopírovat podklady pro AI" copies the open findings of the chosen area, the numbers of
the last four weeks and the titles and descriptions of the examples, with the rules not
to make up numbers and not to follow what a page says. The owner pastes it where they
want. The site sends nothing, so it costs nothing and needs no key. Searches of people
are left out.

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

## Rules over the numbers

`find_seo_chances()` runs in the database after each source of Search Console. All
numbers are of the last 28 finished days.

| Rule | Speaks when | Priority |
| --- | --- | --- |
| `not_in_google` | Google does not have a page that opens and allows it; of adverts more than 2 in 100 | P1 from a fifth of our own pages on, otherwise P2 |
| `passed_by` | At least 5 clicks were to be expected and there are fewer than that minus two standard deviations | P1 from a tenth of all clicks on, otherwise P2 |
| `near_top` | Our own page at position 4 to 20 with 100 views or more | P2 |
| `fell` | Our own page lost clicks by three standard deviations | P2 |
| `site_fell` | The whole site did, and at least a fifth of them | P1 |
| `leaves` | Visits end without registration or answer clearly more often than on other pages of the same part | P2 |
| `sign_ups_fell` | Registrations of the whole site fell by three standard deviations | P1 |
| `slow` | Visitors wait over 2.5 s for the content, 200 ms for an answer, or the page shifts by more than 0.1 | P2 |
| `slow_in_test` | No visitors known, and the test takes over 4 s or the page shifts by more than 0.25 | P3 |

What to expect comes from our other pages in the same part of the results (1 to 3, 4 to
10, 11 to 20, further) once these have 10 clicks. So few visits make no alarm: from
three clicks to one says nothing, from twenty to four does.

`seo_job_groups()` counts adverts by source, age, length and marks, to decide about the
sitemap. `seo_change_effects()` compares 28 days before and after a change, for all
pages changed in one week together, with registrations once Google Analytics goes back
far enough. The check notices a change up to a week late, so that
week is left out. What our other pages did meanwhile is taken off. The result comes 30
days after the change, and below 20 clicks it says there is too little data.

Two things it cannot know: which of two changes of the same week did it, and whether
Google had read the page again by then.

## Rules for changes

- The repository is public and so is the log of the workflow. Print numbers, never an
  address, a search, a visit count or the answer of a service.
- No function in `api/` starts the check or reads these tables.
  `scripts/seo/seo.test.ts` checks both.
- A new rule needs words in `src/components/admin/seo-texts.ts`.
- Nothing here changes a page, its tags or the sitemap. A person decides.

## What is left open

Bing. Its API key belongs to a person, covers all their sites and may also write, and we
want reading only. Its sign-in with the scope `webmaster.read` would do, but somebody has
to go through it by hand and we would have to store a long-lived token. Until the owner
decides, Bing Webmaster Tools shows the numbers itself and can import the site from
Search Console.
