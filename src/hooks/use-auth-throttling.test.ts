import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAuthThrottling } from "./use-auth-throttling";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("stops after five attempts and lets the member try again later", () => {
  const { result } = renderHook(() => useAuthThrottling());
  for (let i = 0; i < 5; i++) {
    expect(result.current.canAttempt()).toBe(true);
    act(() => result.current.recordAttempt());
  }
  expect(result.current.canAttempt()).toBe(false);
  expect(result.current.isBlocked).toBe(true);
  act(() => vi.advanceTimersByTime(14 * 60_000));
  expect(result.current.canAttempt()).toBe(false);
  act(() => {
    vi.advanceTimersByTime(2 * 60_000);
    expect(result.current.canAttempt()).toBe(true);
  });
  expect(result.current.isBlocked).toBe(false);
});
