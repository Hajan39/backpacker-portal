import { expect, test } from "@playwright/test";

// Runs via playwright.smoke.config.ts. Both tools work without any server.

let pageErrors: string[] = [];

test.beforeEach(async ({ page, baseURL }) => {
  pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route(
    (url) => url.origin !== new URL(baseURL ?? "").origin,
    (route) => route.abort()
  );
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

test("the budget is calculated and lives in the address", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tools/budget");
  await expect(page.getByText(/apply to Czech citizens only/)).toBeVisible();
  await expect(page.getByLabel("Hourly wage (AUD)")).toHaveValue("26.44");
  await page.getByLabel("Weeks of work").fill("10");
  await page.getByLabel("Hourly wage (AUD)").fill("25,5");
  await page.getByLabel("Food (AUD)").fill("100");
  await expect(page).toHaveURL(/weeks=10/);
  await expect(page).toHaveURL(/wage=25\.5/);
  // 25.5 x 40 x 10, less 15% tax, food and the visa fee
  await expect(page.getByText("A$6,830")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Food (AUD)")).toHaveValue("100");

  await page.getByLabel("Country").selectOption("CA");
  await expect(page.getByLabel("Hourly wage (CAD)")).toHaveValue("");
  await page.getByLabel("Province or territory").selectOption("ON");
  await expect(page.getByLabel("Hourly wage (CAD)")).toHaveValue("17.95");
  await expect(page.getByText("What is left, before tax")).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("ticks survive a reload and can be cleared", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tools/checklist?country=NZ");
  await page.getByLabel("Departure date").fill("2027-06-01");
  await expect(page.getByText("By April 6, 2027")).toBeVisible();
  const first = page.getByRole("checkbox").first();
  await first.check();
  await expect(page.getByText(/^Done: 1 of/)).toBeVisible();

  await page.goto("/tools/checklist");
  await expect(page.getByLabel("Country")).toHaveValue("NZ");
  await expect(page.getByLabel("Departure date")).toHaveValue("2027-06-01");
  await expect(first).toBeChecked();

  await page.getByRole("button", { name: "Clear ticks" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear ticks" }).click();
  await expect(first).not.toBeChecked();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeHidden();
});
