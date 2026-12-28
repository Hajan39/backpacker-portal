import { expect, it, vi } from "vitest";
import { storyRefusal } from "../writing-service";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

const refused = (cause: object) => new Error("Failed", { cause });

it("leads to the story that says the same", () => {
  expect(
    storyRefusal(
      refused({
        code: "23514",
        message: "same_text",
        details: '{"id": "1", "mine": true}',
      })
    )
  ).toEqual({ key: "same_text", existing: { id: "1", mine: true } });
});

it.each([
  [{ code: "23514", message: "text_empty" }, "text_empty"],
  [{ code: "23514", message: "bad_photo" }, "bad_photo"],
  [{ code: "PT429", message: "too_many_writes" }, "limit"],
  [{ code: "23514", message: "new row violates check" }, "generic"],
])("%o is %s", (cause, key) => {
  expect(storyRefusal(refused(cause))).toEqual({ key });
});

it("does not fail on an error of the network", () => {
  expect(storyRefusal(new TypeError("Failed to fetch"))).toEqual({
    key: "generic",
  });
});
