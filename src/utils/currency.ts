import currencyData from "@/assets/Common-Currency.json";

export type CurrencyCode = keyof typeof currencyData;

export type Currency = {
  symbol: string;
  name: string;
  symbol_native: string;
  decimal_digits: number;
  rounding: number;
  code: string;
  name_plural: string;
};

/**
 * Get currency data by currency code
 */
export function getCurrency(code: CurrencyCode): Currency | undefined {
  return currencyData[code] as Currency | undefined;
}

/**
 * Get all available currencies
 */
export function getAllCurrencies(): Array<Currency & { code: CurrencyCode }> {
  return Object.entries(currencyData).map(([code, data]) => ({
    ...data,
    code: code as CurrencyCode,
  }));
}

/**
 * Format a price with currency
 * @param amount - The amount to format
 * @param currencyCode - The currency code (e.g., "USD", "EUR")
 * @param locale - The locale to use for formatting (default: "en-US")
 * @param options - Additional formatting options
 */
export function formatPrice(
  amount: number,
  code: CurrencyCode | string | null | undefined,
  locale = "en-US",
  options: Partial<Intl.NumberFormatOptions> = {}
): string {
  const currencyCode = code as CurrencyCode;
  const currency = getCurrency(currencyCode);

  if (!currency) {
    return `${amount.toLocaleString(locale)} ${code ?? ""}`.trim();
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      // "€90", but "€90.50"
      minimumFractionDigits: Number.isInteger(amount)
        ? 0
        : currency.decimal_digits,
      maximumFractionDigits: currency.decimal_digits,
      ...options,
    }).format(amount);
  } catch (error) {
    // Fallback if Intl fails
    console.error("Error formatting price:", error);
    return `${currency.symbol_native}${amount.toFixed(currency.decimal_digits)}`;
  }
}

/**
 * Format a price with native symbol
 * @param amount - The amount to format
 * @param currencyCode - The currency code
 * @param locale - The locale for number formatting
 */
export function formatPriceWithNativeSymbol(
  amount: number,
  currencyCode: CurrencyCode,
  locale = "en-US"
): string {
  const currency = getCurrency(currencyCode);

  if (!currency) {
    return `${amount}`;
  }

  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: currency.decimal_digits,
    maximumFractionDigits: currency.decimal_digits,
  }).format(amount);

  return `${currency.symbol_native}${formattedNumber}`;
}

/**
 * Get currency display name with amount consideration (singular/plural)
 * @param amount - The amount to consider for singular/plural
 * @param currencyCode - The currency code
 */
export function getCurrencyName(
  amount: number,
  currencyCode: CurrencyCode
): string {
  const currency = getCurrency(currencyCode);

  if (!currency) {
    return currencyCode;
  }

  return amount === 1 ? currency.name : currency.name_plural;
}

/**
 * Format price with full currency name
 * @param amount - The amount to format
 * @param currencyCode - The currency code
 * @param locale - The locale for number formatting
 */
export function formatPriceWithName(
  amount: number,
  currencyCode: CurrencyCode,
  locale = "en-US"
): string {
  const currency = getCurrency(currencyCode);

  if (!currency) {
    return `${amount}`;
  }

  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: currency.decimal_digits,
    maximumFractionDigits: currency.decimal_digits,
  }).format(amount);

  const currencyName = getCurrencyName(amount, currencyCode);

  return `${formattedNumber} ${currencyName}`;
}

/**
 * Search currencies by name or code
 * @param query - The search query
 */
export function searchCurrencies(
  query: string
): Array<Currency & { code: CurrencyCode }> {
  if (!query) {
    return getAllCurrencies();
  }

  const lowerQuery = query.toLowerCase();
  return getAllCurrencies().filter(
    (currency) =>
      currency.code.toLowerCase().includes(lowerQuery) ||
      currency.name.toLowerCase().includes(lowerQuery) ||
      currency.name_plural.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Get popular currencies (commonly used)
 */
export function getPopularCurrencies(): CurrencyCode[] {
  return ["USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "CNY", "CZK", "PLN"];
}

/**
 * Detect if currency symbol should be placed before or after the amount
 * @param currencyCode - The currency code
 * @param locale - The locale to check for (default: "en-US")
 * @returns "before" | "after" - Position of currency symbol
 */
export function getCurrencySymbolPosition(
  currencyCode: CurrencyCode,
  locale = "en-US"
): "before" | "after" {
  try {
    const formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
    });

    // Format a test number and get parts
    const parts = formatter.formatToParts(1000);

    // Find the position of currency symbol relative to the integer part
    const currencyIndex = parts.findIndex((part) => part.type === "currency");
    const integerIndex = parts.findIndex((part) => part.type === "integer");

    return currencyIndex < integerIndex ? "before" : "after";
  } catch (error) {
    console.error("Error detecting currency position:", error);
    // Default fallback: check if it's a typical "after" currency
    const afterCurrencies = ["EUR", "CZK", "PLN", "SEK", "NOK", "DKK"];
    return afterCurrencies.includes(currencyCode) ? "after" : "before";
  }
}

/**
 * Get detailed currency information including symbol position
 * @param currencyCode - The currency code
 * @param locale - The locale to use (default: "en-US")
 */
export function getCurrencyInfo(
  currencyCode: CurrencyCode,
  locale = "en-US"
): (Currency & { symbolPosition: "before" | "after" }) | null {
  const currency = getCurrency(currencyCode);
  if (!currency) {
    return null;
  }

  return {
    ...currency,
    symbolPosition: getCurrencySymbolPosition(currencyCode, locale),
  };
}
