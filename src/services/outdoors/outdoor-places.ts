import { serverUrl } from "@/settings/platform";
import type {
  OutdoorAnswer,
  OutdoorKind,
  OutdoorPlace,
} from "@/types/outdoors";

export const SLEEP_KINDS = [
  "tent",
  "vehicle",
  "shelter",
  "hut",
  "hostel",
] as const satisfies OutdoorKind[];
export type SleepKind = (typeof SLEEP_KINDS)[number];

export type Point = { lat: number; lng: number };
export type Box = { south: number; west: number; north: number; east: number };
type What = "sleep" | "water";
/** The south-west corner of a square the server knows. */
export type Square = Point & { what: What };

const SIZE: Record<What, number> = { sleep: 1, water: 0.25 };
/** More squares than these are a sign to zoom in first. */
const MOST: Record<What, number> = { sleep: 9, water: 9 };
const FULL_TURN = 360;

const wrap = (lng: number) =>
  ((((lng + FULL_TURN / 2) % FULL_TURN) + FULL_TURN) % FULL_TURN) -
  FULL_TURN / 2;

/** The squares a view touches, or null when it shows too much of the world. */
export function squaresIn(box: Box, what: What): Square[] | null {
  const size = SIZE[what];
  const first = (value: number) => Math.floor(value / size);
  const rows = first(box.north) - first(box.south) + 1;
  const columns = first(box.east) - first(box.west) + 1;
  if (rows * columns > MOST[what]) {
    return null;
  }
  return Array.from({ length: rows * columns }, (_, index) => ({
    what,
    lat: (first(box.south) + Math.floor(index / columns)) * size,
    lng: wrap((first(box.west) + (index % columns)) * size),
  }));
}

export async function placesIn(
  { what, lat, lng }: Square,
  signal?: AbortSignal
): Promise<OutdoorAnswer> {
  const response = await fetch(
    serverUrl(`/api/outdoors?what=${what}&lat=${lat}&lng=${lng}`),
    { signal }
  );
  if (!response.ok) {
    throw new Error(`Outdoor places: ${response.status}`);
  }
  return response.json();
}

const EARTH_KM = 6371;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** As the crow flies, in kilometres. */
export function distanceKm(from: Point, to: Point): number {
  const half =
    Math.sin(radians(to.lat - from.lat) / 2) ** 2 +
    Math.cos(radians(from.lat)) *
      Math.cos(radians(to.lat)) *
      Math.sin(radians(to.lng - from.lng) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(half));
}

const inside = (box: Box, { lat, lng }: Point) =>
  lat >= box.south &&
  lat <= box.north &&
  [lng, lng + FULL_TURN, lng - FULL_TURN].some(
    (turned) => turned >= box.west && turned <= box.east
  );

const isSleepKind = (kind: OutdoorKind): kind is SleepKind =>
  SLEEP_KINDS.some((known) => known === kind);

/** What the view shows of the chosen kinds, the nearest to a point first. */
export function choosePlaces<Place extends OutdoorPlace>(
  places: Place[],
  { box, kinds, near }: { box: Box; kinds: SleepKind[]; near: Point }
): Place[] {
  const wanted = ({ kind, vehicle }: OutdoorPlace) =>
    !isSleepKind(kind) ||
    kinds.length === 0 ||
    kinds.includes(kind) ||
    Boolean(vehicle && kinds.includes("vehicle"));
  return [...new Map(places.map((place) => [place.id, place])).values()]
    .filter((place) => wanted(place) && inside(box, place))
    .map((place) => ({ place, km: distanceKm(near, place) }))
    .sort((a, b) => a.km - b.km)
    .map(({ place }) => place);
}

/** A pin is 32 pixels wide: closer than this they cover each other. */
const APART = 36;
const TILE = 256;
const HALF_TURN = FULL_TURN / 2;
/** Which pin stays: a bed or a pitch before a roof, a roof before a tap. */
const SURE: Record<OutdoorKind, number> = {
  tent: 0,
  vehicle: 0,
  hut: 0,
  hostel: 0,
  shelter: 1,
  water: 2,
  shower: 2,
  toilets: 2,
};

const CHOSEN = -2;
const MEMBERS = -1;

/** Where a place is drawn at a zoom, in pixels of the whole world. */
const drawnAt = ({ lat, lng }: Point, zoom: number) => {
  const world = TILE * 2 ** zoom;
  const sine = Math.sin(radians(lat));
  return {
    x: ((lng + HALF_TURN) / FULL_TURN) * world,
    y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * world,
  };
};

/**
 * The places that get a pin: where several would cover each other, one stays.
 * The same places give the same pins, so they do not jump as the map moves.
 */
export function pinsFor<Place extends OutdoorPlace & { spot?: unknown }>(
  places: Place[],
  zoom: number,
  chosen?: string
): Place[] {
  // What a member wrote about goes before what the map only draws.
  const rank = ({ id, kind, spot }: Place) =>
    (id === chosen && CHOSEN) || (spot ? MEMBERS : SURE[kind]);
  const drawn = new Map<string, { x: number; y: number }[]>();
  const around = [-1, 0, 1];
  // Copied and sorted the old way: phones on the road are not the newest.
  return [...places]
    .sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id))
    .filter((place) => {
      const pin = drawnAt(place, zoom);
      const column = Math.floor(pin.x / APART);
      const row = Math.floor(pin.y / APART);
      const covered = around.some((right) =>
        around.some((down) =>
          drawn
            .get(`${column + right} ${row + down}`)
            ?.some(
              (other) => Math.hypot(other.x - pin.x, other.y - pin.y) < APART
            )
        )
      );
      if (!covered) {
        const key = `${column} ${row}`;
        drawn.set(key, [...(drawn.get(key) ?? []), pin]);
      }
      return !covered;
    });
}

/** Where a view is, as it stands in the address: "50.8123,14.3055,12". */
export type View = Point & { zoom: number };
/** Europe, too far away to show anything: the page asks to come closer. */
export const START: View = { lat: 50, lng: 14.5, zoom: 5 };
const DIGITS = 4;
const LAST_ZOOM = 19;

export const viewText = ({ lat, lng, zoom }: View): string =>
  [lat.toFixed(DIGITS), wrap(lng).toFixed(DIGITS), Math.round(zoom)].join(",");

export function viewFrom(text: string | undefined): View | null {
  const [lat, lng, zoom, ...rest] = (text ?? "").split(",").map(Number);
  const valid =
    text &&
    rest.length === 0 &&
    Math.abs(lat) <= 85 &&
    Math.abs(lng) <= 180 &&
    zoom >= 2 &&
    zoom <= LAST_ZOOM;
  return valid ? { lat, lng, zoom } : null;
}

const WAIT_MS = 10_000;
const KEPT_MS = 300_000;

/** Asks the browser, which asks the visitor. The answer stays in the page. */
export const whereAmI = () =>
  new Promise<Point>((found, refused) => {
    if (!("geolocation" in navigator)) {
      refused(new Error("No geolocation"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => found({ lat: coords.latitude, lng: coords.longitude }),
      refused,
      { enableHighAccuracy: true, timeout: WAIT_MS, maximumAge: KEPT_MS }
    );
  });
