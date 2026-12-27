import { expect, type Page, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

/* The budget and the rides of a trip, for its owner, a guest and on a phone. */

const uuid = (end: string) => `00000000-0000-4000-8000-0000000000${end}`;
const PLAN = uuid("a1");
const AT = "2026-12-01T10:00:00Z";
const DAY = 86_400_000;
const inDays = (days: number) =>
  new Date(Date.now() + days * DAY).toISOString().slice(0, 10);

const ride = (end: string, to_town: string, more = {}) => ({
  id: uuid(end),
  driver_id: uuid("99"),
  from_town: "Christchurch",
  to_town,
  country_code: "NZ",
  departure_date: inDays(9),
  departure_time: "09:00:00",
  seats: 3,
  seats_taken: 1,
  contribution: 12.5,
  currency: "NZD",
  note: null,
  cancelled_at: null,
  created_at: AT,
  ...more,
});
const budget = {
  plan_id: PLAN,
  currency: "NZD",
  total: 2400,
  per_person: 1200,
  split: "equal",
  shared_costs: "Fuel and huts",
  own_costs: null,
  deposit: null,
  deposit_due: null,
  settling: "Account 123",
  note: null,
  in_links: false,
  updated_at: AT,
};

async function mockTrip(page: Page, owner: boolean, stored: object[] = [budget]) {
  await page.route("**/rest/v1/travel_plans?*", (route) => {
    const plan = {
      id: PLAN,
      owner_id: owner ? ID : uuid("98"),
      title: "South Island",
      destinations: ["Queenstown"],
      visibility: "PRIVATE",
      notes: null,
      start_date: null,
      end_date: null,
      created_at: AT,
      updated_at: AT,
    };
    const single = route.request().headers().accept?.includes("pgrst.object");
    return route.fulfill({ json: single ? plan : [plan] });
  });
  await page.route("**/rest/v1/travel_plan_members?*", (route) =>
    route.fulfill({
      json: owner ? [] : [{ plan_id: PLAN, user_id: ID, role: "viewer" }],
    })
  );
  await page.route("**/rest/v1/travel_plan_budgets?*", (route) =>
    route.fulfill({ json: stored })
  );
  await page.route("**/rest/v1/travel_plan_rides?*", (route) =>
    route.fulfill({
      json: [
        { ride_id: uuid("b3"), in_links: true, ride: null },
        {
          ride_id: uuid("b2"),
          in_links: false,
          ride: ride("b2", "Picton", { cancelled_at: AT }),
        },
        {
          ride_id: uuid("b1"),
          in_links: false,
          ride: ride("b1", "Nelson", { departure_date: inDays(3) }),
        },
      ],
    })
  );
  await page.route("**/rest/v1/rides?*", (route) =>
    route.fulfill({ json: [ride("b1", "Nelson"), ride("b4", "Wanaka")] })
  );
}

/** What the page sends to a function of the database. */
async function calls(page: Page, name: string) {
  const bodies: Record<string, unknown>[] = [];
  await page.route(`**/rpc/${name}`, (route) => {
    bodies.push(route.request().postDataJSON());
    return route.fulfill({ status: 204 });
  });
  return bodies;
}

test.beforeEach(async ({ page }) => {
  await mockSite(page);
  await signInMocked(page);
});

test("the owner writes a budget", async ({ page }) => {
  await mockTrip(page, true, []);
  const saved = await calls(page, "save_plan_budget");
  await page.goto(`/travel/${PLAN}`);
  await page.getByRole("button", { name: "Write a budget" }).click();
  const form = page.getByTestId("budget-form");
  await form.getByLabel("Total for everybody").fill("a lot");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByRole("alert")).toContainText("Enter an amount");
  expect(saved).toEqual([]);

  await form.getByLabel("Total for everybody").fill("1 200,50");
  await form.getByLabel("How you settle").fill("Account 123");
  await form.getByLabel("Show the budget in links to read").click();
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  expect(saved).toEqual([
    expect.objectContaining({
      p_plan: PLAN,
      p_seen: null,
      p_total: 1200.5,
      p_settling: "Account 123",
      p_in_links: true,
    }),
  ]);
});

test("an owner who is late hears that the budget changed", async ({ page }) => {
  await mockTrip(page, true);
  await page.route("**/rpc/save_plan_budget", (route) =>
    route.fulfill({ status: 409, json: { code: "PT409", message: "Changed" } })
  );
  await page.goto(`/travel/${PLAN}`);
  await page.getByRole("button", { name: "Edit: Trip budget" }).click();
  const form = page.getByTestId("budget-form");
  await form.getByLabel("Note").fill("Mine");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  await expect(form.getByLabel("Note")).toHaveValue("Mine");
});

