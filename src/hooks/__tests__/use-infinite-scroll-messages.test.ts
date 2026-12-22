import { describe, expect, it, vi } from "vitest";
import type { Message } from "@/types/messages";

vi.mock("@/services/messages/messages-service", () => ({
  MessagesService: {},
}));

import { mergeMessages } from "../use-infinite-scroll-messages";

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
