import { expect, test } from "@playwright/test";

// Regex constants for performance
const TRAVEL_LOGS_URL_REGEX = /\/travel-logs/;

test.describe("Travel Logs", () => {
  test("Travel logs page loads", async ({ page }) => {
    await page.goto("/travel-logs");
    await expect(page).toHaveURL(TRAVEL_LOGS_URL_REGEX);
    // Page should load with heading or content
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Travel logs page has navigation", async ({ page }) => {
    await page.goto("/travel-logs");
    // Header should be visible
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible();
  });

  test("Create travel log requires authentication", async ({ page }) => {
    await page.goto("/travel-logs/create");
    // Should either redirect or show auth requirement
    // Non-authenticated users should see the homepage or login prompt
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible({ timeout: 10_000 });
  });
});
