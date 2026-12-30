import { z } from "zod";
import type { TablesInsert } from "@/types/database.types";

export const STAY_KINDS = ["free", "work"] as const;
export type StayKind = (typeof STAY_KINDS)[number];
export const STAY_PLACES = [
  "room",
  "shared_room",
  "couch",
  "tent",
  "van",
  "house",
] as const;
export type StayPlace = (typeof STAY_PLACES)[number];
export const STAY_PERKS = [
  "meals",
  "kitchen",
  "shower",
  "wifi",
  "laundry",
  "transport",
] as const;
export type StayPerk = (typeof STAY_PERKS)[number];

/** The same limits as the checks of public.stay_offers. */
export const MAX_HOURS = 30;
export const MAX_DAYS = 6;
export const MAX_GUESTS = 8;
export const MAX_PHOTOS = 6;
const MAX_NIGHTS = 365;

const WHOLE = /^\d+$/;
const COUNTRY = /^[A-Z]{2}$/;
const CURRENCY = /^[A-Z]{3}$/;
const MONEY = /^\d{1,6}([.,]\d{1,2})?$/;

const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, message);
const whole = (max: number, message: string) =>
  z
    .string()
    .trim()
    .regex(WHOLE, message)
    .transform(Number)
    .pipe(z.number().min(1, message).max(max, message));
/** An empty field is nothing, not a mistake. */
const orNothing = <Out>(rule: z.ZodType<Out, string>) =>
  z
    .string()
    .transform((value) => value.trim() || null)
    .pipe(rule.nullable());

/** The messages are keys under `problems` in stays.json. */
const place = z.object({
  title: text(5, 100, "title"),
  description: text(20, 3000, "description"),
  town: text(2, 80, "town"),
  country_code: z.string().regex(COUNTRY, "country"),
  place: z.enum(STAY_PLACES),
  guests: whole(MAX_GUESTS, "guests"),
  perks: z.record(z.enum(STAY_PERKS), z.boolean()),
  available_from: orNothing(z.iso.date("dates")),
  available_to: orNothing(z.iso.date("dates")),
  min_nights: orNothing(whole(MAX_NIGHTS, "nights")),
  max_nights: orNothing(whole(MAX_NIGHTS, "nights")),
});
const work = z.object({
  tasks: text(10, 1000, "tasks"),
  hours_per_week: whole(MAX_HOURS, "hours"),
  days_per_week: whole(MAX_DAYS, "days"),
  pay_per_week: orNothing(
    z
      .string()
      .trim()
      .regex(MONEY, "pay")
      .transform((value) => Number(value.replace(",", ".")))
      .pipe(z.number().positive("pay"))
  ),
  currency: z.string().regex(CURRENCY, "pay"),
});

/** What the fields of the form hold. */
export type StayValues = z.input<typeof place> &
  z.input<typeof work> & {
    kind: StayKind;
    /** Addresses of stored photos and files that were just chosen, in order. */
    photos: (string | File)[];
  };
/** The photos are added when they are stored. */
export type StayRow = Omit<TablesInsert<"stay_offers">, "owner_id">;
export type StayProblems = Partial<Record<keyof StayValues, string>>;

export const EMPTY_STAY: StayValues = {
  kind: "work",
  title: "",
  description: "",
  town: "",
  country_code: "",
  place: "room",
  guests: "1",
  perks: {
    meals: false,
    kitchen: false,
    shower: false,
    wifi: false,
    laundry: false,
    transport: false,
  },
  available_from: "",
  available_to: "",
  min_nights: "",
  max_nights: "",
  tasks: "",
  hours_per_week: "",
  days_per_week: "",
  pay_per_week: "",
  currency: "NZD",
  photos: [],
};

const NO_WORK = {
  tasks: null,
  hours_per_week: null,
  days_per_week: null,
  pay_per_week: null,
  currency: null,
};

/** The row to save, or what is wrong in which field. */
export function checkStay(
  values: StayValues
): { row: StayRow } | { problems: StayProblems } {
  const here = place.safeParse(values);
  const help = values.kind === "work" ? work.safeParse(values) : null;
  const problems: StayProblems = {};
  for (const issue of [
    ...(here.error?.issues ?? []),
    ...(help?.error?.issues ?? []),
  ]) {
    problems[issue.path[0] as keyof StayValues] ??= issue.message;
  }
  // Days are written like 2027-01-31, so the text sorts like the date.
  if (values.available_to && values.available_from > values.available_to) {
    problems.available_to ??= "dates";
  }
  if (
    here.data?.min_nights &&
    here.data.max_nights &&
    here.data.min_nights > here.data.max_nights
  ) {
    problems.max_nights ??= "nights";
  }
  if (!here.success || help?.error || Object.keys(problems).length > 0) {
    return { problems };
  }
  const { perks, ...rest } = here.data;
  return {
    row: {
      ...rest,
      kind: values.kind,
      perks: STAY_PERKS.filter((perk) => perks[perk]),
      ...(help?.data
        ? {
            ...help.data,
            currency: help.data.pay_per_week ? help.data.currency : null,
          }
        : NO_WORK),
    },
  };
}

const written = (value: string | number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

/** A saved offer, ready to be changed. */
export const toStayValues = (stay: StayRow): StayValues => ({
  kind: stay.kind as StayKind,
  title: stay.title,
  description: stay.description,
  town: stay.town,
  country_code: stay.country_code,
  place: stay.place as StayPlace,
  guests: written(stay.guests),
  perks: Object.fromEntries(
    STAY_PERKS.map((perk) => [perk, stay.perks?.includes(perk) ?? false])
  ) as Record<StayPerk, boolean>,
  available_from: written(stay.available_from),
  available_to: written(stay.available_to),
  min_nights: written(stay.min_nights),
  max_nights: written(stay.max_nights),
  tasks: written(stay.tasks),
  hours_per_week: written(stay.hours_per_week),
  days_per_week: written(stay.days_per_week),
  pay_per_week: written(stay.pay_per_week),
  currency: stay.currency ?? EMPTY_STAY.currency,
  photos: stay.photos ?? [],
});
