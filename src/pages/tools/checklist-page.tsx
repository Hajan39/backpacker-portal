import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { isFeatureEnabled } from "@/settings/features";
import { printPage } from "@/utils/print-page";
import {
  GROUPS,
  type Group,
  groupDates,
  type Item,
  isDay,
  itemsFor,
  LAST_STARTS,
  lastCountry,
  loadSaved,
  MIDDLE_STARTS,
  rememberCountry,
  saveSaved,
} from "./checklist";
import {
  CHECKED_ON,
  COUNTRIES,
  COUNTRY_CODES,
  type CountryCode,
  isCountry,
  SOURCES,
} from "./facts";
import { countryName, formatDay } from "./format";

export type ChecklistSearch = { country?: CountryCode; date?: string };

/** Printing gives the list alone: everything around it is left out. */
const PRINT_CSS =
  "@media print { body *:not(#checklist-print):not(#checklist-print *):not(:has(#checklist-print)) { display: none !important; } }";

const ChecklistPage: React.FC = () => {
  const { t, i18n } = useTranslation("checklist");
  const locale = i18n.resolvedLanguage;
  const search: ChecklistSearch = useSearch({ from: "/tools/checklist" });
  const navigate = useNavigate({ from: "/tools/checklist" });
  const remembered = lastCountry();
  const country = search.country ?? (isCountry(remembered) ? remembered : "AU");
  const [saved, setSaved] = useState(() => ({
    country,
    ...loadSaved(country),
  }));
  const [confirmReset, setConfirmReset] = useState(false);
  if (saved.country !== country) {
    setSaved({ country, ...loadSaved(country) });
  }
  useEffect(() => {
    rememberCountry(country);
  }, [country]);

  const date = search.date ?? saved.date;
  const items = itemsFor(country);
  const done = items.filter(({ id }) => saved.done.includes(id)).length;
  const dates = date ? groupDates(date) : undefined;
  const guide = `/guides/${COUNTRIES[country].guide}`;

  const change = (next: { done?: string[]; date?: string }) => {
    const value = { done: saved.done, date: saved.date, ...next };
    saveSaved(country, value);
    setSaved({ country, ...value });
  };

  const when = (group: Group) => {
    if (!dates) {
      return "";
    }
    const range: { from?: string; to?: string } = dates[group];
    const values = {
      from: range.from && formatDay(range.from, locale),
      to: range.to && formatDay(range.to, locale),
    };
    if (range.from && range.to) {
      return t("when.between", values);
    }
    return range.to ? t("when.by", values) : t("when.after", values);
  };

  const link = (item: Item) => {
    if (!item.link) {
      return null;
    }
    const official = item.link !== "guide" && item.link !== "scams";
    let href = item.link === "scams" ? "/guides/avoid-job-scams" : guide;
    let label = t(item.link === "scams" ? "links.scams" : "links.guide");
    if (item.link !== "guide" && item.link !== "scams") {
      href = SOURCES[item.link].url;
      label = SOURCES[item.link].title;
    }
    return (
      <a
        className="inline-block py-2 text-primary text-sm underline print:py-0"
        href={href}
        {...(official && { rel: "noopener noreferrer", target: "_blank" })}
      >
        {label}
      </a>
    );
  };

  return (
    // Wraps the heading too, so that it is printed with the list.
    <div id="checklist-print">
      <PageLayout maxWidth="lg" title={t("title")}>
        <SEOHead description={t("subtitle")} title={t("title")} />
        <style>{PRINT_CSS}</style>
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <Label
                className="mb-2"
                help="checklist.country"
                htmlFor="checklist-country"
              >
                {t("country")}
              </Label>
              <NativeSelect
                id="checklist-country"
                onChange={(e) => {
                  const next = e.target.value as CountryCode;
                  navigate({
                    search: { country: next, date: date || undefined },
                    replace: true,
                    resetScroll: false,
                  });
                }}
                value={country}
              >
                {COUNTRY_CODES.map((code) => (
                  <option key={code} value={code}>
                    {countryName(code, locale)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="min-w-0">
              <Label
                className="mb-2"
                help="checklist.date"
                htmlFor="checklist-date"
              >
                {t("date")}
              </Label>
              <Input
                className="h-11 bg-card"
                id="checklist-date"
                onChange={(e) => {
                  const next = isDay(e.target.value) ? e.target.value : "";
                  change({ date: next });
                  navigate({
                    search: { country, date: next || undefined },
                    replace: true,
                    resetScroll: false,
                  });
                }}
                type="date"
                value={date}
              />
            </div>
          </div>

          <p className="text-foreground text-sm">
            {t("intro", { date: formatDay(CHECKED_ON, locale) })}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="font-semibold">
              {t("counter", { done, total: items.length })}
            </p>
            <div className="flex flex-wrap gap-2 print:hidden">
              <Button onClick={() => void printPage()} variant="outline">
                {t("print")}
              </Button>
              <Button
                disabled={done === 0}
                onClick={() => setConfirmReset(true)}
                variant="outline"
              >
                {t("reset.action")}
              </Button>
            </div>
          </div>

          {GROUPS.map((group) => (
            <Card key={group}>
              <CardContent>
                <h2 className="font-semibold text-lg">
                  {t(`groups.${group}`, {
                    from: LAST_STARTS / 7,
                    to: MIDDLE_STARTS / 7,
                  })}
                </h2>
                {dates && (
                  <p className="text-muted-foreground text-sm">{when(group)}</p>
                )}
                <ul className="mt-2 divide-y">
                  {items
                    .filter((item) => item.group === group)
                    .map((item) => (
                      <li className="break-inside-avoid py-1" key={item.id}>
                        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                          <input
                            checked={saved.done.includes(item.id)}
                            className="mt-0.5 size-5 shrink-0 accent-primary"
                            onChange={(e) =>
                              change({
                                done: e.target.checked
                                  ? [...saved.done, item.id]
                                  : saved.done.filter((id) => id !== item.id),
                              })
                            }
                            type="checkbox"
                          />
                          <span className="min-w-0">
                            {t(
                              `items.${item.text}`,
                              item.params?.(locale) ?? {}
                            )}
                          </span>
                        </label>
                        <div className="break-words pl-8">{link(item)}</div>
                      </li>
                    ))}
                </ul>
              </CardContent>
            </Card>
          ))}

          <nav className="flex flex-col gap-1 print:hidden">
            {isFeatureEnabled("budget") && (
              <Link
                className="inline-flex min-h-11 items-center text-primary underline"
                search={{ country }}
                to="/tools/budget"
              >
                {t("toBudget")}
              </Link>
            )}
            <a
              className="inline-flex min-h-11 items-center text-primary underline"
              href={guide}
            >
              {t("toGuide", { country: countryName(country, locale) })}
            </a>
          </nav>
        </div>
        <ConfirmDialog
          confirmLabel={t("reset.action")}
          description={t("reset.text", {
            country: countryName(country, locale),
          })}
          onConfirm={() => change({ done: [] })}
          onOpenChange={setConfirmReset}
          open={confirmReset}
          title={t("reset.title")}
          variant="destructive"
        />
      </PageLayout>
    </div>
  );
};

export default ChecklistPage;
