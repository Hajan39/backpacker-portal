import { expect, test } from "@playwright/test";

// Regex constants for performance
const COMMUNITY_URL_REGEX = /\/community/;
const FEEDBACK_URL_REGEX = /\/feedback/;
const FAQ_URL_REGEX = /\/faq/;
const ABOUT_URL_REGEX = /\/info\/about/;
const CONTACT_URL_REGEX = /\/info\/contact/;
const HELP_URL_REGEX = /\/info\/help/;

test.describe("Community features", () => {
  test("Community page loads", async ({ page }) => {
    await page.goto("/community");
    await expect(page).toHaveURL(COMMUNITY_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Feedback page loads", async ({ page }) => {
    await page.goto("/feedback");
    await expect(page).toHaveURL(FEEDBACK_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("FAQ page loads", async ({ page }) => {
    await page.goto("/faq");
    await expect(page).toHaveURL(FAQ_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("About page loads", async ({ page }) => {
    await page.goto("/info/about");
    await expect(page).toHaveURL(ABOUT_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Contact page loads", async ({ page }) => {
    await page.goto("/info/contact");
    await expect(page).toHaveURL(CONTACT_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Help page loads", async ({ page }) => {
    await page.goto("/info/help");
    await expect(page).toHaveURL(HELP_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 10_000,
    });
  });
});
