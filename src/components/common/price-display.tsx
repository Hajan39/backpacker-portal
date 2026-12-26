import { cn } from "@/lib/utils";
import type { CurrencyCode } from "@/utils/currency";
import {
  formatPrice,
  getCurrency,
  getCurrencySymbolPosition,
} from "@/utils/currency";

type PriceDisplayProps = {
  amount: number;
  currency: CurrencyCode;
  locale?: string;
  className?: string;
  /**
   * Display variant:
   * - "default": Standard currency symbol (e.g., "$1,234.56")
   * - "native": Native currency symbol (e.g., "€1.234,56")
   * - "name": With currency name (e.g., "1,234.56 US dollars")
   * - "code": With currency code (e.g., "$1,234.56 USD")
   */
  variant?: "default" | "native" | "name" | "code";
  /**
   * Show currency symbol/name in muted color
   */
  mutedCurrency?: boolean;
};

/**
 * Component for displaying formatted prices with currency
 */
export function PriceDisplay({
  amount,
  currency,
  locale = "en-US",
  className,
  variant = "default",
  mutedCurrency = false,
}: PriceDisplayProps) {
  const currencyInfo = getCurrency(currency);

  if (!currencyInfo) {
    return <span className={className}>{amount}</span>;
  }

  const renderPrice = () => {
    switch (variant) {
      case "native": {
        const formattedNumber = new Intl.NumberFormat(locale, {
          minimumFractionDigits: currencyInfo.decimal_digits,
          maximumFractionDigits: currencyInfo.decimal_digits,
        }).format(amount);

        const symbolPosition = getCurrencySymbolPosition(currency, locale);
        const symbol = (
          <span className={mutedCurrency ? "text-muted-foreground" : ""}>
            {currencyInfo.symbol_native}
          </span>
        );

        if (symbolPosition === "before") {
          return (
            <>
              {symbol}
              {formattedNumber}
            </>
          );
        }
        return (
          <>
            {formattedNumber}
            {symbol}
          </>
        );
      }

      case "name": {
        const formattedNumber = new Intl.NumberFormat(locale, {
          minimumFractionDigits: currencyInfo.decimal_digits,
          maximumFractionDigits: currencyInfo.decimal_digits,
        }).format(amount);
        const currencyName =
          amount === 1 ? currencyInfo.name : currencyInfo.name_plural;

        return (
          <>
            {formattedNumber}{" "}
            <span className={mutedCurrency ? "text-muted-foreground" : ""}>
              {currencyName}
            </span>
          </>
        );
      }

      case "code": {
        const formatted = formatPrice(amount, currency, locale);
        return (
          <>
            {formatted}{" "}
            <span className={mutedCurrency ? "text-muted-foreground" : ""}>
              {currency}
            </span>
          </>
        );
      }

      default: {
        return formatPrice(amount, currency, locale);
      }
    }
  };

  return <span className={cn("font-medium", className)}>{renderPrice()}</span>;
}
