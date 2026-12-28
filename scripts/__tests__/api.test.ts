import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sendEmail from "../../api/send-email.ts";
import sendAlerts from "../../api/send-job-alerts.ts";
import unsubscribe from "../../api/unsubscribe.ts";

const USER = "11111111-1111-4111-8111-111111111111";
const SUBMISSION = "22222222-2222-4222-8222-222222222222";
const JOB = "33333333-3333-4333-8333-333333333333";
const OTHER = "44444444-4444-4444-8444-444444444444";

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

type Call = { url: string; init?: RequestInit };
let calls: Call[] = [];
const isMail = (call: Call) =>
  new URL(call.url).hostname === "api.resend.com";

function stubFetch(handler: (url: string, init?: RequestInit) => Response) {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    // Nothing was changed in the administration.
    return url.includes("/mail_texts?") ? reply([]) : handler(url, init);
  });
}

beforeEach(() => {
  calls = [];
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.stubEnv("ADMIN_EMAIL", "admin@example.com");
  vi.stubEnv("CRON_SECRET", "cron");
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const post = (body: unknown, token?: string) =>
  new Request("https://site.test/api/send-email", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(body),
  });

function emailBackend(sender: string | null = USER) {
  stubFetch((url) => {
    if (url.includes("/auth/v1/user")) {
      return reply({ id: USER, email: "me@example.com" });
    }
    if (url.includes("/contact_submissions?")) {
      return reply([
        {
          name: "<b>Me</b>",
          email: "me@example.com",
          subject: "Hi\r\nBcc: x",
          message: "<img src=x>\nhello",
          user_id: sender,
        },
      ]);
    }
    return reply({});
  });
}

const contact = { type: "contact", submissionId: SUBMISSION };

describe("send-email", () => {
  it("lets a guest name only a message written by a guest", async () => {
    emailBackend(null);
    expect((await sendEmail(post(contact))).status).toBe(200);
    calls.length = 0;
    emailBackend();
    expect((await sendEmail(post(contact))).status).toBe(403);
    expect(calls.some(isMail)).toBe(false);
  });

  it("sends nothing for a message that does not exist", async () => {
    stubFetch(() => reply([]));
    expect((await sendEmail(post(contact))).status).toBe(404);
    expect(calls.some(isMail)).toBe(false);
  });

  it("rejects an invalid session", async () => {
    stubFetch(() => reply({}, 401));
    expect((await sendEmail(post(contact, "bad"))).status).toBe(401);
    expect(calls.some(isMail)).toBe(false);
  });

  it("builds an escaped email from database rows", async () => {
    emailBackend();
    const res = await sendEmail(post(contact, "token"));
    expect(res.status).toBe(200);
    const [sent] = JSON.parse(String(calls.at(-1)?.init?.body));
    expect(sent.to).toEqual(["admin@example.com"]);
    expect(sent.subject).toBe("[Contact] Hi Bcc: x");
    expect(sent.html).toContain("&lt;img src=x&gt;<br>hello");
    expect(sent.html).toContain("&lt;b&gt;Me&lt;/b&gt;");
    expect(sent.html).not.toContain("<img src=x");
  });

  it("refuses someone else's submission and bad ids", async () => {
    emailBackend(OTHER);
    expect((await sendEmail(post(contact, "token"))).status).toBe(403);
    const bad = { type: "contact", submissionId: "1&select=*" };
    expect((await sendEmail(post(bad, "token"))).status).toBe(400);
    expect(calls.some(isMail)).toBe(false);
  });
});

describe("unsubscribe", () => {
  const url = `https://site.test/api/unsubscribe?token=${USER}`;

  it("does not change anything on GET", async () => {
    stubFetch(() => reply([{}]));
    const res = await unsubscribe(new Request(url));
    expect(await res.text()).toContain('<form method="post"');
    expect(calls).toHaveLength(0);
  });

  it("unsubscribes on POST", async () => {
    stubFetch(() => reply([{}]));
    const res = await unsubscribe(
      new Request(url, {
        method: "POST",
        body: "List-Unsubscribe=One-Click",
      })
    );
    expect(res.status).toBe(200);
    expect(calls[0].init?.method).toBe("PATCH");
  });

  it("stops a member's notification e-mails only on POST", async () => {
    const link = `https://site.test/api/unsubscribe?member=${USER}`;
    stubFetch(() => reply(true));
    expect(await (await unsubscribe(new Request(link))).text()).toContain(
      '<form method="post"'
    );
    expect(calls).toHaveLength(0);
    const res = await unsubscribe(new Request(link, { method: "POST" }));
    expect(res.status).toBe(200);
    expect(calls[0].url).toContain("rpc/stop_notification_emails");
    expect(calls[0].init?.body).toBe(JSON.stringify({ p_token: USER }));
  });
});

const alertJob = (title: string, country: string) => ({
  id: JOB,
  title,
  company: null,
  location: "",
  description: "",
  country,
  perks: [],
});

describe("send-job-alerts", () => {
  const request = () =>
    new Request("https://site.test/api/send-job-alerts", {
      headers: { Authorization: "Bearer cron" },
    });

  it("returns 500 when the database is unreachable", async () => {
    stubFetch(() => reply({}, 503));
    expect((await sendAlerts(request())).status).toBe(500);
  });

  it("pages through subscribers and records each send", async () => {
    const subscriber = (i: number) => ({
      id: `id-${String(i).padStart(3, "0")}`,
      email: `s${i}@example.com`,
      unsubscribe_token: `t${i}`,
    });
    stubFetch((url, init) => {
      if (url.includes("/jobs?")) {
        return reply([alertJob("Picker", "NZ"), alertJob("Barista", "AU")]);
      }
      if (url.includes("newsletter_subscribers?select")) {
        const second = url.includes("id=gt.");
        const length = second ? 1 : 100;
        return reply(
          Array.from({ length }, (_, i) => subscriber(second ? 100 : i))
        );
      }
      return reply({}, init?.method === "PATCH" ? 200 : 201);
    });
    const res = await sendAlerts(request());
    expect(await res.json()).toEqual({
      jobs: 2,
      subscribers: 101,
      sent: 101,
      failed: 0,
      unrecorded: 0,
      nothingNew: 0,
    });
    const mail = calls.find(isMail);
    const [body] = JSON.parse(String(mail?.init?.body));
    expect(body.subject).toBe("New jobs this week: 2");
    expect(body.headers["List-Unsubscribe-Post"]).toBe(
      "List-Unsubscribe=One-Click"
    );
    expect(calls.filter((c) => c.init?.method === "PATCH")).toHaveLength(101);
  });

  it("sends only jobs matching the saved search, or nothing", async () => {
    const subscriber = (id: string, filters: unknown) => ({
      id,
      email: `${id}@example.com`,
      unsubscribe_token: id,
      filters,
    });
    stubFetch((url) => {
      if (url.includes("/jobs?")) {
        return reply([alertJob("Picker", "NZ"), alertJob("Barista", "AU")]);
      }
      if (url.includes("newsletter_subscribers?select")) {
        return reply([
          subscriber("a", { country: "AU", q: "barista" }),
          subscriber("b", { country: "CA" }),
        ]);
      }
      return reply({});
    });
    const res = await sendAlerts(request());
    expect(await res.json()).toMatchObject({ sent: 1, nothingNew: 1 });
    const mails = calls.filter(isMail);
    expect(mails).toHaveLength(1);
    const [body] = JSON.parse(String(mails[0].init?.body));
    expect(body.subject).toBe(
      "New jobs for “barista · Australia”: 1"
    );
    expect(body.html).toContain("Barista");
    expect(body.html).not.toContain("Picker");
    expect(body.html).toContain("country=AU&amp;q=barista&amp;utm_");
  });

  it("writes in the language of the account, else of the subscription", async () => {
    const subscriber = (id: string, language: unknown, contact: unknown) => ({
      id,
      email: `${id}@example.com`,
      unsubscribe_token: id,
      filters: { country: "NZ", perks: "accommodation" },
      language,
      member: contact ? { contact: { language: contact } } : null,
    });
    stubFetch((url) => {
      if (url.includes("/jobs?")) {
        return reply([
          {
            ...alertJob("Picker", "NZ"),
            perks: ["accommodation"],
            salary_amount: 25.5,
            salary_currency: "NZD",
            salary_frequency: "hourly",
          },
        ]);
      }
      if (url.includes("newsletter_subscribers?select")) {
        return reply([
          subscriber("a", "cs", null),
          subscriber("b", "cs", "de"),
          subscriber("c", null, null),
          subscriber("d", "xx", null),
        ]);
      }
      return reply({});
    });
    expect(await (await sendAlerts(request())).json()).toMatchObject({
      sent: 4,
    });
    const mails = JSON.parse(String(calls.find(isMail)?.init?.body));
    expect(mails.map((mail: { subject: string }) => mail.subject)).toEqual([
      "Nové nabídky práce pro „S ubytováním · Nový Zéland“: 1",
      expect.stringContaining("Neuseeland"),
      expect.stringContaining("New Zealand"),
      expect.stringContaining("New Zealand"),
    ]);
    expect(mails[0].html).toContain('<html lang="cs">');
    expect(mails[0].html).toContain("25,5 NZD / hod.");
    expect(mails[0].html).toContain("Zobrazit všechny nabídky");
    expect(mails[0].html).not.toContain("{{");
  });
});
