import { afterEach, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/unsubscribe";

const TOKEN = "11111111-1111-4111-8111-111111111111";
const fetchMock = vi.fn();
const open = (query: string, method = "POST") =>
  handler(new Request(`https://site.test/api/unsubscribe?${query}`, { method }));

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("ends the subscription of the token and of nobody else", async () => {
  fetchMock.mockResolvedValue(Response.json([{}]));
  expect((await open(`token=${TOKEN}`)).status).toBe(200);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0];
  const { pathname, search } = new URL(url);
  expect(pathname).toBe("/rest/v1/newsletter_subscribers");
  expect(search).toBe(`?unsubscribe_token=eq.${TOKEN}`);
  expect(init.method).toBe("PATCH");
  expect(Object.keys(JSON.parse(init.body))).toEqual(["unsubscribed_at"]);
});

it("stops the e-mails of one member", async () => {
  fetchMock.mockResolvedValue(Response.json(true));
  expect((await open(`member=${TOKEN}`)).status).toBe(200);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toContain("/rpc/stop_notification_emails");
  expect(JSON.parse(init.body)).toEqual({ p_token: TOKEN });
});

it.each(["token", "member"])(
  "changes nothing when a mail scanner follows the %s link",
  async (name) => {
    const shown = await open(`${name}=${TOKEN}`, "GET");
    expect(await shown.text()).toContain('method="post"');
    expect(fetchMock).not.toHaveBeenCalled();
  }
);

it.each(["", "token=x", "token=not.is.null", "member=x"])(
  "refuses the address with %j",
  async (query) => {
    expect((await open(query)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  }
);

it("does not say that it worked when it did not", async () => {
  fetchMock.mockResolvedValueOnce(Response.json([]));
  expect((await open(`token=${TOKEN}`)).status).toBe(404);
  fetchMock.mockResolvedValueOnce(new Response("", { status: 500 }));
  expect((await open(`token=${TOKEN}`)).status).toBe(502);
  fetchMock.mockRejectedValueOnce(new Error("timeout"));
  expect((await open(`token=${TOKEN}`)).status).toBe(500);
});
