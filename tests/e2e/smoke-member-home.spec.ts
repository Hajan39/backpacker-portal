import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

const CORS = { "access-control-allow-origin": "*" };
const id = (n: number) => `00000000-0000-4000-8000-0000000001${n}0`;
const OTHER = "00000000-0000-4000-8000-0000000000bb";

/** Answers for the tables; the rest stays empty. */
async function rowsOf(page: Page, tables: Record<string, unknown>) {
  for (const [table, rows] of Object.entries(tables)) {
    await page.route(
      (url) => url.pathname === `/rest/v1/${table}`,
      (route) =>
        route.request().method() === "GET"
          ? route.fulfill({ headers: CORS, json: rows })
          : route.fallback()
    );
  }
}

test.beforeEach(async ({ page }) => {
  await mockSite(page);
  await signInMocked(page);
  // The mock knows jobs of other people only.
  await page.route(
    (url) =>
      url.pathname === "/rest/v1/jobs" && url.searchParams.has("author_id"),
    (route) => route.fulfill({ headers: CORS, json: [] })
  );
  await page.addInitScript(() => {
    localStorage.setItem("i18nextLng", "en");
  });
});

test("somebody signed in starts with what is theirs", async ({ page }) => {
  await rowsOf(page, {
    listings: [{ id: id(1), title: "Blue campervan", status: "for_sale" }],
    listing_offers: [],
    listing_transfers: [
      {
        id: id(2),
        listing_id: id(1),
        buyer_id: OTHER,
        seller_id: ID,
        buyer_confirmed: true,
        seller_confirmed: false,
        status: "pending",
        completed_at: null,
        listing: { title: "Blue campervan" },
      },
    ],
    travel_plans: [
      {
        id: id(3),
        title: "South Island",
        start_date: "2099-01-01",
        end_date: "2099-01-20",
      },
    ],
  });
  await page.route(
    (url) => url.pathname === "/rest/v1/applications",
    (route) =>
      route.fulfill({
        headers: CORS,
        json: route.request().url().includes("applicant_id")
          ? [
              {
                id: id(4),
                status: "ACCEPTED",
                job: { id: id(5), title: "Apple picker", company: "Orchard" },
              },
            ]
          : [
              { job: { id: id(6), title: "Hostel help" } },
              { job: { id: id(6), title: "Hostel help" } },
            ],
      })
  );
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "Your overview" })
    ).toBeInViewport();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("#boot-screen")).toHaveCount(0);

    await expect(page.getByTestId("todo-handover")).toHaveAttribute(
      "href",
      `/me/listings/${id(1)}`
    );
    await expect(page.getByTestId("todo-applicants")).toContainText(
      "New job applications: 2"
    );
    const mine = page.getByTestId("mine-applications");
    await expect(mine).toContainText("Apple picker");
    await expect(mine).toContainText("Accepted");
    await expect(
      width < 640 ? mine : mine.getByRole("link").last()
    ).toHaveAttribute("href", "/me/applications");
    await expect(page.getByTestId("mine-listings")).toContainText("For Sale");
    await expect(page.getByTestId("mine-plans")).toContainText("South Island");
    // Nothing borrowed, no empty box about it.
    await expect(page.getByTestId("mine-rentals")).toHaveCount(0);
    // The search and the rest of the portal are still there.
    await expect(page.locator("main").getByRole("searchbox")).toHaveCount(1);
    // A phone has the tabs for that.
    await expect(page.locator("#areas")).toBeVisible({ visible: width >= 640 });

    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    expect(await problems(page)).toEqual([]);
  }
  if (process.env.SCREENSHOTS) {
    for (const [name, width] of [
      ["desktop", 1280],
      ["phone", 390],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.screenshot({
        path: `${process.env.SCREENSHOTS}/member-${name}.png`,
        fullPage: true,
      });
    }
  }
});

test("a phone shows the whole overview without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await rowsOf(page, {
    listings: [
      {
        id: id(1),
        owner_id: ID,
        title: "Blue campervan",
        status: "for_sale",
        category: "camping_gear",
        condition: "good",
        description: "One season old",
        photos: [],
        created_at: "2026-12-01T10:00:00Z",
      },
    ],
    applications: [
      { id: id(4), status: "PENDING", job: { id: id(5), title: "Apple picker" } },
    ],
    travel_plans: [{ id: id(3), title: "South Island", start_date: null, end_date: null }],
  });
  await page.goto("/");
  await expect(page.getByTestId("todo-applicants")).toBeInViewport();
  for (const group of ["applications", "listings", "plans"]) {
    await expect(page.getByTestId(`mine-${group}`)).toBeInViewport();
  }

  // The first tab leads back from anywhere; the guides moved to the menu.
  const tabs = page.locator("nav.fixed");
  await expect(tabs.locator('[aria-current="page"]')).toHaveText("Overview");
  await page.goto("/me/listings");
  // The heading and the button share a row, the first advert is on the screen.
  await expect(page.getByTestId("vehicle-card").first()).toBeInViewport({
    ratio: 0.9,
  });
  expect(await problems(page)).toEqual([]);
  await tabs.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByTestId("member-board")).toBeVisible();
  await page.locator("nav.fixed button").click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Guides" })
  ).toBeVisible();
});

