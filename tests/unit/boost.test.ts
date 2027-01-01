import Stripe from "stripe";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OPERATOR } from "../../api/_site";
import handler from "../../api/newsletter";

/* The real library of Stripe signs and reads; only the network is replaced. */

const LISTING = "00000000-0000-4000-8000-0000000000b1";
const MEMBER = "00000000-0000-4000-8000-0000000000aa";
const ORDER = {
  id: "00000000-0000-4000-8000-0000000000c1",
  listing_id: LISTING,
  owner_id: MEMBER,
  payment: "pending",
  title: "Tent",
  days: 7,
  amount: 9900,
  currency: "CZK",
  live: true,
  session_id: "cs_1" as string | null,
  created_at: "2026-12-25T10:00:00Z",
};
const LISTING_PRICE = { kind: "listing", amount: 9900, currency: "CZK", days: 7 };
const QUOTE = {
  amount: 4950,
  full_amount: 9900,
  percent: 50,
  currency: "CZK",
  days: 7,
  code_ok: true,
  codes: true,
};
const SECRET = "whsec_for_this_test";
const RESEND = "https://api.resend.com/";

type Call = { url: string; body: string; headers: Headers };
let calls: Call[];
let role: string;
let blocks: { until: string | null }[];
let seen: object[];
let prices: object[];
let quoted: object[];
let tries: number;
let refusal: { status: number; message: string } | null;
let session: Record<string, unknown>;
let disputes: { status: string }[];
let unconfirmed: boolean;
let mailWorks: boolean;

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function answer(url: string, method: string): Response {
  if (url.includes("/auth/v1/user")) {
    return reply({ id: MEMBER });
  }
  if (url.includes("/rest/v1/users")) {
    return reply([{ role, email: "buyer@example.test" }]);
  }
  if (url.includes("/rest/v1/account_blocks")) {
    return reply(blocks);
  }
  if (url.includes("/rest/v1/boost_events")) {
    return reply(seen);
  }
  if (url.includes("/rest/v1/boost_prices")) {
    return reply(prices);
  }
  if (url.includes("/rpc/count_write")) {
    tries -= 1;
    return tries < 0
      ? reply({ code: "PT429", message: "too_many_writes" }, 429)
      : new Response(null, { status: 204 });
  }
  if (url.includes("/rpc/boost_quote")) {
    return reply(quoted);
  }
  if (url.includes("/rpc/buy_boost")) {
    return refusal
      ? reply({ message: refusal.message }, refusal.status)
      : reply(ORDER);
  }
  if (url.includes("/rpc/settle_boost_order")) {
    return reply("paid");
  }
  if (url.includes("confirmation_sent_at=is.null")) {
    const first = unconfirmed;
    unconfirmed = false;
    return reply(first ? [ORDER] : []);
  }
  if (url.includes("/rest/v1/boost_orders")) {
    return reply(method === "GET" ? [ORDER] : null);
  }
  if (url.includes("/rest/v1/member_contact")) {
    return reply([{ language: "cs" }]);
  }
  if (url.includes("/rest/v1/mail_texts")) {
    return reply([]);
  }
  if (url.startsWith(RESEND)) {
    return mailWorks ? reply({ data: [{}] }) : reply({ name: "down" }, 500);
  }
  if (url.includes("/v1/disputes")) {
    return reply({ object: "list", data: disputes });
  }
  if (url.includes("/v1/checkout/sessions")) {
    return reply(session);
  }
  throw new Error(`Unexpected request: ${method} ${url}`);
}

