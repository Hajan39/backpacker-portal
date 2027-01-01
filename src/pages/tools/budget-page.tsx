import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { isFeatureEnabled } from "@/settings/features";
import {
  type Amount,
  type BudgetSearch,
  COST_FIELDS,
  calculate,
  currencyOf,
  DEFAULTS,
  fieldValues,
  limitOf,
  minimumWage,
  type NumberKey,
  ONE_OFF_FIELDS,
  regionsOf,
  selectedRegion,
  VISA_SOURCES,
} from "./budget";
import {
  AU,
  CA,
  COUNTRIES,
  COUNTRY_CODES,
  type CountryCode,
  GB,
  NZ,
} from "./facts";
import { countryName, formatDay, formatMoney, formatPercent } from "./format";
import { Sources } from "./sources";

const parse = (text: string, max: number): Amount => {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && value >= 0 && value <= max ? value : "";
};

const NumberField: React.FC<{
  name: NumberKey;
  label: string;
  value: Amount;
  onChange: (value: Amount) => void;
  error: string;
  children?: React.ReactNode;
}> = ({ name, label, value, onChange, error, children }) => {
  const id = useId();
  const max = limitOf(name);
  // Local text, so that "12." survives typing; the key resets it from outside.
  const [text, setText] = useState(String(value));
  const invalid = text.trim() !== "" && parse(text, max) === "";
  return (
    <div className={cn("flex min-w-0 flex-col", children && "col-span-2")}>
      {/* Two next to each other can have labels of different length. */}
      <div className="mt-auto mb-1">
        <Label help={`budget.${name}`} htmlFor={id}>
          {label}
        </Label>
      </div>
      <Input
        aria-describedby={`${id}-note`}
        aria-invalid={invalid}
        className="h-11"
        id={id}
        inputMode="decimal"
        onChange={(e) => {
          setText(e.target.value);
          onChange(parse(e.target.value, max));
        }}
        value={text}
      />
      <div
        className="space-y-1 pt-1 text-muted-foreground text-xs empty:hidden"
        id={`${id}-note`}
      >
        {invalid && <p className="text-danger">{error}</p>}
        {children}
      </div>
    </div>
  );
};

