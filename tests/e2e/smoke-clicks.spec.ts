import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, JOBS, mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

/*
 * What looks like a card opens wherever it is clicked, and the owner of an
 * advert sees it as the others do.
 */

const OTHER = "00000000-0000-4000-8000-0000000000bb";
const THING = "00000000-0000-4000-8000-0000000000c1";
const NOW = "2026-12-30T10:00:00Z";

const listing = (owner: string, status = "for_sale") => ({
  id: THING,
  owner_id: owner,
  title: "Two-person tent",
  description: "Light, used for one summer.",
  category: "camping_gear",
  condition: "good",
  photos: [],
  status,
  created_at: NOW,
  updated_at: NOW,
  listing_vehicle_details: null,
  listing_sales:
    status === "for_sale"
      ? [{ listing_id: THING, price: 80, currency: "EUR" }]
      : [],
  listing_locations: [],
  listing_rentals: null,
});

const RENTAL = {
  listing_id: THING,
  active: true,
  price_per_day: 8.5,
  deposit: null,
  currency: "EUR",
  min_days: 1,
  max_days: 14,
  available_from: null,
  available_to: null,
  conditions: null,
  created_at: NOW,
  updated_at: NOW,
};

const story = {
  id: THING,
  user_id: OTHER,
  title: "A week on the coast",
  content: "We walked every day.",
  kind: "experience",
  language: "en",
  location: "Nelson",
  photos: [],
  versions: {},
  visibility: "PUBLIC",
  status: "published",
  created_at: NOW,
  updated_at: NOW,
};

const plan = {
  id: THING,
  owner_id: OTHER,
  title: "South Island in March",
  notes: "By bus and on foot.",
  destinations: ["Nelson", "Hokitika"],
  start_date: "2027-03-01",
  end_date: "2027-03-20",
  visibility: "PUBLIC",
  created_at: NOW,
  updated_at: NOW,
};

const ride = {
  id: THING,
  driver_id: OTHER,
  from_town: "Nelson",
  to_town: "Picton",
  country_code: "NZ",
  departure_date: "2999-03-01",
  departure_time: "09:00:00",
  seats: 3,
  seats_taken: 0,
  contribution: null,
  currency: null,
  note: null,
  cancelled_at: null,
  created_at: NOW,
};

const person = {
  id: OTHER,
  user_id: OTHER,
  name: "Mia",
  display_name: "Mia",
  profile_picture: null,
  profile_data: {},
};

/** The rows of a table or of a function. */
async function answer(page: Page, path: string, rows: unknown[]) {
  await page.route(
    (url) => url.pathname === `/rest/v1/${path}`,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: CORS });
        return;
      }
      const single = request.headers().accept?.includes("pgrst.object");
      await route.fulfill({
        headers: {
          ...CORS,
          "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}`,
        },
        json: single ? (rows[0] ?? null) : rows,
      });
    }
  );
}

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `${process.env.SHOTS}/${name}-${page.viewportSize()?.width}.png`,
    });
  }
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({
    width: Number(process.env.SHOTS_WIDTH ?? 390),
    height: 844,
  });
  await mockSite(page);
});

/** In the corner, far from the heading. */
async function clickCorner(page: Page, card: string) {
  const box = page.getByTestId(card).first();
  await expect(box).toBeVisible();
  await box.scrollIntoViewIfNeeded();
  const size = await box.boundingBox();
  await box.click({
    position: { x: (size?.width ?? 0) - 12, y: (size?.height ?? 0) - 12 },
  });
}

for (const [name, address, card, table, row, opens] of [
  ["job", "/marketplace/jobs", "job-card", "", {}, "/marketplace/jobs/"],
  [
    "advert",
    "/marketplace/listings",
    "vehicle-card",
    "listings",
    listing(OTHER),
    "/marketplace/listings/",
  ],
  [
    "story",
    "/travel-logs",
    "travel-log-card",
    "travel_logs",
    story,
    "/travel-logs/",
  ],
  ["trip", "/travel", "trip-card", "travel_plans", plan, "/travel/"],
] as const) {
  test(`the whole card of a ${name} opens it`, async ({ page }) => {
    if (table) {
      await answer(page, table, [row]);
    }
    await page.goto(address);
    await expect(page.getByTestId(card).first()).toBeVisible();
    await shot(page, `list-${name}`);
    expect(await problems(page)).toEqual([]);
    await clickCorner(page, card);
    await expect(page).toHaveURL(new RegExp(`${opens}.{8}`));
  });
}

test("a button in a card does its own job", async ({ page }) => {
  await signInMocked(page);
  await answer(page, "listings", [listing(OTHER)]);
  await page.goto("/marketplace/listings");
  await page
    .getByTestId("vehicle-card")
    .getByRole("button", { name: "Add to favorites" })
    .click();
  await expect(page).toHaveURL(/\/marketplace\/listings$/);
});

test("the owner sees an advert as others do, with a way to change it", async ({
  page,
}) => {
  await signInMocked(page);
  await answer(page, "listings", [listing(ID)]);
  await page.goto(`/marketplace/listings/${THING}`);
  const bar = page.getByTestId("owner-bar");
  await expect(bar).toContainText("Below is what others see");
  await expect(bar.getByRole("link", { name: "Edit" })).toHaveAttribute(
    "href",
    `/me/listings/${THING}`
  );
  for (const name of ["Make Offer", "Contact Seller"]) {
    await expect(page.getByRole("button", { name })).toBeDisabled();
  }
  await expect(page.getByRole("button", { name: "Report" })).toHaveCount(0);
  await shot(page, "own-advert");
  expect(await problems(page)).toEqual([]);
});

