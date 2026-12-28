import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

/** What members open on a phone, filled with long names and texts. */
const uuid = (end: string) => `00000000-0000-4000-8000-0000000000${end}`;
const LISTING = uuid("21");
const JOB = uuid("41");
const STORY = uuid("51");
const OTHER = uuid("61");
const PLAN = uuid("a1");
const NAME = "Alexandra Konstantinopoulos-Papadopoulou";
const LONG =
  "Work starts at seven, the shared house is on the farm and the town is twenty minutes away by car.";
const TITLE = "Toyota Estima 2006 with a bed, a cooker and a long inspection";
const AT = "2026-12-01T09:00:00Z";
const other = { id: OTHER, name: NAME, email: `${"long.".repeat(9)}x@example.com` };
const conversations = ["71", "72"].map((end) => ({
  id: uuid(end),
  type: "LISTING",
  participant_ids: [ID, OTHER],
  topic_ref_type: "LISTING",
  topic_ref_id: LISTING,
  last_message: LONG,
  last_message_at: AT,
  created_at: AT,
}));

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 351, height: 800 });
  await mockSite(page);
  await signInMocked(page);
  await page.addInitScript(() => {
    localStorage.setItem("i18nextLng", "cs");
    localStorage.setItem("theme", "dark");
  });
  const one = (route: import("@playwright/test").Route, rows: object[]) => {
    const single = route.request().headers().accept?.includes("pgrst.object");
    return route.fulfill({ json: single ? rows[0] : rows });
  };
  await page.route("**/rpc/get_user_profile*", (route) =>
    route.fulfill({ json: [other] })
  );
  await page.route("**/rest/v1/conversations?*", (route) =>
    one(route, conversations)
  );
  await page.route("**/rest/v1/messages?*", (route) =>
    one(route, [
      {
        id: uuid("81"),
        conversation_id: conversations[0].id,
        sender_id: OTHER,
        text: LONG,
        created_at: AT,
      },
    ])
  );
  await page.route("**/rest/v1/listings?*", (route) =>
    one(route, [
      {
        id: LISTING,
        owner_id: ID,
        title: TITLE,
        description: LONG,
        category: "camping_gear",
        condition: "good",
        status: "for_sale",
        photos: [],
        created_at: AT,
        listing_sales: [
          { price: 8900, currency: "NZD", status: "active", is_active: true },
        ],
        listing_locations: [],
        listing_promotions: [
          { starts_at: "2020-01-01T00:00:00Z", ends_at: "2999-01-01T00:00:00Z" },
        ],
      },
    ])
  );
  await page.route("**/rest/v1/jobs?*", (route) =>
    one(route, [
      {
        id: JOB,
        author_id: ID,
        title: "Kiwi harvest",
        company: "Mock Orchard",
        description: LONG,
        location: "Hastings",
        tags: ["orchard"],
        status: "PUBLISHED",
        created_at: AT,
      },
    ])
  );
  await page.route("**/rest/v1/applications?*", (route) =>
    one(route, [
      {
        id: uuid("91"),
        job_id: JOB,
        applicant_id: OTHER,
        applicant: other,
        status: "PENDING",
        cover_letter: LONG,
        created_at: AT,
      },
    ])
  );
  await page.route("**/rpc/get_applicant_contacts*", (route) =>
    route.fulfill({ json: [{ applicant_id: OTHER, email: other.email }] })
  );
  await page.route("**/rest/v1/travel_logs?*", (route) =>
    one(route, [
      {
        id: STORY,
        user_id: ID,
        title: TITLE,
        content: LONG,
        location: "Hastings, New Zealand",
        visibility: "PUBLIC",
        photos: [],
        created_at: AT,
        updated_at: AT,
        kind: "article",
        language: "en",
        review_note: LONG,
        translations: { de: { title: LONG, content: `## ${LONG}\n- ${LONG}` } },
      },
    ])
  );
  await page.route("**/rpc/story_ratings*", (route) =>
    route.fulfill({ json: [{ log_id: STORY, up: 12, down: 3 }] })
  );
});

