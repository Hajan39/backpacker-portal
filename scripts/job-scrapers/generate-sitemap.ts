/**
 * Generate sitemap files from the live database.
 *
 * Produces a sitemap index (public/sitemap.xml) referencing per-type child
 * sitemaps so search engines can discover every public job, listing and
 * travel-log / travel-plan detail page — not just the static landing pages.
 *
 * Run via the generate-sitemap GitHub Action (daily, after scraping) or:
 *   SITE_URL=https://www.backpackerportal.com \
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx generate-sitemap.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { guideUrls } from "../../api/_guides.ts";
import { fetchWithTimeout } from "../shared/http.ts";

const SITE_URL = (
  process.env.SITE_URL ?? "https://www.backpackerportal.com"
).replace(/\/$/, "");

const PUBLIC_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "public"
);

type ChangeFreq =
  | "always"
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "never";

type SitemapEntry = {
  loc: string;
  lastmod?: string | null;
  changefreq?: ChangeFreq;
  priority?: number;
};

// Static, hand-maintained landing pages.
const STATIC_ENTRIES: SitemapEntry[] = [
  { loc: "/", changefreq: "daily", priority: 1.0 },
  { loc: "/marketplace/jobs", changefreq: "hourly", priority: 0.9 },
  { loc: "/marketplace/listings", changefreq: "hourly", priority: 0.9 },
  { loc: "/community", changefreq: "daily", priority: 0.8 },
  { loc: "/travel", changefreq: "daily", priority: 0.8 },
  { loc: "/travel-logs", changefreq: "daily", priority: 0.7 },
  { loc: "/feedback", changefreq: "weekly", priority: 0.5 },
  { loc: "/info/about", changefreq: "monthly", priority: 0.7 },
  { loc: "/info/contact", changefreq: "monthly", priority: 0.6 },
  { loc: "/info/help", changefreq: "monthly", priority: 0.6 },
  { loc: "/faq", changefreq: "monthly", priority: 0.6 },
  { loc: "/legal/privacy-policy", changefreq: "yearly", priority: 0.3 },
  { loc: "/legal/terms-of-service", changefreq: "yearly", priority: 0.3 },
  { loc: "/legal/cookies", changefreq: "yearly", priority: 0.3 },
  ...guideUrls.map((g) => ({
    loc: g.path,
    lastmod: g.lastmod,
    changefreq: "monthly" as ChangeFreq,
    priority: 0.7,
  })),
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function toLastmod(value?: string | null): string | null {
  if (!value) {
    return null;
  }
  // Accept ISO timestamps or dates; keep the date part only.
  const date = value.split("T")[0];
  return DATE_REGEX.test(date) ? date : null;
}

/** Build a <urlset> document from entries. Pure — used in tests. */
export function buildUrlset(entries: SitemapEntry[]): string {
  const body = entries
    .map((e) => {
      const lastmod = toLastmod(e.lastmod);
      const parts = [`\t\t<loc>${escapeXml(SITE_URL + e.loc)}</loc>`];
      if (lastmod) {
        parts.push(`\t\t<lastmod>${lastmod}</lastmod>`);
      }
      if (e.changefreq) {
        parts.push(`\t\t<changefreq>${e.changefreq}</changefreq>`);
      }
      if (e.priority !== undefined) {
        parts.push(`\t\t<priority>${e.priority.toFixed(1)}</priority>`);
      }
      return `\t<url>\n${parts.join("\n")}\n\t</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

/** Build a <sitemapindex> document referencing child sitemap files. */
export function buildIndex(files: string[], lastmod: string): string {
  const body = files
    .map(
      (f) =>
        `\t<sitemap>\n\t\t<loc>${escapeXml(`${SITE_URL}/${f}`)}</loc>\n\t\t<lastmod>${lastmod}</lastmod>\n\t</sitemap>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

type Row = { id: string; updated_at?: string | null };

// The PostgREST filter-builder type, derived from the client so we avoid `any`.
type FilterBuilder = ReturnType<
  ReturnType<ReturnType<typeof createClient>["from"]>["select"]
>;

async function fetchAll(
  supabase: ReturnType<typeof createClient>,
  table: string,
  applyFilters: (q: FilterBuilder) => FilterBuilder
): Promise<Row[]> {
  const pageSize = 1000;
  const rows: Row[] = [];
  for (let from = 0; ; from += pageSize) {
    const query = applyFilters(
      supabase.from(table).select("id, updated_at")
    ).range(from, from + pageSize - 1);
    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to read ${table}: ${error.message}`);
    }
    const batch = (data ?? []) as Row[];
    rows.push(...batch);
    if (batch.length < pageSize) {
      break;
    }
  }
  return rows;
}

function entriesFor(
  rows: Row[],
  pathPrefix: string,
  changefreq: ChangeFreq,
  priority: number
): SitemapEntry[] {
  return rows.map((r) => ({
    loc: `${pathPrefix}/${r.id}`,
    lastmod: r.updated_at ?? null,
    changefreq,
    priority,
  }));
}

// Programmatic-SEO landing pages (served by api/jobs-landing). Empty ones
// 302-redirect at the edge, so they are simply not indexed.
const LANDING_JOB_CATEGORIES = [
  "hospitality",
  "agriculture",
  "tourism",
  "retail",
  "construction",
  "healthcare",
  "education",
  "remote",
  "other",
];
const LANDING_COUNTRIES = [
  "new-zealand",
  "australia",
  "canada",
  "united-kingdom",
  "united-states",
  "south-africa",
];
const LANDING_PERKS = [
  "accommodation",
  "no-experience",
  "seasonal",
  "working-holiday",
  "ski",
  "summer",
];
// Category×country combos, bounded to the flagship working-holiday
// destinations so we don't emit hundreds of thin pages. Combos with no
// matching jobs 302-redirect at the edge, so they are never indexed.
const LANDING_COMBO_COUNTRIES = [
  "new-zealand",
  "australia",
  "canada",
  "united-kingdom",
  "united-states",
];
const LANDING_ENTRIES: SitemapEntry[] = [
  ...LANDING_JOB_CATEGORIES.map((c) => ({
    loc: `/jobs/category/${c}`,
    changefreq: "daily" as ChangeFreq,
    priority: 0.6,
  })),
  ...LANDING_COUNTRIES.map((c) => ({
    loc: `/jobs/in/${c}`,
    changefreq: "daily" as ChangeFreq,
    priority: 0.6,
  })),
  ...LANDING_PERKS.flatMap((perk) =>
    ["", ...LANDING_COMBO_COUNTRIES.map((c) => `/in/${c}`)].map((suffix) => ({
      loc: `/jobs/with/${perk}${suffix}`,
      changefreq: "daily" as ChangeFreq,
      priority: 0.6,
    }))
  ),
  ...LANDING_COMBO_COUNTRIES.flatMap((country) =>
    LANDING_JOB_CATEGORIES.map((cat) => ({
      loc: `/jobs/category/${cat}/in/${country}`,
      changefreq: "daily" as ChangeFreq,
      priority: 0.5,
    }))
  ),
];

async function main() {
  const today = new Date().toISOString().split("T")[0];

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

  const files: Array<{ name: string; entries: SitemapEntry[] }> = [
    { name: "sitemap-static.xml", entries: STATIC_ENTRIES },
    { name: "sitemap-landing.xml", entries: LANDING_ENTRIES },
  ];

  if (url && key) {
    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { fetch: fetchWithTimeout },
    });

    const [jobs, listings, logs, plans] = await Promise.all([
      fetchAll(supabase, "jobs", (q) =>
        q.eq("listed", true).or(`valid_until.is.null,valid_until.gte.${today}`)
      ),
      fetchAll(supabase, "listings", (q) => q.eq("status", "for_sale")),
      fetchAll(supabase, "travel_logs", (q) => q.eq("visibility", "PUBLIC")),
      fetchAll(supabase, "travel_plans", (q) => q.eq("visibility", "PUBLIC")),
    ]);

    files.push({
      name: "sitemap-jobs.xml",
      entries: entriesFor(jobs, "/marketplace/jobs", "daily", 0.7),
    });
    files.push({
      name: "sitemap-listings.xml",
      entries: entriesFor(listings, "/marketplace/listings", "weekly", 0.6),
    });
    files.push({
      name: "sitemap-travel.xml",
      entries: [
        ...entriesFor(logs, "/travel-logs", "weekly", 0.5),
        ...entriesFor(plans, "/travel", "weekly", 0.5),
      ],
    });

    console.log(
      `Fetched: ${jobs.length} jobs, ${listings.length} listings, ${logs.length} logs, ${plans.length} plans`
    );
  } else {
    console.warn(
      "⚠️  SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — writing static sitemap only"
    );
  }

  mkdirSync(PUBLIC_DIR, { recursive: true });

  // Only emit child sitemaps that have entries; always include static.
  const written: string[] = [];
  for (const file of files) {
    if (file.entries.length === 0) {
      continue;
    }
    writeFileSync(join(PUBLIC_DIR, file.name), buildUrlset(file.entries));
    written.push(file.name);
  }

  writeFileSync(join(PUBLIC_DIR, "sitemap.xml"), buildIndex(written, today));

  console.log(
    `✅ Wrote sitemap.xml (index) + ${written.join(", ")} to ${PUBLIC_DIR}`
  );
}

// Only run when invoked directly (not when imported by a test).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error("Sitemap generation failed:", err);
    process.exit(1);
  });
}
