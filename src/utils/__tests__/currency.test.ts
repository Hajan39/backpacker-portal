import { describe, expect, it } from "vitest";
import {
  formatPrice,
  formatPriceWithNativeSymbol,
  getAllCurrencies,
  getCurrency,
  getCurrencyName,
  getCurrencySymbolPosition,
  type CurrencyCode,
} from "../currency";

describe("Currency Utils", () => {
  describe("getCurrency", () => {
    it("returns currency data for valid code", () => {
      const usd = getCurrency("USD");
      expect(usd).toBeDefined();
      expect(usd?.symbol).toBe("$");
      expect(usd?.name).toBe("US Dollar");
      expect(usd?.code).toBe("USD");
    });

    it("returns currency data for EUR", () => {
      const eur = getCurrency("EUR");
      expect(eur).toBeDefined();
      expect(eur?.symbol).toBe("€");
      expect(eur?.name).toBe("Euro");
    });

    it("returns currency data for CZK", () => {
      const czk = getCurrency("CZK");
      expect(czk).toBeDefined();
      expect(czk?.name).toBe("Czech Republic Koruna");
    });

    it("returns undefined for invalid code", () => {
      const invalid = getCurrency("INVALID" as CurrencyCode);
      expect(invalid).toBeUndefined();
    });
  });

  describe("getAllCurrencies", () => {
    it("returns array of currencies", () => {
      const currencies = getAllCurrencies();
      expect(Array.isArray(currencies)).toBe(true);
      expect(currencies.length).toBeGreaterThan(0);
    });

    it("each currency has required properties", () => {
      const currencies = getAllCurrencies();
      const first = currencies[0];
      expect(first).toHaveProperty("code");
      expect(first).toHaveProperty("symbol");
      expect(first).toHaveProperty("name");
      expect(first).toHaveProperty("decimal_digits");
    });

    it("includes common currencies", () => {
      const currencies = getAllCurrencies();
      const codes = currencies.map((c) => c.code);
      expect(codes).toContain("USD");
      expect(codes).toContain("EUR");
      expect(codes).toContain("GBP");
    });
  });

  describe("formatPrice", () => {
    it("formats USD correctly", () => {
      const formatted = formatPrice(1234.56, "USD", "en-US");
      expect(formatted).toContain("1,234.56");
      expect(formatted).toContain("$");
    });

    it("formats EUR correctly", () => {
      const formatted = formatPrice(1234.56, "EUR", "en-US");
      expect(formatted).toContain("1,234.56");
      expect(formatted).toContain("€");
    });

    it("respects decimal digits for currency", () => {
      const formatted = formatPrice(100, "JPY", "en-US");
      // JPY has 0 decimal digits
      expect(formatted).not.toContain(".");
    });

    it("handles zero amount", () => {
      const formatted = formatPrice(0, "USD", "en-US");
      expect(formatted).toContain("0");
      expect(formatted).toContain("$");
    });

    it("handles negative amount", () => {
      const formatted = formatPrice(-50.99, "USD", "en-US");
      expect(formatted).toContain("50.99");
    });

    it("handles large numbers", () => {
      const formatted = formatPrice(1000000, "USD", "en-US");
      expect(formatted).toContain("1,000,000");
    });
  });

  describe("formatPriceWithNativeSymbol", () => {
    it("formats with native symbol", () => {
      const formatted = formatPriceWithNativeSymbol(100, "USD", "en-US");
      expect(formatted).toContain("$");
      expect(formatted).toContain("100");
    });

    it("uses native Euro symbol", () => {
      const formatted = formatPriceWithNativeSymbol(50, "EUR", "en-US");
      expect(formatted).toContain("€");
    });
  });

  describe("getCurrencyName", () => {
    it("returns singular for amount of 1", () => {
      const name = getCurrencyName(1, "USD");
      expect(name).toBe("US Dollar");
    });

    it("returns plural for amount other than 1", () => {
      // Note: Currency data uses lowercase "dollars" in plural
      const name = getCurrencyName(5, "USD");
      expect(name).toBe("US dollars");
    });

    it("returns plural for zero", () => {
      const name = getCurrencyName(0, "USD");
      expect(name).toBe("US dollars");
    });
  });

  describe("getCurrencySymbolPosition", () => {
    it("returns before for USD", () => {
      const position = getCurrencySymbolPosition("USD");
      expect(position).toBe("before");
    });

    it("returns before for CZK in en-US locale", () => {
      // In en-US locale, Intl.NumberFormat places symbol before for CZK
      const position = getCurrencySymbolPosition("CZK");
      expect(position).toBe("before");
    });

    it("returns after for CZK in cs-CZ locale", () => {
      const position = getCurrencySymbolPosition("CZK", "cs-CZ");
      expect(position).toBe("after");
    });
  });
});
