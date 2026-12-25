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
  await page.getByRole("link", { name: "Explore the portal" }).click();
  await expect(page).toHaveURL(/#areas$/);
  const areas = page.locator("#areas");
  await expect(areas).toBeInViewport();
  const addresses = await areas
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(addresses).toEqual([
    "/marketplace/jobs",
    "/marketplace/listings",
    "/marketplace/rentals",
    "/rides",
    "/travel",
    "/questions",
  ]);
  for (const address of addresses) {
    await page.goto(address ?? "");
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.getByText("This page does not exist")).toHaveCount(0);
  }
});

test("a phone shows both ways on and the job search at once", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Explore the portal" })
  ).toBeInViewport();
  await expect(
    page.getByRole("link", { name: "Find work", exact: true })
  ).toBeInViewport();
  await expect(
    page.getByRole("searchbox", { name: "Search jobs", exact: true })
  ).toBeInViewport();
});

test("somebody can follow the guide and copy the address", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("link", { name: "How to connect it" }).click();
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
