import Stripe from "stripe";
import {
  type Kind,
  PRICES,
  type Price,
  type Settings,
  saleNow,
  stripeSettings,
} from "./_boost-settings.js";
import { mailService, sendMail } from "./_mail.js";
import { type Bought, orderLetter } from "./_mail-letters.js";
import { mailTexts } from "./_mail-texts.js";
import { database, memberOf, rows, UUID_RE } from "./_member.js";
import { checkRateLimit } from "./_rate-limit.js";
import { SITE } from "./_site.js";

/**
 * Paid promotion of an advert or a job, behind /api/boost:
 *
 *   GET                         what is on offer now, if anything
 *   POST { listing, quote }     what the owner of the advert would pay
 *   POST { listing, agreed }    they go to pay, or get it when it is free
 *   POST { job, ... }           the same for the author of a job
 *   POST { order }              the buyer or a moderator asks how an order is
 *   POST with Stripe-Signature  Stripe says that something happened
 *
 * A message from Stripe is only a reason to look: what counts is what Stripe
 * answers when asked about the order. So a message that comes twice, late or
 * in the wrong order does no harm, and the question of a member is the same
 * code. Setup and the conditions for taking money: docs/boost.md.
 */

const OPEN_MINUTES = 60;
const TIMEOUT_MS = 15_000;
const MAX_BODY = 200_000;
const MAX_CODE = 40;
const CODES_AN_HOUR = 20;
const CODES_A_DAY = 40;

/** All that can change what we know about an order. */
const EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
]);
// In these states of a dispute the bank has not taken the money back.
const MONEY_STAYS = new Set([
  "won",
  "prevented",
  "warning_needs_response",
  "warning_under_review",
  "warning_closed",
]);

type Order = {
  id: string;
  owner_id: string | null;
  payment: Payment;
  listing_id: string | null;
  title: string;
  days: number;
  amount: number;
  currency: string;
  live: boolean;
  session_id: string | null;
  created_at: string;
};
type Payment =
  | "pending"
  | "processing"
  | "paid"
  | "failed"
  | "expired"
  | "refunded"
  | "disputed";

/** Stripe may know more than we do; the rest reaches us in messages. */
const OPEN = new Set<Payment>(["pending", "processing"]);

const json = (
  body: object,
  status = 200,
  headers: Record<string, string> = {}
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...headers,
    },
  });

const stripeOf = ({ key }: Settings) =>
  new Stripe(key, {
    httpClient: Stripe.createFetchHttpClient(),
    timeout: TIMEOUT_MS,
    maxNetworkRetries: 1,
  });

