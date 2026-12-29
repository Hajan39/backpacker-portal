import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import newsletter from "../../api/newsletter";
import notify from "../../api/notify";
import { appMessage, readServiceAccount, sendAppPush } from "../../api/_push-app";
import * as rentalPhoto from "../../api/rental-photo";
import sendEmail from "../../api/send-email";

const fetchMock = vi.fn();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const APPS = ["https://localhost", "capacitor://localhost"];
const ENDPOINTS: [string, (req: Request) => Promise<Response>, (req: Request) => Promise<Response>][] = [
  ["notify", notify, notify],
  ["send-email", sendEmail, sendEmail],
  ["newsletter", newsletter, newsletter],
  ["rental-photo", rentalPhoto.POST, rentalPhoto.OPTIONS],
];
const ask = (method: string, origin?: string) =>
  new Request("https://site.test/api/x", { method, headers: origin ? { origin } : {} });

describe.each(ENDPOINTS)("%s", (_, post, options) => {
  it.each(APPS)("lets %s ask", async (origin) => {
    const preflight = await options(ask("OPTIONS", origin));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe(origin);
    expect(preflight.headers.get("access-control-allow-headers")).toContain("Authorization");
    expect(preflight.headers.get("access-control-allow-credentials")).toBeNull();
    const answer = await post(ask("POST", origin));
    // Allowed to read the answer, not let in.
    expect(answer.status).toBeGreaterThanOrEqual(400);
    expect(answer.headers.get("access-control-allow-origin")).toBe(origin);
  });

  it.each([
    "https://evil.test",
    "http://localhost",
    "https://localhost:8080",
    "https://localhost.evil.test",
    "null",
    undefined,
  ])("tells %s nothing", async (origin) => {
    for (const [method, call] of [["OPTIONS", options], ["POST", post]] as const) {
      const answer = await call(ask(method, origin));
      expect(answer.headers.get("access-control-allow-origin")).toBeNull();
    }
  });
});

describe("push to the apps", () => {
  async function newAccount(name: string) {
    const { privateKey, publicKey } = await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["sign", "verify"]
    );
    const der = Buffer.from(await crypto.subtle.exportKey("pkcs8", privateKey)).toString("base64");
    return {
      publicKey,
      account: {
        project_id: "some-project",
        client_email: `${name}@example.test`,
        private_key: `-----BEGIN PRIVATE KEY-----\n${der.match(/.{1,64}/g)?.join("\n")}\n-----END PRIVATE KEY-----\n`,
      },
    };
  }
  const answers = (send: () => Response) =>
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(
        url.includes("oauth2") ? Response.json({ access_token: "for-google" }) : send()
      )
    );

  it("signs in as the service account, once for many", async () => {
    const { account, publicKey } = await newAccount("once");
    answers(() => Response.json({ name: "x" }));
    expect(await Promise.all(["a", "b", "c"].map((token) => sendAppPush(token, account)))).toEqual(["sent", "sent", "sent"]);
    const [signIn, ...sent] = [...fetchMock.mock.calls].sort(([a], [b]) => Number(b.includes("oauth2")) - Number(a.includes("oauth2")));
    expect(sent).toHaveLength(3);
    expect(sent[0][0]).toBe("https://fcm.googleapis.com/v1/projects/some-project/messages:send");
    expect(sent[0][1].headers.Authorization).toBe("Bearer for-google");
    const [head, body, signature] = String(signIn[1].body.get("assertion")).split(".");
    expect(JSON.parse(Buffer.from(body, "base64url").toString())).toMatchObject({
      iss: account.client_email,
      aud: "https://oauth2.googleapis.com/token",
      scope: "https://www.googleapis.com/auth/firebase.messaging",
    });
    expect(
      await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, Buffer.from(signature, "base64url"), Buffer.from(`${head}.${body}`))
    ).toBe(true);
  });

  it("forgets a phone only when the app is gone", async () => {
    vi.spyOn(console, "warn").mockReturnValue();
    const { account } = await newAccount("gone");
    const refusal = (status: number, errorCode: string) => () =>
      Response.json({ error: { details: [{ errorCode }] } }, { status });
    answers(refusal(404, "UNREGISTERED"));
    expect(await sendAppPush("a", account)).toBe("gone");
    for (const [status, code] of [[400, "INVALID_ARGUMENT"], [404, "NOT_FOUND"], [429, "QUOTA_EXCEEDED"], [503, "UNAVAILABLE"]] as const) {
      answers(refusal(status, code));
      expect(await sendAppPush("a", account), code).toBe("failed");
    }
  });

  it("goes on when Google does not let us in, and tries again", async () => {
    const said = vi.spyOn(console, "error").mockReturnValue();
    const { account } = await newAccount("refused");
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 401 })));
    expect(await sendAppPush("a", account)).toBe("failed");
    expect(JSON.stringify(said.mock.calls)).not.toContain("PRIVATE KEY");
    answers(() => Response.json({}));
    expect(await sendAppPush("a", account)).toBe("sent");
  });

  it("carries only the name of a text", () => {
    const { message } = appMessage("the-token");
    expect(message.notification).toEqual({ title: "Backpacker Portal" });
    expect(message.android.notification).toEqual({ body_loc_key: "push_body", channel_id: "activity" });
    expect(message.apns.payload.aps.alert).toEqual({ title: "Backpacker Portal", "loc-key": "push_body" });
  });

  it("is off without the account, and with a broken one says so without it", () => {
    expect(readServiceAccount("")).toBeNull();
    const said = vi.spyOn(console, "error").mockReturnValue();
    for (const wrong of ["secret-text", '{"project_id":"x/../y","client_email":"secret-text","private_key":"k"}', "{}"]) {
      expect(readServiceAccount(wrong)).toBeNull();
    }
    expect(said).toHaveBeenCalledTimes(3);
    expect(JSON.stringify(said.mock.calls)).not.toContain("secret-text");
  });

  it("reaches phones and browsers of a member and drops what is dead", async () => {
    vi.spyOn(console, "log").mockReturnValue();
    const { account } = await newAccount("run");
    vi.stubEnv("SUPABASE_URL", "https://db.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
    vi.stubEnv("CRON_SECRET", "cron");
    vi.stubEnv("FCM_SERVICE_ACCOUNT", JSON.stringify(account));
    const item = { id: "1", kind: "message_new", params: {}, link: "/me/messages", email: null, language: "en", unsubscribe_token: "u", endpoints: [], app_tokens: ["alive-token", "dead-token"] };
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes("claim_notifications")) {
        return Promise.resolve(Response.json([item]));
      }
      if (url.includes("oauth2")) {
        return Promise.resolve(Response.json({ access_token: "t" }));
      }
      if (url.includes("messages:send")) {
        return Promise.resolve(
          String(init?.body).includes("dead-token")
            ? Response.json({ error: { details: [{ errorCode: "UNREGISTERED" }] } }, { status: 404 })
            : Response.json({})
        );
      }
      return Promise.resolve(Response.json(0));
    });
    const answer = await notify(new Request("https://site.test/api/notify", { headers: { authorization: "Bearer cron" } }));
    expect(await answer.json()).toMatchObject({ claimed: 1, pushed: 1 });
    const deleted = fetchMock.mock.calls.filter(([, init]) => init?.method === "DELETE").map(([url]) => url);
    expect(deleted).toEqual(["https://db.test/rest/v1/push_subscriptions?endpoint=eq.dead-token"]);
  });
});
