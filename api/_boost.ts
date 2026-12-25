import Stripe from "stripe";
import { SITE } from "./_site.js";

/**
 * Paid promotion of an advert, behind /api/boost:
 *
 *   GET                         what is on offer now, if anything
 *   POST { listing, agreed }    the owner of the advert goes to pay
 *   POST { order }              a moderator compares an order with Stripe
 *   POST with Stripe-Signature  Stripe says that something happened
 *
 * A message from Stripe is only a reason to look: what counts is what Stripe
 * answers when asked about the order. So a message that comes twice, late or
 * in the wrong order does no harm, and the check by a moderator is the same
 * code. Setup and the conditions for taking money: docs/boost.md.
 */

const DAYS = 7;
const OPEN_MINUTES = 60;
const TIMEOUT_MS = 15_000;
const MAX_BODY = 200_000;
const BEARER_RE = /^Bearer\s+(\S+)$/i;
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PRICE_RE = /^(\d{1,5})(?:\.(\d{2}))? (CZK|EUR|GBP|USD|AUD|NZD|CAD)$/;
const LIVE_KEY_RE = /^[a-z]+_live_/;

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

const json = (body: object, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

/** Enough to hear from Stripe; refunds count even when nothing is on sale. */
function stripeSettings() {
  const key = process.env.STRIPE_SECRET_KEY;
  const webhook = process.env.STRIPE_WEBHOOK_SECRET;
  return key && webhook ? { key, webhook, live: LIVE_KEY_RE.test(key) } : null;
}
type Settings = NonNullable<ReturnType<typeof stripeSettings>>;

/** What can be bought now. Real money only once the owner says so. */
function offerNow(settings: Settings | null) {
  const price = process.env.BOOST_PRICE?.match(PRICE_RE);
  const vat = process.env.BOOST_VAT;
  if (!(settings && price && (vat === "included" || vat === "none"))) {
    return null;
  }
  const amount = Number(price[1]) * 100 + Number(price[2] ?? 0);
  if (amount === 0 || (settings.live && process.env.BOOST_LIVE !== "1")) {
    return null;
  }
  return { test: !settings.live, amount, currency: price[3], days: DAYS, vat };
}
type Offer = NonNullable<ReturnType<typeof offerNow>>;

const stripeOf = ({ key }: Settings) =>
  new Stripe(key, {
    httpClient: Stripe.createFetchHttpClient(),
    timeout: TIMEOUT_MS,
    maxNetworkRetries: 1,
  });

function database(path: string, init: RequestInit = {}): Promise<Response> {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function rows<T>(path: string): Promise<T[]> {
  const res = await database(`/rest/v1/${path}`);
  if (!res.ok) {
    throw new Error(`Boost: database returned ${res.status}`);
  }
  return (await res.json()) as T[];
}

const call = (name: string, args: object) =>
  database(`/rest/v1/rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(args),
  });

async function memberOf(
  req: Request
): Promise<{ id: string; admin: boolean } | null> {
  const token = req.headers.get("authorization")?.match(BEARER_RE)?.[1];
  if (!token) {
    return null;
  }
  const res = await database("/auth/v1/user", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const { id } = res.ok ? ((await res.json()) as { id?: string }) : {};
  if (!(id && UUID_RE.test(id))) {
    return null;
  }
  const [user] = await rows<{ role: string }>(
    `users?id=eq.${id}&deleted_at=is.null&select=role`
  );
  return user ? { id, admin: user.role === "ADMIN" } : null;
}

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
  return (await res.json()) as string;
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

/** The reasons of open_boost_order the page has words for. */
const REFUSALS = [
  "not_yours",
  "not_for_sale",
  "already_promoted",
  "payment_in_progress",
];

async function openCheckout(
  settings: Settings,
  offer: Offer,
  member: { id: string; admin: boolean },
  listing: string,
  origin: string
): Promise<Response> {
  // Anybody can pay a trial with the well-known test card.
  if (!(settings.live || member.admin)) {
    return json({ error: "not_available" }, 403);
  }
  const res = await call("open_boost_order", {
    p_owner: member.id,
    p_listing: listing,
    p_days: offer.days,
    p_amount: offer.amount,
    p_currency: offer.currency,
    p_live: settings.live,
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
  const back = `${settings.live ? SITE : origin}/me/boost/${listing}`;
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
              name: `Promoted advert, ${order.days} days`,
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

export async function boost(req: Request): Promise<Response> {
  const settings = stripeSettings();
  const offer = offerNow(settings);
  if (req.method === "GET" || req.method === "HEAD") {
    return json(offer ? { available: true, ...offer } : { available: false });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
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
    let body: { listing?: unknown; agreed?: unknown; order?: unknown };
    try {
      body = JSON.parse(text) ?? {};
    } catch {
      body = {};
    }
    if (typeof body.order === "string" && UUID_RE.test(body.order)) {
      if (!member.admin) {
        return json({ error: "Forbidden" }, 403);
      }
      const order = await orderBy("id", body.order);
      return order?.session_id && order.live === settings.live
        ? json({ payment: await settle(settings, order, order.session_id) })
        : json({ error: "nothing_to_check" }, 409);
    }
    if (
      typeof body.listing === "string" &&
      UUID_RE.test(body.listing) &&
      body.agreed === true
    ) {
      if (!offer) {
        return json({ error: "not_available" }, 503);
      }
      return await openCheckout(
        settings,
        offer,
        member,
        body.listing,
        new URL(req.url).origin
      );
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