beforeEach(() => {
  calls = [];
  role = "TRAVELER";
  blocks = [];
  seen = [];
  refusal = null;
  tries = 100;
  prices = [LISTING_PRICE];
  quoted = [QUOTE];
  disputes = [];
  unconfirmed = true;
  mailWorks = true;
  Object.assign(ORDER, { owner_id: MEMBER, payment: "pending", amount: 9900 });
  session = {
    id: "cs_1",
    url: "https://checkout.stripe.test/cs_1",
    status: "complete",
    payment_status: "paid",
    amount_total: 9900,
    currency: "czk",
    livemode: true,
    metadata: { order: ORDER.id },
    payment_intent: {
      id: "pi_1",
      status: "succeeded",
      latest_charge: { refunded: false, disputed: false, amount_refunded: 0 },
    },
  };
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_x");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("BOOST_VAT", "none");
  vi.stubEnv("BOOST_LIVE", "1");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const url = String(input);
      const body =
        init.body instanceof Uint8Array
          ? new TextDecoder().decode(init.body)
          : String(init.body ?? "");
      calls.push({ url, body, headers: new Headers(init.headers) });
      return answer(url, init.method ?? "GET");
    })
  );
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const URL_OF = "https://preview.test/api/newsletter?do=boost";
const post = (body: string, headers: Record<string, string>) =>
  handler(new Request(URL_OF, { method: "POST", body, headers }));
const ask = (body: object) =>
  post(JSON.stringify(body), { authorization: "Bearer token" });
const offer = async () => (await handler(new Request(URL_OF))).json();
const sentTo = (name: string) =>
  JSON.parse(calls.find(({ url }) => url.includes(`/rpc/${name}`))?.body ?? "null");
const settled = () =>
  calls
    .filter(({ url }) => url.includes("settle_boost_order"))
    .map(({ body }) => JSON.parse(body));

function message(type: string, object: object, extra: object = {}) {
  const payload = JSON.stringify({
    id: "evt_1",
    object: "event",
    type,
    livemode: true,
    data: { object },
    ...extra,
  });
  return {
    payload,
    signature: new Stripe("sk_test_x").webhooks.generateTestHeaderString({
      payload,
      secret: SECRET,
    }),
  };
}
const deliver = ({ payload, signature }: ReturnType<typeof message>) =>
  post(payload, { "stripe-signature": signature });
const PAID = () =>
  message("checkout.session.completed", {
    id: "cs_1",
    metadata: { order: ORDER.id },
  });

it("is off until everything is set", async () => {
  expect(await offer()).toEqual({
    available: true,
    test: false,
    amount: 9900,
    currency: "CZK",
    days: 7,
    vat: "none",
  });
  for (const name of [
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "BOOST_VAT",
    "BOOST_LIVE",
  ]) {
    const before = process.env[name];
    vi.stubEnv(name, "");
    expect(await offer(), name).toEqual({ available: false });
    expect((await ask({ listing: LISTING, agreed: true, amount: 9900 })).status).toBe(503);
    vi.stubEnv(name, before);
  }
  // What is not switched on in the administration does not come back.
  prices = [];
  expect(await offer()).toEqual({ available: false });
});

it("offers nothing when the prices cannot be read", async () => {
  vi.mocked(fetch).mockRejectedValueOnce(new Error("down"));
  expect(await offer()).toEqual({ available: false });
});

it("sells a job for its own price, whether adverts are on sale or not", async () => {
  const JOB = "00000000-0000-4000-8000-0000000000d1";
  prices = [{ kind: "job", amount: 99_000, currency: "CZK", days: 30 }];
  expect(await offer()).toEqual({
    available: false,
    job: { test: false, amount: 99_000, currency: "CZK", days: 30, vat: "none" },
  });
  expect((await ask({ job: JOB })).status).toBe(400);
  expect((await ask({ job: "x", agreed: true, amount: 1 })).status).toBe(400);
  expect((await ask({ job: JOB, agreed: true, amount: 99_000 })).status).toBe(200);
  expect(sentTo("buy_boost")).toEqual({
    p_owner: MEMBER,
    p_kind: "job",
    p_item: JOB,
    p_code: null,
    p_live: true,
    p_amount: 99_000,
  });
  const created = calls.find(({ url }) => new URL(url).hostname === "api.stripe.com");
  const form = new URLSearchParams(created?.body);
  expect(form.get("line_items[0][price_data][product_data][name]")).toContain(
    "Promoted job"
  );
  expect(form.get("success_url")).toBe(
    `https://www.backpackerportal.com/me/boost/job/${JOB}?back=paid`
  );
});

