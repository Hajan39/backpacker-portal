import { expect, test } from "@playwright/test";

test.describe("Header & footer navigation", () => {
  test("header links to the jobs board", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.locator('header a[href="/marketplace/jobs"]').first()
    ).toBeVisible();
  });

  test("footer legal links work", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    for (const href of [
      "/legal/privacy-policy",
      "/legal/terms-of-service",
      "/legal/cookies",
    ]) {
      await expect(footer.locator(`a[href="${href}"]`).first()).toBeVisible();
    }

    await footer.locator('a[href="/legal/privacy-policy"]').first().click();
    await expect(page).toHaveURL(/\/legal\/privacy-policy$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
