import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

// Runs via playwright.smoke.config.ts: production build, Supabase mocked.

const ID = "00000000-0000-4000-8000-0000000000b1";
const OWNER = "00000000-0000-4000-8000-0000000000aa";
const TODAY = new Date("2027-03-10T12:00:00Z");
const OFFER = {
  listing_id: ID,
  active: true,
  price_per_day: 8.5,
  deposit: 100,
  currency: "EUR",
  min_days: 2,
  max_days: 14,
  available_from: null,
  available_to: null,
  conditions: "Please bring it back dry.",
  created_at: "2027-01-01T00:00:00Z",
  updated_at: "2027-01-01T00:00:00Z",
};
const LISTING = {
  id: ID,
  owner_id: OWNER,
  title: "Two-person tent",
  description: "Light, used for one summer.",
  category: "camping_gear",
  condition: "good",
  photos: [],
  status: "owned",
  created_at: "2027-01-01T00:00:00Z",
  updated_at: "2027-01-01T00:00:00Z",
  listing_vehicle_details: null,
  listing_sales: [],
  listing_locations: [],
};

async function mockRentals(page: Page): Promise<string[]> {
  const asked: string[] = [];
  await mockSite(page);
  await page.clock.setFixedTime(TODAY);
  const answers: [string, (url: URL) => unknown[]][] = [
    [
      "listings",
      (url) => {
        asked.push(url.search);
        return [{ ...LISTING, listing_rentals: OFFER }];
      },
    ],
    ["listing_rentals", () => [OFFER]],
    [
      "rpc/rental_busy_days",
      () => [{ first_day: "2027-03-15", last_day: "2027-03-17" }],
    ],
  ];
  for (const [path, rows] of answers) {
    await page.route(`**/rest/v1/${path}?*`, (route) => {
      const single = route
        .request()
        .headers()
        .accept?.includes("pgrst.object");
      const found = rows(new URL(route.request().url()));
      return route.fulfill({
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
          "access-control-expose-headers": "content-range",
          "content-range": `0-0/${found.length}`,
        },
        json: single ? found[0] : found,
      });
    });
  }
  await page.route("**/rest/v1/rpc/rental_busy_days", (route) =>
    route.fulfill({
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
      },
      json: [{ first_day: "2027-03-15", last_day: "2027-03-17" }],
    })
  );
  return asked;
}

test("things to borrow have their own catalogue", async ({ page }) => {
  const asked = await mockRentals(page);
  await page.goto("/marketplace/listings");
  await page.getByRole("link", { name: "Borrow", exact: true }).click();
  await expect(page).toHaveURL(/\/marketplace\/rentals$/);
  await expect(page.getByText("€8.50 per day")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Borrow", exact: true })
  ).toHaveAttribute("aria-current", "page");
  // The marketplace itself never asks for lending: it asked first.
  expect(asked[0]).not.toContain("listing_rentals");
  expect(asked.at(-1)).toContain("listing_rentals.active=eq.true");
  expect(await problems(page)).toEqual([]);
});

test("days are chosen in the calendar, by mouse or by keys", async ({
  page,
}) => {
  await mockRentals(page);
  await page.goto(`/marketplace/listings/${ID}`);
  const panel = page.getByTestId("rental-offer");
  await expect(panel).toContainText("€8.50 per day");
  await expect(panel).toContainText("€100, paid in person");
  await expect(panel).toContainText("Please bring it back dry.");
  const calendar = page.getByTestId("rental-calendar");
  const day = (n: number) => calendar.locator(`[data-day="2027-03-${n}"]`);
  await expect(day(15)).toHaveAttribute("aria-disabled", "true");
  await expect(day(15)).toHaveAttribute("aria-label", /taken/i);
  // Playwright would wait for the day to be free.
  await day(15).click({ force: true });
  await expect(panel.locator('input[name="first"]')).toHaveValue("");

  await day(11).click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(day(13)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel.locator('input[name="first"]')).toHaveValue("2027-03-11");
  await expect(panel.locator('input[name="last"]')).toHaveValue("2027-03-13");
  await expect(panel.getByTestId("rental-total")).toContainText("€25.50");

  await panel.locator('input[name="last"]').fill("2027-03-15");
  await expect(panel.getByRole("alert")).toBeVisible();
  await expect(panel.getByTestId("rental-total")).toHaveCount(0);
  expect(await problems(page)).toEqual([]);
  // Asking needs an account.
  await expect(panel.getByRole("button", { name: "Sign in" })).toBeVisible();
  if (process.env.SHOTS) {
    await panel.screenshot({ path: `${process.env.SHOTS}/panel.png` });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await panel.screenshot({ path: `${process.env.SHOTS}/panel-dark.png` });
    await page.goto("/marketplace/rentals");
    await page.getByText("€8.50 per day").waitFor();
    await page.screenshot({ path: `${process.env.SHOTS}/list.png` });
  }
});
