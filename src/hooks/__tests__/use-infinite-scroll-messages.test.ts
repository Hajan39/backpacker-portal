import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Message } from "@/types/messages";

const service = vi.hoisted(() => ({
  subscribeMessages: vi.fn(),
  loadOlderMessages: vi.fn(),
}));
vi.mock("@/services/messages/messages-service", () => ({
  MessagesService: service,
}));

import { mergeMessages, useInfiniteScrollMessages } from "../use-infinite-scroll-messages";

const message = (id: string, createdAt: string) =>
  ({ id, created_at: createdAt }) as Message;

describe("mergeMessages", () => {
  it("keeps older history when the latest page is refetched", () => {
    const loaded = [message("a", "2026-01-01"), message("b", "2026-01-02")];
    const latest = [message("b", "2026-01-02"), message("c", "2026-01-03")];

    expect(mergeMessages(loaded, latest).map((m) => m.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});

describe("useInfiniteScrollMessages", () => {
  type Answer = (messages: Message[]) => void;

  it("leaves out what arrives late for another conversation", async () => {
    let answer: Answer = () => undefined;
    service.subscribeMessages.mockImplementation((_id, onChange: Answer) => {
      answer = onChange;
      return () => undefined;
    });
    let older: Answer = () => undefined;
    service.loadOlderMessages.mockReturnValue(
      new Promise<Message[]>((resolve) => {
        older = resolve;
      })
    );
    const { result, rerender } = renderHook(
      ({ id }) => useInfiniteScrollMessages(id),
      { initialProps: { id: "one" } }
    );
    const page = Array.from({ length: 20 }, (_, n) =>
      message(`one-${n}`, `2026-01-${n + 10}`)
    );
    act(() => answer(page));
    let loading: Promise<void> = Promise.resolve();
    act(() => {
      loading = result.current.loadMore();
    });
    rerender({ id: "two" });
    act(() => answer([message("two-1", "2026-02-01")]));
    await act(async () => {
      older([message("one-old", "2026-01-01")]);
      await loading;
    });
    expect(result.current.messages.map(({ id }) => id)).toEqual(["two-1"]);
  });

  it("tells a failed load from an empty conversation", () => {
    let fail = () => undefined;
    service.subscribeMessages.mockImplementation((_id, _onChange, onError) => {
      fail = onError;
      return () => undefined;
    });
    const { result } = renderHook(() => useInfiniteScrollMessages("one"));
    act(() => fail());
    expect(result.current.failed).toBe(true);
    act(() => result.current.retry());
    expect(result.current.failed).toBe(false);
    expect(result.current.loading).toBe(true);
  });
});
