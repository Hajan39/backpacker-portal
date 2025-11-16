import { expect, test } from "@playwright/test";

// Regex constants for performance
const VEHICLES_URL_REGEX = /\/marketplace\/vehicles/;

test.describe("Smoke navigation & legal", () => {
  test("home renders and header brand is visible", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible();
  });

  test("navigate to vehicles and check page loads", async ({ page }) => {
    await page.goto("/marketplace/vehicles");
    await expect(page).toHaveURL(VEHICLES_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("legal pages are accessible", async ({ page }) => {
    await page.goto("/legal/terms-of-service");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/legal/privacy-policy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/legal/cookies");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
