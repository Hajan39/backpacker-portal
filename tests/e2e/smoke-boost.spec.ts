import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, JOBS, mockSite } from "./smoke-helpers";

const listing = (id: string, title: string, promoted: boolean) => ({
  id: `00000000-0000-4000-8000-0000000000${id}`,
  owner_id: "00000000-0000-4000-8000-0000000000aa",
  title,
  description: "Used for one summer.",
  category: "camping_gear",
  condition: "good",
  photos: [],
  status: "for_sale",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  listing_vehicle_details: null,
  listing_sales: [{ price: 80, currency: "NZD", status: "active" }],
  listing_locations: [],
  listing_promotions: promoted
    ? [{ starts_at: "2020-01-01T00:00:00Z", ends_at: "2999-01-01T00:00:00Z" }]
    : [],
});
const PLAIN = listing("b1", "Plain tent", false);
const PAID = listing("b2", "Paid stove", true);

async function open(page: Page, promoted: object[]): Promise<string[]> {
  const asked: string[] = [];
  await mockSite(page);
  await page.route("**/rest/v1/listings?*", (route) => {
    const { search } = new URL(route.request().url());
    const paid = decodeURIComponent(search).includes("listing_promotions!inner");
    if (paid) {
      asked.push(decodeURIComponent(search));
    }
    return route.fulfill({ json: paid ? promoted : [PLAIN, PAID] });
  });
  await page.goto("/marketplace/listings");
  await expect(page.getByText("Plain tent")).toBeVisible();
  return asked;
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`paid adverts have their own labelled place, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await open(page, [PAID]);
    const box = page.getByRole("region", { name: "Promoted adverts" });
    await expect(box).toContainText("Sellers pay for this place or got it for inviting friends.");
    await expect(box.getByTestId("vehicle-card")).toHaveCount(1);
    // The results keep their order, and the paid advert its label.
    const cards = page.getByTestId("vehicle-card");
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(1)).toContainText("Plain tent");
    await expect(cards.nth(2)).toContainText("TOP · Promoted");
    await expect(cards.nth(1)).not.toContainText("Promoted");
    expect(await problems(page)).toEqual([]);
  });
}

test("without paid adverts there is no box, and filters reach it", async ({
  page,
}) => {
  const asked = await open(page, []);
  await expect(page.getByText("Promoted adverts")).toHaveCount(0);
  await page.getByPlaceholder("Search listings...").first().fill("kayak");
  await expect
    .poll(() => asked.some((search) => search.includes("title.ilike.%kayak%")))
    .toBe(true);
});

test("the box does not hide the page while its texts load", async ({
  page,
}) => {
  let release = () => undefined as void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let asked = false;
  await page.route("**/locales/*/boost.json*", async (route) => {
    asked = true;
    await held;
    await route.continue();
  });
  await open(page, [PAID]);
  const search = page.getByPlaceholder("Search listings...").first();
  await expect.poll(() => asked).toBe(true);
  await expect(search).toBeVisible();
  await search.fill("tent");
  release();
  await expect(page.getByRole("region", { name: "Promoted adverts" })).toBeVisible();
  await expect(search).toHaveValue("tent");
});

test("paid jobs have their own labelled place and follow the filters", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const asked: string[] = [];
  await mockSite(page);
  await page.route("**/rest/v1/jobs?*job_promotions*", (route) => {
    asked.push(decodeURIComponent(route.request().url()));
    return route.fulfill({ headers: CORS, json: [JOBS[1]] });
  });
  await page.goto("/marketplace/jobs?country=NZ");
  const box = page.getByRole("region", { name: "Promoted jobs" });
  await expect(box).toContainText("The employer pays for this place.");
  await expect(box.getByTestId("job-card")).toHaveCount(1);
  // The same job keeps its place in the results.
  await expect(page.getByTestId("job-card")).toHaveCount(2);
  expect(asked[0]).toContain("country=eq.NZ");
  expect(asked[0]).toContain("listed=eq.true");
  expect(await problems(page)).toEqual([]);
});

test("without paid jobs there is no box", async ({ page }) => {
  await mockSite(page);
  await page.goto("/marketplace/jobs");
  await expect(page.getByTestId("job-card").first()).toBeVisible();
  await expect(page.getByText("Promoted jobs")).toHaveCount(0);
});