const call = (name: string, args: object) =>
  database(`/rest/v1/rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(args),
  });

const orderBy = async (column: string, value: string) =>
  (
    await rows<Order>(
      `boost_orders?${column}=eq.${encodeURIComponent(value)}&limit=1`
    )
  )[0];

/** What Stripe knows about the payment at this moment. */
async function paymentNow(
  stripe: Stripe,
  session: Stripe.Checkout.Session
): Promise<{ payment: Payment; intent: string | null; refunded: number }> {
  const intent = session.payment_intent as Stripe.PaymentIntent | null;
  const charge = intent?.latest_charge as Stripe.Charge | null | undefined;
  const result = (payment: Payment) => ({
    payment,
    intent: intent?.id ?? null,
    refunded: charge?.amount_refunded ?? 0,
  });
  if (charge?.refunded) {
    return result("refunded");
  }
  if (charge?.disputed && intent) {
    const { data } = await stripe.disputes.list({ payment_intent: intent.id });
    if (data.some(({ status }) => !MONEY_STAYS.has(status))) {
      return result("disputed");
    }
  }
  if (session.payment_status === "paid") {
    return result("paid");
  }
  if (session.status === "expired") {
    return result("expired");
  }
  if (session.status === "complete") {
    // Some ways to pay take days; a refusal comes back here.
    return result(
      intent?.status === "requires_payment_method" ||
        intent?.status === "canceled"
        ? "failed"
        : "processing"
    );
  }
  return result("pending");
}

async function settle(
  settings: Settings,
  order: Order,
  sessionId: string,
  event?: { id: string; type: string }
): Promise<string> {
  const stripe = stripeOf(settings);
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["payment_intent.latest_charge"],
  });
  if (session.metadata?.order !== order.id) {
    throw new Error(`Boost: session does not belong to order ${order.id}`);
  }
  const { payment, intent, refunded } = await paymentNow(stripe, session);
  const res = await call("settle_boost_order", {
    p_order: order.id,
    p_payment: payment,
    p_session: session.id,
    p_intent: intent,
    p_amount: session.amount_total,
    p_currency: session.currency,
    p_live: session.livemode,
    p_refunded: refunded,
    p_event: event?.id ?? null,
    p_type: event?.type ?? null,
  });
  if (!res.ok) {
    throw new Error(`Boost: settling returned ${res.status}`);
  }
  const now = (await res.json()) as string;
  if (now === "paid") {
    await confirmOrder(order.id);
  }
  return now;
}

const DAY_MS = 86_400_000;

const markConfirmed = (order: string, only: string, at: string | null) =>
  database(`/rest/v1/boost_orders?id=eq.${order}${only}&select=*`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ confirmation_sent_at: at }),
  });

/**
 * Sends the buyer the confirmation of the order, once. Never throws: the promotion
 * runs whether or not the e-mail leaves. After a failure the next message from
 * Stripe or the next look at the order tries again.
 */
async function confirmOrder(id: string): Promise<void> {
  if (!mailService()) {
    return;
  }
  try {
    const since = new Date(Date.now() - DAY_MS).toISOString();
    // Only one of two that come at once gets the row.
    const claimed = await markConfirmed(
      id,
      `&payment=eq.paid&problem=is.null&amount=gt.0&live=is.true&paid_at=gt.${since}&confirmation_sent_at=is.null`,
      new Date().toISOString()
    );
    if (!claimed.ok) {
      throw new Error(`claiming returned ${claimed.status}`);
    }
    const [order] = (await claimed.json()) as (Bought & {
      owner_id: string | null;
    })[];
    if (!order) {
      return;
    }
    let sent = false;
    try {
      const owner = order.owner_id ?? "";
      const [[buyer], [contact], textsIn] = await Promise.all([
        rows<{ email: string }>(`users?id=eq.${owner}&select=email`),
        rows<{ language: string | null }>(
          `member_contact?user_id=eq.${owner}&select=language`
        ),
        mailTexts(),
      ]);
      const language = contact?.language ?? "en";
      sent =
        Boolean(buyer?.email) &&
        (await sendMail(
          orderLetter(buyer.email, language, textsIn(language), order)
        ));
    } finally {
      if (!sent) {
        await markConfirmed(id, "", null);
      }
    }
  } catch (error) {
    console.error("Boost: confirming an order failed", error);
  }
}

/** The order a message is about; other payments of the account are not ours. */
async function orderOf(
  event: Stripe.Event
): Promise<{ order: Order; session: string } | null> {
  const object = event.data.object as {
    id: string;
    metadata?: Record<string, string> | null;
    payment_intent?: string | { id: string } | null;
  };
  const named = object.metadata?.order;
  let order: Order | undefined;
  if (named && UUID_RE.test(named)) {
    order = await orderBy("id", named);
  } else if (object.payment_intent) {
    order = await orderBy(
      "payment_intent",
      typeof object.payment_intent === "string"
        ? object.payment_intent
        : object.payment_intent.id
    );
  }
  const session = event.type.startsWith("checkout.session.")
    ? object.id
    : order?.session_id;
  return order && session ? { order, session } : null;
}

async function webhook(
  settings: Settings,
  body: string,
  signature: string
): Promise<Response> {
  let event: Stripe.Event;
  try {
    event = await stripeOf(settings).webhooks.constructEventAsync(
      body,
      signature,
      settings.webhook,
      undefined,
      Stripe.createSubtleCryptoProvider()
    );
  } catch {
    // Most often the secret of another webhook, see docs/boost.md.
    console.error("Boost: a message whose signature does not match");
    return json({ error: "bad_signature" }, 400);
  }
  if (!EVENTS.has(event.type) || event.livemode !== settings.live) {
    return json({ received: true });
  }
  const seen = await rows(
    `boost_events?id=eq.${encodeURIComponent(event.id)}&select=id`
  );
  const about = seen.length > 0 ? null : await orderOf(event);
  if (about) {
    await settle(settings, about.order, about.session, event);
  }
  return json({ received: true });
}

/** What is sold, and what its owner finds on the receipt and after paying. */
const GOODS = {
  listing: { name: "Promoted advert", page: "" },
  job: { name: "Promoted job", page: "job/" },
};

/** The reasons of these functions the page has words for. */
const REFUSALS = [
  "not_yours",
  "not_for_sale",
  "already_promoted",
  "payment_in_progress",
  "not_available",
  "bad_code",
  "price_changed",
];

type Purchase = { kind: Kind; id: string; code: string | null };
type Member = { id: string; admin: boolean };

const toDatabase = (settings: Settings, member: Member, what: Purchase) => ({
  p_owner: member.id,
  p_kind: what.kind,
  p_item: what.id,
  p_code: what.code,
  p_live: settings.live,
});

/**
 * Whether the member may try one more code. The database counts, so neither a
 * restart nor a second server gives new tries. Right and wrong ones count alike:
 * otherwise the limit itself would tell which is right.
 */
async function mayTryCode(member: Member): Promise<boolean> {
  const res = await call("count_write", {
    p_writer: member.id,
    p_action: "boost_code",
    p_per_hour: CODES_AN_HOUR,
    p_per_day: CODES_A_DAY,
  });
  if (!(res.ok || res.status === 429)) {
    throw new Error(`Boost: counting the codes returned ${res.status}`);
  }
  return res.ok;
}

/** The price for this member, with the discounts they can still use. */
async function quote(
  settings: Settings,
  /** Goes over what the database says about the price. */
  sale: object,
  member: Member,
  what: Purchase
): Promise<Response> {
  const res = await call("boost_quote", toDatabase(settings, member, what));
  if (!res.ok) {
    throw new Error(`Boost: the price returned ${res.status}`);
  }
  const [price] = (await res.json()) as object[];
  return price
    ? json({ ...price, ...sale })
    : json({ error: "not_available" }, 409);
}

async function openCheckout(
  settings: Settings,
  member: Member,
  what: Purchase,
  amount: number,
  origin: string
): Promise<Response> {
  const { name, page } = GOODS[what.kind];
  const res = await call("buy_boost", {
    ...toDatabase(settings, member, what),
    p_amount: amount,
  });
  if (!res.ok) {
    const { message, code } = (await res.json().catch(() => ({}))) as {
      message?: string;
      code?: string;
    };
    if (message && REFUSALS.includes(message)) {
      return json({ error: message }, 409);
    }
    console.error(`Boost: opening an order returned ${res.status} ${code}`);
    return json({ error: "failed" }, res.status < 500 ? 409 : 502);
  }
  const order = (await res.json()) as Order;
  const back = `${settings.live ? SITE : origin}/me/boost/${page}${what.id}`;
  // A discount of all of it: the database has promoted it already.
  if (order.amount === 0) {
    return json({ url: `${back}?back=paid` });
  }
  const metadata = { order: order.id };
  // The key is the order: the same order always gets the same page to pay.
  const session = await stripeOf(settings).checkout.sessions.create(
    {
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: order.currency.toLowerCase(),
            unit_amount: order.amount,
            product_data: {
              name: `${name}, ${order.days} days`,
              description: order.title.slice(0, 200),
            },
          },
        },
      ],
      metadata,
      payment_intent_data: { metadata },
      expires_at:
        Math.floor(Date.parse(order.created_at) / 1000) + OPEN_MINUTES * 60,
      success_url: `${back}?back=paid`,
      cancel_url: `${back}?back=cancelled`,
    },
    { idempotencyKey: `boost-${order.id}` }
  );
  if (!session.url) {
    return json({ error: "payment_in_progress" }, 409);
  }
  if (!order.session_id) {
    const saved = await database(`/rest/v1/boost_orders?id=eq.${order.id}`, {
      method: "PATCH",
      body: JSON.stringify({ session_id: session.id }),
    });
    if (!saved.ok) {
      // The message from Stripe names the order, so nothing is lost.
      console.error(`Boost: saving the session returned ${saved.status}`);
    }
  }
  return json({ url: session.url });
}

/** The full prices, for everybody: whether to offer it at all. */
async function onSaleNow(sale: ReturnType<typeof saleNow>): Promise<Response> {
  if (!(sale && process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    return json({ available: false });
  }
  try {
    const prices = await rows<Price>(PRICES);
    const offerOf = (wanted: Kind) => {
      const { kind, ...price } = prices.find((p) => p.kind === wanted) ?? {};
      return kind && { ...sale, ...price };
    };
    const offer = offerOf("listing");
    const job = offerOf("job");
    return json({ available: Boolean(offer), ...offer, ...(job && { job }) });
  } catch (error) {
    console.error("Boost: reading the prices failed", error);
    return json({ available: false });
  }
}

export async function boost(req: Request): Promise<Response> {
  const settings = stripeSettings();
  const sale = saleNow(settings);
  if (req.method === "GET" || req.method === "HEAD") {
    return await onSaleNow(sale);
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, {
      Allow: "GET, HEAD, POST",
    });
  }
  if (!(settings && process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    return json({ error: "not_available" }, 503);
  }
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) {
      return json({ error: "too_large" }, 413);
    }
    const signature = req.headers.get("stripe-signature");
    if (signature) {
      return await webhook(settings, text, signature);
    }
    const member = await memberOf(req);
    if (!member) {
      return json({ error: "Unauthorized" }, 401);
    }
    let body: {
      listing?: unknown;
      job?: unknown;
      agreed?: unknown;
      quote?: unknown;
      code?: unknown;
      amount?: unknown;
      order?: unknown;
    };
    try {
      body = JSON.parse(text) ?? {};
    } catch {
      body = {};
    }
    if (typeof body.order === "string" && UUID_RE.test(body.order)) {
      const { allowed, retryAfter } = checkRateLimit(member.id, "boost");
      if (!allowed) {
        return json({ error: "too_many" }, 429, {
          "Retry-After": `${retryAfter}`,
        });
      }
      const order = await orderBy("id", body.order);
      if (!(member.admin || (order && order.owner_id === member.id))) {
        return json({ error: "Forbidden" }, 403);
      }
      if (order && !(member.admin || OPEN.has(order.payment))) {
        return json({ payment: order.payment });
      }
      return order?.session_id && order.live === settings.live
        ? json({ payment: await settle(settings, order, order.session_id) })
        : json({ error: "nothing_to_check" }, 409);
    }
    const kind: Kind = body.job === undefined ? "listing" : "job";
    const id = body[kind];
    const wanted = body.agreed === true && Number.isInteger(body.amount);
    if (
      typeof id === "string" &&
      UUID_RE.test(id) &&
      (wanted || body.quote === true)
    ) {
      if (!sale) {
        return json({ error: "not_available" }, 503);
      }
      // Anybody can pay a trial with the well-known test card.
      if (sale.test && !member.admin) {
        return json({ error: "not_available" }, 403);
      }
      // Codes could be guessed.
      const { allowed, retryAfter } = checkRateLimit(member.id, "boost");
      if (!allowed) {
        return json({ error: "too_many" }, 429, {
          "Retry-After": `${retryAfter}`,
        });
      }
      const code =
        typeof body.code === "string"
          ? body.code.trim().slice(0, MAX_CODE) || null
          : null;
      const wait = code !== null && !(await mayTryCode(member));
      if (wait && wanted) {
        return json({ error: "too_many" }, 429);
      }
      if (wait) {
        const plain = { kind, id, code: null };
        const told = { ...sale, code_ok: false, code_wait: true };
        return await quote(settings, told, member, plain);
      }
      const what = { kind, id, code };
      return wanted
        ? await openCheckout(
            settings,
            member,
            what,
            body.amount as number,
            new URL(req.url).origin
          )
        : await quote(settings, sale, member, what);
    }
    return json({ error: "bad_request" }, 400);
  } catch (error) {
    // Stripe sends a message again after an error. Its errors may hold
    // details of the payment, so only the kind is written down.
    console.error(
      "Boost failed:",
      error instanceof Stripe.errors.StripeError
        ? `${error.type} ${error.code ?? ""}`
        : error
    );
    return json({ error: "failed" }, 502);
  }
}
