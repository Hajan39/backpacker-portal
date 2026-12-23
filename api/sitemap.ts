/**
 * Sitemaps built from the live database, so they never list expired jobs and
 * need no nightly commit. vercel.json maps /sitemap.xml and /sitemap-*.xml here.
 */
import { guideUrls } from "./_guides.js";
import {
  CATEGORIES,
  COUNTRIES,
  escapeHtml,
  PERKS,
  restRequest,
  SITE,
} from "./_jobs.js";
import { employersEnabled } from "./_seo.js";

export const config = { runtime: "edge" };

type Entry = { path: string; lastmod?: string | null };
type Row = {
  id: string;
  updated_at: string | null;
  country?: string | null;
  category?: string | null;
  perks?: string[] | null;
};

const STATIC_PATHS = [
  "/",
  "/marketplace/jobs",
  "/marketplace/listings",
  "/community",
  "/travel",
  "/travel-logs",
  "/tools/car-sale",
  "/feedback",
  "/tools/budget",
  "/tools/checklist",
  "/info/about",
  "/info/contact",
  "/info/help",
  "/faq",
  "/legal/privacy-policy",
  "/legal/terms-of-service",
  "/legal/cookies",
];

const PAGE = 1000;
const MAX_PAGES = 45; // a sitemap may hold 50,000 addresses
// A page with one or two adverts is too thin to offer to a search engine.
const MIN_JOBS = 3;

async function read(table: string, filters: string, limit = PAGE) {
  const rows: Row[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const res = await restRequest(
      `${table}?${filters}&order=id&limit=${limit}&offset=${page * PAGE}`
    );
    if (!res.ok) {
      throw new Error(`${table}: ${res.status}`);
    }
    const batch = (await res.json()) as Row[];
    rows.push(...batch);
    if (batch.length < PAGE) {
      break;
    }
  }
  return rows;
}

const today = () => new Date().toISOString().slice(0, 10);

const jobs = (columns: string) =>
  read(
    "jobs",
    `select=${columns}&listed=is.true&or=(valid_until.is.null,valid_until.gte.${today()})`
  );
const listings = (limit?: number) =>
  read("listings", "select=id,updated_at&status=eq.for_sale", limit);
const travel = async (limit?: number): Promise<Entry[]> => {
  const columns = "select=id,updated_at&visibility=eq.PUBLIC";
  const [logs, plans] = await Promise.all([
    read("travel_logs", columns, limit),
    read("travel_plans", columns, limit),
  ]);
  return [...details("/travel-logs", logs), ...details("/travel", plans)];
};

/** Employers with an approved review; the view holds no others. */
async function employers(limit?: number): Promise<Entry[]> {
  if (!employersEnabled()) {
    return [];
  }
  const rows = (await read(
    "public_employers",
    "select=slug,updated_at",
    limit
  )) as unknown as { slug: string; updated_at: string | null }[];
  const pages = rows.map((r) => ({
    path: `/employers/${r.slug}`,
    lastmod: r.updated_at,
  }));
  return pages.length > 0 ? [{ path: "/employers" }, ...pages] : [];
}

function details(prefix: string, rows: Row[]): Entry[] {
  return rows.map((r) => ({
    path: `${prefix}/${r.id}`,
    lastmod: r.updated_at,
  }));
}

/** Country, category and perk pages that have enough jobs to be useful. */
export function landingPaths(rows: Omit<Row, "id" | "updated_at">[]): string[] {
  const countrySlug = new Map(
    Object.entries(COUNTRIES).map(([slug, c]) => [c.code, slug])
  );
  const perkSlug = new Map(
    Object.entries(PERKS).map(([slug, p]) => [p.value, slug])
  );
  const counts = new Map<string, number>();
  for (const row of rows) {
    const country = countrySlug.get(row.country ?? "");
    const topics = (row.perks ?? [])
      .filter((p) => perkSlug.has(p))
      .map((p) => `/jobs/with/${perkSlug.get(p)}`);
    if (row.category && Object.hasOwn(CATEGORIES, row.category)) {
      topics.push(`/jobs/category/${row.category}`);
    }
    const paths = country
      ? [
          `/jobs/in/${country}`,
          ...topics,
          ...topics.map((t) => `${t}/in/${country}`),
        ]
      : topics;
    for (const path of paths) {
      counts.set(path, (counts.get(path) ?? 0) + 1);
    }
  }
  return [...counts]
    .filter(([, count]) => count >= MIN_JOBS)
    .map(([path]) => path)
    .sort();
}

const PARTS: Record<string, () => Promise<Entry[]>> = {
  static: async () => [
    ...STATIC_PATHS.map((path) => ({ path })),
    ...guideUrls.map((g) => ({ path: g.path, lastmod: g.lastmod })),
  ],
  landing: async () =>
    landingPaths(await jobs("country,category,perks")).map((path) => ({
      path,
    })),
  jobs: async () => details("/marketplace/jobs", await jobs("id,updated_at")),
  listings: async () => details("/marketplace/listings", await listings()),
  travel: () => travel(),
  employers: () => employers(),
};

const urlset = (entries: Entry[]) =>
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(({ path, lastmod }) => {
      const date = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : "";
      return `<url><loc>${escapeHtml(SITE + path)}</loc>${date}</url>`;
    })
    .join("\n")}\n</urlset>`;

/** Search engines report an empty sitemap as an error, so leave those out. */
async function index(): Promise<string> {
  const [forSale, trips, reviewed] = await Promise.all([
    listings(1),
    travel(1),
    // An addition must not take the whole index down with it.
    employers(1).catch(() => []),
  ]);
  const parts = ["static", "landing", "jobs"];
  if (forSale.length > 0) {
    parts.push("listings");
  }
  if (trips.length > 0) {
    parts.push("travel");
  }
  if (reviewed.length > 0) {
    parts.push("employers");
  }
  return `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${parts
    .map((p) => `<sitemap><loc>${SITE}/sitemap-${p}.xml</loc></sitemap>`)
    .join("\n")}\n</sitemapindex>`;
}

export default async function handler(req: Request): Promise<Response> {
  const part = new URL(req.url).searchParams.get("part");
  if (part && !Object.hasOwn(PARTS, part)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const xml = part ? urlset(await PARTS[part]()) : await index();
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}\n`, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("sitemap failed", error);
    // 503 tells a crawler to come back; an empty sitemap would drop our pages.
    return new Response("Temporarily unavailable", {
      status: 503,
      headers: { "Retry-After": "600" },
    });
  }
}