it("tells the member their price, with a code or without", async () => {
  const answer = await ask({ listing: LISTING, quote: true, code: "START" });
  expect(await answer.json()).toEqual({ test: false, vat: "none", ...QUOTE });
  expect(sentTo("boost_quote")).toEqual({
    p_owner: MEMBER,
    p_kind: "listing",
    p_item: LISTING,
    p_code: "START",
    p_live: true,
  });
  expect(sentTo("buy_boost")).toBeNull();
  quoted = [];
  expect((await ask({ listing: LISTING, quote: true })).status).toBe(409);
});

it("tries no more codes once a member has guessed too often", async () => {
  tries = 1;
  await ask({ listing: LISTING, quote: true, code: "GUESS1" });
  expect(sentTo("count_write")).toMatchObject({
    p_writer: MEMBER,
    p_action: "boost_code",
  });
  calls = [];
  const quote = await ask({ listing: LISTING, quote: true, code: "START" });
  expect(await quote.json()).toMatchObject({ code_ok: false, code_wait: true });
  // Not even a right one is looked up, so nothing is learned.
  expect(sentTo("boost_quote")).toMatchObject({ p_code: null });
  const bought = await ask({
    listing: LISTING,
    agreed: true,
    amount: 4950,
    code: "START",
  });
  expect(bought.status).toBe(429);
  expect(sentTo("buy_boost")).toBeNull();
  // Without a code everything goes on.
  const plain = await ask({ listing: LISTING, quote: true });
  expect(await plain.json()).not.toHaveProperty("code_wait");
});

it("does not go to Stripe with what is free", async () => {
  ORDER.amount = 0;
  const answer = await ask({ listing: LISTING, agreed: true, amount: 0, code: "FREE" });
  expect(await answer.json()).toEqual({
    url: `https://www.backpackerportal.com/me/boost/${LISTING}?back=paid`,
  });
  expect(sentTo("buy_boost")).toMatchObject({ p_code: "FREE", p_amount: 0 });
  expect(calls.some(({ url }) => url.includes("stripe"))).toBe(false);
});

it("says why the price or the code is refused", async () => {
  for (const message of ["price_changed", "bad_code", "not_available"]) {
    refusal = { status: 400, message };
    const answer = await ask({ listing: LISTING, agreed: true, amount: 1 });
    expect([answer.status, await answer.json()]).toEqual([409, { error: message }]);
  }
});

it("lets only moderators try a test key", async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
  vi.stubEnv("BOOST_LIVE", "");
  expect((await offer()).test).toBe(true);
  expect((await ask({ listing: LISTING, agreed: true, amount: 9900 })).status).toBe(403);
  role = "ADMIN";
  expect((await ask({ listing: LISTING, agreed: true, amount: 9900 })).status).toBe(200);
  expect(sentTo("buy_boost").p_live).toBe(false);
});

it("takes the price from the order and one page per order", async () => {
  const response = await ask({ listing: LISTING, agreed: true, amount: 1 });
  expect(await response.json()).toEqual({
    url: "https://checkout.stripe.test/cs_1",
  });
  const created = calls.find(({ url }) => new URL(url).hostname === "api.stripe.com");
  expect(created?.headers.get("idempotency-key")).toBe(`boost-${ORDER.id}`);
  const form = new URLSearchParams(created?.body);
  expect(form.get("line_items[0][price_data][unit_amount]")).toBe("9900");
  expect(form.get("metadata[order]")).toBe(ORDER.id);
  expect(form.get("payment_intent_data[metadata][order]")).toBe(ORDER.id);
  expect(form.get("expires_at")).toBe(
    String(Date.parse("2026-12-25T11:00:00Z") / 1000)
  );
  // Back to the real site, wherever the request came from.
  expect(form.get("success_url")).toBe(
    `https://www.backpackerportal.com/me/boost/${LISTING}?back=paid`
  );
});

