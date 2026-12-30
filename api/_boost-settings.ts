import type { ServerState } from "../src/services/admin/setup-state.js";

/** What has to be set before anything is sold: docs/boost.md. */
export type Kind = "listing" | "job";
/** An advert for goods is sold in days, a job is looked for longer. */
const DAYS: Record<Kind, number> = { listing: 7, job: 30 };
const priceText = (kind: Kind) =>
  kind === "job" ? process.env.BOOST_JOB_PRICE : process.env.BOOST_PRICE;
const PRICE_RE = /^(\d{1,5})(?:\.(\d{2}))? (CZK|EUR|GBP|USD|AUD|NZD|CAD)$/;
const LIVE_KEY_RE = /^[a-z]+_live_/;

/** Enough to hear from Stripe; refunds count even when nothing is on sale. */
export function stripeSettings() {
  const key = process.env.STRIPE_SECRET_KEY;
  const webhook = process.env.STRIPE_WEBHOOK_SECRET;
  return key && webhook ? { key, webhook, live: LIVE_KEY_RE.test(key) } : null;
}
export type Settings = NonNullable<ReturnType<typeof stripeSettings>>;

/** What can be bought now. Real money only once the owner says so. */
export function offerNow(settings: Settings | null, kind: Kind = "listing") {
  const price = priceText(kind)?.match(PRICE_RE);
  const vat = process.env.BOOST_VAT;
  if (!(settings && price && (vat === "included" || vat === "none"))) {
    return null;
  }
  const amount = Number(price[1]) * 100 + Number(price[2] ?? 0);
  if (amount === 0 || (settings.live && process.env.BOOST_LIVE !== "1")) {
    return null;
  }
  return {
    test: !settings.live,
    amount,
    currency: price[3],
    days: DAYS[kind],
    vat,
  };
}
export type Offer = NonNullable<ReturnType<typeof offerNow>>;

/** For the overview of the owner: what is there, never what it contains. */
export const boostSetup = (): ServerState["boost"] => {
  const settings = stripeSettings();
  const key = process.env.STRIPE_SECRET_KEY;
  const { BOOST_PRICE: price, BOOST_VAT: vat } = process.env;
  const mode = key && LIVE_KEY_RE.test(key) ? "live" : "test";
  return {
    key: key ? mode : "none",
    webhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    price: PRICE_RE.test(price ?? "") && Number.parseFloat(price ?? "") > 0,
    vat: vat === "included" || vat === "none",
    onSale: Boolean(settings?.live && offerNow(settings)),
    jobsOnSale: Boolean(settings?.live && offerNow(settings, "job")),
  };
};
