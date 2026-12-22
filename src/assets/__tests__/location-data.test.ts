import { afterEach, describe, expect, it, vi } from "vitest";
import { getCitiesByCountry } from "../location-data";

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe("getCitiesByCountry", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches only the requested country, once", async () => {
    const fetchMock = vi.fn().mockResolvedValue(respond([{ city: "Praha" }]));
    vi.stubGlobal("fetch", fetchMock);

    await getCitiesByCountry("CZ");
    const cities = await getCitiesByCountry("CZ");

    expect(cities).toEqual([{ city: "Praha" }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/data/cities/CZ.json");
  });

  it("does not cache a failed request", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(respond(null, 500))
      .mockResolvedValueOnce(respond([]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCitiesByCountry("NZ")).rejects.toThrow("500");
    await expect(getCitiesByCountry("NZ")).resolves.toEqual([]);
  });

  it("ignores values that are not a country code", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCitiesByCountry("../x")).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
