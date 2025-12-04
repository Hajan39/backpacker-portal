import { expect, test } from "@playwright/test";

// Regex constants for performance
const JOBS_URL_REGEX = /\/marketplace\/jobs/;
const LISTINGS_URL_REGEX = /\/marketplace\/listings/;

test.describe("Marketplace smoke", () => {
  test("Jobs list loads", async ({ page }) => {
    await page.goto("/marketplace/jobs");
    await expect(page).toHaveURL(JOBS_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Listings page loads", async ({ page }) => {
    await page.goto("/marketplace/listings");
    await expect(page).toHaveURL(LISTINGS_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Protected pages redirect when not authenticated", async ({ page }) => {
    // /me/* routes should redirect to home when not authenticated
    await page.goto("/me/jobs/create");
    // Should redirect to home
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible({ timeout: 10_000 });

    await page.goto("/me/listings/create");
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible({ timeout: 10_000 });
  });
});
