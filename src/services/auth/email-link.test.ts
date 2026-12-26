import { beforeEach, describe, expect, it, vi } from "vitest";
import { openEmailLink } from "./email-link";

const { verifyOtp } = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/settings/supabase", () => ({ supabase: { auth: { verifyOtp } } }));

describe("openEmailLink", () => {
  beforeEach(() => verifyOtp.mockReset());

  it("uses the token once and takes it out of the address", async () => {
    verifyOtp.mockResolvedValue({ error: null });
    window.history.replaceState(
      null,
      "",
      "/auth/reset-password?token_hash=abc&type=recovery&x=1"
    );
    expect(await openEmailLink()).toEqual({ ok: true });
    expect(verifyOtp).toHaveBeenCalledWith({
      token_hash: "abc",
      type: "recovery",
    });
    expect(window.location.search).toBe("?x=1");
    expect(await openEmailLink()).toBeNull();
    expect(verifyOtp).toHaveBeenCalledOnce();
  });

  it("says when the link has ended", async () => {
    verifyOtp.mockResolvedValue({ error: new Error("expired") });
    window.history.replaceState(null, "", "/?token_hash=abc&type=email");
    expect(await openEmailLink()).toEqual({ ok: false });
  });

  it.each(["/", "/?code=abc", "/?token_hash=abc&type=magic"])(
    "leaves %s alone",
    async (path) => {
      window.history.replaceState(null, "", path);
      expect(await openEmailLink()).toBeNull();
      expect(verifyOtp).not.toHaveBeenCalled();
    }
  );
});
