import { afterEach, beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signInWithPasskey: vi.fn(),
  registerPasskey: vi.fn(),
  passkey: { list: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/settings/supabase", () => ({ supabase: { auth } }));
vi.mock("./captcha", () => ({ getCaptchaToken: () => Promise.resolve("tok") }));

const load = () => import("./passkey-service");

beforeEach(() => vi.resetModules());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("offers passkeys where the browser knows them, unless switched off", async () => {
  vi.stubGlobal("PublicKeyCredential", class {});
  const { canUsePasskeys } = await load();
  expect(canUsePasskeys()).toBe(true);
  vi.unstubAllGlobals();
  expect(canUsePasskeys()).toBe(false);

  vi.stubGlobal("PublicKeyCredential", class {});
  vi.stubEnv("VITE_PASSKEYS", "0");
  vi.resetModules();
  expect((await load()).canUsePasskeys()).toBe(false);
});

it("sends the captcha token, as with a password", async () => {
  auth.signInWithPasskey.mockResolvedValue({ data: {}, error: null });
  const { signInWithPasskey } = await load();
  expect(await signInWithPasskey()).toEqual({ error: null });
  expect(auth.signInWithPasskey).toHaveBeenCalledWith({
    options: { captchaToken: "tok" },
  });
});

it("tells a closed window from a failure", async () => {
  const { isCancelled, isAlreadyHere } = await load();
  expect(isCancelled({ name: "NotAllowedError", message: "" })).toBe(true);
  expect(isCancelled({ code: "ERROR_CEREMONY_ABORTED" })).toBe(true);
  expect(isCancelled({ name: "AuthApiError", code: "passkey_disabled" })).toBe(
    false
  );
  expect(isCancelled(null)).toBe(false);
  expect(
    isAlreadyHere({ code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" })
  ).toBe(true);
});

it("lists, adds and removes, and passes a refusal on", async () => {
  const { addPasskey, listPasskeys, removePasskey } = await load();
  auth.passkey.list.mockResolvedValue({
    data: [{ id: "k1", friendly_name: "", created_at: "2027-01-01" }],
    error: null,
  });
  expect(await listPasskeys()).toEqual([
    { id: "k1", name: null, created: "2027-01-01" },
  ]);
  const error = new Error("refused");
  auth.passkey.list.mockResolvedValue({ data: null, error });
  auth.passkey.delete.mockResolvedValue({ data: null, error });
  auth.registerPasskey.mockResolvedValue({ data: null, error });
  await expect(listPasskeys()).rejects.toBe(error);
  await expect(addPasskey()).rejects.toBe(error);
  await expect(removePasskey("k1")).rejects.toBe(error);
  expect(auth.passkey.delete).toHaveBeenCalledWith({ passkeyId: "k1" });
});
