import { describe, expect, it } from "vitest";
import { amount, budgetForm, toBudgetForm } from "../trip-budget";

describe("an amount as people type it", () => {
  it.each([
    ["", null],
    ["  ", null],
    ["0", 0],
    ["1 200", 1200],
    ["49,90", 49.9],
    ["49.9", 49.9],
  ])("%j is %j", (text, value) => {
    expect(amount.parse(text)).toBe(value);
  });

  it.each(["-1", "abc", "1,200", "1.200,50", "12.345", "1e5", "9999999999"])(
    "%j is refused",
    (text) => {
      expect(amount.safeParse(text).success).toBe(false);
    }
  );
});

describe("toBudgetForm", () => {
  it("starts empty, in the currency given", () => {
    const form = toBudgetForm(null, "EUR");
    expect(form).toMatchObject({ currency: "EUR", total: "", in_links: false });
    expect(budgetForm.parse(form).total).toBeNull();
  });

  it("keeps an amount of zero", () => {
    const stored = { ...budgetForm.parse(toBudgetForm(null, "EUR")) };
    const form = toBudgetForm(
      { ...stored, plan_id: "p", updated_at: "t", per_person: 0 },
      "CZK"
    );
    expect(form.per_person).toBe("0");
  });
});
