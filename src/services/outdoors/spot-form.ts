import { z } from "zod";
import type { TablesInsert } from "@/types/database.types";

export const SPOT_KINDS = ["tent", "vehicle", "shelter", "water"] as const;
export type SpotKind = (typeof SPOT_KINDS)[number];
/** Official or signed, agreed with the owner, or nobody knows. */
export const SPOT_ACCESS = ["allowed", "asked", "unknown"] as const;
export type SpotAccess = (typeof SPOT_ACCESS)[number];
export const SPOT_PRICES = ["", "free", "paid"] as const;
export type SpotPrice = (typeof SPOT_PRICES)[number];

/** About ten centimetres. More would only look exact. */
const DECIMALS = 6;
const COORDINATE = /^-?\d{1,3}([.,]\d+)?$/;

const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, message);
const coordinate = (most: number) =>
  z
    .string()
    .trim()
    .regex(COORDINATE, "point")
    .transform((value) =>
      Number(Number(value.replace(",", ".")).toFixed(DECIMALS))
    )
    .pipe(z.number().min(-most, "point").max(most, "point"));

/**
 * The same limits as the checks of public.outdoor_spots. The messages are keys
 * under `problems` in the texts.
 */
const spot = z.object({
  kind: z.enum(SPOT_KINDS),
  name: text(3, 80, "name"),
  note: text(10, 1000, "note"),
  lat: coordinate(90),
  lng: coordinate(180),
  access: z.enum(SPOT_ACCESS),
  price: z.enum(SPOT_PRICES),
});

/** The point of two fields, or null while they do not hold one. */
export function pointOf(lat: string, lng: string) {
  const checked = z
    .object({ lat: coordinate(90), lng: coordinate(180) })
    .safeParse({ lat, lng });
  return checked.success ? checked.data : null;
}

/** What the fields of the form hold. */
export type SpotValues = z.input<typeof spot>;
export type SpotRow = Omit<TablesInsert<"outdoor_spots">, "owner_id">;
export type SpotProblems = Partial<Record<keyof SpotValues, string>>;

export const EMPTY_SPOT: SpotValues = {
  kind: "tent",
  name: "",
  note: "",
  lat: "",
  lng: "",
  access: "unknown",
  price: "",
};

/** The row to save, or what is wrong in which field. */
export function checkSpot(
  values: SpotValues
): { row: SpotRow } | { problems: SpotProblems } {
  const checked = spot.safeParse(values);
  if (!checked.success) {
    const problems: SpotProblems = {};
    for (const { path, message } of checked.error.issues) {
      problems[path[0] as keyof SpotValues] ??= message;
    }
    return { problems };
  }
  const { price, ...row } = checked.data;
  return { row: { ...row, free: price ? price === "free" : null } };
}

const priceOf = (free: boolean | null | undefined): SpotPrice => {
  if (free === null || free === undefined) {
    return "";
  }
  return free ? "free" : "paid";
};

/** A saved place, ready to be changed. */
export const toSpotValues = (row: SpotRow): SpotValues => ({
  kind: row.kind as SpotKind,
  name: row.name,
  note: row.note,
  lat: String(row.lat),
  lng: String(row.lng),
  access: row.access as SpotAccess,
  price: priceOf(row.free),
});
