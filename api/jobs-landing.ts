/**
 * Server-rendered job lists, readable without JavaScript. Wired via vercel.json:
 *   /jobs/in/:country                     /jobs/category/:cat[/in/:country]
 *   /jobs/with/:perk[/in/:country]        /jobs/search?q=&location=&country=…
 *   /jobs/search.json, /jobs/search.md    the same search for programs
 *   /jobs/feed.xml                        RSS of the same search
 *
 * Empty landing pages redirect to the jobs board, so no thin page is indexed.
 */
import {
  CATEGORIES,
  COUNTRIES,
  countryName,
  escapeHtml as esc,
  findJobs,
  type JobQuery,
  type JobRow,
  jobMarkdown,
  jobUrl,
  MAX_JOB_OFFSET,
  MIN_LANDING_JOBS,
  PERKS,
  parseJobQuery,
  parseOffset,
  payText,
  perkLabel,
  placeText,
  plainText,
  publicJob,
  SITE,
} from "./_jobs.js";
import { page } from "./_page.js";
import { THEME_SCRIPT, THEME_STYLE } from "./_site.js";

export const config = {
  runtime: "edge",
};

const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";
const MAX_CARD_PERKS = 3;
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

type Link = { href: string; label: string };
type Landing = {
  h1: string;
  intro: string;
  /** For search results: says enough and differs from every other page. */
  description?: string;
  path: string;
  query: JobQuery;
  related: { heading: string; links: Link[] }[];
};

const forSearch = (blurb: string, place?: string) =>
  `${blurb} Current jobs${place ? ` in ${place}` : ""} for people who work while they travel, free to browse without an account.`;

const has = (table: object, key: string | null): key is string =>
  key !== null && Object.hasOwn(table, key);

// Countries that have a working-holiday guide.
const GUIDES = new Set([
  "australia",
  "new-zealand",
  "canada",
  "united-kingdom",
  "ireland",
  "japan",
]);
// Destinations with enough jobs to split further.
const MAIN_COUNTRIES = [
  "new-zealand",
  "australia",
  "canada",
  "united-kingdom",
  "united-states",
];
const LINKED_PERKS = [
  "accommodation",
  "no-experience",
  "seasonal",
  "working-holiday",
  "ski",
  "summer",
];

const categoryLinks = (suffix = "", except = ""): Link[] =>
  Object.keys(CATEGORIES)
    .filter((k) => k !== except && k !== "other")
    .map((k) => ({
      href: `/jobs/category/${k}${suffix}`,
      label: CATEGORIES[k].title,
    }));
const perkLinks = (suffix = "", except = ""): Link[] =>
  LINKED_PERKS.filter((k) => k !== except).map((k) => ({
    href: `/jobs/with/${k}${suffix}`,
    label: PERKS[k].label,
  }));
const countryLinks = (prefix: string, except = ""): Link[] =>
  MAIN_COUNTRIES.filter((k) => k !== except).map((k) => ({
    href: `${prefix}/in/${k}`,
    label: countryName(COUNTRIES[k].code),
  }));

export function resolveLanding(
  type: string | null,
  value: string | null,
  country: string | null
): Landing | null {
  if (type === "country" && has(COUNTRIES, value)) {
    const c = COUNTRIES[value];
    return {
      h1: `Seasonal and working-holiday jobs in ${c.name}`,
      intro: `Current jobs in ${c.name} for people who work while they travel. Free to browse; you apply directly on the original posting.`,
      path: `/jobs/in/${value}`,
      query: { country: c.code },
      related: [
        { heading: "By type of work", links: categoryLinks(`/in/${value}`) },
        { heading: "Narrow it down", links: perkLinks(`/in/${value}`) },
        { heading: "Other countries", links: countryLinks("/jobs", value) },
      ],
    };
  }

  const place = has(COUNTRIES, country) ? COUNTRIES[country] : null;
  if (country && !place) {
    return null;
  }
  const suffix = place ? `/in/${country}` : "";
  const inPlace = place ? ` in ${place.name}` : "";

  if (type === "category" && has(CATEGORIES, value)) {
    const c = CATEGORIES[value];
    return {
      h1: `${c.title}${inPlace}`,
      intro: `${c.blurb}${place ? ` Current jobs in ${place.name}.` : ""}`,
      description: forSearch(c.blurb, place?.name),
      path: `/jobs/category/${value}${suffix}`,
      query: { category: value, country: place?.code },
      related: [
        {
          heading: "By country",
          links: countryLinks(`/jobs/category/${value}`, country ?? ""),
        },
        { heading: "Other work", links: categoryLinks(suffix, value) },
      ],
    };
  }
  if (type === "perk" && has(PERKS, value)) {
    const p = PERKS[value];
    return {
      h1: `${p.title}${inPlace}`,
      intro: p.blurb,
      description: forSearch(p.blurb, place?.name),
      path: `/jobs/with/${value}${suffix}`,
      query: { perks: [p.value], country: place?.code },
      related: [
        {
          heading: "By country",
          links: countryLinks(`/jobs/with/${value}`, country ?? ""),
        },
        { heading: "More filters", links: perkLinks(suffix, value) },
      ],
    };
  }
  return null;
}

