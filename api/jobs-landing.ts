export const config = {
  runtime: "edge",
};

/**
 * Programmatic-SEO landing pages, server-rendered by the edge (no SPA route
 * needed). Wired via vercel.json rewrites:
 *   /jobs/category/:cat  -> /api/jobs-landing?type=category&value=:cat
 *   /jobs/in/:country    -> /api/jobs-landing?type=country&value=:country
 *
 * Renders a full crawlable HTML page (title/description/canonical, an H1, a
 * real list of matching jobs linking into the app, and JobPosting/ItemList
 * JSON-LD). Empty results redirect to the jobs board so we never publish thin
 * pages. Cached at the CDN.
 */

const SITE = "https://www.backpackerportal.com";

const CATEGORY_LABELS: Record<string, { title: string; blurb: string }> = {
  hospitality: {
    title: "Hospitality jobs",
    blurb: "Bar, hostel, restaurant and resort work for travelers.",
  },
  agriculture: {
    title: "Farm & agriculture jobs",
    blurb: "Fruit picking, harvest and farm work — classic backpacker jobs.",
  },
  tourism: {
    title: "Tourism jobs",
    blurb: "Tours, activities and travel-industry roles around the world.",
  },
  retail: {
    title: "Retail jobs",
    blurb: "Shop and retail work for travelers.",
  },
  construction: {
    title: "Construction jobs",
    blurb: "Hands-on construction and trades work abroad.",
  },
  healthcare: {
    title: "Healthcare jobs",
    blurb: "Care and healthcare roles for traveling professionals.",
  },
  education: {
    title: "Teaching & education jobs",
    blurb: "Teach English and education roles abroad.",
  },
  remote: {
    title: "Remote jobs for travelers",
    blurb: "Work-from-anywhere roles for digital nomads.",
  },
  other: { title: "Travel jobs", blurb: "Seasonal and travel work worldwide." },
};

const COUNTRIES: Record<string, { name: string; term: string }> = {
  "new-zealand": { name: "New Zealand", term: "new zealand" },
  australia: { name: "Australia", term: "australia" },
  thailand: { name: "Thailand", term: "thailand" },
  spain: { name: "Spain", term: "spain" },
  canada: { name: "Canada", term: "canada" },
  "united-kingdom": { name: "the United Kingdom", term: "united kingdom" },
  portugal: { name: "Portugal", term: "portugal" },
  indonesia: { name: "Indonesia", term: "indonesia" },
  japan: { name: "Japan", term: "japan" },
  vietnam: { name: "Vietnam", term: "vietnam" },
  mexico: { name: "Mexico", term: "mexico" },
  greece: { name: "Greece", term: "greece" },
  france: { name: "France", term: "france" },
  germany: { name: "Germany", term: "germany" },
  italy: { name: "Italy", term: "italy" },
  ireland: { name: "Ireland", term: "ireland" },
  "costa-rica": { name: "Costa Rica", term: "costa rica" },
  "south-africa": { name: "South Africa", term: "south africa" },
  argentina: { name: "Argentina", term: "argentina" },
  croatia: { name: "Croatia", term: "croatia" },
  netherlands: { name: "the Netherlands", term: "netherlands" },
  norway: { name: "Norway", term: "norway" },
  philippines: { name: "the Philippines", term: "philippines" },
  colombia: { name: "Colombia", term: "colombia" },
  peru: { name: "Peru", term: "peru" },
};

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  created_at: string | null;
};

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function redirectToJobs(): Response {
  return Response.redirect(`${SITE}/marketplace/jobs`, 302);
}

function jsonLd(jobs: JobRow[]): string {
  const items = jobs.slice(0, 20).map((j, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "JobPosting",
      title: j.title,
      url: `${SITE}/marketplace/jobs/${j.id}`,
      ...(j.company
        ? { hiringOrganization: { "@type": "Organization", name: j.company } }
        : {}),
      ...(j.location
        ? {
            jobLocation: {
              "@type": "Place",
              address: {
                "@type": "PostalAddress",
                addressLocality: j.location,
              },
            },
          }
        : {}),
      ...(j.created_at ? { datePosted: j.created_at.split("T")[0] } : {}),
    },
  }));
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items,
  }).replace(/</g, "\\u003c");
}