const BudgetPage: React.FC = () => {
  const { t, i18n } = useTranslation("budget");
  const locale = i18n.resolvedLanguage;
  const search: BudgetSearch = useSearch({ from: "/tools/budget" });
  const navigate = useNavigate({ from: "/tools/budget" });
  const country = search.country ?? DEFAULTS.country;
  const currency = currencyOf(country);
  const today = new Date().toISOString().slice(0, 10);
  const values = fieldValues(search, today);
  const wage = minimumWage(country, today, search.region);
  const regions = regionsOf(country);
  const region = selectedRegion(country, search.region);
  const input = {
    country,
    ...(Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, Number(value)])
    ) as Record<NumberKey, number>),
  };
  const result = calculate(input);
  const money = (amount: number) => formatMoney(amount, currency, locale);

  const update = (change: (previous: BudgetSearch) => BudgetSearch) => {
    navigate({ search: change, replace: true, resetScroll: false });
  };

  const field = (name: NumberKey, note?: React.ReactNode) => (
    <NumberField
      error={t("invalid", { max: limitOf(name).toLocaleString(locale) })}
      key={`${country}-${name}-${name === "wage" ? region?.id : ""}`}
      label={t(`fields.${name}`, { currency })}
      name={name}
      onChange={(value) =>
        update((previous) => ({ ...previous, [name]: value }))
      }
      value={values[name]}
    >
      {note}
    </NumberField>
  );

  const wageNote = () => {
    if (!wage) {
      return <p>{t(`wage.choose.${country}`)}</p>;
    }
    return (
      <>
        <p>
          {wage.from
            ? t("wage.from", {
                amount: money(wage.amount),
                date: formatDay(wage.from, locale),
              })
            : t("wage.inForce", { amount: money(wage.amount) })}
        </p>
        {country === "AU" && (
          <p>{t("wage.casual", { amount: money(AU.casualWage) })}</p>
        )}
        {country === "GB" && region && (
          <p>
            {t("wage.announced", {
              amount: money(GB.nextWage[region.id as keyof typeof GB.nextWage]),
              date: new Date(GB.nextWageFrom).toLocaleDateString(locale, {
                timeZone: "UTC",
                month: "long",
                year: "numeric",
              }),
            })}
          </p>
        )}
        {country === "IE" && <p>{t("wage.younger")}</p>}
        <Sources ids={wage.src} />
      </>
    );
  };

  const visaNote = () => {
    if (country === "IE") {
      return <p>{t("visa.IE")}</p>;
    }
    return (
      <>
        <p>
          {t(`visa.${country}`, {
            fee: money(
              {
                AU: AU.visaFee,
                NZ: NZ.visaFee,
                CA: CA.iecFee,
                GB: GB.visaFee,
                JP: 0,
              }[country]
            ),
            levy: money(NZ.levy),
            permit: money(CA.permitFee),
            biometrics: money(CA.biometricsFee),
            surcharge: money(GB.surchargePerYear),
            years: GB.visaYears,
          })}
        </p>
        <Sources ids={VISA_SOURCES[country]} />
      </>
    );
  };

  const row = (label: string, amount: string, strong = false) => (
    <div
      className={`flex flex-wrap justify-between gap-x-4 py-1 ${strong ? "border-t pt-3 font-bold text-lg" : ""}`}
    >
      <dt>{label}</dt>
      <dd>{amount}</dd>
    </div>
  );

  const { tax } = result;

  return (
    <PageLayout maxWidth="lg" title={t("title")}>
      <SEOHead description={t("subtitle")} title={t("title")} />
      <div className="space-y-6">
        <Notice tone="warning">{t("disclaimer")}</Notice>

        <Card>
          <CardContent className="grid grid-cols-2 gap-x-3 gap-y-4">
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <Label
                className="mb-2"
                help="budget.country"
                htmlFor="budget-country"
              >
                {t("fields.country")}
              </Label>
              <NativeSelect
                id="budget-country"
                // Amounts are in one country's currency: start them afresh.
                onChange={(e) =>
                  update(({ weeks, hours }) => ({
                    country: e.target.value as CountryCode,
                    weeks,
                    hours,
                  }))
                }
                value={country}
              >
                {COUNTRY_CODES.map((code) => (
                  <option key={code} value={code}>
                    {countryName(code, locale)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {regions.length > 0 && (
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <Label
                  className="mb-2"
                  help="budget.region"
                  htmlFor="budget-region"
                >
                  {t(`region.${country}`)}
                </Label>
                <NativeSelect
                  id="budget-region"
                  onChange={(e) =>
                    update((previous) => ({
                      ...previous,
                      region: e.target.value || undefined,
                      wage: undefined,
                    }))
                  }
                  value={region?.id ?? ""}
                >
                  {country !== "GB" && (
                    <option value="">{t("region.choose")}</option>
                  )}
                  {regions.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            {field("weeks")}
            {field("hours")}
            {field("wage", wageNote())}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="font-semibold text-lg">{t("weekly")}</h2>
            <p className="text-muted-foreground text-sm">{t("noAverages")}</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              {COST_FIELDS.map((name) => field(name))}
            </div>
            <h2 className="pt-2 font-semibold text-lg">{t("oneOff")}</h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              {ONE_OFF_FIELDS.map((name) =>
                field(name, name === "visa" ? visaNote() : undefined)
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h2 className="mb-2 font-semibold text-lg">{t("result.title")}</h2>
            <dl aria-live="polite">
              {row(t("result.gross"), money(result.gross))}
              {tax.kind === "estimate" &&
                row(t("result.tax"), `− ${money(tax.amount)}`)}
              {row(t("result.living"), `− ${money(result.living)}`)}
              {row(t("result.oneOff"), `− ${money(result.oneOff)}`)}
              {row(
                t(
                  tax.kind === "estimate"
                    ? "result.left"
                    : "result.leftBeforeTax"
                ),
                money(result.left),
                true
              )}
            </dl>
            <div className="mt-3 space-y-1 text-foreground text-sm">
              {tax.kind === "estimate" ? (
                <p>
                  {t(`tax.${country}`, {
                    rate: formatPercent(tax.rate, locale),
                    other: formatPercent(AU.taxRateUnregistered, locale),
                    threshold: money(AU.taxThreshold),
                    low: formatPercent(NZ.taxBands[0].rate, locale),
                    high: formatPercent(NZ.taxBands[2].rate, locale),
                    levy: formatPercent(NZ.accLevy, locale),
                  })}
                </p>
              ) : (
                <p className="font-medium">{t("tax.beforeTax")}</p>
              )}
              {tax.src && <Sources ids={[tax.src].flat()} />}
            </div>
          </CardContent>
        </Card>

        <nav className="flex flex-col gap-1">
          {isFeatureEnabled("checklist") && (
            <Link
              className="inline-flex min-h-11 items-center text-primary underline"
              search={{ country }}
              to="/tools/checklist"
            >
              {t("toChecklist")}
            </Link>
          )}
          <a
            className="inline-flex min-h-11 items-center text-primary underline"
            href={`/guides/${COUNTRIES[country].guide}`}
          >
            {t("toGuide", { country: countryName(country, locale) })}
          </a>
        </nav>
      </div>
    </PageLayout>
  );
};

export default BudgetPage;
