import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import Stripe from "stripe";
import { boost } from "../../api/_boost";
import { problems } from "./accessibility";
import {
  anonymous,
  expectClean,
  makeAdmin,
  type Member,
  member,
  must,
  newListing,
  service,
  signIn,
} from "./signed-in-helpers";

/* The real database and our server; only Stripe is played. No money moves. */

const SECRET = "whsec_for_this_test";
const SITE = "https://site.test/api/boost";
const network = globalThis.fetch;

type Session = {
  id: string;
  order: string;
  state: "open" | "paid" | "refunded";
  live: boolean;
};
const sessions = new Map<string, Session>();

const asStripe = ({ id, order, state, live }: Session) => ({
  id,
  object: "checkout.session",
  url: `https://checkout.stripe.test/${id}`,
  status: state === "open" ? "open" : "complete",
  payment_status: state === "open" ? "unpaid" : "paid",
  amount_total: 9900,
  currency: "czk",
  livemode: live,
  metadata: { order },
  payment_intent:
    state === "open"
      ? null
      : {
          id: `pi_${id}`,
          status: "succeeded",
          latest_charge: {
            disputed: false,
            refunded: state === "refunded",
            amount_refunded: state === "refunded" ? 9900 : 0,
          },
        },
});

function playStripe(url: URL, body: unknown): Response {
  const id = url.pathname.split("/")[4];
  let session = id ? sessions.get(id) : undefined;
  if (!id) {
    const form = new URLSearchParams(
      body instanceof Uint8Array ? new TextDecoder().decode(body) : String(body)
    );
    const order = form.get("metadata[order]") ?? "";
    session = {
      id: `cs_${order}`,
      order,
      state: "open",
      live: process.env.BOOST_LIVE === "1",
    };
    sessions.set(session.id, sessions.get(session.id) ?? session);
  }
  return Response.json(session ? asStripe(session) : {}, {
    status: session ? 200 : 404,
  });
}

test.beforeEach(() => {
  Object.assign(process.env, {
    STRIPE_SECRET_KEY: "sk_live_played",
    STRIPE_WEBHOOK_SECRET: SECRET,
    BOOST_VAT: "none",
    BOOST_LIVE: "1",
  });
  globalThis.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    return url.hostname === "api.stripe.com"
      ? Promise.resolve(playStripe(url, init?.body))
      : network(input, init);
  };
});
test.beforeAll(async () => {
  // The prices of a new database, with jobs on sale as well.
  await must(
    service()
      .from("boost_prices")
      .update({ amount: 9900, on_sale: true })
      .in("kind", ["listing", "job"])
      .select("kind")
  );
});
test.afterEach(() => {
  globalThis.fetch = network;
});

