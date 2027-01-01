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

## Areas and priorities

The areas are technical, search, content and conversion. The last two need Search
Console and Google Analytics and say so until these are connected.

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

Search Console (visits, positions, which adverts Google knows), then rules over these
numbers, Google Analytics, speed. Each source gets access of its own, for reading only.
A change in `seo_changes` can then be compared 28 days before and after. Data about
visits of adverts come first: they are most of the sitemap.
