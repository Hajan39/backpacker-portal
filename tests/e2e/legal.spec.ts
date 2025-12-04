import { expect, test } from "@playwright/test";

// Regex constants for performance
const TERMS_TITLE_REGEX = /Podmínky použití|Terms of use/i;
const CONTACT_INFO_REGEX =
  /Kontakt pro právní otázky|Contact for legal questions/i;
const ACCEPTANCE_TERMS_REGEX = /Acceptance of terms|Acceptance of terms/i;
const USER_OBLIGATIONS_REGEX = /User obligations|User obligations/i;
const PROHIBITED_ACTIVITIES_REGEX =
  /Prohibited activities|Prohibited activities/i;
const PRIVACY_POLICY_REGEX = /Privacy Policy|Ochrana osobních údajů/i;
const COOKIE_POLICY_REGEX = /Cookie Policy|Cookies|Cookie Usage/i;

test.describe("Legal pages content", () => {
  test("Terms has hero, sections and contact info", async ({ page }) => {
    await page.goto("/legal/terms-of-service");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(TERMS_TITLE_REGEX)).toBeVisible();
    await expect(page.getByText(CONTACT_INFO_REGEX)).toBeVisible();

    // Check for key sections
    await expect(page.getByText(ACCEPTANCE_TERMS_REGEX)).toBeVisible();
    await expect(page.getByText(USER_OBLIGATIONS_REGEX)).toBeVisible();
    await expect(page.getByText(PROHIBITED_ACTIVITIES_REGEX)).toBeVisible();
  });

  test("Privacy Policy has content", async ({ page }) => {
    await page.goto("/legal/privacy-policy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      PRIVACY_POLICY_REGEX
    );
  });

  test("Cookies page has content", async ({ page }) => {
    await page.goto("/legal/cookies");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      COOKIE_POLICY_REGEX
    );
  });

  test("Legal pages have heading", async ({ page }) => {
    await page.goto("/legal/terms-of-service");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/legal/privacy-policy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/legal/cookies");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
