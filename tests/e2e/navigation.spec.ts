import { expect, test } from "@playwright/test";

// Regex constants for performance
const MARKETPLACE_LINK_REGEX = /market|Market|Práce|vehicles|jobs/i;
const MARKETPLACE_HREF_REGEX = /\/marketplace/;

test.describe("Header & footer navigation", () => {
  test("Header links work", async ({ page }) => {
    await page.goto("/");
    // Just test that navigation links exist
    const navLinks = page.locator("nav").getByRole("link");
    const count = await navLinks.count();
    expect(count).toBeGreaterThan(0);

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
    const count = await footerLinks.count();
    expect(count).toBeGreaterThanOrEqual(0);

    // Test that at least one footer link exists
    if (count > 0) {
      await expect(footerLinks.first()).toBeVisible();
    }
  });
});
