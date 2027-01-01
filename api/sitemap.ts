/**
 * Sitemaps built from the live database, so they never list expired jobs and
 * need no nightly commit. vercel.json maps /sitemap.xml and /sitemap-*.xml here.
 */
import { NOTE_WORTH_FINDING } from "../src/types/outdoors.js";
import { guideUrls } from "./_guides.js";
import {
  CATEGORIES,
  COUNTRIES,
  escapeHtml,
  isWorthASearchResult,
  MIN_LANDING_JOBS,
  PERKS,
  restRequest,
  SITE,
} from "./_jobs.js";
import { employersEnabled, featureOn } from "./_seo.js";

export const config = { runtime: "edge" };

type Entry = { path: string; lastmod?: string | null };
type Row = {
  id: string;
  updated_at: string | null;
  country?: string | null;
  category?: string | null;
  perks?: string[] | null;
  title?: string;
  source?: string | null;
  note?: string;
};

/** When the page itself last changed. Update the date with its content. */
const STATIC_PAGES: Record<string, string> = {
  "/": "2026-12-25",
  "/ai": "2026-12-25",
  "/marketplace/jobs": "2026-12-23",
  "/marketplace/listings": "2026-12-23",
  "/marketplace/rentals": "2026-12-24",
  "/community": "2026-12-23",
  "/travel": "2026-12-23",
  "/travel-logs": "2026-12-23",
  "/tools/car-sale": "2026-12-23",
  "/feedback": "2026-12-22",
  "/tools/budget": "2026-12-23",
  "/tools/checklist": "2026-12-23",
  "/safety": "2026-12-25",
  "/stays": "2026-12-31",
  "/stays/outdoors": "2026-12-31",
  "/questions": "2026-12-25",
  "/info/about": "2026-12-25",
  "/info/contact": "2026-12-23",
  "/faq": "2026-12-28",
  "/legal/privacy-policy": "2027-01-01",
  "/legal/terms-of-service": "2026-12-30",
  "/legal/cookies": "2026-12-31",
};
// These show the newest jobs, so they change with them.
const JOB_PAGES = ["/", "/marketplace/jobs"];

const PAGE = 1000;
const MAX_PAGES = 45; // a sitemap may hold 50,000 addresses

