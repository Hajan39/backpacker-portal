import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

/* What a first visitor sees where members have not put anything yet. */

async function openEmpty(
  page: Page,
  path: string,
  consent = "Essential Only"
) {
  await mockSite(page);
  await page.route(
    /\/rest\/v1\/(listings|listing_rental_offers|travel_plans)\?/,
    (route) =>
      route.fulfill({ json: [], headers: { "content-range": "*/0" } })
  );
  await page.goto(path);
  await page.getByRole("button", { name: consent }).click();
}

for (const [path, heading, first] of [
  ["/marketplace/listings", "Got something to sell?", "Sell something"],
  ["/marketplace/rentals", "Is your gear lying around", "Lend something"],
  ["/travel", "Plan your own trip", "Create a plan"],
]) {
  test(`${path} says what to do when it is empty`, async ({ page }) => {
    await openEmpty(page, path);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    // Nothing was filtered, so there is nothing to adjust.
    await expect(page.getByText("Try adjusting your filters")).toHaveCount(0);
    expect(await problems(page)).toEqual([]);
    await page.getByRole("button", { name: first }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
}

test("a search without results offers other filters instead", async ({
  page,
}) => {
  await openEmpty(page, "/marketplace/listings");
  await page.getByPlaceholder("Search listings...").fill("kayak");
  await expect(page.getByText("Try adjusting your filters")).toBeVisible();
  await expect(page.getByText("Got something to sell?")).toHaveCount(0);
});

const sent = (page: Page) =>
  page.evaluate(() =>
    ((window as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []).map(
      (entry) => JSON.stringify(Array.from(entry))
    )
  );

test("a search is counted without the words, and only with consent", async ({
  page,
}) => {
  await openEmpty(page, "/marketplace/listings", "Accept all");
  await page.getByPlaceholder("Search listings...").fill("secret words");
  await expect
    .poll(async () => (await sent(page)).join())
    .toContain('"search",{"area":"sale","results":0');
  expect((await sent(page)).join()).not.toContain("secret");
});

test("nothing is counted without consent", async ({ page }) => {
  await openEmpty(page, "/marketplace/listings");
  await page.getByPlaceholder("Search listings...").fill("kayak");
  await expect(page.getByText("Try adjusting your filters")).toBeVisible();
  // Longer than the pause after which a search counts.
  await page.waitForTimeout(2000);
  expect((await sent(page)).join()).not.toContain('"event"');
});