/** Added to the tables above for the plan of a trip somebody shared. */
async function mockPlan(page: Page) {
  await page.route("**/rest/v1/travel_plans?*", (route) => {
    const single = route.request().headers().accept?.includes("pgrst.object");
    const plan = {
      id: PLAN,
      owner_id: OTHER,
      title: TITLE,
      destinations: ["Queenstown"],
      participants: [ID, OTHER],
      visibility: "PRIVATE",
      itinerary: [],
      notes: LONG,
      created_at: AT,
      updated_at: AT,
    };
    return route.fulfill({ json: single ? plan : [plan] });
  });
  await page.route("**/rest/v1/travel_plan_members?*", (route) =>
    route.fulfill({
      json: [ID, OTHER].map((user_id) => ({
        plan_id: PLAN,
        user_id,
        role: "editor",
      })),
    })
  );
  await page.route("**/rest/v1/travel_plan_stops?*", (route) =>
    route.fulfill({
      json: [
        {
          id: uuid("a2"),
          plan_id: PLAN,
          position: 1,
          title: "Ferry",
          place: "Picton",
          note: LONG,
          // The database takes it, a browser does not.
          link: "https://[not-an-address",
        },
      ],
    })
  );
}

/** Texts of whatever ends beyond the screen or the card it is in. */
const outside = (page: Page) =>
  page.locator("main").evaluate((main) =>
    [...main.querySelectorAll("button, a, input, h1, h2, h3, p, span")]
      .filter((element) => {
        const { width, right } = element.getBoundingClientRect();
        const card = element.closest('[data-slot="card"]');
        const edge = card?.getBoundingClientRect().right ?? innerWidth;
        return width > 1 && right > Math.min(edge, innerWidth) + 1;
      })
      .map((element) => element.textContent)
  );

const pages: [string, string, string | RegExp][] = [
  ["the advert", `/marketplace/listings/${LISTING}`, TITLE],
  ["my adverts", "/me/listings", TITLE],
  ["applicants of a job", `/me/jobs/${JOB}`, NAME],
  ["a story", `/travel-logs/${STORY}`, TITLE],
  ["the stories of others", "/travel-logs", TITLE],
  ["my stories", "/user/travel-logs", TITLE],
  ["the form for a story", "/travel-logs/create", "Co píšete?"],
  ["the change of a story", `/travel-logs/${STORY}/edit`, "Přidat další jazyk"],
  ["the plan of a trip", `/travel/${PLAN}`, "Ferry"],
  ["my messages", "/me/messages", NAME],
];
for (const [name, path, text] of pages) {
  test(`a phone shows all of ${name}`, async ({ page }) => {
    await mockPlan(page);
    await page.goto(path);
    await expect(page.locator("main").getByText(text).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await outside(page)).toEqual([]);
    expect(await problems(page)).toEqual([]);
  });
}

test("stories can be told apart, and there is a way to write one", async ({
  page,
}) => {
  await page.goto("/travel-logs");
  const asked = page.waitForRequest((request) =>
    request.url().includes("kind=eq.article")
  );
  await page.getByRole("button", { name: "Články" }).click();
  await asked;
  await page.getByRole("link", { name: "Napsat příspěvek" }).click();
  await expect(page).toHaveURL(/\/travel-logs\/create$/);
  // What was typed is there after the phone dropped the page.
  await page.locator("#travel-log-title").fill("Sklizeň jablek");
  await page.reload();
  await expect(page.locator("#travel-log-title")).toHaveValue("Sklizeň jablek");
});

test("a paid advert is marked and priced in the reader's language", async ({
  page,
}) => {
  await page.goto(`/marketplace/listings/${LISTING}`);
  await expect(page.getByText("TOP · Zvýrazněný inzerát")).toBeVisible();
  await expect(page.getByText(/^8.900.NZ\$$/)).toBeVisible();
});

