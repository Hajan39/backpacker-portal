import { afterEach, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/send-job-alerts";

const job = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Apple picker",
  company: "Orchard",
  location: "Hastings",
  country: "NZ",
  category: "farm",
  description: "Pick apples",
  perks: [],
  created_at: "2026-12-20T00:00:00Z",
};
const reader = {
  id: "22222222-2222-4222-8222-222222222222",
  email: "reader@example.test",
  unsubscribe_token: "33333333-3333-4333-8333-333333333333",
  filters: null,
  language: "en",
  member: null,
};
const fetchMock = vi.fn();

function serve(readers: unknown[], mailStatus = 200) {
  fetchMock.mockImplementation((url: string, init?: RequestInit) => {
    if (new URL(url).hostname === "api.resend.com") {
      return Promise.resolve(Response.json({}, { status: mailStatus }));
    }
    if (init?.method === "PATCH") {
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    return Promise.resolve(
      Response.json(url.includes("/jobs?") ? [job] : readers)
    );
  });
}

const run = (authorization = "Bearer cron") =>
  handler(
    new Request("https://site.test/api/send-job-alerts", {
      headers: { authorization },
    })
  );
type Call = [string, RequestInit];
const calls = () => fetchMock.mock.calls as Call[];
const recorded = () => calls().filter(([, init]) => init?.method === "PATCH");

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("CRON_SECRET", "cron");
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("mails confirmed readers with a way out, and remembers it", async () => {
  serve([reader]);
  const response = await run();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ sent: 1, failed: 0 });
  const readers = calls().find(([url]) => url.includes("?select=id,email"));
  expect(readers?.[0]).toContain("unsubscribed_at=is.null");
  expect(readers?.[0]).toContain("confirmed_at=not.is.null");
  // Nobody gets two in one week, and no expired or hidden job is offered.
  const [, before] = readers?.[0].match(/last_alert_sent_at\.lt\.([^)]+)/) ?? [];
  const days = (Date.now() - Date.parse(before)) / 86_400_000;
  expect(days).toBeGreaterThan(5);
  expect(days).toBeLessThan(7);
  const jobs = calls().find(([url]) => url.includes("/jobs?"))?.[0];
  expect(jobs).toContain("listed=is.true");
  expect(jobs).toContain(
    `valid_until.gte.${new Date().toISOString().slice(0, 10)}`
  );
  const mail = calls().find(([url]) => new URL(url).hostname === "api.resend.com");
  expect(mail?.[1].body).toContain("Apple picker");
  expect(mail?.[1].body).toContain(reader.unsubscribe_token);
  expect(recorded()).toHaveLength(1);
});

it("sends nothing when no job suits the reader", async () => {
  serve([{ ...reader, filters: { country: "AU" } }]);
  expect(await (await run()).json()).toMatchObject({ sent: 0, nothingNew: 1 });
});

it("reports a failure when every mail was refused", async () => {
  serve([reader], 500);
  const response = await run();
  expect(response.status).toBe(500);
  expect(await response.json()).toMatchObject({ sent: 0, failed: 1 });
  expect(recorded()).toHaveLength(0);
});

it("is only for the scheduler", async () => {
  serve([reader]);
  expect((await run("Bearer other")).status).toBe(401);
  expect(fetchMock).not.toHaveBeenCalled();
});