/** With a limit: only the most recently changed rows. */
async function read(table: string, filters: string, limit = PAGE) {
  const order = limit < PAGE ? "updated_at.desc.nullslast" : "id";
  const rows: Row[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const res = await restRequest(
      `${table}?${filters}&order=${order}&limit=${limit}&offset=${page * PAGE}`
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

const jobs = (columns: string, limit?: number) =>
  read(
    "jobs",
    `select=${columns}&listed=is.true&or=(valid_until.is.null,valid_until.gte.${today()})`,
    limit
  );
const listings = (limit?: number) =>
  read("listings", "select=id,updated_at&status=eq.for_sale", limit);

const newest = (entries: { lastmod?: string | null }[]) =>
  entries
    .map((e) => e.lastmod ?? "")
    .sort()
    .at(-1) || null;

/** An addition must not take a sitemap down with it. */
const newestJob = async (): Promise<string | null> => {
  const rows = await jobs("id,updated_at", 1).catch(() => []);
  return rows[0]?.updated_at ?? null;
};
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
  return pages.length > 0
    ? [{ path: "/employers", lastmod: newest(pages) }, ...pages]
    : [];
}

/** One without an answer is not offered to search engines. */
const questions = async (limit?: number): Promise<Entry[]> =>
  featureOn("questions")
    ? details(
        "/questions",
        await read(
          "public_questions",
          "select=id,updated_at&answer_count=gt.0",
          limit
        )
      )
    : [];

/** Places outdoors with a note worth reading. The rest is only on the map. */
const spots = async (): Promise<Entry[]> =>
  featureOn("stays")
    ? details(
        "/stays/outdoors",
        (await read("outdoor_spots", "select=id,updated_at,note")).filter(
          ({ note }) => (note ?? "").length >= NOTE_WORTH_FINDING
        )
      )
    : [];

/** Members who let search engines keep their profile; the view holds no others. */
const members = async (limit?: number): Promise<Entry[]> =>
  details(
    "/users",
    await read("public_portfolios", "select=id,updated_at", limit)
  );

function details(prefix: string, rows: Row[]): Entry[] {
  return rows.map((r) => ({
    path: `${prefix}/${r.id}`,
    lastmod: r.updated_at,
  }));
}

/** Country, category and perk pages that have enough jobs to be useful. */
export function landingPages(rows: Omit<Row, "id">[]): Entry[] {
  const countrySlug = new Map(
    Object.entries(COUNTRIES).map(([slug, c]) => [c.code, slug])
  );
  const perkSlug = new Map(
    Object.entries(PERKS).map(([slug, p]) => [p.value, slug])
  );
  const found = new Map<string, { count: number; lastmod: string | null }>();
  for (const row of rows) {
    const country = countrySlug.get(row.country ?? "");
    const topics = (row.perks ?? [])
      .filter((p) => perkSlug.has(p))
      .map((p) => `/jobs/with/${perkSlug.get(p)}`);
    if (
      row.category &&
      Object.getOwnPropertyDescriptor(CATEGORIES, row.category) !== undefined
    ) {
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
      const page = found.get(path) ?? { count: 0, lastmod: null };
      found.set(path, {
        count: page.count + 1,
        lastmod: newest([page, { lastmod: row.updated_at }]),
      });
    }
  }
  return [...found]
    .filter(([, { count }]) => count >= MIN_LANDING_JOBS)
    .map(([path, { lastmod }]) => ({ path, lastmod }))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
}

const PARTS: Record<string, () => Promise<Entry[]>> = {
  static: async () => {
    const job = await newestJob();
    return [
      ...Object.entries(STATIC_PAGES).map(([path, lastmod]) => ({
        path,
        lastmod: JOB_PAGES.includes(path)
          ? newest([{ lastmod }, { lastmod: job }])
          : lastmod,
      })),
      ...guideUrls.map((g) => ({ path: g.path, lastmod: g.lastmod })),
    ];
  },
  landing: async () =>
    landingPages(await jobs("updated_at,country,category,perks")),
  jobs: async () => {
    const rows = await jobs("id,updated_at,title,source,perks");
    return details(
      "/marketplace/jobs",
      rows.filter((row) =>
        isWorthASearchResult({ ...row, title: row.title ?? "" })
      )
    );
  },
  listings: async () => details("/marketplace/listings", await listings()),
  travel: () => travel(),
  employers: () => employers(),
  questions: () => questions(),
  members: () => members(),
  spots: () => spots(),
};

const lastmodTag = (date?: string | null) =>
  date ? `<lastmod>${date.slice(0, 10)}</lastmod>` : "";

const urlset = (entries: Entry[]) =>
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(
      ({ path, lastmod }) =>
        `<url><loc>${escapeHtml(SITE + path)}</loc>${lastmodTag(lastmod)}</url>`
    )
    .join("\n")}\n</urlset>`;

/** Search engines report an empty sitemap as an error, so leave those out. */
async function index(): Promise<string> {
  const [job, forSale, trips, reviewed, answered, profiles, outside] =
    await Promise.all([
      newestJob(),
      listings(1),
      travel(1),
      // An addition must not take the whole index down with it.
      employers(1).catch(() => []),
      questions(1).catch(() => []),
      members(1).catch(() => []),
      spots().catch(() => []),
    ]);
  const parts: [name: string, lastmod: string | null][] = [
    [
      "static",
      newest([
        ...Object.values(STATIC_PAGES).map((lastmod) => ({ lastmod })),
        ...guideUrls,
        { lastmod: job },
      ]),
    ],
    ["landing", job],
    ["jobs", job],
  ];
  if (forSale.length > 0) {
    parts.push(["listings", forSale[0].updated_at]);
  }
  if (trips.length > 0) {
    parts.push(["travel", newest(trips)]);
  }
  if (reviewed.length > 0) {
    parts.push(["employers", newest(reviewed)]);
  }
  if (answered.length > 0) {
    parts.push(["questions", newest(answered)]);
  }
  if (profiles.length > 0) {
    parts.push(["members", newest(profiles)]);
  }
  if (outside.length > 0) {
    parts.push(["spots", newest(outside)]);
  }
  return `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${parts
    .map(
      ([name, lastmod]) =>
        `<sitemap><loc>${SITE}/sitemap-${name}.xml</loc>${lastmodTag(lastmod)}</sitemap>`
    )
    .join("\n")}\n</sitemapindex>`;
}

export default async function handler(req: Request): Promise<Response> {
  const part = new URL(req.url).searchParams.get("part");
  if (part && Object.getOwnPropertyDescriptor(PARTS, part) === undefined) {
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
