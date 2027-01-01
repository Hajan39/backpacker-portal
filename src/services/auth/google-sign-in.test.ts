import { createHash } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const signInWithIdToken = vi.hoisted(() => vi.fn());
vi.mock("@/settings/supabase", () => ({
  supabase: { auth: { signInWithIdToken } },
}));

/** The ID is read when the module loads. */
async function start(id = "id.apps.googleusercontent.com") {
  vi.resetModules();
  vi.stubEnv("VITE_GOOGLE_CLIENT_ID", id);
  return await import("./google-sign-in");
}
const arrive = (path: string) => window.history.replaceState(null, "", path);

beforeEach(() => {
  sessionStorage.clear();
  signInWithIdToken.mockReset().mockResolvedValue({ error: null });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  arrive("/");
});

it("asks Google to answer to our own page", async () => {
  const { googleAddress, openGoogleAnswer } = await start();
  const address = new URL((await googleAddress()) ?? "");
  const asked = Object.fromEntries(address.searchParams);
  expect(address.origin).toBe("https://accounts.google.com");
  expect(asked).toMatchObject({
    client_id: "id.apps.googleusercontent.com",
    redirect_uri: `${window.location.origin}/auth/google`,
    response_type: "id_token",
    scope: "openid email profile",
  });

  arrive("/auth/google#id_token=t1&authuser=0");
  expect(await openGoogleAnswer()).toEqual({ ok: true });
  const [{ nonce, ...sent }] = signInWithIdToken.mock.calls[0];
  expect(sent).toEqual({ provider: "google", token: "t1" });
  // Google saw only the hash, Supabase compares it with the nonce.
  expect(asked.nonce).toBe(createHash("sha256").update(nonce).digest("hex"));
  expect(window.location.hash).toBe("");

  // The same answer again, as after going back.
  arrive("/auth/google#id_token=t1");
  expect(await openGoogleAnswer()).toEqual({ ok: false });
  expect(signInWithIdToken).toHaveBeenCalledTimes(1);
});

it("keeps the old way without an ID or without storage", async () => {
  expect(await (await start("")).googleAddress()).toBeNull();
  const { googleAddress } = await start();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  expect(await googleAddress()).toBeNull();
});

it("tells a refusal from no answer at all", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const { googleAddress, openGoogleAnswer } = await start();
  await googleAddress();
  arrive("/auth/google#error=access_denied");
  expect(await openGoogleAnswer()).toEqual({ ok: false });
  expect(await openGoogleAnswer()).toBeNull();
  arrive("/auth/callback#id_token=t1");
  expect(await openGoogleAnswer()).toBeNull();
  expect(signInWithIdToken).not.toHaveBeenCalled();

  await googleAddress();
  signInWithIdToken.mockResolvedValue({ error: new Error("bad token") });
  arrive("/auth/google#id_token=t2");
  expect(await openGoogleAnswer()).toEqual({ ok: false });
});
