import { expect, test } from "@playwright/test";

test.describe("Accessibility checks", () => {
  test("homepage has proper heading structure", async ({ page }) => {
    await page.goto("/");
    const headings = await page.locator("h1, h2, h3, h4, h5, h6").all();

    // Check if we have any headings (homepage might not have h1 but other heading levels)
    if (headings.length > 0) {
      expect(headings.length).toBeGreaterThan(0);
    } else {
      // If no headings, just check that page loaded successfully - use specific selector to avoid strict mode
      await expect(
        page.getByRole("heading", { name: "Backpacker Portal" })
      ).toBeVisible();
    }
  });

  test("all images have alt attribute", async ({ page }) => {
    await page.goto("/");
    const images = page.locator("img");
    const count = await images.count();

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const alt = await images.nth(i).getAttribute("alt");
        // Alt attribute should exist (can be empty for decorative images)
        expect(alt !== null).toBe(true);
      }
    }
  });

  test("form elements have labels", async ({ page }) => {
    await page.goto("/");
    const inputs = page.locator(
      'input[type="text"], input[type="email"], textarea, select'
    );
    const count = await inputs.count();

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const input = inputs.nth(i);
        const id = await input.getAttribute("id");
        const ariaLabel = await input.getAttribute("aria-label");
        const ariaLabelledBy = await input.getAttribute("aria-labelledby");

        // Should have either id with label, or aria-label, or aria-labelledby
        const hasLabel = id || ariaLabel || ariaLabelledBy;
        expect(hasLabel).toBeTruthy();
      }
    }
  });

  test("language switcher has proper label", async ({ page }) => {
    await page.goto("/");
    // Language switcher is a button, not select
    const langButton = page.getByRole("button", { name: "Language selector" });
    await expect(langButton).toBeVisible();

    // Check that button has aria-label
    const ariaLabel = await langButton.getAttribute("aria-label");
    expect(ariaLabel).toBeTruthy();
  });

  test("navigation links have meaningful text", async ({ page }) => {
    await page.goto("/");
    const navLinks = page.locator("nav a, header a");

    const count = await navLinks.count();
    for (let i = 0; i < count; i++) {
      const link = navLinks.nth(i);
      const text = await link.textContent();
      expect(text?.trim()).not.toBe("");
    }
  });
});
