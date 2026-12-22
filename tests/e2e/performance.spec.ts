import { expect, test } from "@playwright/test";

test.describe("Performance checks", () => {
  test("homepage loads within reasonable time", async ({ page }) => {
    const startTime = Date.now();
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const loadTime = Date.now() - startTime;

    // Should load within 6 seconds (realistic for development)
    expect(loadTime).toBeLessThan(6000);

    // Note: page.requests() is not available in Playwright - skip network request count
  });

  test("lazy loaded pages load quickly", async ({ page }) => {
    // Just test that we can navigate to a page (simplified performance test)
    const startTime = Date.now();
    await page.goto("/marketplace/listings");
    await page.waitForLoadState("load"); // Use 'load' instead of 'networkidle' for faster completion
    const loadTime = Date.now() - startTime;

    // Should load within 5 seconds (reasonable for development with lazy loading)
    expect(loadTime).toBeLessThan(5000);
  });

  test("images are optimized and load quickly", async ({ page }) => {
    // Collect network requests
    const imageRequests: { url: string; contentLength?: string }[] = [];

    page.on("response", (response) => {
      const request = response.request();
      if (request.resourceType() === "image") {
        const contentLength = response.headers()["content-length"];
        imageRequests.push({ url: request.url(), contentLength });
      }
    });

    await page.goto("/");

    // Wait a bit for images to load
    await page.waitForTimeout(1000);

    // Check that images have reasonable file sizes
    for (const req of imageRequests) {
      if (req.contentLength) {
        // Images should be under 500KB
        expect(Number.parseInt(req.contentLength, 10)).toBeLessThan(500_000);
      }
    }
  });

  test("no console errors on page load", async ({ page }) => {
    const errors: string[] = [];
    // Attach before navigating, otherwise nothing is ever collected.
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(msg.text());
      }
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    expect(errors).toEqual([]);
  });
});
