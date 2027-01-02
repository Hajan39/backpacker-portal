import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { chooseCategory, nextStep } from "./form-steps";
import { CORS, mockSite } from "./smoke-helpers";
import { signInMocked } from "./smoke-member";

/* What a visitor on a phone sees when the server fails or a link is odd. */

const LOAD_FAILED = "We could not load this.";

const fail = (page: Page, table: string, method = "GET") =>
  page.route(
    (url) => url.pathname === `/rest/v1/${table}`,
    (route) =>
      route.request().method() === method
        ? route.fulfill({ status: 500, headers: CORS, json: { message: "secret detail" } })
        : route.fallback()
  );

async function open(page: Page, path: string, member = false) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  await page.getByRole("button", { name: "Essential Only" }).click();
  if (member) {
    await expect(page.locator('header [data-auth="login"]')).toHaveCount(0);
  }
}

test("a job that was not saved says so next to the button", async ({
  page,
}) => {
  await mockSite(page);
  await signInMocked(page);
  await fail(page, "jobs", "POST");
  await open(page, "/me/jobs/create", true);
  await page.getByLabel("Job title").fill("Fruit picker");
  await page.getByLabel("Company name").fill("Orchard");
  const submit = page.locator('main form button[type="submit"]');
  await submit.click();
  const alert = page.locator("main form").getByRole("alert");
  await expect(alert).toHaveText("Choose a category.");
  await expect(alert).toBeInViewport();

  await chooseCategory(page, "Agriculture");
  await expect(alert).toHaveCount(0);
  await nextStep(page, "Location & Salary");
  await page.getByLabel("Location").first().fill("Nelson");
  await nextStep(page, "Description & Tags");
  await page.locator("main form textarea").first().fill("Pick apples.");
  await nextStep(page, "Check");
  const [sent] = await Promise.all([
    page.waitForRequest(
      (request) =>
        request.method() === "POST" &&
        new URL(request.url()).pathname === "/rest/v1/jobs"
    ),
    submit.click(),
  ]);
  // The database refuses a job whose length is null.
  const [job] = [sent.postDataJSON()].flat();
  expect(job.duration).toBe("");
  await expect(alert).toBeInViewport();
  await expect(alert).not.toContainText("secret detail");
});

test("a failing server is not a job or an item that is gone", async ({
  page,
}) => {
  await mockSite(page);
  await fail(page, "jobs");
  await fail(page, "listings");
  const id = "00000000-0000-4000-8000-000000000001";
  await open(page, `/marketplace/jobs/${id}`);
  await expect(page.getByRole("alert")).toContainText(LOAD_FAILED, {
    timeout: 15_000,
  });
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await page.goto(`/marketplace/listings/${id}`);
  await expect(page.getByRole("alert")).toContainText(LOAD_FAILED, {
    timeout: 15_000,
  });
  await page.goto("/marketplace/listings");
  await expect(page.getByText(LOAD_FAILED)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("secret detail")).toHaveCount(0);
});

for (const [path, heading, exit] of [
  ["/marketplace/listings", "Listing not found", "Back to Listings"],
  ["/users", "User profile not found", "Go Home"],
]) {
  test(`${path} leads on from what is not there`, async ({ page }) => {
    await mockSite(page);
    await open(page, `${path}/00000000-0000-4000-8000-000000000009`);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/
    );
    const jobs = page.locator("main").getByRole("link", { name: "Jobs" });
    await expect(jobs).toHaveAttribute("href", "/marketplace/jobs");
    expect(await problems(page)).toEqual([]);
    await page.getByRole("link", { name: exit }).click();
    await expect(page).toHaveURL(exit === "Go Home" ? /\/$/ : /\/listings$/);
  });
}

// Every list says it the same way and does not count what it does not know.
for (const [path, table] of [
  ["/marketplace/jobs", "jobs"],
  ["/questions", "public_questions"],
  ["/employers", "public_employers"],
]) {
  test(`${path} says that it did not load`, async ({ page }) => {
    await mockSite(page);
    await fail(page, table);
    await open(page, path);
    const alert = page.getByRole("alert");
    await expect(alert).toContainText("Something went wrong", {
      timeout: 15_000,
    });
    await expect(alert.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByText(/^0 job/)).toHaveCount(0);
  });
}

