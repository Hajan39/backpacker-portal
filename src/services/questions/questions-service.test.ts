import { expect, it, vi } from "vitest";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { parseSearch, postProblem } from "./questions-service";

it("understands the name of a country in the language of the reader", () => {
  expect(parseSearch("camping in New Zealand", "en")).toEqual({
    words: ["camping", "in"],
    country: "NZ",
  });
  expect(parseSearch("kempování Nový Zéland!", "cs")).toEqual({
    words: ["kempování"],
    country: "NZ",
  });
  expect(parseSearch("van's 100% (Queenstown)", "en")).toEqual({
    words: ["vans", "100", "queenstown"],
  });
  expect(parseSearch("  ", "en")).toEqual({ words: [] });
});

it("tells the refusals of the database apart", () => {
  expect(postProblem({ message: "too_many_links" })).toBe("links");
  expect(postProblem(new Error("offline"))).toBe("failed");
});
