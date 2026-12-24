import { expect, it } from "vitest";
import { meetsPasswordRules } from "../password-rules";

it.each([
  ["Kolobezka1", true],
  ["Aa345678", true],
  ["Aa34567", false],
  ["kolobezka1", false],
  ["KOLOBEZKA1", false],
  ["Kolobezka", false],
  // Supabase counts only a-z and A-Z.
  ["Žkolobezk", false],
  ["žkolobezka1", false],
])("%s: %s", (password, accepted) => {
  expect(meetsPasswordRules(password)).toBe(accepted);
});
