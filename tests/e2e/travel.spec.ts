import { expect, test } from "@playwright/test";

// Regex constants for performance
const TRAVEL_URL_REGEX = /\/travel/;
const CREATE_TRAVEL_URL_REGEX = /\/travel\/create/;

test.describe("Travel planning", () => {
  test("Travel page loads", async ({ page }) => {
    await page.goto("/travel");
    await expect(page).toHaveURL(TRAVEL_URL_REGEX);
    await expect(
      page.getByRole("heading", { name: "Travel Planning" })
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Create travel plan requires authentication", async ({ page }) => {
    await page.goto("/travel/create");
    await expect(page).toHaveURL(CREATE_TRAVEL_URL_REGEX);
    // Should redirect to home or show loading if not authenticated
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible({ timeout: 10_000 });
  });
});