async function buy(
  who: Member,
  id: string,
  kind: "listing" | "job" = "listing"
): Promise<Response> {
  const { data } = await who.db.auth.getSession();
  return boost(
    new Request(SITE, {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session?.access_token}` },
      body: JSON.stringify({ [kind]: id, agreed: true, amount: 9900 }),
    })
  );
}

async function tell(session: Session, type: string, id = randomUUID()) {
  const payload = JSON.stringify({
    id: `evt_${id}`,
    object: "event",
    type,
    livemode: session.live,
    data: { object: { id: session.id, metadata: { order: session.order } } },
  });
  const answer = await boost(
    new Request(SITE, {
      method: "POST",
      headers: {
        "stripe-signature": new Stripe(
          "sk_test_x"
        ).webhooks.generateTestHeaderString({ payload, secret: SECRET }),
      },
      body: payload,
    })
  );
  expect(answer.status).toBe(200);
}

const sessionOf = (url: string): Session => {
  const found = sessions.get(new URL(url).pathname.slice(1));
  expect(found).toBeTruthy();
  return found as Session;
};
const promotions = async (listing: string) =>
  must(
    anonymous()
      .from("listing_promotions")
      .select("starts_at, ends_at")
      .eq("listing_id", listing)
  );
const tent = (who: Member) =>
  newListing(who, {
    title: `Tent ${randomUUID().slice(0, 8)}`,
    category: "camping_gear",
    price: 80,
  });

test("only a confirmed payment promotes, and a refund ends it", async () => {
  const [seller, stranger] = [await member("Seller"), await member("Other")];
  const listing = await tent(seller);
  expect((await buy(stranger, listing)).status).toBe(409);

  const { url } = await (await buy(seller, listing)).json();
  // A second click leads to the same payment.
  expect((await (await buy(seller, listing)).json()).url).toBe(url);
  const session = sessionOf(url);
  expect(await promotions(listing)).toEqual([]);

  // A message alone is not enough: Stripe says it is still open.
  await tell(session, "checkout.session.completed");
  expect(await promotions(listing)).toEqual([]);

  session.state = "paid";
  const id = randomUUID();
  await Promise.all([
    tell(session, "checkout.session.completed", id),
    tell(session, "checkout.session.completed", id),
    tell(session, "checkout.session.async_payment_succeeded"),
  ]);
  const [running, ...more] = await promotions(listing);
  expect(more).toEqual([]);
  const days =
    (Date.parse(running.ends_at) - Date.parse(running.starts_at)) / 86_400_000;
  expect(days).toBeCloseTo(7, 1);
  expect((await buy(seller, listing)).status).toBe(409);

  // Withdrawn from sale: not promoted, although it is paid.
  const setStatus = (status: string) =>
    must(
      service()
        .from("listings")
        .update({ status })
        .eq("id", listing)
        .select("id")
    );
  await setStatus("owned");
  expect(await promotions(listing)).toEqual([]);
  await setStatus("for_sale");
  expect(await promotions(listing)).toHaveLength(1);

  session.state = "refunded";
  await tell(session, "charge.refunded");
  expect(await promotions(listing)).toEqual([]);
});

test("the buyer learns the result even if Stripe sends no message", async () => {
  const [seller, stranger] = [await member("Seller"), await member("Other")];
  const listing = await tent(seller);
  const session = sessionOf((await (await buy(seller, listing)).json()).url);
  session.state = "paid";
  const askAs = async (who: Member) => {
    const { data } = await who.db.auth.getSession();
    return boost(
      new Request(SITE, {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session?.access_token}` },
        body: JSON.stringify({ order: session.order }),
      })
    );
  };
  expect((await askAs(stranger)).status).toBe(403);
  expect(await promotions(listing)).toEqual([]);
  const answers = await Promise.all([askAs(seller), askAs(seller)]);
  for (const answer of answers) {
    expect(await answer.json()).toEqual({ payment: "paid" });
  }
  expect(await promotions(listing)).toHaveLength(1);
});

test("nobody writes orders or promotions, or reads those of others", async () => {
  const [seller, stranger] = [await member("Seller"), await member("Other")];
  const listing = await tent(seller);
  await buy(seller, listing);
  const own = await must(seller.db.from("boost_orders").select("id, payment"));
  expect(own).toHaveLength(1);
  expect(await must(stranger.db.from("boost_orders").select("id"))).toEqual([]);
  expect((await anonymous().from("boost_orders").select("id")).error?.code).toBe(
    "42501"
  );
  for (const who of [seller, stranger]) {
    const tries = [
      who.db.from("boost_orders").update({ payment: "paid" }).eq("id", own[0].id),
      who.db.from("listing_promotions").insert({
        listing_id: listing,
        order_id: own[0].id,
        live: true,
        starts_at: "2026-01-01",
        ends_at: "2999-01-01",
      }),
      who.db.from("listing_promotions").select("order_id"),
      who.db.rpc("settle_boost_order", {
        p_order: own[0].id,
        p_payment: "paid",
        p_session: "x",
        p_intent: "x",
        p_amount: 9900,
        p_currency: "czk",
        p_live: true,
      }),
      who.db.rpc("buy_boost", {
        p_owner: who.id,
        p_kind: "listing",
        p_item: listing,
        p_code: "",
        p_live: true,
        p_amount: 0,
      }),
      who.db.from("boost_discounts").select("code"),
      who.db.from("boost_prices").update({ amount: 100 }).eq("kind", "job"),
      who.db.rpc("open_boost_order", {
        p_owner: who.id,
        p_listing: listing,
        p_days: 7,
        p_amount: 1,
        p_currency: "CZK",
        p_live: true,
      }),
    ];
    for (const refused of await Promise.all(tries)) {
      expect(refused.error?.code).toBe("42501");
    }
  }
  expect(await must(stranger.db.from("boost_events").select("id"))).toEqual([]);
});

test("a trial is for moderators and guests do not see it", async () => {
  process.env.STRIPE_SECRET_KEY = "sk_test_played";
  process.env.BOOST_LIVE = "";
  const seller = await member("Moderator");
  const listing = await tent(seller);
  expect((await buy(seller, listing)).status).toBe(403);
  makeAdmin(seller.id);
  const { url } = await (await buy(seller, listing)).json();
  const session = sessionOf(url);
  session.state = "paid";
  await tell(session, "checkout.session.completed");
  expect(await promotions(listing)).toEqual([]);
  const mine = await must(
    seller.db
      .from("listing_promotions")
      .select("live")
      .eq("listing_id", listing)
  );
  expect(mine).toEqual([{ live: false }]);
});