test("the owner adds a ride, shows it in links and takes one off", async ({
  page,
}) => {
  await mockTrip(page, true);
  const saved = await calls(page, "set_plan_ride");
  await page.goto(`/travel/${PLAN}`);
  const rows = page.getByTestId("plan-ride");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("Christchurch → Nelson");
  await expect(rows.nth(0)).toContainText("12.50");
  await expect(rows.nth(1)).toContainText("Picton");
  await expect(rows.nth(1).getByRole("switch")).toHaveCount(0);
  await expect(rows.nth(2)).toContainText("no longer available");

  await rows.nth(0).getByRole("switch").click();
  await expect.poll(() => saved).toHaveLength(1);
  await rows.nth(2).getByRole("button", { name: /Take off/ }).click();
  await expect.poll(() => saved).toHaveLength(2);

  await page.getByRole("button", { name: "Add a ride" }).click();
  const dialog = page.getByRole("dialog");
  const found = dialog.getByTestId("ride-to-pick");
  await expect(found.nth(0)).toContainText("On the plan");
  await dialog.getByRole("button", { name: /Wanaka/ }).click();
  await expect
    .poll(() => saved)
    .toEqual([
      { p_plan: PLAN, p_ride: uuid("b1"), p_in_links: true },
      { p_plan: PLAN, p_ride: uuid("b3"), p_in_links: null },
      { p_plan: PLAN, p_ride: uuid("b4"), p_in_links: false },
    ]);
  expect(await problems(page)).toEqual([]);
});

test("others on the plan read both and change neither", async ({ page }) => {
  await mockTrip(page, false);
  await page.goto(`/travel/${PLAN}`);
  await expect(page.getByTestId("trip-budget")).toContainText("Account 123");
  await expect(page.getByTestId("plan-ride")).toHaveCount(3);
  await expect(page.getByRole("button", { name: /Take off/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add a ride" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Trip budget/ })).toHaveCount(0);
  expect(await problems(page)).toEqual([]);
});

const shared = {
  title: "South Island",
  start_date: null,
  end_date: null,
  destinations: [],
  notes: null,
  by: "Ana",
  expires_at: "2027-01-01T10:00:00Z",
  changed_at: AT,
  stops: [],
};

test("others are told that the plan has no rides, not that a search failed", async ({
  page,
}) => {
  await mockTrip(page, false);
  await page.route("**/rest/v1/travel_plan_rides?*", (route) =>
    route.fulfill({ json: [] })
  );
  await page.goto(`/travel/${PLAN}`);
  await expect(page.getByText("No rides on this plan yet.")).toBeVisible();
  await expect(page.getByText("No rides found")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add a ride" })).toHaveCount(0);
});

test("a link shows what the owner chose", async ({ page }) => {
  const { settling: _, ...open } = budget;
  await page.route("**/rpc/shared_trip", (route) =>
    route.fulfill({
      json: { ...shared, budget: open, rides: [ride("b1", "Nelson")] },
    })
  );
  await page.goto("/trip#secret");
  await expect(page.getByTestId("trip-budget")).toContainText("Fuel and huts");
  await expect(page.getByTestId("shared-rides")).toContainText("Nelson");
  expect(await problems(page)).toEqual([]);
});

test("a link of an older database still opens", async ({ page }) => {
  await page.route("**/rpc/shared_trip", (route) =>
    route.fulfill({ json: shared })
  );
  await page.goto("/trip#secret");
  await expect(
    page.getByRole("heading", { name: "South Island" })
  ).toBeVisible();
  await expect(page.getByTestId("trip-budget")).toHaveCount(0);
});

test("long words fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "de"));
  await mockTrip(page, true);
  await page.goto(`/travel/${PLAN}`);
  await page.getByRole("button", { name: /Reisebudget/ }).click();
  await expect(page.getByTestId("budget-form")).toBeVisible();
  const wide = () =>
    page.evaluate(() => {
      const box = document.querySelector("[role=dialog]") ?? document.body;
      return [...box.querySelectorAll("*")]
        .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
        .map((e) => e.outerHTML.slice(0, 120));
    });
  expect(await wide()).toEqual([]);
  await page.getByRole("button", { name: "Mitfahrt hinzufügen" }).click();
  await expect(page.getByTestId("ride-to-pick").first()).toBeVisible();
  expect(await wide()).toEqual([]);
});
