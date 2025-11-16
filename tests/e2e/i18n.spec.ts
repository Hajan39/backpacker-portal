import { expect, test } from "@playwright/test";

// Regex constants for performance
const LANGUAGE_LABEL_REGEX = /Language|Jazyk/i;

test.describe("Language switcher", () => {
  test("switch language in header", async ({ page }) => {
    await page.goto("/");
    const select = page.getByLabel(LANGUAGE_LABEL_REGEX);
    await expect(select).toBeVisible();
    await select.selectOption("cs");

    // Check for Czech navigation text that appears after language switch
    await expect(
      page.locator("nav").getByRole("link", { name: "Market" })
    ).toBeVisible();
    await expect(
      page.locator("nav").getByRole("link", { name: "Práce" })
    ).toBeVisible();
    await expect(
      page.locator("nav").getByRole("link", { name: "Cestování" })
    ).toBeVisible();
  });

  test("switch back to English", async ({ page }) => {
    await page.goto("/");
    const select = page.getByLabel(LANGUAGE_LABEL_REGEX);
    await select.selectOption("cs");
    await select.selectOption("en");

    // Check for English navigation text
    await expect(
      page.locator("nav").getByRole("link", { name: "Vehicles" })
    ).toBeVisible();
    await expect(
      page.locator("nav").getByRole("link", { name: "Job Offers" })
    ).toBeVisible();
  });
});
