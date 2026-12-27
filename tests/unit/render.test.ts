import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fromScheduler } from "../../api/_cron";
import handler from "../../api/render";

const SHELL =
  '<html><head><title>x</title><meta name="robots" content="index"></head></html>';
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset().mockResolvedValueOnce(new Response(SHELL));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const open = (id = "1") =>
  handler(new Request(`https://site.test/api/render?type=job&id=${id}`));

it("says 404 for a job that is gone and for an address that is no id", async () => {
  fetchMock.mockResolvedValueOnce(Response.json([]));
  const gone = await open();
  expect(gone.status).toBe(404);
  expect(await gone.text()).toContain('content="noindex, follow"');

  fetchMock
    .mockReset()
    .mockResolvedValueOnce(new Response(SHELL))
    .mockResolvedValueOnce(new Response("{}", { status: 400 }));
  expect((await open("nonsense")).status).toBe(404);
});

it.each([
  ["answers with an error", () => Promise.resolve(new Response("", { status: 500 }))],
  ["does not answer", () => Promise.reject(new Error("timeout"))],
])("asks search engines to come back when the database %s", async (_, answer) => {
  fetchMock.mockImplementationOnce(answer);
  const response = await open();
  expect(response.status).toBe(503);
  expect(response.headers.get("Retry-After")).toBe("300");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  // People still get the app.
  expect(await response.text()).toBe(SHELL);
});

it("keeps an advert for a minute only, its author can take it down", async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json([{ id: "1", title: "Picker", description: "Apples" }])
  );
  const response = await open();
  expect(response.status).toBe(200);
  expect(await response.text()).toContain("Picker");
  expect(response.headers.get("Cache-Control")).toBe("public, s-maxage=60");
});

it("does not keep an error page in the place of the app", async () => {
  fetchMock
    .mockReset()
    .mockResolvedValueOnce(new Response("Oops", { status: 500 }));
  const response = await open();
  expect(response.status).toBe(302);
  expect(response.headers.get("Location")).toContain("/app.html");
});

it("lets in the scheduler only with the whole secret", () => {
  const ask = (authorization?: string) =>
    fromScheduler(
      new Request("https://site.test", {
        headers: authorization ? { authorization } : {},
      })
    );
  expect(ask("Bearer undefined")).toBe(false);
  vi.stubEnv("CRON_SECRET", "abc");
  expect(ask("Bearer abc")).toBe(true);
  expect(ask("Bearer abd")).toBe(false);
  expect(ask("Bearer ab")).toBe(false);
  expect(ask()).toBe(false);
});

it("asks for no advert its seller deleted", async () => {
  fetchMock.mockResolvedValueOnce(Response.json([]));
  await handler(new Request("https://site.test/api/render?type=listing&id=1"));
  expect(fetchMock.mock.calls[1][0]).toContain("status=neq.deleted");
});
