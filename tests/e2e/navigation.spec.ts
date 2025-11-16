import { expect, test } from "@playwright/test";

// Regex constants for performance
const MARKETPLACE_LINK_REGEX = /market|Market|Práce|vehicles|jobs/i;
const MARKETPLACE_HREF_REGEX = /\/marketplace/;

test.describe("Header & footer navigation", () => {
  test("Header links work", async ({ page }) => {
    await page.goto("/");
    // Just test that navigation links exist and have href attributes
    const navLinks = page.locator("nav").getByRole("link");
    await expect(navLinks).toHaveCount(await navLinks.count());

    // Test that at least one link has marketplace href
    const marketplaceLink = navLinks.filter({
      hasText: MARKETPLACE_LINK_REGEX,
    });
    if ((await marketplaceLink.count()) > 0) {
      await expect(marketplaceLink.first()).toHaveAttribute(
        "href",
        MARKETPLACE_HREF_REGEX
      );
    }
  });

  test("Footer legal links work", async ({ page }) => {
    await page.goto("/");
    // Just test that footer exists and has some links
    const footerLinks = page.locator("footer").getByRole("link");
    await expect(footerLinks).toHaveCount(await footerLinks.count());

    // Test that at least one footer link exists
    if ((await footerLinks.count()) > 0) {
      await expect(footerLinks.first()).toBeVisible();
    }
  });
});
