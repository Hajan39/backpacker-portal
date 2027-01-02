import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { CORS, JOBS, mockSite } from "./smoke-helpers";
import { ID, signInMocked } from "./smoke-member";

const LISTING = "00000000-0000-4000-8000-0000000000b1";
const ORDER = "00000000-0000-4000-8000-0000000000c1";

test("who paid sees the result although Stripe sent no message", async ({
  page,
}) => {
  let payment = "pending";
  let stripeKnows = false;
  let fails = false;
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSite(page);
  await signInMocked(page);
  await page.route("**/rest/v1/boost_orders?*", (route) =>
    route.fulfill({
      json: [{ id: ORDER, listing_id: LISTING, session_id: "cs_1", payment }],
    })
  );
  await page.route("**/rest/v1/listings?*", (route) =>
    route.fulfill({
      json: {
        id: LISTING,
        owner_id: ID,
        title: "Plain tent",
        category: "camping_gear",
        status: "for_sale",
        listing_promotions:
          payment === "paid"
            ? [
                {
                  starts_at: "2020-01-01T00:00:00Z",
                  ends_at: "2999-01-01T00:00:00Z",
                },
              ]
            : [],
      },
    })
  );
  const asked: unknown[] = [];
  await page.route("**/api/boost", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({ json: { available: false } });
    }
    asked.push(route.request().postDataJSON());
    if (fails) {
      return route.fulfill({ status: 502, json: { error: "failed" } });
    }
    payment = stripeKnows ? "paid" : payment;
    return route.fulfill({ json: { payment } });
  });

  await page.goto(`/me/boost/${LISTING}?back=paid`);
  await expect(page.getByText("waiting for Stripe")).toBeVisible();
  expect(await problems(page)).toEqual([]);

  fails = true;
  await page.getByRole("button", { name: "Check the payment" }).click();
  await expect(page.getByRole("alert")).toBeVisible();

  fails = false;
  stripeKnows = true;
  await expect(page.getByText(/Promoted until .*(2998|2999)/)).toBeVisible();
  await expect(page.getByText("waiting for Stripe")).toHaveCount(0);
  expect(asked[0]).toEqual({ order: ORDER });
});

test("an employer pays for a job after reading the conditions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await mockSite(page);
  await signInMocked(page);
  const job = { ...JOBS[0], author_id: ID, source: null };
  await page.route("**/rest/v1/jobs?*", (route) =>
    route.fulfill({
      headers: CORS,
      json: route.request().headers().accept?.includes("pgrst.object")
        ? job
        : [job],
    })
  );
  const bought: unknown[] = [];
  await page.route("**/api/boost", (route) => {
    if (route.request().method() === "GET") {
      const offer = { test: false, amount: 99_000, currency: "CZK", days: 30, vat: "none" };
      return route.fulfill({ json: { available: false, job: offer } });
    }
    const body = route.request().postDataJSON();
    if (body.quote) {
      const half = body.code === "START";
      return route.fulfill({
        json: {
          test: false,
          amount: half ? 49_500 : 99_000,
          full_amount: 99_000,
          percent: half ? 50 : 0,
          currency: "CZK",
          days: 30,
          vat: "none",
          code_ok: half || !body.code,
          ...(body.code === "TOOMANY" && { code_wait: true }),
          codes: true,
        },
      });
    }
    bought.push(body);
    return route.fulfill({ status: 409, json: { error: "already_promoted" } });
  });
  await page.goto("/me/jobs");
  await page.getByRole("link", { name: "Promote", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/me/boost/job/${job.id}$`));
  await expect(page.getByRole("heading", { name: job.title })).toBeVisible();
  await expect(page.getByText("for 30 days in a separate box above the job results")).toBeVisible();
  const pay = page.getByRole("button", { name: "Pay CZK 990.00" });
  await expect(pay).toBeDisabled();
  const code = page.getByLabel("Discount code");
  await code.fill("WRONG");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("alert")).toHaveText("This code is not valid.");
  await code.fill("TOOMANY");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "This is too much for now. Please try again later."
  );
  await expect(pay).toBeVisible();
  await code.fill("START");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("Discount 50%")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  // What a consumer has to know before paying.
  await expect(page.getByText("you can withdraw within 14 days")).toContainText(
    "support@backpackerportal.com"
  );
  await expect(page.getByRole("main").getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/legal/terms-of-service");
  await page.getByRole("checkbox", { name: "I cannot withdraw once it is over" }).check();
  expect(await problems(page)).toEqual([]);
  await page.getByRole("button", { name: "Pay CZK 495.00" }).click();
  await expect(page.getByRole("alert")).toHaveText("This job is already promoted.");
  expect(bought).toEqual([{ job: job.id, code: "START", amount: 49_500, agreed: true }]);
});
