import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isRetryableError, withRetry, withSupabaseRetry } from "../retry";

describe("isRetryableError", () => {
  it("returns false for non-Error values", () => {
    expect(isRetryableError("string")).toBe(false);
    expect(isRetryableError(42)).toBe(false);
    expect(isRetryableError(null)).toBe(false);
  });

  it("returns true for fetch-related errors", () => {
    expect(isRetryableError(new Error("Failed to fetch data"))).toBe(true);
    expect(isRetryableError(new Error("Network error"))).toBe(true);
    expect(isRetryableError(new Error("Request timeout occurred"))).toBe(true);
    expect(isRetryableError(new Error("Connection aborted"))).toBe(true);
    expect(isRetryableError(new Error("ECONNREFUSED"))).toBe(true);
    expect(isRetryableError(new Error("ENOTFOUND"))).toBe(true);
  });

  it("returns true for AbortError and TimeoutError", () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(isRetryableError(abort)).toBe(true);

    const timeout = new Error("timed out");
    timeout.name = "TimeoutError";
    expect(isRetryableError(timeout)).toBe(true);
  });

  it("returns false for non-retryable errors", () => {
    expect(isRetryableError(new Error("Validation failed"))).toBe(false);
    expect(isRetryableError(new Error("Not found"))).toBe(false);
    expect(isRetryableError(new Error("Permission denied"))).toBe(false);
  });
});

describe("withRetry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns result on first successful attempt", async () => {
    const fn = vi.fn().mockResolvedValue("success");
    const promise = withRetry(fn);
    const result = await promise;
    expect(result).toBe("success");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries on failure and succeeds", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("fail"))
      .mockResolvedValue("success");

    const promise = withRetry(fn, { maxRetries: 3, delayMs: 100 });
    // Advance past retry delay
    await vi.advanceTimersByTimeAsync(200);
    const result = await promise;
    expect(result).toBe("success");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("throws after max retries exhausted", async () => {
    let callCount = 0;
    const fn = vi.fn().mockImplementation(() => {
      callCount++;
      return Promise.reject(new Error("persistent failure"));
    });

    // Capture the rejection immediately to prevent unhandled rejection
    const result = withRetry(fn, { maxRetries: 2, delayMs: 50 }).catch(
      (e: Error) => e
    );
    // Advance time for all retry delays
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(200);
    }
    const error = await result;
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("persistent failure");
    expect(callCount).toBe(3); // initial + 2 retries
  });

  it("calls onRetry callback on each retry", async () => {
    const onRetry = vi.fn();
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("fail1"))
      .mockRejectedValueOnce(new Error("fail2"))
      .mockResolvedValue("ok");

    const promise = withRetry(fn, {
      maxRetries: 3,
      delayMs: 50,
      onRetry,
    });
    await vi.advanceTimersByTimeAsync(500);
    await promise;
    expect(onRetry).toHaveBeenCalledTimes(2);
    expect(onRetry).toHaveBeenCalledWith(1, expect.any(Error));
    expect(onRetry).toHaveBeenCalledWith(2, expect.any(Error));
  });

  it("uses fixed delay when backoff is false", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("fail"))
      .mockResolvedValue("ok");

    const promise = withRetry(fn, {
      maxRetries: 2,
      delayMs: 100,
      backoff: false,
    });
    await vi.advanceTimersByTimeAsync(150);
    const result = await promise;
    expect(result).toBe("ok");
  });

  it("wraps non-Error throws into Error", async () => {
    const fn = vi.fn().mockRejectedValue("string error");

    const promise = withRetry(fn, { maxRetries: 0 });
    await expect(promise).rejects.toThrow("string error");
  });
});

describe("withSupabaseRetry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns data on success", async () => {
    const queryFn = vi
      .fn()
      .mockResolvedValue({ data: { id: "1" }, error: null });

    const result = await withSupabaseRetry(queryFn);
    expect(result.data).toEqual({ id: "1" });
    expect(result.error).toBeNull();
  });

  it("returns non-retryable error immediately", async () => {
    const queryFn = vi
      .fn()
      .mockResolvedValue({ data: null, error: new Error("Validation failed") });

    const result = await withSupabaseRetry(queryFn, { maxRetries: 3 });
    expect(result.data).toBeNull();
    expect(result.error?.message).toBe("Validation failed");
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("retries on retryable error", async () => {
    const queryFn = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: new Error("Failed to fetch"),
      })
      .mockResolvedValue({ data: { id: "1" }, error: null });

    const promise = withSupabaseRetry(queryFn, {
      maxRetries: 2,
      delayMs: 50,
    });
    await vi.advanceTimersByTimeAsync(200);
    const result = await promise;
    expect(result.data).toEqual({ id: "1" });
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it("returns error after retries exhausted", async () => {
    const queryFn = vi.fn().mockImplementation(() =>
      Promise.resolve({
        data: null,
        error: new Error("Network error"),
      })
    );

    const promise = withSupabaseRetry(queryFn, {
      maxRetries: 1,
      delayMs: 50,
    });
    await vi.advanceTimersByTimeAsync(200);
    const result = await promise;
    expect(result.data).toBeNull();
    expect(result.error).toBeTruthy();
  });
});