it("sells nothing without a member, their consent and their own advert", async () => {
  expect((await post("{}", {})).status).toBe(401);
  expect((await ask({ listing: LISTING })).status).toBe(400);
  expect((await ask({ listing: "x", agreed: true, amount: 9900 })).status).toBe(400);
  expect(calls.some(({ url }) => url.includes("stripe"))).toBe(false);
  refusal = { status: 403, message: "not_yours" };
  const refused = await ask({ listing: LISTING, agreed: true, amount: 9900 });
  expect(refused.status).toBe(409);
  expect(await refused.json()).toEqual({ error: "not_yours" });
  refusal = { status: 500, message: "secret details" };
  expect(
    await (await ask({ listing: LISTING, agreed: true, amount: 9900 })).json()
  ).toEqual({ error: "failed" });
});

it("sells nothing to a blocked member until the block runs out", async () => {
  blocks = [{ until: null }];
  expect((await ask({ listing: LISTING, agreed: true, amount: 9900 })).status).toBe(401);
  blocks = [{ until: "2999-01-01T00:00:00Z" }];
  expect((await ask({ listing: LISTING, agreed: true, amount: 9900 })).status).toBe(401);
  expect(calls.some(({ url }) => url.includes("stripe"))).toBe(false);
  blocks = [{ until: "2020-01-01T00:00:00Z" }];
  expect((await ask({ listing: LISTING, agreed: true, amount: 9900 })).status).not.toBe(401);
});

it("asks Stripe about an order for its buyer, and for nobody else", async () => {
  const answer = await ask({ order: ORDER.id });
  expect(await answer.json()).toEqual({ payment: "paid" });
  expect(settled()).toHaveLength(1);

  calls = [];
  ORDER.owner_id = "00000000-0000-4000-8000-0000000000bb";
  expect((await ask({ order: ORDER.id })).status).toBe(403);
  expect(calls.some(({ url }) => url.includes("stripe"))).toBe(false);
  expect(settled()).toEqual([]);
});

it("does not ask Stripe about a payment that is decided", async () => {
  ORDER.payment = "refunded";
  const answer = await ask({ order: ORDER.id });
  expect(await answer.json()).toEqual({ payment: "refunded" });
  expect(calls.some(({ url }) => url.includes("stripe"))).toBe(false);
});

it("believes only a signed message", async () => {
  const { payload, signature } = PAID();
  for (const [body, header] of [
    [payload, "t=1,v1=00"],
    [payload.replace("evt_1", "evt_2"), signature],
    [
      payload,
      new Stripe("sk_test_x").webhooks.generateTestHeaderString({
        payload,
        secret: SECRET,
        timestamp: Math.floor(Date.now() / 1000) - 3600,
      }),
    ],
  ]) {
    expect((await post(body, { "stripe-signature": header })).status).toBe(400);
  }
  expect(calls).toEqual([]);
});

it("asks Stripe what is true and passes that on", async () => {
  expect((await deliver(PAID())).status).toBe(200);
  expect(settled()).toEqual([
    {
      p_order: ORDER.id,
      p_payment: "paid",
      p_session: "cs_1",
      p_intent: "pi_1",
      p_amount: 9900,
      p_currency: "czk",
      p_live: true,
      p_refunded: 0,
      p_event: "evt_1",
      p_type: "checkout.session.completed",
    },
  ]);
});

it("reads every state of a payment", async () => {
  const intent = session.payment_intent as Record<string, unknown>;
  const charge = intent.latest_charge as Record<string, unknown>;
  const state = async () => {
    calls = [];
    await deliver(PAID());
    return settled()[0].p_payment;
  };
  charge.amount_refunded = 100;
  expect(await state()).toBe("paid");
  Object.assign(charge, { refunded: true, amount_refunded: 9900 });
  expect(await state()).toBe("refunded");
  Object.assign(charge, { refunded: false, disputed: true });
  disputes = [{ status: "needs_response" }];
  expect(await state()).toBe("disputed");
  disputes = [{ status: "won" }];
  expect(await state()).toBe("paid");
  intent.latest_charge = null;
  session.payment_status = "unpaid";
  intent.status = "processing";
  expect(await state()).toBe("processing");
  intent.status = "requires_payment_method";
  expect(await state()).toBe("failed");
  session.status = "expired";
  expect(await state()).toBe("expired");
  session.status = "open";
  expect(await state()).toBe("pending");
});

