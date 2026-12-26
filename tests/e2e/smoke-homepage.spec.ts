import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";

test.beforeEach(async ({ page }) => {
  await mockSite(page);
  await page.addInitScript(() =>
    localStorage.setItem("cookie-consent", "essential")
  );
});

test("the home page leads to every part of the portal", async ({ page }) => {
  await page.goto("/");
  const areas = page.locator("#areas");
  await expect(areas.getByTestId("area")).toHaveCount(4);
  const addresses = await areas
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(addresses).toEqual([
    ...["/marketplace/jobs", "/employers", "/me/watches"],
    ...["/marketplace/listings", "/marketplace/rentals", "/tools/car-sale"],
    ...["/travel", "/nearby", "/rides", "/travel-logs", "/safety"],
    ...["/guides", "/questions", "/tools/budget", "/tools/checklist"],
  ]);
});

for (const [address, tab, links] of [
  ["/marketplace/jobs", "Jobs", ["/employers", "/me/watches"]],
  ["/marketplace/listings", "Market", ["/tools/car-sale"]],
  ["/travel", "Trips", ["/nearby", "/rides", "/travel-logs", "/safety"]],
  ["/guides", "Guides", ["/questions", "/tools/budget", "/tools/checklist"]],
] as const) {
  test(`${tab} lead to what belongs to them`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(address);
    const row = page.getByTestId("area-links");
    await expect(row.getByRole("link").first()).toBeInViewport();
    expect(
      await row
        .getByRole("link")
        .evaluateAll((all) => all.map((link) => link.getAttribute("href")))
    ).toEqual(links);
    // The page behind the link still belongs to the same part.
    const inside = links.find((link) => !link.startsWith("/me")) ?? "";
    await page.goto(inside);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.locator('nav.fixed [aria-current="page"]')).toHaveText(
      tab
    );
  });
}

test("a phone shows the job search at once and the page stays short", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Search jobs", exact: true })
  ).toBeInViewport();
  // It used to have eight headings and ten screens.
  await expect(page.locator("main h2").last()).toBeVisible();
  expect(await page.locator("main h2").count()).toBeLessThanOrEqual(5);
});

test("a wrong address leads on, also on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/no-such-page");
  await expect(
    page.getByRole("heading", { level: 1, name: "This page does not exist" })
  ).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  expect(await problems(page)).toEqual([]);
  // Printed or saved to a PDF, the background is one plain colour.
  await page.emulateMedia({ media: "print" });
  expect(
    await page
      .locator(".bg-page-wash")
      .evaluate((element) => getComputedStyle(element).backgroundImage)
  ).toBe("none");
  await page.emulateMedia({ media: "screen" });
  await page.locator("main").getByRole("link", { name: "Trips" }).click();
  await expect(page).toHaveURL(/\/travel$/);
});

test("help explains how the job search works", async ({ page }) => {
  await page.goto("/info/help");
  await expect(page.getByText("Open the original posting")).toBeVisible();
});

test("somebody can follow the guide and copy the address", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page
    .getByRole("link", { name: "Works with your AI assistant" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/ai$/);
  await page
    .getByRole("button", { name: "Copy: Address of the server" })
    .click();
  await expect(
    page.getByRole("button", { name: "Copied: Address of the server" })
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "https://www.backpackerportal.com/mcp"
  );
  await expect(page.getByText("Tested by us on")).toBeVisible();
  await expect(page.getByText("have not tried these ourselves")).toBeVisible();
  expect(await problems(page)).toEqual([]);
});
