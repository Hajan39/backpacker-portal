import { expect, test } from "@playwright/test";
import { mockSite } from "./smoke-helpers";

test("guides have the menu, the footer and the language of the site", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "cs"));
  await mockSite(page);
  await page.goto("/info/contact");
  await page.locator("nav.fixed").getByText("Průvodce").click();
  await expect(page).toHaveURL(/\/cs\/guides$/);
  await expect(page.locator("h1")).toHaveText(
    "Průvodce: working holiday a sezónní práce"
  );
  await page
    .getByRole("link", { name: /Working holiday v Austrálii/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/cs\/guides\/working-holiday-australia$/);
  await expect(page.locator("h1")).toContainText("Working holiday v Austrálii");
  await expect(page.locator("main")).toContainText("AUD 26,44");
  await expect(page.locator("header")).toHaveCount(1);
  await expect(page.locator("nav.fixed")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  // Nothing sticks out on a phone, tables included.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
  ).toBeLessThanOrEqual(0);
  // The references lead to the list of sources.
  await page.locator('main sup a[href="#src-1"]').first().click();
  await expect(page.locator("#src-1")).toBeInViewport();
});

test("the address of a guide sets the language, and follows it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    localStorage.getItem("i18nextLng") ??
      localStorage.setItem("i18nextLng", "en");
  });
  await mockSite(page);
  await page.goto("/de/guides/working-holiday-canada");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.locator("h1")).toContainText("Kanada");
  await expect(page.locator("header nav").first()).toContainText("Ratgeber");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/de\/guides\/working-holiday-canada$/
  );
  await expect(page.locator('link[hreflang="cs"]')).toHaveAttribute(
    "href",
    /\/cs\/guides\/working-holiday-canada$/
  );
  await page.getByRole("button", { name: /: DE$/ }).first().click();
  await page.getByRole("button", { name: "English English" }).click();
  await expect(page).toHaveURL(/[^e]\/guides\/working-holiday-canada$/);
  await expect(page.locator("h1")).toContainText("Working holiday in Canada");
  await page.goto("/xx/guides");
  await expect(page.locator("main")).toContainText(/404|not found/i);
});

test("an unknown guide is not found", async ({ page }) => {
  await mockSite(page);
  await page.goto("/guides/nope");
  await expect(page.locator("main")).toContainText(/404|not found/i);
  await expect(page.locator("main article")).toHaveCount(0);
});
