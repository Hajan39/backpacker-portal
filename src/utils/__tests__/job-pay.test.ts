import { describe, expect, it } from "vitest";
import { formatMoney, getJobPay } from "../job-pay";

const base = {
  salary_currency: "AUD",
  category: "hospitality",
  location: "Sydney",
};

describe("getJobPay", () => {
  it.each([null, undefined, 0, -5])("shows nothing for %s", (amount) => {
    expect(getJobPay({ ...base, salary_amount: amount }, "en")).toBeNull();
  });

  it("shows nothing without a currency", () => {
    expect(
      getJobPay({ salary_amount: 25, salary_currency: null }, "en")
    ).toBeNull();
  });

  it("turns an on-site yearly salary into an approximate hourly figure", () => {
    expect(
      getJobPay(
        { ...base, salary_amount: 65_000, salary_frequency: "yearly" },
        "en"
      )
    ).toEqual({
      amount: "A$31.25",
      period: "hour",
      approximate: true,
      yearly: "A$65,000",
    });
  });

  it("keeps remote salaries yearly", () => {
    const pay = getJobPay(
      {
        ...base,
        category: "remote",
        salary_amount: 90_000,
        salary_frequency: "yearly",
      },
      "en"
    );
    expect(pay).toMatchObject({ period: "year", approximate: false });
    expect(
      getJobPay(
        {
          ...base,
          location: "Remote (worldwide)",
          salary_amount: 90_000,
          salary_frequency: "yearly",
        },
        "en"
      )?.period
    ).toBe("year");
  });

  it("states other frequencies as the employer did", () => {
    expect(
      getJobPay(
        { ...base, salary_amount: 28.5, salary_frequency: "hourly" },
        "en"
      )
    ).toMatchObject({ amount: "A$28.50", period: "hour", approximate: false });
    expect(
      getJobPay({ ...base, salary_amount: 900, salary_frequency: "odd" }, "en")
        ?.period
    ).toBeNull();
  });
});

describe("formatMoney", () => {
  it("rounds to two decimals and drops .00", () => {
    expect(formatMoney(20, "AUD", "en")).toBe("A$20");
    expect(formatMoney(19.999, "AUD", "en")).toBe("A$20");
    expect(formatMoney(19.456, "AUD", "en")).toBe("A$19.46");
  });

  it("follows the locale", () => {
    expect(formatMoney(31.25, "CZK", "cs")).toContain("31,25");
  });

  it("survives a currency Intl does not know", () => {
    expect(formatMoney(10, "DOLLARS", "en")).toBe("10 DOLLARS");
  });
});