/** The interactive search with the same filters. */
function appSearchUrl(query: JobQuery): string {
  const params = new URLSearchParams();
  for (const key of ["q", "category", "location", "country"] as const) {
    if (query[key]) {
      params.set(key, query[key]);
    }
  }
  if (query.perks?.length) {
    params.set("perks", query.perks.join(","));
  }
  const search = params.toString();
  return `/marketplace/jobs${search ? `?${search}` : ""}`;
}

const STYLE = `${THEME_STYLE}*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--text);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--link)}a:focus-visible{outline:3px solid var(--link);outline-offset:2px;border-radius:6px}
.wrap{max-width:860px;margin:0 auto;padding:0 20px}
header{background:var(--surface);border-bottom:1px solid var(--line)}
header .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px}
header a{text-decoration:none;font-weight:600;color:var(--link);padding:12px 0}header nav{display:flex;gap:20px}
h1{font-weight:600;font-size:clamp(28px,5vw,40px);line-height:1.15;letter-spacing:-.025em;margin:36px 0 10px;text-wrap:balance}
.intro{color:var(--muted);font-size:18px;margin:0 0 18px;max-width:62ch}
.bar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:0 0 22px;color:var(--muted)}
.btn{display:inline-flex;align-items:center;min-height:44px;background:#0f766e;color:#fff;padding:0 18px;border-radius:12px;text-decoration:none;font-weight:600}
ul.jobs{list-style:none;margin:0;padding:0;display:grid;gap:12px}
ul.jobs li{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px 18px}
ul.jobs a{font-weight:600;font-size:18px;text-decoration:none;line-height:1.35}ul.jobs a:hover{text-decoration:underline}
.meta{color:var(--muted);font-size:15px;margin-top:3px}.pay{font-weight:600;color:var(--text)}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.tags span{background:var(--tint);color:var(--link);border-radius:999px;padding:2px 10px;font-size:13px;font-weight:500}
h2{font-size:17px;margin:32px 0 10px}
.links{display:flex;flex-wrap:wrap;gap:8px}.links a{display:inline-flex;align-items:center;min-height:44px;background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:0 16px;font-size:15px;text-decoration:none}
footer{margin-top:48px;border-top:1px solid var(--line);color:var(--muted);font-size:14px;padding:22px 0 40px}`;

function jobItem(job: JobRow): string {
  const meta = [job.company ?? "", placeText(job)]
    .filter(Boolean)
    .map(esc)
    .join(" · ");
  const pay = payText(job);
  const perks = (job.perks ?? [])
    .slice(0, MAX_CARD_PERKS)
    .map((p) => `<span>${esc(perkLabel(p))}</span>`)
    .join("");
  const posted = job.created_at?.slice(0, 10);
  return `<li><a href="${jobUrl(job.id)}">${esc(job.title)}</a>
${meta ? `<div class="meta">${meta}</div>` : ""}
<div class="meta">${pay ? `<span class="pay">${esc(pay)}</span> · ` : ""}${posted ? `Listed <time datetime="${posted}">${DATE.format(new Date(posted))}</time>` : ""}</div>
${perks ? `<div class="tags">${perks}</div>` : ""}</li>`;
}

