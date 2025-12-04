import { expect, test } from "@playwright/test";

test.describe("User Public Profiles", () => {
  test("User profile page handles non-existent user", async ({ page }) => {
    // Navigate to a non-existent user profile
    await page.goto("/users/non-existent-user-id-12345");

    // Should show error message or redirect
    // The page should still load without crashing
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible({ timeout: 10_000 });
  });

  test("User profile page has correct structure", async ({ page }) => {
    await page.goto("/users/test-user");

    // Page should have a title/heading for profile
    await expect(page.locator("body")).toBeVisible();
    // Header should be present
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible();
  });
});

test.describe("Community Profiles", () => {
  test("Community profile page handles non-existent profile", async ({
    page,
  }) => {
    // Navigate to a non-existent community profile
    await page.goto("/community/non-existent-user-id-12345");

    // Should show error or private message
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Community profile page loads", async ({ page }) => {
    await page.goto("/community/test-user");

    // Page should load without crashing
    await expect(page.locator("body")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible();
  });
});
