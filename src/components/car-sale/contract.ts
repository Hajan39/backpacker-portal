export const EMPTY_CONTRACT = {
  sellerName: "",
  sellerAddress: "",
  sellerContact: "",
  buyerName: "",
  buyerAddress: "",
  buyerContact: "",
  make: "",
  model: "",
  year: "",
  vin: "",
  registration: "",
  odometer: "",
  unit: "km",
  price: "",
  currency: "",
  date: "",
  time: "",
  defects: "",
  included: "",
};

export type Contract = typeof EMPTY_CONTRACT;
export type ContractField = keyof Contract;

/** What a listing may hand over in the address: the vehicle, never a person. */
export const PREFILL_FIELDS = [
  "make",
  "model",
  "year",
  "odometer",
  "price",
  "currency",
] as const;

export type Prefill = Partial<Record<(typeof PREFILL_FIELDS)[number], string>>;

export function readPrefill(search: Record<string, unknown>): Prefill {
  const prefill: Prefill = {};
  for (const field of PREFILL_FIELDS) {
    const value = search[field];
    // The router reads "2015" back from the address as a number.
    if (typeof value === "string" || typeof value === "number") {
      prefill[field] = String(value).slice(0, 60);
    }
  }
  return prefill;
}
