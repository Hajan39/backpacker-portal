import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit } from "../../api/_rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const tries = (ip: string, type: string, count: number) =>
    Array.from({ length: count }, () => checkRateLimit(ip, type).allowed);

  it("lets three contact messages through and stops the fourth", () => {
    expect(tries("a", "contact", 4)).toEqual([true, true, true, false]);
  });

  it("counts addresses and kinds separately", () => {
    tries("b", "contact", 4);
    expect(checkRateLimit("c", "contact").allowed).toBe(true);
    expect(checkRateLimit("b", "notify").allowed).toBe(true);
  });

  it("says how long to wait and lets the sender back exactly then", () => {
    tries("d", "contact", 3);
    vi.advanceTimersByTime(20_000);
    expect(checkRateLimit("d", "contact")).toEqual({
      allowed: false,
      retryAfter: 40,
    });
    vi.advanceTimersByTime(39_999);
    expect(checkRateLimit("d", "contact").allowed).toBe(false);
    vi.advanceTimersByTime(1);
    expect(checkRateLimit("d", "contact").allowed).toBe(true);
  });
});