it("still hears of refunds when nothing is on sale", async () => {
  vi.stubEnv("BOOST_LIVE", "");
  expect(await offer()).toEqual({ available: false });
  expect((await deliver(PAID())).status).toBe(200);
  expect(settled()).toHaveLength(1);
});

it("finds the order of a disputed payment", async () => {
  await deliver(
    message("charge.dispute.created", { id: "dp_1", payment_intent: "pi_1" })
  );
  expect(calls.some(({ url }) => url.includes("payment_intent=eq.pi_1"))).toBe(
    true
  );
  expect(settled()).toHaveLength(1);
});

it("leaves out what was seen, what is a trial and what is not ours", async () => {
  seen = [{ id: "evt_1" }];
  expect((await deliver(PAID())).status).toBe(200);
  seen = [];
  await deliver(
    message(
      "checkout.session.completed",
      { id: "cs_1", metadata: { order: ORDER.id } },
      { livemode: false }
    )
  );
  await deliver(message("checkout.session.completed", { id: "cs_other" }));
  await deliver(message("customer.created", { id: "cus_1" }));
  expect(settled()).toEqual([]);
});

it("asks Stripe to send again when something fails", async () => {
  session.metadata = { order: "somebody else" };
  expect((await deliver(PAID())).status).toBe(502);
  expect(settled()).toEqual([]);
});

it("lets a moderator compare the order of somebody else", async () => {
  ORDER.owner_id = "00000000-0000-4000-8000-0000000000bb";
  expect((await ask({ order: ORDER.id })).status).toBe(403);
  role = "ADMIN";
  expect(await (await ask({ order: ORDER.id })).json()).toEqual({
    payment: "paid",
  });
});

const mails = () =>
  calls
    .filter(({ url }) => url.startsWith(RESEND))
    .map(({ body }) => JSON.parse(body)[0]);

it("confirms a paid order by e-mail, once, in the language of the buyer", async () => {
  vi.stubEnv("RESEND_API_KEY", "re_x");
  await ask({ order: ORDER.id });
  await ask({ order: ORDER.id });
  const [mail, ...more] = mails();
  expect(more).toEqual([]);
  expect(mail.to).toEqual(["buyer@example.test"]);
  expect(mail.subject).toBe("Potvrzení objednávky: Tent");
  for (const part of [
    "99,00",
    ORDER.id,
    "25. prosince 2026",
    "do 14 dnů od objednání odstoupit",
    "support@backpackerportal.com",
    "požádali, aby zvýraznění začalo hned",
    "/legal/terms-of-service",
  ]) {
    expect(mail.html).toContain(part);
  }
  expect(mail.html).not.toContain("{{");
  // The owner does not want their name and address in e-mails.
  for (const part of [OPERATOR.legalName, OPERATOR.registrationNumber, OPERATOR.city]) {
    expect(mail.html).not.toContain(part);
  }
});

it("asks the database for paid, running, real orders only", async () => {
  vi.stubEnv("RESEND_API_KEY", "re_x");
  await ask({ order: ORDER.id });
  const claim = calls.find(({ url }) => url.includes("confirmation_sent_at=is.null"));
  for (const part of ["payment=eq.paid", "problem=is.null", "amount=gt.0", "live=is.true"]) {
    expect(claim?.url).toContain(part);
  }
});

it("keeps the promotion and tries again when the e-mail did not leave", async () => {
  vi.stubEnv("RESEND_API_KEY", "re_x");
  mailWorks = false;
  const answered = await ask({ order: ORDER.id });
  expect(await answered.json()).toEqual({ payment: "paid" });
  const given = calls.filter(({ body }) => body.includes("confirmation_sent_at"));
  expect(JSON.parse(given.at(-1)?.body ?? "{}")).toEqual({ confirmation_sent_at: null });
});
