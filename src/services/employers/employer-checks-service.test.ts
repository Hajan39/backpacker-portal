import { expect, it, vi } from "vitest";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { checkProblem, webAddress } from "./employer-checks-service";

it("completes an address written without https", () => {
  expect(webAddress(" farm.example/about ")).toBe("https://farm.example/about");
  expect(webAddress("http://farm.example")).toBe("http://farm.example");
  // The database refuses this one.
  expect(webAddress("javascript:alert(1)")).toBe("javascript:alert(1)");
  expect(webAddress("  ")).toBe("");
});

it("tells the refusals of the database apart", () => {
  expect(checkProblem({ code: "23505" })).toBe("duplicate");
  expect(checkProblem({ code: "PT429" })).toBe("limit");
  expect(checkProblem({ code: "23514" })).toBe("invalid");
  expect(checkProblem(new Error("offline"))).toBe("failed");
});
