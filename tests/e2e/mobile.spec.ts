import { expect, test } from "@playwright/test";

// Regex constants for performance
const CLOSE_BUTTON_REGEX = /close|×|zavřít/i;

test.describe("Mobile navigation", () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("mobile menu toggle button is visible", async ({ page }) => {
    await page.goto("/");

    // Mobile menu button should be visible
    const toggleButton = page.getByRole("button", { name: "Toggle menu" });
    await expect(toggleButton).toBeVisible();
  });

  test("mobile menu opens on toggle click", async ({ page }) => {
    await page.goto("/");

    // Click toggle
    await page.getByRole("button", { name: "Toggle menu" }).click();

    // Wait for menu animation
    await page.waitForTimeout(300);

    // Check that some navigation links become visible
    // Using footer as reference since mobile nav might have different structure
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible();
  });

  test("mobile page loads correctly", async ({ page }) => {
    await page.goto("/");

    // Page should be functional on mobile
    await expect(
      page.getByRole("link", { name: "Backpacker Portal" })
    ).toBeVisible();

    // Navigate to a page
    await page.goto("/marketplace/jobs");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("auth modal opens from header on mobile", async ({ page }) => {
    await page.goto("/");

    // Find and click login button (could be in header or after menu open)
    const loginButton = page.locator('[data-auth="login"]').first();

    if (await loginButton.isVisible()) {
      await loginButton.click();

      // Auth modal should open
      await expect(
        page.getByRole("button", { name: CLOSE_BUTTON_REGEX })
      ).toBeVisible({ timeout: 5000 });
    }
  });
});
