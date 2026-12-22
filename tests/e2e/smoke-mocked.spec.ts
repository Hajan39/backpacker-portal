import { expect, type Page, type Route, test } from "@playwright/test";

// Runs via playwright.smoke.config.ts: production build, Supabase mocked.

const APPLY_URL = "https://employer.example.com/apply/123";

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

const JOBS = [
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

const CORS = {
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
    rows = matching(url);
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

let pageErrors: string[] = [];

test.beforeEach(async ({ page, baseURL }) => {
  pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  // Nothing may leave the machine: block third parties, then mock Supabase
  // (the route registered last wins).
  await page.route(
    (url) => url.origin !== new URL(baseURL ?? "").origin,
    (route) => route.abort()
  );
  await page.route("**/*.supabase.co/**", mockSupabase);
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

const searchInput = (page: Page) =>
  page.getByRole("searchbox", { name: "Search jobs", exact: true });

test("home renders the headline and search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "while you travel"
  );
  await expect(searchInput(page)).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.backpackerportal.com/"
  );
});

test("search opens the jobs list with the query", async ({ page }) => {
  await page.goto("/");
  await searchInput(page).fill("fruit");
  await searchInput(page).press("Enter");
  await expect(page).toHaveURL(/\/marketplace\/jobs\?q=fruit/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.backpackerportal.com/marketplace/jobs"
  );
});

test("jobs list shows the returned jobs", async ({ page }) => {
  await page.goto("/marketplace/jobs");
  for (const row of JOBS) {
    await expect(page.getByText(row.title)).toBeVisible();
  }
});

test("job detail shows the title and an external apply link", async ({
  page,
}) => {
  await page.goto(`/marketplace/jobs/${JOBS[0].id}`);
  await expect(
    page.getByRole("heading", { level: 1, name: JOBS[0].title })
  ).toBeVisible();
  const apply = page.getByRole("link", { name: /apply/i }).first();
  await expect(apply).toHaveAttribute("href", APPLY_URL);
  await expect(apply).toHaveAttribute("rel", /noopener/);
});

test("country and perk filters narrow the list and live in the URL", async ({
  page,
}) => {
  await page.goto("/marketplace/jobs");
  await page.getByLabel("Country", { exact: true }).selectOption("AU");
  await page.getByRole("button", { name: /Accommodation included/ }).click();

  await expect(page).toHaveURL(/country=AU&perks=accommodation/);
  await expect(page.getByText(JOBS[0].title)).toBeVisible();
  await expect(page.getByText(JOBS[1].title)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Accommodation included/ })
  ).toHaveAttribute("aria-pressed", "true");
});

test("a guest can save a job and find it under Saved", async ({ page }) => {
  await page.goto("/marketplace/jobs");
  const card = page.getByTestId("job-card").filter({ hasText: JOBS[0].title });
  await card.locator("button[aria-pressed]").click();
  await expect(card.locator("button[aria-pressed]")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/saved");
  await expect(page.getByTestId("job-card")).toHaveCount(1);
  await expect(page.getByText(JOBS[0].title)).toBeVisible();
});

test("the filter sheet returns focus to its button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/marketplace/jobs");
  const filters = page.getByRole("button", { name: /^Filters/ });
  await filters.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(filters).toBeFocused();
});

test("unknown route shows the not-found page", async ({ page }) => {
  await page.goto("/this-page-does-not-exist");
  await expect(
    page.getByText("Oops! You've wandered off the beaten path")
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/
  );
});
