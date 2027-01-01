type Coords = {
  lat: number;
  lng: number;
};

export async function geocodeLocation(
  location: string
): Promise<Coords | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "BackpackerPortal/1.0 (https://backpackerportal.cz)",
      },
    });
    if (!res.ok) {
      return null;
    }
    const results = (await res.json()) as Array<{ lat: string; lon: string }>;
    const result = results[0];
    if (!result) {
      return null;
    }
    return {
      lat: Number.parseFloat(result.lat),
      lng: Number.parseFloat(result.lon),
    };
  } catch {
    return null;
  }
}

const WAIT_MS = 8000;
/** About a hundred metres: enough for the name of a village. */
const NAME_DECIMALS = 3;
const SETTLEMENTS = [
  "hamlet",
  "village",
  "suburb",
  "town",
  "city",
  "municipality",
  "county",
] as const;

/** The nearest village or town in the given language, or null. Never throws. */
export async function placeNameAt(
  { lat, lng }: Coords,
  language: string
): Promise<string | null> {
  const query = new URLSearchParams({
    lat: lat.toFixed(NAME_DECIMALS),
    lon: lng.toFixed(NAME_DECIMALS),
    format: "jsonv2",
    zoom: "14",
    "accept-language": language,
  });
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${query}`,
      { signal: AbortSignal.timeout(WAIT_MS) }
    );
    if (!response.ok) {
      return null;
    }
    const { address = {} } = (await response.json()) as {
      address?: Record<string, string>;
    };
    const kind = SETTLEMENTS.find((one) => address[one]);
    return kind ? address[kind] : null;
  } catch {
    return null;
  }
}