/** Links only: full JobPosting data lives on each job's own page. */
function listJsonLd(jobs: JobRow[], page: { h1: string; url: string }) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: page.h1,
    url: page.url,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: jobs.map((j, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: jobUrl(j.id),
        name: j.title,
      })),
    },
  }).replace(/</g, "\\u003c");
}

function renderPage(opts: {
  h1: string;
  intro: string;
  description?: string;
  url: string;
  jobs: JobRow[];
  total: number;
  query: JobQuery;
  related?: Landing["related"];
  guide?: string | null;
  /** Search results and thin pages: useful to readers, not worth indexing. */
  noindex?: boolean;
}): Response {
  const { h1, intro, url, jobs, total, query } = opts;
  const title = `${esc(h1)} | Backpacker Portal`;
  const description = esc(opts.description ?? intro);
  const related = (opts.related ?? [])
    .map(
      ({ heading, links }) =>
        `<h2>${esc(heading)}</h2><div class="links">${links
          .map((l) => `<a href="${l.href}">${esc(l.label)}</a>`)
          .join("")}</div>`
    )
    .join("");
  const guide = opts.guide
    ? `<h2>Before you go</h2><p><a href="/guides/working-holiday-${opts.guide}">Working holiday in ${esc(COUNTRIES[opts.guide].name)}: visa, tax and seasons</a></p>`
    : "";
  const shown =
    total > jobs.length ? `, showing the ${jobs.length} newest` : "";
  const sources = [
    jobs.some((j) => j.source === "adzuna")
      ? '<a href="https://www.adzuna.com" rel="noopener">Jobs by Adzuna</a>'
      : "",
    jobs.some((j) => j.source === "remoteok")
      ? '<a href="https://remoteok.com" rel="noopener">Remote OK</a>'
      : "",
  ].filter(Boolean);

  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="${opts.noindex ? "noindex, follow" : "index, follow"}">
<link rel="canonical" href="${esc(url)}">
<link rel="icon" href="/favicon.ico">
<link rel="alternate" type="application/rss+xml" title="${esc(h1)}" href="${esc(feedUrl(query))}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${SITE}/images/og-card.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${listJsonLd(jobs, { h1, url })}</script>
<style>${STYLE}</style><script>${THEME_SCRIPT}</script></head><body>
<header><div class="wrap"><a href="/">Backpacker Portal</a><nav aria-label="Main"><a href="/marketplace/jobs">Jobs</a><a href="/guides">Guides</a></nav></div></header>
<main class="wrap"><h1>${esc(h1)}</h1><p class="intro">${esc(intro)}</p>
<div class="bar"><a class="btn" href="${esc(appSearchUrl(query))}">Filter and map</a><span>${total} ${total === 1 ? "job" : "jobs"}${shown}</span></div>
<ul class="jobs">${jobs.map(jobItem).join("")}</ul>
${guide}${related}</main>
<footer><div class="wrap">Never pay anyone to get a job. ${sources.length ? `Sources include ${sources.join(" and ")}. ` : ""}<a href="/info/contact">Contact</a> · <a href="/legal/privacy-policy">Privacy</a></div></footer>
</body></html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": CACHE,
    },
  });
}

function searchParams(query: JobQuery): string {
  return appSearchUrl(query).split("?")[1] ?? "";
}

function feedUrl(query: JobQuery): string {
  const search = searchParams(query);
  return `${SITE}/jobs/feed.xml${search ? `?${search}` : ""}`;
}

