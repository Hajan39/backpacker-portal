import type { Page, Route } from "@playwright/test";

/** Shared by the smoke tests: a production build with Supabase mocked. */

export const APPLY_URL = "https://employer.example.com/apply/123";

const job = (n: number, title: string) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  author_id: "00000000-0000-4000-8000-0000000000aa",
  title,
  company: "Mock Orchard Ltd",
  location: "Sydney, Australia",
  description: "Pick fruit and meet other travellers.",
  category: "agriculture",
  employment_type: "FULL_TIME",
  duration: "1-3 months",
  salary_amount: null,
  salary_currency: null,
  salary_frequency: null,
  accommodation: false,
  apply_url: APPLY_URL,
  created_at: "2026-01-15T10:00:00Z",
  updated_at: "2026-01-15T10:00:00Z",
  valid_until: null,
  latitude: null,
  longitude: null,
  country: "AU",
  perks: [] as string[],
  listed: true,
  source: "adzuna",
});

export const JOBS = [
  { ...job(1, "Mock fruit picker"), perks: ["accommodation", "seasonal"] },
  { ...job(2, "Mock hostel receptionist"), country: "NZ" },
];

const FACETS = [
  { facet: "country", value: "AU", jobs: 1 },
  { facet: "country", value: "NZ", jobs: 1 },
  { facet: "category", value: "agriculture", jobs: 2 },
  { facet: "perk", value: "accommodation", jobs: 1 },
  { facet: "perk", value: "seasonal", jobs: 1 },
];

/** The part of PostgREST filtering these tests rely on. */
function matching(url: URL) {
  const id = url.searchParams.get("id");
  const country = url.searchParams.get("country");
  const perks = url.searchParams.get("perks");
  const wanted = perks ? perks.slice("cs.{".length, -1).split(",") : [];

  return JOBS.filter(
    (row) =>
      (!id?.startsWith("eq.") || row.id === id.slice(3)) &&
      (!id?.startsWith("in.") || id.includes(row.id)) &&
      (!country || row.country === country.slice(3)) &&
      wanted.every((perk) => row.perks.includes(perk))
  );
}

export const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, HEAD, POST, OPTIONS",
  "access-control-expose-headers": "content-range",
};

async function mockSupabase(route: Route): Promise<void> {
  const request = route.request();
  const url = new URL(request.url());

  if (request.method() === "OPTIONS") {
    await route.fulfill({ status: 204, headers: CORS });
    return;
  }

  let rows: unknown[] = [];
  if (url.pathname === "/rest/v1/jobs") {
    // Nobody pays for a place unless a test says so.
    rows = url.search.includes("job_promotions") ? [] : matching(url);
  } else if (url.pathname === "/rest/v1/rpc/job_facets") {
    rows = FACETS;
  }

  const headers = {
    ...CORS,
    "content-range": rows.length
      ? `0-${rows.length - 1}/${rows.length}`
      : "*/0",
  };
  // supabase-js `.single()` asks for one object instead of an array.
  const single = request.headers().accept?.includes("pgrst.object");
  await route.fulfill({
    status: 200,
    headers,
    contentType: "application/json",
    body:
      request.method() === "HEAD"
        ? ""
        : JSON.stringify(single ? (rows[0] ?? null) : rows),
  });
}

/** Nothing leaves the machine; the route registered last wins. */
export async function mockSite(page: Page): Promise<void> {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort()
  );
  await page.route("**/*.supabase.co/**", mockSupabase);
}

export const PUBLIC_PAGES = [
  "/",
  "/marketplace/jobs",
  "/marketplace/listings",
  "/marketplace/rentals",
  "/rides",
  "/stays",
  "/employers",
  "/tools/budget",
  "/tools/checklist",
  "/ai",
  "/safety",
  "/questions",
  "/tools/car-sale",
  "/community",
  "/travel",
  "/travel-logs",
  "/saved",
  "/feedback",
  "/info/about",
  "/info/contact",
  "/faq",
  "/legal/terms-of-service",
  "/legal/privacy-policy",
  "/legal/cookies",
];
