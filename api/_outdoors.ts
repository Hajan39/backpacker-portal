import type {
  OutdoorAnswer,
  OutdoorKind,
  OutdoorPlace,
} from "../src/types/outdoors.js";
import { spend } from "./_rate-limit.js";

/**
 * Where one can sleep outside or in a car, and water and showers, as people
 * drew them in OpenStreetMap. Answers for GET /api/outdoors:
 *
 *   what=sleep&lat=50&lng=14       a square of one degree from this corner
 *   what=water&lat=50.25&lng=14.5  a quarter of a degree, there are more of them
 *
 * The squares are fixed, so one answer serves everybody for a week and the
 * public server of Overpass is asked rarely. It learns the square, not who asks.
 */
const OVERPASS = "https://overpass-api.de/api/interpreter";
const AGENT = "BackpackerPortal/1.0 (+https://www.backpackerportal.com)";
const SIZE = { sleep: 1, water: 0.25 } as const;
type What = keyof typeof SIZE;
const MOST = 3000;
const TIMEOUT_MS = 30_000;
const MOST_WAITING = 12;
const NAME_LENGTH = 80;
const WEB_LENGTH = 200;
const CACHE = "public, s-maxage=604800, stale-while-revalidate=2592000";

const OPEN = '["access"!~"^(private|no)$"]';
// Roofs nobody sleeps under: bus stops, parasols, stands for animals.
const NOT_SHELTERS =
  "^(public_transport|changing_rooms|field_shelter|gazebo|pavilion|sun_shelter)$";
const QUERIES: Record<What, string[]> = {
  sleep: [
    `["tourism"~"^(camp_site|caravan_site|alpine_hut|wilderness_hut|hostel)$"]${OPEN}`,
    `["amenity"="shelter"]["shelter_type"!~"${NOT_SHELTERS}"]${OPEN}`,
  ],
  water: [
    `["amenity"~"^(drinking_water|shower|toilets)$"]["access"!~"^(private|no|customers)$"]`,
  ],
};
const KINDS: Record<string, OutdoorKind> = {
  camp_site: "tent",
  caravan_site: "vehicle",
  alpine_hut: "hut",
  wilderness_hut: "hut",
  hostel: "hostel",
  shelter: "shelter",
  drinking_water: "water",
  shower: "shower",
  toilets: "toilets",
};

type Tags = Record<string, string>;
type Element = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Tags;
};

const yesNo = (value?: string): boolean | undefined =>
  value === undefined || value === "unknown" ? undefined : value !== "no";
const round = (value: number) => Math.round(value * 1e6) / 1e6;
/** A tag is whatever somebody typed: only a real web address goes on. */
const webOf = (value = ""): string | undefined => {
  if (value.length > WEB_LENGTH || !URL.canParse(value)) {
    return;
  }
  const { protocol, href } = new URL(value);
  return protocol === "https:" || protocol === "http:" ? href : undefined;
};

export function placeOf(element: Element): OutdoorPlace | null {
  const { type, id, tags = {}, center } = element;
  const lat = element.lat ?? center?.lat;
  const lng = element.lon ?? center?.lon;
  const named = KINDS[tags.tourism ?? ""] ?? KINDS[tags.amenity ?? ""];
  if (!named || lat === undefined || lng === undefined) {
    return null;
  }
  const noTents = named === "tent" && tags.tents === "no";
  const name = tags.name?.trim().slice(0, NAME_LENGTH);
  const website = webOf(tags.website ?? tags["contact:website"]);
  const facts = {
    fee: yesNo(tags.fee),
    water: yesNo(tags.drinking_water),
    shower: yesNo(tags.shower),
    toilets: yesNo(tags.toilets),
    vehicle:
      named === "tent" && !noTents
        ? [tags.caravans, tags.motorhome].some(yesNo) || undefined
        : undefined,
  };
  return {
    id: `${type[0]}${id}`,
    kind: noTents ? "vehicle" : named,
    lat: round(lat),
    lng: round(lng),
    ...(name && { name }),
    ...(website && { website }),
    ...facts,
  };
}

export const queryFor = (what: What, lat: number, lng: number): string => {
  const box = `(${lat},${lng},${lat + SIZE[what]},${lng + SIZE[what]})`;
  const wanted = QUERIES[what].map((filter) => `nwr${filter}${box};`).join("");
  return `[out:json][timeout:25];(${wanted});out center qt ${MOST + 1};`;
};

async function ask(what: What, lat: number, lng: number) {
  const response = await fetch(OVERPASS, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": AGENT,
    },
    body: new URLSearchParams({ data: queryFor(what, lat, lng) }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Overpass answered ${response.status}`);
  }
  const { elements, remark } = (await response.json()) as {
    elements?: Element[];
    remark?: string;
  };
  // It says 200 also when it ran out of time in the middle.
  if (!elements || remark) {
    throw new Error(`Overpass did not finish: ${remark ?? "no elements"}`);
  }
  return {
    places: elements
      .slice(0, MOST)
      .map(placeOf)
      .filter((place) => place !== null),
    more: elements.length > MOST,
  } satisfies OutdoorAnswer;
}

// One question at a time: the public server refuses more from one address.
let last: Promise<unknown> = Promise.resolve();
const asked = new Map<string, Promise<OutdoorAnswer>>();

function inTurn(key: string, work: () => Promise<OutdoorAnswer>) {
  const same = asked.get(key);
  if (same) {
    return same;
  }
  if (asked.size >= MOST_WAITING) {
    return null;
  }
  const mine = last.then(work, work);
  asked.set(key, mine);
  last = mine.then(
    () => asked.delete(key),
    () => asked.delete(key)
  );
  return mine;
}

const refuse = (error: string, status: number, headers?: HeadersInit) =>
  Response.json(
    { error },
    { status, headers: { "Cache-Control": "no-store", ...headers } }
  );

const corner = (value: string | null, size: number, most: number) => {
  const number = value ? Number(value) : Number.NaN;
  return Number.isInteger(number / size) && number >= -most && number < most
    ? number
    : null;
};

export async function outdoors(req: Request): Promise<Response> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return refuse("Method not allowed", 405, { Allow: "GET, HEAD" });
  }
  const { searchParams } = new URL(req.url);
  const what = searchParams.get("what");
  if (what !== "sleep" && what !== "water") {
    return refuse("Unknown kind", 400);
  }
  const lat = corner(searchParams.get("lat"), SIZE[what], 90);
  const lng = corner(searchParams.get("lng"), SIZE[what], 180);
  if (lat === null || lng === null) {
    return refuse("Unknown square", 400);
  }
  const caller = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";
  const { allowed, retryAfter } = spend(`outdoors:${caller}`, {
    perMinute: 30,
    burst: 40,
  });
  const answer = allowed
    ? inTurn(`${what} ${lat} ${lng}`, () => ask(what, lat, lng))
    : null;
  if (!answer) {
    return refuse("Too many questions", 429, {
      "Retry-After": String(retryAfter || 20),
    });
  }
  try {
    return Response.json(await answer, {
      // The apps may read it only with a header of their own, see _cors.ts.
      headers: { "Cache-Control": CACHE, Vary: "Origin" },
    });
  } catch (error) {
    console.error("Outdoor places:", error);
    return refuse("The map does not answer", 502);
  }
}