function describe(query: JobQuery): string {
  const perks = (query.perks ?? []).map((p) => perkLabel(p).toLowerCase());
  const where = [query.location, countryName(query.country)].filter(Boolean);
  return [
    query.q ? `"${query.q}"` : "Travel",
    query.category && query.category !== "other" ? query.category : "",
    "jobs",
    where.length ? `in ${where.join(", ")}` : "",
    perks.length ? `(${perks.join(", ")})` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function rss(query: JobQuery, jobs: JobRow[]): string {
  const items = jobs
    .map((job) => {
      const pay = payText(job);
      const text = [job.company, placeText(job), pay]
        .filter(Boolean)
        .join(" · ");
      return `<item><title>${esc(job.title)}</title><link>${jobUrl(job.id)}</link><guid>${jobUrl(job.id)}</guid>${
        job.created_at
          ? `<pubDate>${new Date(job.created_at).toUTCString()}</pubDate>`
          : ""
      }<description>${esc(`${text}. ${plainText(job.description, 300)}`)}</description></item>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(describe(query))} | Backpacker Portal</title><link>${esc(SITE + appSearchUrl(query))}</link><description>New jobs for people who work while they travel.</description><language>en</language>${items}</channel></rss>`;
}

/** Search as JSON, Markdown or RSS. Errors are errors, never an empty list. */
async function exportSearch(url: URL, format: string): Promise<Response> {
  const query = parseJobQuery(url.searchParams);
  const headers = (type: string, cache = CACHE) => ({
    "Content-Type": `${type}; charset=utf-8`,
    "Cache-Control": cache,
    "Access-Control-Allow-Origin": "*",
  });
  if (parseOffset(url.searchParams.get("offset")) === null) {
    return new Response(
      JSON.stringify({
        error: `offset has to be a whole number from 0 to ${MAX_JOB_OFFSET}`,
      }),
      { status: 400, headers: headers("application/json", "no-store") }
    );
  }
  try {
    const { jobs, total } = await findJobs(query);
    if (format === "rss") {
      return new Response(rss(query, jobs), {
        headers: headers("application/rss+xml"),
      });
    }
    const list = jobs.map((j) => publicJob(j));
    if (format === "md") {
      const body = `# ${describe(query)}\n\n${total} matching jobs, newest first. Listings come from third parties; confirm details with the employer.\n\n${list.map(jobMarkdown).join("\n")}\n`;
      return new Response(body, { headers: headers("text/markdown") });
    }
    return new Response(
      JSON.stringify({ total, offset: query.offset ?? 0, jobs: list }),
      { headers: headers("application/json") }
    );
  } catch (error) {
    console.error("Job export failed:", error);
    return new Response(
      JSON.stringify({ error: "Job search is temporarily unavailable" }),
      { status: 503, headers: headers("application/json", "no-store") }
    );
  }
}

const redirectToJobs = (path = "/marketplace/jobs"): Response =>
  Response.redirect(`${SITE}${path}`, 302);

/** A redirect would tell a search engine that the page is gone. */
function unavailable(): Response {
  const response = page(
    "These jobs cannot be loaded now",
    "Please try again in a few minutes.",
    503,
    '<p><a href="/marketplace/jobs">All jobs</a></p>'
  );
  response.headers.set("Retry-After", "300");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  const format = url.searchParams.get("format");
  if (format === "json" || format === "md" || format === "rss") {
    return exportSearch(url, format);
  }

  try {
    if (type === "search") {
      const query = parseJobQuery(url.searchParams);
      const search = searchParams(query);
      if (!search) {
        return redirectToJobs();
      }
      const { jobs, total } = await findJobs(query);
      return renderPage({
        h1: describe(query),
        intro:
          total > 0
            ? "Matching jobs, newest first."
            : "No current jobs match this search. Try a broader keyword, or browse by country or type of work.",
        url: `${SITE}/jobs/search?${search}`,
        jobs,
        total,
        query,
        related: [
          { heading: "By country", links: countryLinks("/jobs") },
          { heading: "By type of work", links: categoryLinks() },
        ],
        noindex: true,
      });
    }

    const country = url.searchParams.get("country");
    const landing = resolveLanding(
      type,
      url.searchParams.get("value"),
      country
    );
    if (!landing) {
      return redirectToJobs();
    }
    const { jobs, total } = await findJobs(landing.query);
    if (jobs.length === 0) {
      // The app keeps the filter and offers an alert for it.
      return redirectToJobs(appSearchUrl(landing.query));
    }
    const place = type === "country" ? url.searchParams.get("value") : country;
    return renderPage({
      ...landing,
      url: `${SITE}${landing.path}`,
      jobs,
      total,
      guide: place && GUIDES.has(place) ? place : null,
      noindex: total < MIN_LANDING_JOBS,
    });
  } catch (error) {
    console.error("Job landing page failed:", error);
    return unavailable();
  }
}