test("signing out leaves a page for members", async ({ page }) => {
  await mockSite(page);
  await signInMocked(page);
  await page.route("**/auth/v1/logout**", (route) =>
    route.fulfill({ status: 204, headers: CORS })
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/me/listings");
  await page.getByRole("button", { name: "Essential Only" }).click();
  await page.locator("header [aria-haspopup=menu]").last().click();
  await page.getByRole("menuitem", { name: "Sign Out" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("the link in the e-mail works without the browser that asked", async ({
  page,
}) => {
  await mockSite(page);
  await page.route("**/auth/v1/token?grant_type=pkce", (route) =>
    route.fulfill({ status: 400, headers: CORS, json: { code: "bad_code_verifier" } })
  );
  await open(page, "/auth/callback?code=00000000-0000-4000-8000-00000000000a");
  await expect(
    page.getByRole("heading", { name: "Your e-mail is confirmed" })
  ).toBeVisible();
  await page.locator("main").getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();

  let asked: unknown;
  await page.route("**/auth/v1/verify**", (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS });
    }
    asked = route.request().postDataJSON();
    return route.fulfill({
      status: 403,
      headers: CORS,
      json: { code: "otp_expired", message: "expired" },
    });
  });
  await page.goto("/auth/reset-password?token_hash=abc&type=recovery");
  await expect(
    page.getByRole("heading", { name: "Link expired or invalid" })
  ).toBeVisible();
  expect(asked).toMatchObject({ token_hash: "abc", type: "recovery" });
  await expect(page).toHaveURL(/reset-password$/);
});

test("Google answers to our own page, once and only to the tab that asked", async ({
  page,
}) => {
  await mockSite(page);
  const asked: unknown[] = [];
  await page.route("**/auth/v1/token?grant_type=id_token", (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS });
    }
    asked.push(route.request().postDataJSON());
    return route.fulfill({
      headers: CORS,
      json: {
        access_token: "e30.eyJzdWIiOiIxIiwiZXhwIjo0MDAwMDAwMDAwfQ.c2ln",
        refresh_token: "none",
        token_type: "bearer",
        expires_in: 3600,
        user: {
          id: "00000000-0000-4000-8000-0000000000aa",
          email: "ann@example.test",
          created_at: "2026-01-01T00:00:00Z",
          app_metadata: { provider: "google" },
          user_metadata: {},
        },
      },
    });
  });
  // Nobody asked in this tab: somebody else's answer signs nobody in.
  await open(page, "/auth/google#id_token=foreign");
  await expect(page.getByText("Authentication failed")).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/google$/);
  expect(asked).toEqual([]);

  await page.evaluate(() => sessionStorage.setItem("google-sign-in-nonce", "n1"));
  await page.goto("/?again");
  await page.goto("/auth/google#id_token=mine");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('header [data-auth="login"]')).toHaveCount(0);
  expect(asked).toMatchObject([
    { provider: "google", id_token: "mine", nonce: "n1" },
  ]);
});

test("a used link and a failed Google sign-in are not a confirmed address", async ({
  page,
}) => {
  await mockSite(page);
  await page.route("**/auth/v1/verify**", (route) =>
    route.fulfill({ status: 403, headers: CORS, json: { code: "otp_expired" } })
  );
  await page.route("**/auth/v1/token?grant_type=pkce", (route) =>
    route.fulfill({ status: 400, headers: CORS, json: { code: "bad_code" } })
  );
  await open(page, "/auth/callback?token_hash=abc&type=email");
  await expect(
    page.getByRole("heading", { name: "Link expired or invalid" })
  ).toBeVisible();
  await expect(page.getByText("just sign in")).toBeVisible();

  await page.evaluate(() =>
    sessionStorage.setItem("google-sign-in-started", "1")
  );
  await page.goto("/auth/callback?code=00000000-0000-4000-8000-00000000000b");
  await expect(page.getByText("Authentication failed")).toBeVisible();
});

test("without a connection the page says so, over nothing else", async ({
  page,
  context,
}) => {
  await mockSite(page);
  await open(page, "/rides");
  await context.setOffline(true);
  const bar = page.getByText("No internet connection");
  await expect(bar).toBeVisible();
  // What is really on top at this place.
  const onTop = () =>
    bar.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const top = document.elementFromPoint(x + width / 2, y + height / 2);
      return element.contains(top);
    });
  expect(await onTop()).toBe(true);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  expect(await onTop()).toBe(true);
  await page.getByRole("button", { name: "Menu" }).click({ trial: true });
  await context.setOffline(false);
  await expect(page.getByText("Back online")).toBeVisible();
});

test("a long word in a title stays on the phone", async ({ page }) => {
  await mockSite(page);
  const LISTING = "00000000-0000-4000-8000-000000000021";
  await page.route("**/rest/v1/listings?*", (route) =>
    route.fulfill({
      headers: CORS,
      json: {
        id: LISTING,
        owner_id: "00000000-0000-4000-8000-0000000000bb",
        title: "Supercalifragilistic".repeat(5),
        description: "A tent",
        category: "camping_gear",
        condition: "good",
        status: "for_sale",
        photos: [],
        created_at: "2026-01-01T00:00:00Z",
        listing_sales: [
          { price: 90, currency: "NZD", status: "active", is_active: true },
        ],
        listing_vehicle_details: null,
        listing_locations: [],
      },
    })
  );
  await open(page, `/marketplace/listings/${LISTING}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Super");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
});
