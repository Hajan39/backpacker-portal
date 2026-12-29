import { expect, type Page, test } from "@playwright/test";
import { APPLY_URL, JOBS, mockSite } from "./smoke-helpers";

// Runs via playwright.smoke.config.ts: production build, Supabase mocked.

let pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await mockSite(page);
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

const searchInput = (page: Page) =>
  page.getByRole("searchbox", { name: "Search jobs", exact: true });

test("home renders the headline and search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Working holiday jobs, used gear and shared rides"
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
  await page.getByRole("button", { name: /With accommodation/ }).click();

  await expect(page).toHaveURL(/country=AU&perks=accommodation/);
  await expect(page.getByText(JOBS[0].title)).toBeVisible();
  await expect(page.getByText(JOBS[1].title)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /With accommodation/ })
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

for (const address of [
  "/this-page-does-not-exist",
  "/marketplace/nothing/here",
  "/me/rentals",
  "/guides/nope",
]) {
  test(`${address} shows the not-found page`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByText("This page does not exist")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/
    );
  });
}

test("a visitor who wants to report something is told how", async ({
  page,
}) => {
  await page.goto(`/marketplace/jobs/${JOBS[0].id}`);
  await page.getByRole("button", { name: "Report a problem" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Sign in to send a report.")).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Write to us" })).toHaveAttribute(
    "href",
    "/info/contact"
  );
  await expect(dialog.getByRole("button", { name: "Send report" })).toHaveCount(
    0
  );
});

test("a job page keeps to the markup and the noindex of the server", async ({
  page,
}) => {
  const address = `/marketplace/jobs/${JOBS[0].id}`;
  await page.route(`**${address}`, async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({
      response,
      body: html.replace(
        /<meta name="robots"[^>]*>/,
        '<meta name="robots" content="noindex, follow">'
      ),
    });
  });
  await page.goto(address);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    JOBS[0].title
  );
  await expect(page).toHaveTitle(/Mock fruit picker/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, follow"
  );
  const markup = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(markup.join()).toContain("BreadcrumbList");
  expect(markup.join()).not.toContain("JobPosting");
});
