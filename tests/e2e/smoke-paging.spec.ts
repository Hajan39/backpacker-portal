import { expect, type Page, test } from "@playwright/test";
import { mockSite } from "./smoke-helpers";

const TOTAL = 200;
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const job = (n: number) => ({
  id: id(n),
  title: `Picker ${n}`,
  company: "Orchard",
  location: "Hastings",
  country: "NZ",
  category: "farm",
  duration: "",
  description: "Text",
  perks: [],
  tags: [],
  source: null,
  created_at: "2026-12-01T09:00:00Z",
});

/** A list that is longer than what loads by itself. */
async function manyJobs(page: Page, fails: () => boolean = () => false) {
  await mockSite(page);
  await page.addInitScript(() =>
    localStorage.setItem("cookie-consent", "essential")
  );
  await page.route(
    (url) => url.pathname === "/rest/v1/jobs",
    (route) => {
      const { searchParams } = new URL(route.request().url());
      if (route.request().headers().accept?.includes("pgrst.object")) {
        return route.fulfill({ json: job(5) });
      }
      const offset = Number(searchParams.get("offset") ?? 0);
      if (offset > 0 && fails()) {
        return route.fulfill({ status: 500, json: { message: "no" } });
      }
      const size = Math.min(Number(searchParams.get("limit") ?? 0), TOTAL - offset);
      return route.fulfill({
        json: Array.from({ length: size }, (_, n) => job(offset + n)),
      });
    }
  );
}
const cards = (page: Page) => page.getByRole("link", { name: /^Picker \d+$/ });

test("a long list stops loading by itself, and Back returns to the place", async ({
  page,
}) => {
  await manyJobs(page);
  await page.goto("/marketplace/jobs");
  const more = page.getByRole("button", { name: "Load More" });
  await expect(async () => {
    await page.mouse.wheel(0, 4000);
    await expect(more).toBeVisible({ timeout: 300 });
  }).toPass();
  // So the end of the page can be reached.
  const before = await cards(page).count();
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await cards(page).count()).toBe(before);
  await more.click();
  await expect.poll(() => cards(page).count()).toBeGreaterThan(before);

  const chosen = cards(page).nth(before - 3);
  await chosen.scrollIntoViewIfNeeded();
  const name = await chosen.innerText();
  await chosen.click();
  await expect(page).toHaveURL(/\/marketplace\/jobs\/0/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page.getByRole("link", { name, exact: true })).toBeInViewport();
});

test("a page that does not load can be tried again, and nothing disappears", async ({
  page,
}) => {
  let broken = true;
  await manyJobs(page, () => broken);
  await page.goto("/marketplace/jobs");
  const before = await cards(page).count();
  await expect(cards(page).first()).toBeVisible();
  await expect(async () => {
    await page.mouse.wheel(0, 4000);
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 20_000 });
  await expect(cards(page).first()).toBeAttached();
  broken = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect.poll(() => cards(page).count()).toBeGreaterThan(before);
});
