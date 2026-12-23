import { describe, expect, it } from "vitest";
import { createGeocoder } from "../shared/geocode.ts";

function setup(found: string) {
  const asked: string[] = [];
  const geocoder = createGeocoder(
    { get: async () => null, set: async () => undefined },
    {
      sleep: async () => undefined,
      fetchImpl: (async (url: string) => {
        const query = new URL(String(url)).searchParams.get("q") ?? "";
        asked.push(query);
        const hits = query === found ? [{ lat: "-41.5", lon: "173.9" }] : [];
        return new Response(JSON.stringify(hits));
      }) as typeof fetch,
    }
  );
  return { asked, geocoder };
}

describe("geocoding combined place names", () => {
  it("tries the first place when the whole name is unknown", async () => {
    const { asked, geocoder } = setup("marlborough");
    expect(await geocoder.geocode("Marlborough/Blenheim/Picton", "NZ")).toEqual(
      { latitude: -41.5, longitude: 173.9 }
    );
    expect(asked).toEqual(["marlborough/blenheim/picton", "marlborough"]);
  });

  it("does not guess without a country", async () => {
    const { asked, geocoder } = setup("nelson");
    expect(await geocoder.geocode("Nelson/Abel Tasman")).toBeNull();
    expect(asked).toHaveLength(1);
  });
});
