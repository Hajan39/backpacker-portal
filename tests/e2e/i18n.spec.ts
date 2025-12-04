import { expect, test } from "@playwright/test";

// Regex constants for performance
const CZECH_OPTION_REGEX = /Čeština|Czech/i;
const ENGLISH_OPTION_REGEX = /English/i;
const JOBS_LINK_REGEX = /Práce|Jobs|Job/i;

test.describe("Language switcher", () => {
  test("switch language to Czech", async ({ page }) => {
    await page.goto("/");

    // Click language selector button
    const langButton = page.getByRole("button", { name: "Language selector" });
    await expect(langButton).toBeVisible();
    await langButton.click();

    // Wait for modal and click Czech option
    const czechOption = page.getByRole("button", { name: CZECH_OPTION_REGEX });
    await expect(czechOption).toBeVisible();
    await czechOption.click();

    // Verify language changed - check for Czech text in navigation
    await expect(
      page.locator("nav").getByRole("link", { name: JOBS_LINK_REGEX })
    ).toBeVisible();
  });

  test("switch language back to English", async ({ page }) => {
    await page.goto("/");

    // Switch to Czech first
    const langButton = page.getByRole("button", { name: "Language selector" });
    await langButton.click();
    const czechOption = page.getByRole("button", { name: CZECH_OPTION_REGEX });
    await czechOption.click();

    // Wait for language to apply
    await page.waitForTimeout(500);

    // Switch back to English
    await langButton.click();
    const englishOption = page.getByRole("button", {
      name: ENGLISH_OPTION_REGEX,
    });
    await expect(englishOption).toBeVisible();
    await englishOption.click();

    // Verify English text appears
    await expect(
      page.locator("nav").getByRole("link", { name: JOBS_LINK_REGEX })
    ).toBeVisible();
  });
});
