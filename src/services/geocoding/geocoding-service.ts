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