test("the field for writing is on the screen and does not send an empty message", async ({
  page,
}) => {
  await page.goto(`/me/messages?convId=${conversations[0].id}`);
  await expect(page.getByTestId("message")).toBeVisible();
  const field = page.getByLabel("Napište zprávu");
  const send = page.getByRole("button", { name: "Odeslat", exact: true });
  await expect(field).toBeInViewport({ ratio: 1 });
  // Not under the bar at the bottom either.
  await field.click({ trial: true });
  await expect(send).toBeDisabled();
  await field.fill("Ahoj");
  await expect(send).toBeEnabled();
  await expect(
    page.locator("main").getByRole("link", { name: TITLE })
  ).toHaveAttribute("href", `/marketplace/listings/${LISTING}`);
  expect(await problems(page)).toEqual([]);
});

test("the question about cookies does not cover the field for writing", async ({
  page,
}) => {
  await page.goto(`/me/messages?convId=${conversations[0].id}`);
  const banner = page.locator("[data-cookie-banner]");
  await expect(banner).toBeVisible();
  await page.getByLabel("Napište zprávu").click({ trial: true });
  const top = await page
    .locator("[data-message-composer]")
    .evaluate((form) => form.getBoundingClientRect().top);
  const box = await banner.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(top);
});

test("what was read on another device is not marked as unread", async ({
  page,
}) => {
  const [read, unread] = conversations;
  await page.route("**/rest/v1/conversations?*", (route) =>
    route.fulfill({
      json: [
        { ...read, last_message_sender_id: OTHER, unread_by: [] },
        { ...unread, last_message_sender_id: OTHER, unread_by: [ID] },
      ],
    })
  );
  await page.goto("/me/messages");
  const rows = page.getByTestId("conversation");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).not.toContainText("nepřečteno");
  await expect(rows.nth(1)).toContainText("nepřečteno");
});

test("a phone opens a conversation and goes back to the list", async ({
  page,
}) => {
  await page.goto("/me/messages");
  const list = page.getByTestId("conversation");
  const message = page.getByTestId("message");
  await expect(list).toHaveCount(2);
  await expect(message).toHaveCount(0);

  await list.first().click();
  await expect(message).toBeVisible();
  await expect(list.first()).toBeHidden();
  expect(await outside(page)).toEqual([]);

  await page.getByRole("button", { name: "Zpět" }).click();
  await expect(list.first()).toBeVisible();
  await expect(message).toHaveCount(0);

  // The button of the phone does the same.
  await list.first().click();
  await expect(message).toBeVisible();
  await page.goBack();
  await expect(list.first()).toBeVisible();
});

test("an unsent message stays with the person it was written to", async ({
  page,
}) => {
  const [first, second] = conversations;
  await page.goto(`/me/messages?convId=${first.id}`);
  const field = page.getByLabel("Napište zprávu");
  await field.fill("Jen pro tebe");
  await page.getByRole("button", { name: "Zpět" }).click();
  const list = page.getByTestId("conversation");
  await list.nth(1).click();
  await expect(page).toHaveURL(new RegExp(second.id));
  await expect(field).toHaveValue("");
  await page.goBack();
  await list.nth(0).click();
  await expect(field).toHaveValue("Jen pro tebe");
});

test("messages that did not load are not an empty list", async ({ page }) => {
  let broken = true;
  await page.route("**/rest/v1/conversations?*", (route) =>
    broken
      ? route.fulfill({ status: 403, json: { message: "403" } })
      : route.fallback()
  );
  await page.goto("/me/messages");
  const retry = page.getByRole("alert").getByRole("button");
  await expect(retry).toBeVisible();
  await expect(page.getByText("Zatím žádné konverzace")).toHaveCount(0);
  broken = false;
  await retry.click();
  await expect(page.getByTestId("conversation")).toHaveCount(2);
});

