import { afterEach, beforeEach, expect, it, vi } from "vitest";
import health from "../../api/health";
import { setupItems } from "../../src/pages/admin/setup-items";
import type { SetupState } from "../../src/services/admin/setup-state";

const NOW = Date.parse("2027-01-10T12:00:00Z");
const NOTHING: SetupState = {
  issues: [23, 30, 35, 36, 47, 66],
  rules: ["deletion", "non_fast_forward"],
  backup: { state: "off", at: "2027-01-10T01:41:00Z" },
  captcha: { siteKey: false, enforced: false },
  mail: "off",
  signInMail: false,
  adminEmail: false,
  cron: false,
  push: false,
  appPush: false,
  boost: { key: "none", webhook: false, price: false, vat: false, onSale: false, jobsOnSale: false },
  testAdverts: [{ id: "a", title: "Test" }],
  newestJob: "2027-01-10T03:00:00Z",
};
const EVERYTHING: SetupState = {
  issues: [],
  rules: ["pull_request", "required_status_checks"],
  backup: { state: "done", at: "2027-01-10T01:41:00Z" },
  captcha: { siteKey: true, enforced: true },
  mail: "verified",
  signInMail: true,
  adminEmail: true,
  cron: true,
  push: true,
  appPush: true,
  boost: { key: "live", webhook: true, price: true, vat: true, onSale: true, jobsOnSale: true },
  testAdverts: [],
  newestJob: "2027-01-10T03:00:00Z",
};
const stateOf = (change: Partial<SetupState>, id: string) =>
  setupItems({ ...EVERYTHING, ...change }, NOW).find((i) => i.id === id)?.state;

it("tells what is missing from what is done", () => {
  expect(setupItems(EVERYTHING, NOW).every((i) => i.state === "done")).toBe(true);
  const items = setupItems(NOTHING, NOW);
  expect(items.filter((i) => i.state !== "todo").map((i) => i.id)).toEqual([
    "imports",
  ]);
});

it("does not call a thing done when it could not be found out", () => {
  const unknown = { issues: null, rules: null, backup: null, testAdverts: null };
  for (const id of ["lawyer", "passwords", "rules", "backup", "test-adverts"]) {
    expect(stateOf(unknown, id)).toBeNull();
  }
  expect(
    stateOf({ captcha: { siteKey: true, enforced: null } }, "captcha")
  ).toBeNull();
  expect(stateOf({ mail: "unreachable" }, "mail")).toBeNull();
});

it("warns about what stopped working", () => {
  const at = "2027-01-01T01:41:00Z";
  expect(stateOf({ backup: { state: "done", at } }, "backup")).toBe("broken");
  expect(stateOf({ backup: { state: "failed", at } }, "backup")).toBe("broken");
  expect(stateOf({ newestJob: at }, "imports")).toBe("broken");
  expect(stateOf({ mail: "missing" }, "mail")).toBe("broken");
  // Supabase asks for a token the site cannot get: nobody signs in.
  expect(
    stateOf({ captcha: { siteKey: false, enforced: true } }, "captcha")
  ).toBe("broken");
  const boost = { ...EVERYTHING.boost, onSale: false };
  expect(stateOf({ boost }, "boost")).toBe("todo");
});

it("leads to the variables of either host, not only of Vercel", () => {
  const items = setupItems(NOTHING, NOW);
  const variables = items.filter(({ links }) =>
    links.some(([, href]) => href.startsWith("https://vercel.com/"))
  );
  expect(variables.map(({ id }) => id)).toContain("push");
  for (const { id, links, steps } of variables) {
    expect(links.map(([, href]) => href), id).toContain(
      "https://hpanel.hostinger.com/"
    );
    const text = steps.join(" ");
    expect(text, id).toContain("proměnných hostingu");
    // The new values are built into the pages.
    expect(text, id).toContain("znovu sestavte a nasaďte");
    expect(text, id).not.toMatch(/do Vercelu/i);
  }
});

const ID = "00000000-0000-4000-8000-000000000001";
const SECRETS = {
  FCM_SERVICE_ACCOUNT: '{"project_id":"a-project","client_email":"push@site.test","private_key":"key"}',
  SUPABASE_SERVICE_ROLE_KEY: "secret-service",
  STRIPE_SECRET_KEY: "sk_test_secret-stripe",
  STRIPE_WEBHOOK_SECRET: "secret-webhook",
  RESEND_API_KEY: "secret-resend",
  CRON_SECRET: "secret-cron",
  ADMIN_EMAIL: "secret@example.com",
  VAPID_PRIVATE_KEY: "secret-vapid",
  VITE_VAPID_PUBLIC_KEY: "public",
};
let role: string;
let asked: string[];

beforeEach(() => {
  role = "ADMIN";
  asked = [];
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  for (const [name, value] of Object.entries(SECRETS)) {
    vi.stubEnv(name, value);
  }
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
    asked.push(url);
    const token = new Headers(init.headers).get("authorization");
    if (url.endsWith("/auth/v1/user")) {
      return Promise.resolve(
        token === "Bearer good"
          ? Response.json({ id: ID })
          : Response.json({}, { status: 401 })
      );
    }
    if (url.includes("/token?")) {
      return Promise.resolve(
        Response.json({ error_code: "invalid_credentials" }, { status: 400 })
      );
    }
    if (url.includes("/users?")) {
      return Promise.resolve(Response.json([{ role }]));
    }
    return Promise.resolve(Response.json([]));
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const ask = (token?: string) =>
  health(
    new Request("https://site.test/health?setup", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
  );

it("answers moderators only", async () => {
  expect((await ask()).status).toBe(401);
  expect(asked).toEqual([]);
  expect((await ask("bad")).status).toBe(401);
  role = "USER";
  const refused = await ask("good");
  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(asked.some((url) => url.includes("/listings"))).toBe(false);
});

it("says what is set and never the value", async () => {
  const response = await ask("good");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const text = await response.text();
  for (const value of Object.values(SECRETS)) {
    expect(text).not.toContain(value === "public" ? '"public"' : value);
  }
  expect(JSON.parse(text)).toMatchObject({
    captcha: { siteKey: false, enforced: false },
    signInMail: false,
    adminEmail: true,
    cron: true,
    // Both are set, but they are no pair.
    push: false,
    appPush: true,
    boost: { key: "test", webhook: true, price: false, onSale: false, jobsOnSale: false },
    testAdverts: [],
    newestJob: null,
  });
});
