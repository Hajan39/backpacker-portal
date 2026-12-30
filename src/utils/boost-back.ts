const BACK = ["paid", "cancelled"];

/** Where Stripe sends the buyer back; it proves nothing about the payment. */
export const validateBack = (
  search: Record<string, unknown>
): { back?: string } =>
  BACK.includes(String(search.back)) ? { back: String(search.back) } : {};