test("settings that did not load cannot be overwritten", async ({ page }) => {
  await page.route("**/rest/v1/user_settings?*", (route) =>
    route.fulfill({ status: 500, json: { message: "no" } })
  );
  await page.goto("/me/settings");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Uložit/ })).toHaveCount(0);
});

test("somebody invited to a trip is asked before leaving it", async ({
  page,
}) => {
  await mockPlan(page);
  let left = false;
  await page.route("**/rpc/leave_travel_plan", (route) => {
    left = true;
    return route.fulfill({ status: 204 });
  });
  await page.goto(`/travel/${PLAN}`);
  await page.getByRole("button", { name: "Opustit plán" }).click();
  const question = page.getByRole("dialog");
  await expect(question).toContainText("Opravdu chcete plán opustit?");
  expect(left).toBe(false);
  await question.getByRole("button", { name: "Opustit plán" }).click();
  await expect(page).toHaveURL(/\/travel$/);
  expect(left).toBe(true);
});

test("an applicant is not rejected by one tap", async ({ page }) => {
  await page.goto(`/me/jobs/${JOB}`);
  await page.getByRole("button", { name: "Odmítnout" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Opravdu chcete uchazeče odmítnout?"
  );
});

// German has the longest words of the sixteen languages.
for (const path of [
  "/me/listings",
  "/me/listings/create",
  "/me/jobs/create",
  "/me/profile",
  "/feedback",
]) {
  test(`${path} fits the narrowest phone in German`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.addInitScript(() => localStorage.setItem("i18nextLng", "de"));
    await page.route("**/rpc/get_my_profile*", (route) =>
      route.fulfill({ json: [{ ...other, id: ID, role: "USER" }] })
    );
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(
      page.locator("main button:visible").first()
    ).toBeVisible();
    expect(await outside(page)).toEqual([]);
  });
}

test("my adverts: a short badge, a way to add a photo, and kinds to choose from", async ({
  page,
}) => {
  const advert = (end: string, status: string, promoted = false) => ({
    id: uuid(end),
    owner_id: ID,
    title: TITLE,
    description: LONG,
    category: "vehicle",
    condition: "good",
    status,
    photos: [],
    created_at: AT,
    listing_sales: [
      { price: 145_000, currency: "CZK", status: "active", is_active: true },
    ],
    listing_locations: [],
    listing_promotions: promoted
      ? [{ starts_at: "2020-01-01T00:00:00Z", ends_at: "2999-01-01T00:00:00Z" }]
      : [],
  });
  await page.route("**/rest/v1/listings?*", (route) =>
    route.fulfill({
      json: [advert("21", "for_sale", true), advert("22", "sold")],
    })
  );
  await page.goto("/me/listings");
  const cards = page.getByTestId("vehicle-card");
  await expect(cards).toHaveCount(2);
  const badge = cards.first().getByText(/^TOP/);
  // One line, clear of the picture under it.
  expect((await badge.boundingBox())?.height).toBeLessThan(30);
  await expect(
    cards.first().getByRole("link", { name: "Přidat fotku" })
  ).toHaveAttribute("href", `/me/listings/${LISTING}`);
  // Nobody saves their own advert, and what is promoted needs no promoting.
  await expect(
    cards.first().getByRole("link", { name: "Zvýraznit" })
  ).toHaveCount(0);
  await expect(cards.first().getByRole("button")).toHaveCount(2);
  if (process.env.SCREENSHOTS) {
    await page.screenshot({
      path: `${process.env.SCREENSHOTS}/my-listings.png`,
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Prodáno 1" }).click();
  await expect(cards).toHaveCount(1);
  await expect(page.locator("footer")).not.toContainText("Vzhled", {
    useInnerText: true,
  });
  await expect(
    page.locator("footer").getByRole("link", { name: "Cookies" })
  ).toBeVisible();
  expect(await problems(page)).toEqual([]);
});
