import { expect, test } from "@playwright/test";
import { problems } from "./accessibility";
import { mockSite } from "./smoke-helpers";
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
