import { createHmac } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/send-email";

const KEY = Buffer.from("a secret only of this test");
const fetchMock = vi.fn();
let saved: unknown[] | null = [];
let mailStatus = 200;

const user = {
  email: "old@example.test",
  user_metadata: { language: "cs" } as Record<string, unknown> | null,
};
const data = { email_action_type: "signup", token_hash: "hash/1", token_hash_new: "" };

beforeEach(() => {
  saved = [];
  mailStatus = 200;
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.stubEnv("SEND_EMAIL_HOOK_SECRET", `v1,whsec_${KEY.toString("base64")}`);
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  fetchMock.mockReset().mockImplementation((url: string) =>
    Promise.resolve(
      new URL(url).hostname === "api.resend.com"
        ? Response.json({}, { status: mailStatus })
        : Response.json(saved ?? {}, { status: saved ? 200 : 404 })
    )
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function ask(
  payload: unknown = { user, email_data: data },
  { at = Date.now() / 1000, key = KEY, id = "msg_1" } = {}
) {
  const body = JSON.stringify(payload);
  const time = String(Math.floor(at));
  const signature = createHmac("sha256", key)
    .update(`msg_1.${time}.${body}`)
    .digest("base64");
  return handler(
    new Request("https://site.test/api/send-email?do=sign-in", {
      method: "POST",
      headers: {
        "webhook-id": id,
        "webhook-timestamp": time,
        "webhook-signature": `v1,b3RoZXI= v1,${signature}`,
      },
      body,
    })
  );
}
const mails = () =>
  (fetchMock.mock.calls as [string, { body: string }][])
    .filter(([url]) => new URL(url).hostname === "api.resend.com")
    .flatMap(([, { body }]) => JSON.parse(body));

it("sends the confirmation in the member's language", async () => {
  expect((await ask()).status).toBe(200);
  const [mail] = mails();
  expect(mail.to).toEqual([user.email]);
  expect(mail.subject).toBe("Potvrďte svůj e-mail");
  expect(mail.html).toContain(
    "https://www.backpackerportal.com/auth/callback?type=email&amp;token_hash=hash%2F1"
  );
});

it("uses the words of the administration, and the usual ones without them", async () => {
  saved = [
    { language: "cs", name: "auth_confirmation_title", text: "Vítejte" },
    { language: "de", name: "auth_confirmation_text", text: "Hallo" },
  ];
  await ask();
  expect(mails()[0].subject).toBe("Vítejte");
  expect(mails()[0].html).not.toContain("Hallo");
  saved = null;
  await ask();
  expect(mails()[1].subject).toBe("Potvrďte svůj e-mail");
});

it.each([null, {}, { language: "xx" }, { language: { a: 1 } }])(
  "writes in English when the language is %j",
  async (user_metadata) => {
    await ask({ user: { ...user, user_metadata }, email_data: data });
    expect(mails()[0].subject).toBe("Confirm your e-mail");
  }
);

it("sends each address its own link when the address changes", async () => {
  await ask({
    user: { ...user, new_email: "new@example.test" },
    email_data: {
      email_action_type: "email_change",
      token_hash: "for-new",
      token_hash_new: "for-old",
    },
  });
  expect(
    mails().map(({ to, html }) => [to[0], html.match(/token_hash=([\w-]+)/)[1]])
  ).toEqual([
    ["new@example.test", "for-new"],
    ["old@example.test", "for-old"],
  ]);
  expect(mails()[0].html).toContain("z old@example.test na new@example.test");
});

it("sends a code to sign in, without any link that would do it", async () => {
  await ask({
    user,
    email_data: { email_action_type: "magiclink", token: "048213", token_hash: "secret" },
  });
  const [mail] = mails();
  expect(mail.subject).toBe("Váš přihlašovací kód");
  expect(mail.html).toContain(">048213</p>");
  expect(mail.html).not.toMatch(/token_hash|secret|undefined/);
  const nothing = { email_action_type: "magiclink", token_hash: "secret" };
  expect((await ask({ user, email_data: nothing })).status).toBe(500);
});

it("believes only Supabase", async () => {
  const wrong = [
    await ask(undefined, { key: Buffer.from("another") }),
    await ask(undefined, { at: Date.now() / 1000 - 600 }),
    await ask(undefined, { id: "msg_2" }),
    await handler(
      new Request("https://site.test/api/send-email?do=sign-in", {
        method: "POST",
        body: "{}",
      })
    ),
  ];
  expect(wrong.map(({ status }) => status)).toEqual([401, 401, 401, 401]);
  vi.stubEnv("SEND_EMAIL_HOOK_SECRET", "");
  expect((await ask(undefined, { key: Buffer.alloc(0) })).status).toBe(503);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("says when nothing was sent", async () => {
  const other = { ...data, email_action_type: "invite" };
  expect((await ask({ user, email_data: other })).status).toBe(422);
  expect((await ask({ user: {}, email_data: data })).status).toBe(500);
  expect((await ask({})).status).toBe(422);
  mailStatus = 500;
  const failed = await ask();
  expect(failed.status).toBe(500);
  expect(await failed.json()).toEqual({
    error: { http_code: 500, message: "The e-mail was not sent" },
  });
});
