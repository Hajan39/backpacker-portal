import { useCallback, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CurrencyCode } from "@/utils/currency";
import {
  getAllCurrencies,
  getCurrency,
  getPopularCurrencies,
} from "@/utils/currency";

export type CurrencySelectProps = {
  value?: CurrencyCode;
  onChange?: (value: CurrencyCode) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  error?: string;
  showSearch?: boolean;
};

export function CurrencySelect({
  value,
  onChange,
  label,
  placeholder,
  required = false,
  disabled = false,
  className,
  error,
  showSearch = false,
}: CurrencySelectProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const currencyName = useCallback(
    (code: string) =>
      new Intl.DisplayNames([language], { type: "currency" }).of(code) ?? code,
    [language]
  );
  const id = useId();
  const [searchQuery, setSearchQuery] = useState("");

  const allCurrencies = useMemo(() => getAllCurrencies(), []);
  const popularCurrencyCodes = useMemo(() => getPopularCurrencies(), []);

  const popularCurrencies = useMemo(
    () =>
      popularCurrencyCodes
        .map((code) => allCurrencies.find((c) => c.code === code))
        .filter((c): c is NonNullable<typeof c> => c !== undefined),
    [popularCurrencyCodes, allCurrencies]
  );

  const otherCurrencies = useMemo(
    () =>
      allCurrencies.filter(
        (currency) => !popularCurrencyCodes.includes(currency.code)
      ),
    [allCurrencies, popularCurrencyCodes]
  );

  const filteredPopular = useMemo(() => {
    if (!searchQuery) {
      return popularCurrencies;
    }

    const query = searchQuery.toLowerCase();
    return popularCurrencies.filter(
      (currency) =>
        currency.code.toLowerCase().includes(query) ||
        currency.name.toLowerCase().includes(query) ||
        currencyName(currency.code).toLowerCase().includes(query) ||
        currency.symbol_native.includes(query)
    );
  }, [searchQuery, popularCurrencies, currencyName]);

  const filteredOther = useMemo(() => {
    if (!searchQuery) {
      return otherCurrencies;
    }

    const query = searchQuery.toLowerCase();
    return otherCurrencies.filter(
      (currency) =>
        currency.code.toLowerCase().includes(query) ||
        currency.name.toLowerCase().includes(query) ||
        currencyName(currency.code).toLowerCase().includes(query) ||
        currency.symbol_native.includes(query)
    );
  }, [searchQuery, otherCurrencies, currencyName]);

  const selectedCurrency = value ? getCurrency(value) : undefined;

  return (
    <div className={className}>
      {label && (
        <Label
          className="mb-2 block font-medium text-foreground text-sm"
          htmlFor={id}
        >
          {label}
          {required && <span className="text-danger"> *</span>}
        </Label>
      )}
      <Select
        disabled={disabled}
        onValueChange={(val) => onChange?.(val as CurrencyCode)}
        required={required}
        value={value}
      >
        <SelectTrigger
          aria-invalid={error ? "true" : "false"}
          className="w-full"
          id={id}
        >
          <SelectValue
            placeholder={
              placeholder ?? t("common.currencies.select", "Select currency")
            }
          >
            {selectedCurrency && (
              <span className="flex items-center gap-2">
                <span className="font-medium">
                  {selectedCurrency.symbol_native}
                </span>
                <span className="text-muted-foreground">
                  {selectedCurrency.code} -{" "}
                  {currencyName(selectedCurrency.code)}
                </span>
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-80">
          {showSearch && (
            <div className="p-2">
              <input
                className="w-full rounded border border-input bg-transparent px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/50"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  "common.currencies.search",
                  "Search currencies..."
                )}
                type="text"
                value={searchQuery}
              />
            </div>
          )}

          {filteredPopular.length > 0 && (
            <SelectGroup>
              <SelectLabel>
                {t("common.currencies.popular", "Popular Currencies")}
              </SelectLabel>
              {filteredPopular.map((currency) => (
                <SelectItem key={currency.code} value={currency.code}>
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-base">
                      {currency.symbol_native}
                    </span>
                    <span>
                      {currency.code} - {currencyName(currency.code)}
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          )}

          {filteredPopular.length > 0 && filteredOther.length > 0 && (
            <SelectSeparator />
          )}

          {filteredOther.length > 0 && (
            <SelectGroup>
              <SelectLabel>
                {t("common.currencies.all", "All Currencies")}
              </SelectLabel>
              {filteredOther.map((currency) => (
                <SelectItem key={currency.code} value={currency.code}>
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-base">
                      {currency.symbol_native}
                    </span>
                    <span>
                      {currency.code} - {currencyName(currency.code)}
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          )}

          {filteredPopular.length === 0 && filteredOther.length === 0 && (
            <div className="px-2 py-4 text-center text-muted-foreground text-sm">
              {t("common.currencies.notFound", "No currencies found")}
            </div>
          )}
        </SelectContent>
      </Select>
      {error && (
        <p className="mt-1 text-danger text-sm" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Compact version for inline use (just shows symbol and code)
 */
export function CurrencySelectCompact({
  value,
  onChange,
  disabled = false,
  className,
}: Pick<CurrencySelectProps, "value" | "onChange" | "disabled" | "className">) {
  const { t } = useTranslation();
  const allCurrencies = useMemo(() => getAllCurrencies(), []);
  const popularCurrencyCodes = useMemo(() => getPopularCurrencies(), []);

  const popularCurrencies = useMemo(
    () =>
      popularCurrencyCodes
        .map((code) => allCurrencies.find((c) => c.code === code))
        .filter((c): c is NonNullable<typeof c> => c !== undefined),
    [popularCurrencyCodes, allCurrencies]
  );

  const otherCurrencies = useMemo(
    () =>
      allCurrencies.filter(
        (currency) => !popularCurrencyCodes.includes(currency.code)
      ),
    [allCurrencies, popularCurrencyCodes]
  );

  const selectedCurrency = value ? getCurrency(value) : undefined;

  return (
    <Select
      disabled={disabled}
      onValueChange={(val) => onChange?.(val as CurrencyCode)}
      value={value}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder={t("listings.filters.currency", "Currency")}>
          {selectedCurrency && (
            <span className="flex items-center gap-1">
              <span className="font-medium">
                {selectedCurrency.symbol_native}
              </span>
              <span className="text-muted-foreground">
                {selectedCurrency.code}
              </span>
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-80">
        <SelectGroup>
          <SelectLabel>
            {t("common.currencies.popularShort", "Popular")}
          </SelectLabel>
          {popularCurrencies.map((currency) => (
            <SelectItem key={currency.code} value={currency.code}>
              <span className="flex items-center gap-2">
                <span className="font-medium">{currency.symbol_native}</span>
                <span>{currency.code}</span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>{t("common.all", "All")}</SelectLabel>
          {otherCurrencies.map((currency) => (
            <SelectItem key={currency.code} value={currency.code}>
              <span className="flex items-center gap-2">
                <span className="font-medium">{currency.symbol_native}</span>
                <span>{currency.code}</span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
