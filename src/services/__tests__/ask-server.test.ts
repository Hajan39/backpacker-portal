import { afterEach, expect, it, vi } from "vitest";

async function load(isApp: boolean) {
  vi.resetModules();
  vi.doMock("@/settings/platform", () => ({
    isApp,
    serverUrl: (path: string) => (isApp ? `https://site.test${path}` : path),
  }));
  return import("../ask-server");
}
const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => {
  fetchMock.mockReset();
  vi.restoreAllMocks();
});

async function refusals(isApp: boolean, online: boolean): Promise<number> {
  const { askServer, SERVER_REFUSED } = await load(isApp);
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(online);
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  const told = vi.fn();
  window.addEventListener(SERVER_REFUSED, told);
  await expect(askServer("/api/x", {})).rejects.toThrow("Failed to fetch");
  window.removeEventListener(SERVER_REFUSED, told);
  return told.mock.calls.length;
}

it("tells the member of the app when the server is behind a wall", async () => {
  expect(await refusals(true, true)).toBe(1);
  expect(fetchMock.mock.calls[0][0]).toBe("https://site.test/api/x");
});

it("says nothing without a connection and nothing on the website", async () => {
  expect(await refusals(true, false)).toBe(0);
  expect(await refusals(false, true)).toBe(0);
  expect(fetchMock.mock.lastCall?.[0]).toBe("/api/x");
});
