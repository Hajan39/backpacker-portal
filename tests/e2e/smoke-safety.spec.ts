import { expect, test } from "@playwright/test";
import { mockSite } from "./smoke-helpers";

test.beforeEach(({ page }) => mockSite(page));

test("emergency numbers follow the country and name their source", async ({
  page,
}) => {
  await page.goto("/safety?country=JP");
  const lines = page.getByTestId("safety-line");
  await expect(lines.first()).toContainText("110");
  await expect(page.getByText("never calls for help")).toBeVisible();
  await page.getByLabel("Country").selectOption("NZ");
  await expect(page).toHaveURL(/country=NZ/);
  await expect(lines.first().locator('a[href="tel:111"]')).toBeVisible();
  await expect(lines.first()).toContainText("GOV.UK");
  await expect(page.getByText("more than a year")).toHaveCount(0);
});

test("old numbers carry a warning", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2028-01-10T10:00:00Z"));
  await page.goto("/safety?country=AU");
  await expect(page.getByText("more than a year")).toBeVisible();
});
