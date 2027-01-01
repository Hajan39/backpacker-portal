import { beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  resend: vi.fn(),
  updateUser: vi.fn(),
  signInWithOAuth: vi.fn(),
}));
vi.mock("@/settings/supabase", () => ({ supabase: { auth } }));
vi.mock("./captcha", () => ({ getCaptchaToken: () => Promise.resolve("tok") }));

import type { User } from "@supabase/supabase-js";
import { authService } from "./auth-service";

beforeEach(() => {
  for (const call of Object.values(auth)) {
    call.mockResolvedValue({ data: {}, error: null });
  }
});

// Supabase refuses each of these without a token once CAPTCHA is on there.
it("sends the captcha token with everything Supabase protects", async () => {
  await authService.signIn("a@example.test", "secret-1");
  await authService.signUp("a@example.test", "secret-1");
  await authService.sendPasswordResetEmail("a@example.test");
  await authService.resendEmailVerification("a@example.test");
  await authService.sendSignInCode("a@example.test");

  const token = expect.objectContaining({ captchaToken: "tok" });
  const withToken = expect.objectContaining({ options: token });
  expect(auth.signInWithPassword).toHaveBeenCalledWith(withToken);
  expect(auth.signUp).toHaveBeenCalledWith(withToken);
  expect(auth.signInWithOtp).toHaveBeenCalledWith(withToken);
  expect(auth.resend).toHaveBeenCalledWith(withToken);
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
    "a@example.test",
    token
  );
});

it("tells Supabase the language for its e-mails", async () => {
  document.documentElement.lang = "cs";
  await authService.signUp("a@example.test", "secret-1");
  expect(auth.signUp).toHaveBeenLastCalledWith(
    expect.objectContaining({
      options: expect.objectContaining({
        data: expect.objectContaining({ language: "cs" }),
      }),
    })
  );

  const member = (user_metadata: User["user_metadata"]) =>
    ({ id: "1", user_metadata }) as User;
  await authService.saveMailLanguage(member({ language: "cs" }), "cs");
  expect(auth.updateUser).not.toHaveBeenCalled();
  // Somebody who came with Google, and somebody who switched the language.
  await authService.saveMailLanguage(member({}), "de");
  await authService.saveMailLanguage(member({ language: "cs" }), "en");
  expect(auth.updateUser.mock.calls).toEqual([
    [{ data: { language: "de" } }],
    [{ data: { language: "en" } }],
  ]);
});

it("goes to Google through Supabase until our own way is set up", async () => {
  expect(await authService.signInWithGoogle()).toMatchObject({ error: null });
  expect(auth.signInWithOAuth).toHaveBeenCalledWith(
    expect.objectContaining({ provider: "google" })
  );
});

it("leaves Google to the phone in the app, also with our own way set up", async () => {
  vi.resetModules();
  vi.stubEnv("MODE", "app");
  vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "id.apps.googleusercontent.com");
  const inBrowser = vi.fn(() => Promise.resolve({ error: null }));
  vi.doMock("@/app/google", () => ({ signInWithGoogleInBrowser: inBrowser }));
  const { authService: inApp } = await import("./auth-service");
  await inApp.signInWithGoogle();
  expect(inBrowser).toHaveBeenCalledOnce();
  // Our own way would have left a nonce behind.
  expect(sessionStorage.getItem("google-sign-in-nonce")).toBeNull();
  vi.unstubAllEnvs();
});

it("sends a code without making an account or saying there is none", async () => {
  await authService.sendSignInCode("a@example.test");
  expect(auth.signInWithOtp).toHaveBeenLastCalledWith({
    email: "a@example.test",
    options: { captchaToken: "tok", shouldCreateUser: false },
  });
  const answer = (code: string) => {
    auth.signInWithOtp.mockResolvedValue({ data: {}, error: { code } });
    return authService.sendSignInCode("a@example.test");
  };
  expect(await answer("otp_disabled")).toEqual({ error: null });
  expect(await answer("over_email_send_rate_limit")).toEqual({
    error: { code: "over_email_send_rate_limit" },
  });
});