function renderPage(opts: {
  h1: string;
  intro: string;
  canonical: string;
  jobs: JobRow[];
  related?: { href: string; label: string }[];
  /** Search results: useful to readers and agents, not worth indexing. */
  noindex?: boolean;
}): Response {
  const { h1, intro, canonical, jobs, related, noindex = false } = opts;
  const relatedHtml =
    related && related.length > 0
      ? `<div style="margin-top:32px"><h2 style="font-size:18px;margin:0 0 10px">Related searches</h2>
<div style="display:flex;flex-wrap:wrap;gap:8px">${related
          .map(
            (r) =>
              `<a href="${r.href}" style="display:inline-block;background:#f1f5f9;color:#0e7490;padding:6px 12px;border-radius:999px;font-size:14px;text-decoration:none">${esc(r.label)}</a>`
          )
          .join("")}</div></div>`
      : "";
  const rows = jobs
    .map((j) => {
      const meta = [j.company, j.location]
        .filter((v): v is string => Boolean(v))
        .map(esc)
        .join(" · ");
      return `<li style="padding:14px 0;border-bottom:1px solid #e5e7eb">
<a href="${SITE}/marketplace/jobs/${j.id}" style="color:#0e7490;font-weight:600;font-size:17px;text-decoration:none">${esc(j.title)}</a>
${meta ? `<div style="color:#6b7280;font-size:14px;margin-top:2px">${meta}</div>` : ""}</li>`;
    })
    .join("");

  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(h1)} | Backpacker Portal</title>