test("the seller sees the conditions before the price is paid", async ({
  browser,
}) => {
  const seller = await member("Seller");
  const listing = await tent(seller);
  const page = await signIn(browser, seller);
  await page.route("**/api/boost", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({
          json: {
            available: true,
            test: false,
            amount: 9900,
            currency: "CZK",
            days: 7,
            vat: "none",
          },
        })
      : route.fulfill({
          json: {
            url: `/me/boost/${listing}?back=paid`,
            test: false,
            amount: 9900,
            full_amount: 9900,
            percent: 0,
            currency: "CZK",
            days: 7,
            vat: "none",
            code_ok: true,
            codes: false,
          },
        })
  );
  await page.goto("/me/listings");
  await page.getByRole("link", { name: "Promote" }).click();
  const pay = page.getByRole("button", { name: "Pay CZK 99.00" });
  await expect(pay).toBeDisabled();
  await expect(page.getByText("It does not renew.")).toBeVisible();
  await expect(page.getByText("not a VAT payer")).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.getByRole("checkbox").check();

  // Coming back from Stripe proves nothing; the page waits for the server.
  const { url } = await (await buy(seller, listing)).json();
  await pay.click();
  await expect(page.getByText("waiting for Stripe")).toBeVisible();
  const session = sessionOf(url);
  session.state = "paid";
  await tell(session, "checkout.session.completed");
  await expect(page.getByText("Promoted until")).toBeVisible();
  await page.goto("/marketplace/listings");
  await expect(
    page.getByRole("region", { name: "Promoted adverts" })
  ).toBeVisible();
  expectClean(page);
});

test("a moderator sees the orders and what needs attention", async ({
  browser,
}) => {
  const [seller, moderator] = [await member("Seller"), await member("Mod")];
  makeAdmin(moderator.id);
  const listing = await tent(seller);
  const { url } = await (await buy(seller, listing)).json();
  await must(
    service()
      .from("listings")
      .update({ status: "owned" })
      .eq("id", listing)
      .select("id")
  );
  const session = sessionOf(url);
  session.state = "paid";
  await tell(session, "checkout.session.completed");
  const page = await signIn(browser, moderator);
  await page.goto("/admin/boosts");
  const order = page
    .getByTestId("boost-order")
    .filter({ hasText: session.order });
  await expect(order).toContainText("inzerát nebyl v prodeji");
  await expect(order).toContainText("vraťte peníze");
  expect(await problems(page)).toEqual([]);
  expectClean(page);
});

test("a job is highlighted once it is paid, until the money goes back", async () => {
  const [employer, stranger] = [await member("Employer"), await member("Other")];
  const { id } = await must(
    employer.db
      .from("jobs")
      .insert({
        author_id: employer.id,
        title: "Paid picking",
        company: "Orchard",
        location: "Nelson, New Zealand",
        salary: 25,
        description: "Outdoors.",
        category: "farm",
        duration: "1-3",
      })
      .select("id")
      .single()
  );
  const promoted = () =>
    must(anonymous().from("job_promotions").select("job_id").eq("job_id", id));
  expect((await buy(stranger, id, "job")).status).toBe(409);
  const { url } = await (await buy(employer, id, "job")).json();
  expect((await (await buy(employer, id, "job")).json()).url).toBe(url);
  const session = sessionOf(url);
  await tell(session, "checkout.session.completed");
  expect(await promoted()).toEqual([]);

  session.state = "paid";
  await Promise.all([
    tell(session, "checkout.session.completed"),
    tell(session, "checkout.session.async_payment_succeeded"),
  ]);
  expect(await promoted()).toHaveLength(1);
  expect((await buy(employer, id, "job")).status).toBe(409);
  // Neither the buyer nor somebody else writes it, or learns the order.
  for (const who of [employer, stranger]) {
    const tries = [
      who.db.from("job_promotions").insert({ job_id: id, ends_on: "2999-01-01" }),
      who.db.from("job_promotions").select("order_id"),
      who.db.rpc("open_job_boost_order", {
        p_owner: who.id,
        p_job: id,
        p_days: 30,
        p_amount: 1,
        p_currency: "CZK",
        p_live: true,
      }),
    ];
    for (const refused of await Promise.all(tries)) {
      expect(refused.error?.code).toBe("42501");
    }
  }
  session.state = "refunded";
  await tell(session, "charge.refunded");
  expect(await promoted()).toEqual([]);
});