test("an advert that is not offered says so to its owner", async ({ page }) => {
  await signInMocked(page);
  await answer(page, "listings", [listing(ID, "owned")]);
  await page.goto(`/marketplace/listings/${THING}`);
  await expect(page.getByTestId("owner-bar")).toContainText(
    "Others cannot find it now"
  );
});

for (const status of ["for_sale", "owned"]) {
  test(`a member can write about an advert: ${status}`, async ({ page }) => {
    await signInMocked(page);
    await answer(page, "listings", [listing(OTHER, status)]);
    // Lent, not sold: there used to be nobody to write to.
    await answer(page, "listing_rentals", status === "owned" ? [RENTAL] : []);
    await page.goto(`/marketplace/listings/${THING}`);
    await expect(
      page.getByRole("button", { name: "Contact Seller" })
    ).toBeEnabled();
    await expect(page.getByTestId("owner-bar")).toHaveCount(0);
  });
}

test("the owner of a job sees how to answer it, others can", async ({
  page,
}) => {
  await signInMocked(page);
  const job = { ...JOBS[0], source: null, apply_url: null, valid_until: null };
  await answer(page, "jobs", [{ ...job, author_id: ID }]);
  await page.goto(`/marketplace/jobs/${job.id}`);
  await expect(
    page.getByTestId("owner-bar").getByRole("link", { name: "Edit" })
  ).toHaveAttribute("href", `/me/jobs/${job.id}`);
  const write = page
    .getByRole("button", { name: "Message Author" })
    .locator("visible=true");
  await expect(write).toBeDisabled();
  await shot(page, "own-job");

  await answer(page, "jobs", [{ ...job, author_id: OTHER }]);
  await page.reload();
  await expect(write).toBeEnabled();
  await expect(page.getByTestId("owner-bar")).toHaveCount(0);

  // Applying elsewhere does not take away the way to ask.
  await answer(page, "jobs", [
    { ...job, author_id: OTHER, apply_url: "https://example.com/apply" },
  ]);
  await page.reload();
  await expect(write).toBeEnabled();
  const elsewhere = page.locator('a[href="https://example.com/apply"]');
  await expect(elsewhere.locator("visible=true")).toHaveCount(1);

  // The owner would only count a click on their own advert.
  await answer(page, "jobs", [
    { ...job, author_id: ID, apply_url: "https://example.com/apply" },
  ]);
  await page.reload();
  await expect(page.getByTestId("owner-bar")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Apply/ }).locator("visible=true")
  ).toBeDisabled();
  await expect(elsewhere).toHaveCount(0);
});

test("the driver of a ride sees it as others do", async ({ page }) => {
  await signInMocked(page);
  await answer(page, "rides", [{ ...ride, driver_id: ID }]);
  await page.goto(`/rides/${THING}`);
  await expect(
    page.getByTestId("owner-bar").getByRole("button", { name: "Cancel the ride" })
  ).toBeEnabled();
  await expect(page.getByRole("button", { name: "Send Message" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Send request" })).toBeDisabled();
  await shot(page, "own-ride");
});

for (const [what, address, table, row] of [
  ["trip", "/travel/", "travel_plans", plan],
  ["story", "/travel-logs/", "travel_logs", story],
] as const) {
  test(`the author of a public ${what} can be written to`, async ({ page }) => {
    await signInMocked(page);
    await answer(page, table, [row]);
    await answer(page, "rpc/get_user_profile", [person]);
    await page.goto(`${address}${THING}`);
    const author = page.getByTestId("author-box");
    await expect(author.getByRole("link", { name: "Mia" })).toBeVisible();
    await expect(
      author.getByRole("button", { name: "Send Message" })
    ).toBeEnabled();
    await shot(page, `author-${what}`);
    expect(await problems(page)).toEqual([]);

    // A hidden profile keeps its name, not the way to ask about the text.
    await answer(page, "rpc/get_user_profile", []);
    await page.reload();
    await expect(
      author.getByRole("button", { name: "Send Message" })
    ).toBeEnabled();
    await expect(author.getByRole("link")).toHaveCount(0);
  });
}

test("a guest who wants to write is asked to sign in", async ({ page }) => {
  await answer(page, "travel_plans", [plan]);
  await answer(page, "rpc/get_user_profile", [person]);
  await page.goto(`/travel/${THING}`);
  await page
    .getByTestId("author-box")
    .getByRole("button", { name: "Send Message" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("the parts of an area fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
  for (const [language, address] of [
    // Where the tab of places to stay leads: the map.
    ["de", "/stays/outdoors"],
    ["cs", "/travel"],
    ["pl", "/safety"],
    ["ru", "/rides"],
    ["de", "/guides"],
    ["cs", "/marketplace/rentals"],
    ["de", "/marketplace/jobs"],
  ]) {
    await page.addInitScript(
      (lng) => localStorage.setItem("i18nextLng", lng),
      language
    );
    await page.goto(address);
    const tabs = page.getByTestId("area-tabs");
    await expect(tabs.locator('[aria-current="page"]')).toHaveAttribute(
      "href",
      address
    );
    const cut = await tabs
      .getByRole("link")
      .evaluateAll((all) =>
        all.filter((one) => one.scrollWidth > one.clientWidth).map(
          (one) => one.textContent
        )
      );
    expect(cut).toEqual([]);
    await shot(page, `tabs-${language}${address.replaceAll("/", "-")}`);
  }
});
