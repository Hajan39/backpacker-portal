import type { ServerState } from "../src/services/admin/setup-state.js";

/**
 * What the server has to know before anything is sold: docs/boost.md. Prices and
 * discounts are in the database, set in the administration.
 */
const LIVE_KEY_RE = /^[a-z]+_live_/;

export type Kind = "listing" | "job";
export type Price = {
  kind: Kind;
  /** In cents. */
  amount: number;
  currency: string;
  days: number;
};
/** Everything that is on sale, and nothing else. */
export const PRICES =
  "boost_prices?on_sale=is.true&select=kind,amount,currency,days";

/** Enough to hear from Stripe; refunds count even when nothing is on sale. */
export function stripeSettings() {
  const key = process.env.STRIPE_SECRET_KEY;
  const webhook = process.env.STRIPE_WEBHOOK_SECRET;
  return key && webhook ? { key, webhook, live: LIVE_KEY_RE.test(key) } : null;
}
export type Settings = NonNullable<ReturnType<typeof stripeSettings>>;

/** How it is sold now, if at all. Real money only once the owner says so. */
export function saleNow(settings: Settings | null) {
  const vat = process.env.BOOST_VAT;
  if (!(settings && (vat === "included" || vat === "none"))) {
    return null;
  }
  return settings.live && process.env.BOOST_LIVE !== "1"
    ? null
    : { test: !settings.live, vat };
}

/** For the overview of the owner: what is there, never what it contains. */
export const boostSetup = (prices: Price[]): ServerState["boost"] => {
  const key = process.env.STRIPE_SECRET_KEY;
  const vat = process.env.BOOST_VAT;
  const mode = key && LIVE_KEY_RE.test(key) ? "live" : "test";
  const selling = saleNow(stripeSettings())?.test === false;
  const has = (wanted: Kind) => prices.some(({ kind }) => kind === wanted);
  return {
    key: key ? mode : "none",
    webhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    price: prices.length > 0,
    vat: vat === "included" || vat === "none",
    onSale: selling && has("listing"),
    jobsOnSale: selling && has("job"),
  };
};