test("a new member sees where to begin", async ({ page }) => {
  await page.goto("/");
  const board = page.getByTestId("member-board");
  await expect(board).toContainText("as soon as you have some");
  await expect(board.getByRole("link", { name: "Offer a job" })).toHaveAttribute(
    "href",
    "/me/jobs/create"
  );
  await expect(board.getByRole("alert")).toHaveCount(0);
});

test("one part that fails does not hide the others", async ({ page }) => {
  await rowsOf(page, {
    listings: [{ id: id(1), title: "Blue campervan", status: "owned" }],
  });
  await page.route(
    (url) => url.pathname === "/rest/v1/jobs",
    (route) =>
      route.request().url().includes("author_id")
        ? route.fulfill({ status: 400, headers: CORS, json: { message: "no" } })
        : route.fallback()
  );
  await page.goto("/");
  const board = page.getByTestId("member-board");
  await expect(board.getByRole("alert")).toContainText("did not load");
  await expect(page.getByTestId("mine-listings")).toBeVisible();
});

/** Places of the member and of others: both come from one table. */
async function staysOf(page: Page, mine: unknown[], others: unknown[] | null) {
  await page.route(
    (url) => url.pathname === "/rest/v1/stay_offers",
    (route) => {
      const owner = new URL(route.request().url()).searchParams.get("owner_id");
      const json = owner === `eq.${ID}` ? mine : others;
      return json
        ? route.fulfill({ headers: CORS, json })
        : route.fulfill({ status: 400, headers: CORS, json: { message: "no" } });
    }
  );
}
const place = (n: number, title: string) => ({
  id: id(n),
  kind: n % 2 ? "work" : "free",
  title,
  town: "Nelson",
  country_code: "NZ",
});
const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

test("places to stay: my own, one that ends, and the newest of others", async ({
  page,
}) => {
  await staysOf(
    page,
    [
      { id: id(1), title: "Couch by the beach", listed_until: "2999-12-31", ended_at: null },
      { id: id(2), title: "Room for a week", listed_until: inDays(3), ended_at: null },
    ],
    [
      place(3, "Bed on an orchard with a very long name that does not fit"),
      place(4, "Tent in the garden"),
      place(5, "Van spot"),
    ]
  );
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("todo-stayEnding")).toContainText(
      "Room for a week"
    );
    await expect(page.getByTestId("todo-stayEnding")).toHaveAttribute(
      "href",
      `/stays/${id(2)}`
    );
    const mine = page.getByTestId("mine-stays");
    await expect(mine).toContainText("Couch by the beach");
    await expect(mine).toContainText(
      width < 640 ? "until 12/31" : "On the site until Dec 31, 2999"
    );
    const others = page.getByTestId("new-stays");
    await expect(others.getByRole("listitem")).toHaveCount(3);
    await expect(
      others.getByRole("link", { name: "All places" })
    ).toHaveAttribute("href", "/stays");
    // The whole row leads there, not only the name.
    const row = others.getByRole("listitem").nth(1);
    const link = row.getByRole("link");
    await expect(link).toHaveAttribute("href", `/stays/${id(4)}`);
    await expect(link).toContainText("Free · Nelson, New Zealand");
    expect((await link.boundingBox())?.width).toBe(
      (await row.boundingBox())?.width
    );
    expect((await others.boundingBox())?.height).toBeLessThan(260);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    expect(await problems(page)).toEqual([]);
  }
});

test("one place of mine opens from a phone at once", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await staysOf(
    page,
    [{ id: id(1), title: "Couch by the beach", listed_until: "2026-01-01", ended_at: null }],
    []
  );
  await page.goto("/");
  const mine = page.getByTestId("mine-stays");
  await expect(mine).toHaveAttribute("href", `/stays/${id(1)}`);
  await expect(mine).toContainText("Expired");
  await expect(page.getByTestId("todo-stayEnding")).toHaveCount(0);
  await expect(page.getByTestId("new-stays")).toHaveCount(0);
});

test("places of others that do not load leave the overview as it is", async ({
  page,
}) => {
  await staysOf(
    page,
    [{ id: id(1), title: "Couch by the beach", listed_until: "2999-12-31", ended_at: null }],
    null
  );
  await page.goto("/");
  await expect(
    page.getByTestId("member-board").getByRole("alert")
  ).toContainText("did not load");
  await expect(page.getByTestId("mine-stays")).toBeVisible();
  await expect(page.getByTestId("new-stays")).toHaveCount(0);
});

test("a deleted advert is not among my things", async ({ page }) => {
  await page.route(
    (url) =>
      url.pathname === "/rest/v1/listings" && url.searchParams.has("owner_id"),
    (route) => {
      const { searchParams } = new URL(route.request().url());
      const all = [
        { id: id(1), title: "Old rope", status: "deleted" },
        { id: id(2), title: "Good tent", status: "owned" },
      ];
      return route.fulfill({
        headers: CORS,
        json: all.filter(
          ({ status }) => searchParams.get("status") !== `neq.${status}`
        ),
      });
    }
  );
  await page.goto("/");
  await expect(page.getByText("Good tent")).toBeVisible();
  await expect(page.getByText("Old rope")).toHaveCount(0);
});
