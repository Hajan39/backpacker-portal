import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { notificationTexts } from "../../api/_notification-texts";
import handler from "../../api/send-email";
import type {
  MailList,
  MailPreview,
} from "../../src/services/admin/mail-types";

const ADMIN = "11111111-1111-4111-8111-111111111111";
const fetchMock = vi.fn();
let role = "ADMIN";
let factors: { status: string }[] = [];
let claim = () => new Response(null, { status: 204 });
let mailStatus = 200;

beforeEach(() => {
  role = "ADMIN";
  factors = [];
  mailStatus = 200;
  claim = () => new Response(null, { status: 204 });
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  fetchMock.mockReset().mockImplementation((url: string) => {
    const { hostname, pathname } = new URL(url);
    if (hostname === "api.resend.com") {
      return Promise.resolve(Response.json({}, { status: mailStatus }));
    }
    const answers: Record<string, () => Response> = {
      "/auth/v1/user": () => Response.json({ id: ADMIN, factors }),
      "/rest/v1/users": () => Response.json([{ role }]),
      "/rest/v1/account_blocks": () => Response.json([]),
      "/rest/v1/rpc/admin_claim_test_mail": () => claim(),
    };
    return Promise.resolve(answers[pathname]());
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ask = (body: unknown, headers: HeadersInit = { authorization: "Bearer a.b.c" }) =>
  handler(
    new Request("https://site.test/api/send-email?do=texts", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    })
  );
const draft = {
  mail: "newsletter",
  language: "cs",
  texts: { confirm_title: "Jiný <b>nadpis</b>" },
};
const send = (to: unknown) => ask({ do: "send", ...draft, to });
const calls = (part: string) =>
  (fetchMock.mock.calls as [string, RequestInit & { body: string }][]).filter(
    ([url]) => url.includes(part)
  );

it("shows what every e-mail looks like in every language", async () => {
  for (const language of Object.keys(notificationTexts)) {
    const { mails } = (await (
      await ask({ do: "list", language })
    ).json()) as MailList;
    expect(mails.length).toBeGreaterThan(50);
    for (const { id, texts } of mails) {
      // The usual words fit into what the database takes.
      for (const text of Object.values(texts)) {
        expect(text.length).toBeLessThanOrEqual(600);
        expect(text).toMatch(/^\P{Cc}*\S\P{Cc}*$/u);
      }
      const answer = await ask({ do: "preview", mail: id, language, texts });
      const { subject, html } = (await answer.json()) as MailPreview;
      expect(subject, id).toBeTruthy();
      expect(html, id).toContain(`<html lang="${language}">`);
      expect(`${subject}${html}`, id).not.toMatch(/undefined|\{\{/);
    }
  }
});

it("sends the unsaved words, escaped and marked as a trial", async () => {
  expect((await send("me@example.test")).status).toBe(200);
  const [mail] = JSON.parse(calls("api.resend.com")[0][1].body);
  expect(mail.to).toEqual(["me@example.test"]);
  expect(mail.subject).toBe("[TEST] Jiný <b>nadpis</b>");
  expect(mail.html).toContain("Jiný &lt;b&gt;nadpis&lt;/b&gt;");
  expect(mail.html).toContain(notificationTexts.cs.confirm_action);
  // The database is asked as the administrator, not with the key of the server.
  const [, { headers }] = calls("admin_claim_test_mail")[0];
  expect(new Headers(headers).get("authorization")).toBe("Bearer a.b.c");
});

it("sends nothing over the limit, or when the database refuses", async () => {
  claim = () => Response.json({ message: "mail_limit" }, { status: 400 });
  const full = await send("me@example.test");
  expect([full.status, await full.json()]).toEqual([429, { error: "mail_limit" }]);
  claim = () => Response.json({ message: "no" }, { status: 403 });
  expect((await send("me@example.test")).status).toBe(403);
  expect(calls("api.resend.com")).toHaveLength(0);
});

it("says that the service refused it or is missing", async () => {
  mailStatus = 500;
  expect((await send("me@example.test")).status).toBe(502);
  vi.stubEnv("RESEND_API_KEY", "");
  expect((await send("me@example.test")).status).toBe(503);
});

it.each([
  undefined,
  "",
  "nobody",
  "a@b.cz, c@d.cz",
  "a@b.cz\nBcc: c@d.cz",
  ["a@b.cz"],
])("refuses the address %j", async (to) => {
  expect((await send(to)).status).toBe(400);
  expect(calls("api.resend.com")).toHaveLength(0);
});

it.each([
  { ...draft, language: "xx" },
  { ...draft, language: "constructor" },
  { ...draft, mail: "other" },
  { ...draft, texts: null },
  { ...draft, texts: { open: "a text of another e-mail" } },
  { ...draft, texts: { confirm_title: " " } },
  { ...draft, texts: { confirm_title: 5 } },
  { ...draft, texts: { confirm_title: "a".repeat(601) } },
])("refuses the draft %j", async (body) => {
  expect((await ask({ do: "preview", ...body })).status).toBe(400);
});

it("is only for administrators who confirmed the second step", async () => {
  expect((await ask({ do: "list", language: "cs" }, {})).status).toBe(401);
  factors = [{ status: "verified" }];
  expect((await send("me@example.test")).status).toBe(403);
  factors = [];
  role = "USER";
  expect((await send("me@example.test")).status).toBe(403);
  expect(calls("api.resend.com")).toHaveLength(0);
});
