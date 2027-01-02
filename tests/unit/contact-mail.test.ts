import { afterEach, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/send-email";

const ID = "11111111-1111-4111-8111-111111111111";
const MEMBER = "22222222-2222-4222-8222-222222222222";
const fetchMock = vi.fn();
let submission: Record<string, unknown> | undefined;

/** The table: an update changes a row only while the condition still holds. */
function table(url: string, init?: RequestInit) {
  if (init?.method !== "PATCH") {
    return submission ? [submission] : [];
  }
  const unchanged = new URL(url).searchParams.get("updated_at");
  if (!submission || unchanged !== `eq.${submission.updated_at}`) {
    return [];
  }
  submission = { ...submission, ...JSON.parse(String(init.body)) };
  return [submission];
}

beforeEach(() => {
  // As the database writes it, to the microsecond and with a plus.
  const saved = new Date(Date.now() - 1000).toISOString().replace("Z", "123+00:00");
  submission = {
    name: "Ann <b>",
    email: "ann@example.test",
    subject: "Hello\r\nBcc: other@example.test",
    message: "<script>alert(1)</script>",
    user_id: null,
    created_at: saved,
    updated_at: saved,
  };
  vi.stubEnv("ADMIN_EMAIL", "admin@example.test");
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  fetchMock.mockReset().mockImplementation((url: string, init?: RequestInit) => {
    if (url.includes("contact_submissions")) {
      return Promise.resolve(Response.json(table(url, init)));
    }
    if (url.includes("/auth/v1/user")) {
      return Promise.resolve(Response.json({ id: MEMBER }));
    }
    return Promise.resolve(Response.json({ data: [{ id: "1" }] }));
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let caller = 0;
const send = (submissionId: unknown = ID, headers: HeadersInit = {}) =>
  handler(
    new Request("https://site.test/api/send-email", {
      method: "POST",
      // Another address each time, so that the limit does not interfere.
      headers: { "x-forwarded-for": `192.0.2.${caller++}`, ...headers },
      body: JSON.stringify({ type: "contact", submissionId }),
    })
  );
const mails = () =>
  (fetchMock.mock.calls as [string, RequestInit][]).filter(
    ([url]) => new URL(url).hostname === "api.resend.com"
  );

it("mails a new message to the operator and nobody else, escaped", async () => {
  expect((await send()).status).toBe(200);
  expect(mails()).toHaveLength(1);
  const body = mails()[0][1].body as string;
  expect(body).toContain("admin@example.test");
  expect(body).not.toContain("<script>");
  const [mail] = [JSON.parse(body)].flat();
  expect([mail.to].flat()).toEqual(["admin@example.test"]);
  expect(mail.subject).not.toMatch(/[\r\n]/);
});

it("mails one message once, also when it is asked for many times at once", async () => {
  const answers = await Promise.all(Array.from({ length: 10 }, () => send()));
  const codes = answers.map(({ status }) => status).sort();
  expect(codes).toEqual([200, ...new Array(9).fill(409)]);
  expect((await send()).status).toBe(409);
  expect(mails()).toHaveLength(1);
});

it("sends nothing when it cannot note that it did", async () => {
  const answer = fetchMock.getMockImplementation();
  fetchMock.mockImplementation((url: string, init?: RequestInit) =>
    init?.method === "PATCH"
      ? Promise.resolve(new Response("{}", { status: 503 }))
      : answer?.(url, init)
  );
  expect((await send()).status).toBe(500);
  expect(mails()).toHaveLength(0);
});

it("refuses an old message, a missing one and one of somebody else", async () => {
  submission = { ...submission, created_at: "2026-01-01T00:00:00Z" };
  expect((await send()).status).toBe(409);
  submission = undefined;
  expect((await send()).status).toBe(404);
  submission = { user_id: MEMBER, created_at: new Date().toISOString() };
  expect((await send()).status).toBe(403);
  expect((await send("1&select=*")).status).toBe(400);
  expect(mails()).toHaveLength(0);
});

it("stops a visitor who sends again and again", async () => {
  const headers = { "x-forwarded-for": "198.51.100.1" };
  const answers: number[] = [];
  for (let i = 0; i < 30; i++) {
    answers.push((await send(ID, headers)).status);
  }
  expect(answers[0]).toBe(200);
  expect(answers.at(-1)).toBe(429);
});

it("does nothing without its settings", async () => {
  vi.stubEnv("ADMIN_EMAIL", "");
  expect((await send()).status).toBe(503);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("lets a blocked account write to us, and refuses a token that is not valid", async () => {
  submission = { ...submission, user_id: MEMBER };
  const signed = { Authorization: "Bearer member" };
  expect((await send(ID, signed)).status).toBe(200);
  // Whether they are blocked is not even asked.
  expect(fetchMock.mock.calls.some(([url]) => url.includes("account_blocks"))).toBe(false);
  fetchMock.mockImplementation(() =>
    Promise.resolve(new Response("{}", { status: 401 }))
  );
  expect((await send(ID, signed)).status).toBe(401);
  expect((await send(ID, { Authorization: "Basic x" })).status).toBe(401);
});
