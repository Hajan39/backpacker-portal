import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

const INVITER = "00000000-0000-4000-8000-0000000000c1";
const CREDIT = "00000000-0000-4000-8000-0000000000c2";
const ADVERT = "00000000-0000-4000-8000-0000000000c3";

const quiet = (page: Page) =>
  page.addInitScript(() => localStorage.setItem("cookie-consent", "essential"));

for (const [width, name, says] of [
  [390, "Petra Nova", "Petra invites you"],
  [1280, null, "A member invites you"],
] as const) {
  test(`an invited guest sees from whom, ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockSite(page);
    await quiet(page);
    await page.route("**/rest/v1/rpc/get_user_profile*", (route) =>
      route.fulfill({ json: name ? [{ id: INVITER, name }] : [] })
    );
    await page.goto(`/?ref=${INVITER}`);
    await expect(page.getByTestId("invite-welcome")).toContainText(says);
    await expect(page.getByTestId("invite-welcome")).toContainText("3 days");
    // The job search stays on the first screen.
    await expect(page.locator("main").getByRole("searchbox")).toBeInViewport();
    expect(await problems(page)).toEqual([]);
  });
}

test("without an invitation there is no box", async ({ page }) => {
  await mockSite(page);
  await quiet(page);
  await page.goto("/");
  await expect(page.locator("main").getByRole("searchbox")).toBeVisible();
  await expect(page.getByTestId("invite-welcome")).toHaveCount(0);
});

for (const width of [320, 1280]) {
  test(`a member sees the link, the days and the friends, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockSite(page);
    await signInMocked(page);
    await quiet(page);
    await page.route("**/rest/v1/promotion_credits*", (route) =>
      route.fulfill({
        json: [{ id: CREDIT, days: 7, expires_at: "2099-01-01T00:00:00Z" }],
      })
    );
    await page.route("**/rest/v1/referrals*", (route) =>
      route.fulfill({
        json: [{ qualified_at: "2026-12-01T00:00:00Z" }, { qualified_at: null }],
      })
    );
    await page.goto("/me/invite");
    await expect(page.getByLabel("Your invite link")).toHaveValue(
      new RegExp(`ref=${ID}`)
    );
    await expect(page.getByTestId("credit")).toContainText("7 days");
    await expect(page.getByText("Signed up")).toBeVisible();
    await expect(page.getByText("Scout")).toBeVisible();
    await expect(page.getByText("2 more to Ambassador")).toBeVisible();
    expect(await problems(page)).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width);
  });
}

test("the earned days promote an advert without paying", async ({ page }) => {
  await mockSite(page);
  await signInMocked(page);
  await quiet(page);
  let used: unknown;
  await page.route("**/rest/v1/promotion_credits*", (route) =>
    route.fulfill({
      json: used
        ? []
        : [{ id: CREDIT, days: 7, expires_at: "2099-01-01T00:00:00Z" }],
    })
  );
  await page.route("**/rest/v1/listings*", (route) =>
    route.fulfill({
      json: {
        id: ADVERT,
        owner_id: ID,
        title: "Blue tent",
        status: "for_sale",
        category: "camping_gear",
        listing_promotions: used
          ? [{ starts_at: "2020-01-01T00:00:00Z", ends_at: "2999-01-01T00:00:00Z" }]
          : [],
      },
    })
  );
  await page.route("**/rest/v1/rpc/use_promotion_credit", (route) => {
    used = route.request().postDataJSON();
    return route.fulfill({ json: "2999-01-01T00:00:00Z" });
  });
  await page.goto(`/me/boost/${ADVERT}`);
  await page
    .getByRole("button", { name: "Promote for free for 7 days" })
    .click();
  await expect(page.getByText("Promoted until")).toBeVisible();
  expect(used).toEqual({ p_credit: CREDIT, p_listing: ADVERT });
  await expect(page.getByRole("button", { name: "Promote for free" })).toHaveCount(0);
});
