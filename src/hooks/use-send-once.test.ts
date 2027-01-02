import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useSendOnce } from "./use-send-once";

it("sends once, however often it is tapped before the answer", async () => {
  let answer = () => {};
  const send = vi.fn(
    (_text: string) =>
      new Promise<void>((resolve) => {
        answer = resolve;
      })
  );
  const { result } = renderHook(() => useSendOnce(send));
  act(() => {
    void result.current("a");
    void result.current("a");
  });
  expect(send).toHaveBeenCalledTimes(1);
  await act(async () => answer());
  void result.current("b");
  expect(send).toHaveBeenCalledTimes(2);
});

it("can be sent again after a failure", async () => {
  const send = vi.fn().mockRejectedValue(new Error("down"));
  const { result } = renderHook(() => useSendOnce(send));
  await result.current("a");
  await result.current("a");
  expect(send).toHaveBeenCalledTimes(2);
});
