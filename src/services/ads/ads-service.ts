import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

/**
 * Labelled adverts of partners, see docs/ads.md. The database gives only those
 * that run today. Writing goes through functions that ask for the role.
 */
export type AdText = { title: string; text: string; button: string };
export type AdTexts = Record<string, AdText>;
export type Ad = Omit<Tables<"ads">, "texts" | "kind" | "place"> & {
  texts: AdTexts;
  kind: AdKind;
  place: AdPlace | "everywhere";
};
export type AdKind = "commission" | "paid" | "own";
/** Where one advert at most is shown. */
export type AdPlace = "guides" | "jobs" | "market";
export type RunningAd = Pick<
  Ad,
  | "id"
  | "advertiser"
  | "kind"
  | "place"
  | "category"
  | "country"
  | "url"
  | "texts"
>;
export type AdDraft = Omit<
  Ad,
  "id" | "published" | "created_at" | "updated_at"
>;

export const AD_LIMITS = { title: 80, text: 300, button: 40 } as const;
/** The same as in the database: a plain https link without a password. */
export const AD_URL =
  /^https:\/\/[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+([/?#][!-~]*)?$/;
const DAY = 86_400_000;

/** The guides by what they are about, so that an advert can choose. */
export const GUIDE_THEMES: Record<string, string[]> = {
  working_holiday: [
    "working-holiday-australia",
    "working-holiday-new-zealand",
    "working-holiday-canada",
    "working-holiday-united-kingdom",
    "working-holiday-ireland",
    "working-holiday-japan",
  ],
  work: ["first-seasonal-job", "avoid-job-scams", "ski-season-jobs"],
  driving: [
    "buying-a-car-in-australia",
    "road-trip-apps-australia-new-zealand",
  ],
};
export const themeOf = (slug: string): string | undefined =>
  Object.keys(GUIDE_THEMES).find((theme) => GUIDE_THEMES[theme].includes(slug));

/**
 * The advert for this place: in the language of the reader or in English, made
 * for this category before one for this country, and both before the rest. Several take turns by days, so that the
 * page does not change under somebody who comes back to it.
 */
export function pickAd(
  ads: RunningAd[],
  at: {
    place: AdPlace;
    category?: string | null;
    country?: string | null;
    language: string;
  },
  now = Date.now()
): (RunningAd & { text: AdText; language: string }) | null {
  const fitting = ads.flatMap((ad) => {
    const language = [at.language, "en"].find((code) => ad.texts[code]);
    return language &&
      (ad.place === at.place || ad.place === "everywhere") &&
      (!ad.category || ad.category === at.category) &&
      (!ad.country || ad.country === at.country)
      ? [{ ...ad, text: ad.texts[language], language }]
      : [];
  });
  const closeness = ({ category, country }: RunningAd) =>
    (category ? 2 : 0) + (country ? 1 : 0);
  const best = Math.max(...fitting.map(closeness));
  const turns = fitting.filter((ad) => closeness(ad) === best);
  return turns[Math.floor(now / DAY) % turns.length] ?? null;
}

/** Without the languages nobody filled in. Null when one is only half done. */
export function filledAdTexts(texts: AdTexts): AdTexts | null {
  const filled = Object.entries(texts)
    .map(
      ([code, { title, text, button }]) =>
        [
          code,
          { title: title.trim(), text: text.trim(), button: button.trim() },
        ] as const
    )
    .filter(([, text]) => Object.values(text).some(Boolean));
  return filled.length > 0 &&
    filled.every(([, text]) => Object.values(text).every(Boolean))
    ? Object.fromEntries(filled)
    : null;
}

export async function getRunningAds(): Promise<RunningAd[]> {
  const { data, error } = await supabase
    .from("ads")
    .select("id, advertiser, kind, place, category, country, url, texts")
    .order("id");
  if (error) {
    throw error;
  }
  // A check in the database holds the shape.
  return data as unknown as RunningAd[];
}

export async function getAllAds(): Promise<Ad[]> {
  const { data, error } = await supabase.rpc("admin_ads");
  if (error) {
    throw error;
  }
  return data as unknown as Ad[];
}

type Version = Pick<Ad, "id" | "updated_at">;

/** Changes the one that was read, or adds a new one that is not published. */
export async function saveAd(draft: AdDraft, ad?: Version): Promise<void> {
  const { error } = await supabase.rpc("admin_save_ad", {
    p_advertiser: draft.advertiser,
    p_kind: draft.kind,
    p_place: draft.place,
    p_category: draft.category,
    p_country: draft.country,
    p_url: draft.url,
    p_texts: draft.texts,
    p_starts_on: draft.starts_on,
    p_ends_on: draft.ends_on,
    p_id: ad?.id,
    p_seen: ad?.updated_at,
  });
  if (error) {
    throw error;
  }
}

export async function setAd(
  ad: Version,
  action: "published" | "hidden" | "deleted"
): Promise<void> {
  const { error } = await supabase.rpc("admin_set_ad", {
    p_id: ad.id,
    p_seen: ad.updated_at,
    p_action: action,
  });
  if (error) {
    throw error;
  }
}