<meta name="description" content="${esc(intro)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(h1)} | Backpacker Portal">
<meta property="og:description" content="${esc(intro)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}/images/og-card.png">
<meta name="robots" content="${noindex ? "noindex, follow" : "index, follow"}">
<script type="application/ld+json">${jsonLd(jobs)}</script>
<style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#111;margin:0;background:#fff}
.wrap{max-width:720px;margin:0 auto;padding:32px 20px}h1{font-size:30px;margin:0 0 8px}
.intro{color:#4b5563;font-size:17px;margin:0 0 24px}ul{list-style:none;padding:0;margin:0}
.cta{display:inline-block;margin-top:28px;background:#0e7490;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600}
.top{display:flex;align-items:center;gap:10px;margin-bottom:24px}.top a{color:#0e7490;text-decoration:none;font-weight:700}</style>
</head><body><div class="wrap">
<div class="top"><a href="${SITE}/">🎒 Backpacker Portal</a></div>
<h1>${esc(h1)}</h1>
<p class="intro">${esc(intro)}</p>
<ul>${rows}</ul>
${relatedHtml}
<a class="cta" href="${SITE}/marketplace/jobs">Browse all travel jobs →</a>
</div></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

// Characters with a meaning in PostgREST filter syntax.
const FILTER_SYNTAX_CHARS = /[,()"\\%*]/g;
const MAX_TERM_LENGTH = 80;

function cleanTerm(value: string | null): string {
  return (value ?? "")
    .replace(FILTER_SYNTAX_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TERM_LENGTH);
}

/**
 * /jobs/search?q=barista&location=sydney — keyword search rendered as plain
 * HTML, so assistants and other clients that do not run JavaScript can query
 * the board. The interactive search lives at /marketplace/jobs.
 */
async function searchPage(
  url: URL,
  supabaseUrl: string,
  anonKey: string
): Promise<Response> {
  const q = cleanTerm(url.searchParams.get("q"));
  const location = cleanTerm(url.searchParams.get("location"));
  if (!(q || location)) {
    return redirectToJobs();
  }

  const filters: string[] = [];
  if (q) {
    const term = encodeURIComponent(q);
    filters.push(
      `or=(title.ilike.*${term}*,company.ilike.*${term}*,location.ilike.*${term}*)`
    );
  }
  if (location) {
    filters.push(`location=ilike.*${encodeURIComponent(location)}*`);
  }

  const params = new URLSearchParams();
  if (q) {
    params.set("q", q);
  }
  if (location) {
    params.set("location", location);
  }
  const what = q ? `"${q}"` : "Travel";
  const h1 = `${what} jobs${location ? ` in ${location}` : ""}`;

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/jobs?select=id,title,company,location,created_at&${filters.join("&")}&order=created_at.desc&limit=50`,
      { headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` } }
    );
    if (!res.ok) {
      return redirectToJobs();
    }
    const jobs = (await res.json()) as JobRow[];
    return renderPage({
      h1,
      intro:
        jobs.length > 0
          ? `${jobs.length === 50 ? "The 50 newest" : jobs.length} matching jobs on Backpacker Portal, newest first.`
          : "No current jobs match this search. Try a broader keyword or browse by country or category.",
      canonical: esc(`${SITE}/jobs/search?${params.toString()}`),
      jobs,
      noindex: true,
    });
  } catch {
    return redirectToJobs();
  }
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  const value = url.searchParams.get("value");
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!(type && supabaseUrl && anonKey)) {
    return redirectToJobs();
  }
  if (type === "search") {
    return searchPage(url, supabaseUrl, anonKey);
  }
  if (!value) {
    return redirectToJobs();
  }

  let filter: string;
  let h1: string;
  let intro: string;
  let canonical: string;
  let related: { href: string; label: string }[] = [];

  // Flagship working-holiday destinations used for combo cross-links.
  const COMBO_COUNTRIES = [
    "new-zealand",
    "australia",
    "thailand",
    "spain",
    "canada",
    "united-kingdom",
  ];

  const country = url.searchParams.get("country");

  if (type === "category" && CATEGORY_LABELS[value]) {
    const c = CATEGORY_LABELS[value];
    filter = `category=eq.${encodeURIComponent(value)}`;
    h1 = c.title;
    intro = c.blurb;
    canonical = `${SITE}/jobs/category/${value}`;
    // Link this category in each flagship country.
    related = COMBO_COUNTRIES.filter((k) => COUNTRIES[k]).map((k) => ({
      href: `${SITE}/jobs/category/${value}/in/${k}`,
      label: `${c.title} in ${COUNTRIES[k].name}`,
    }));
  } else if (type === "country" && COUNTRIES[value]) {
    const c = COUNTRIES[value];
    filter = `location=ilike.*${encodeURIComponent(c.term)}*`;
    h1 = `Travel jobs in ${c.name}`;
    intro = `Seasonal and remote jobs for backpackers and travelers in ${c.name}.`;
    canonical = `${SITE}/jobs/in/${value}`;
    // Link each category within this country.
    related = Object.keys(CATEGORY_LABELS).map((k) => ({
      href: `${SITE}/jobs/category/${k}/in/${value}`,
      label: `${CATEGORY_LABELS[k].title} in ${c.name}`,
    }));
  } else if (
    type === "combo" &&
    CATEGORY_LABELS[value] &&
    country &&
    COUNTRIES[country]
  ) {
    const cat = CATEGORY_LABELS[value];
    const ctry = COUNTRIES[country];
    filter = `category=eq.${encodeURIComponent(value)}&location=ilike.*${encodeURIComponent(ctry.term)}*`;
    h1 = `${cat.title} in ${ctry.name}`;
    intro = `${cat.blurb} Roles in ${ctry.name} for backpackers and travelers.`;
    canonical = `${SITE}/jobs/category/${value}/in/${country}`;
    // Link back up to the category page and the country page.
    related = [
      { href: `${SITE}/jobs/category/${value}`, label: cat.title },
      {
        href: `${SITE}/jobs/in/${country}`,
        label: `Travel jobs in ${ctry.name}`,
      },
    ];
  } else {
    return redirectToJobs();
  }

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/jobs?select=id,title,company,location,created_at&${filter}&order=created_at.desc&limit=50`,
      { headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` } }
    );
    if (!res.ok) {
      return redirectToJobs();
    }
    const jobs = (await res.json()) as JobRow[];
    // Never publish a thin/empty page.
    if (!jobs?.length) {
      return redirectToJobs();
    }
    return renderPage({ h1, intro, canonical, jobs, related });
  } catch {
    return redirectToJobs();
  }
}
