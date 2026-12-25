import { expect, it, vi } from "vitest";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { years } from "./experience-service";

it("writes years only as far as they are known", () => {
  expect(years(2024, 2025)).toBe("2024–2025");
  expect(years(2024, 2024)).toBe("2024");
  expect(years(null, 2023)).toBe("2023");
  expect(years(null, null)).toBe("");
});
