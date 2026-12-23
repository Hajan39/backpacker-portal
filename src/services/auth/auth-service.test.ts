import { beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  resend: vi.fn(),
}));
vi.mock("@/settings/supabase", () => ({ supabase: { auth } }));
vi.mock("./captcha", () => ({ getCaptchaToken: () => Promise.resolve("tok") }));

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

  const token = expect.objectContaining({ captchaToken: "tok" });
  const withToken = expect.objectContaining({ options: token });
  expect(auth.signInWithPassword).toHaveBeenCalledWith(withToken);
  expect(auth.signUp).toHaveBeenCalledWith(withToken);
  expect(auth.resend).toHaveBeenCalledWith(withToken);
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
    "a@example.test",
    token
  );
});
