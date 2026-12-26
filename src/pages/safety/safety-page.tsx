import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { Field, SafetyNote } from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { lastCountry, rememberCountry } from "@/pages/tools/checklist";
import {
  COUNTRY_CODES,
  type CountryCode,
  isCountry,
} from "@/pages/tools/facts";
import { countryName, formatDay } from "@/pages/tools/format";
import { isFeatureEnabled } from "@/settings/features";
import { CHECKED_ON, isStale, PREPARE, SAFETY } from "./safety";

export type SafetySearch = { country?: CountryCode };

const LINK =
  "wrap-anywhere inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2";

const SafetyPage: React.FC = () => {
  const { t, i18n } = useTranslation("safety");
  const locale = i18n.resolvedLanguage;
  const { country: chosen }: SafetySearch = useSearch({ from: "/safety" });
  const navigate = useNavigate({ from: "/safety" });
  const remembered = lastCountry();
  const country = chosen ?? (isCountry(remembered) ? remembered : "AU");
  const { lines, pages } = SAFETY[country];
  const checked = t("checked", { date: formatDay(CHECKED_ON, locale) });

  return (
    <PageLayout description={t("intro")} maxWidth="lg" title={t("title")}>
      <SEOHead description={t("intro")} title={t("title")} />
      <div className="space-y-6">
        <SafetyNote>{t("noWatch")}</SafetyNote>
        <Field label={t("country")}>
          <NativeSelect
            onChange={(event) => {
              const next = event.target.value as CountryCode;
              rememberCountry(next);
              void navigate({ search: { country: next }, replace: true });
            }}
            value={country}
          >
            {COUNTRY_CODES.map((code) => (
              <option key={code} value={code}>
                {countryName(code, locale)}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <Card className="gap-4 p-5">
          <h2 className="font-semibold text-foreground text-xl">
            {t("emergency")}
          </h2>
          {isStale(new Date().toISOString().slice(0, 10)) && (
            <p
              className="rounded-xl border border-warning-line bg-warning-soft p-3 text-sm text-warning"
              role="alert"
            >
              {t("stale")}
            </p>
          )}
          <ul className="grid gap-4 sm:grid-cols-2">
            {lines.map(({ kind, number, source }) => (
              <li data-testid="safety-line" key={`${kind}-${number}`}>
                <span className="block text-foreground text-sm">
                  {t(`lines.${kind}`)}
                </span>
                {kind === "text" || kind === "tty" ? (
                  <span className="font-bold text-3xl text-foreground">
                    {number}
                  </span>
                ) : (
                  <a
                    className="inline-flex min-h-11 items-center font-bold text-3xl text-foreground underline decoration-2 underline-offset-4"
                    href={`tel:${number.replace(/[^\d+]/g, "")}`}
                  >
                    {number}
                  </a>
                )}
                <span className="block text-muted-foreground text-xs">
                  {t("source")}{" "}
                  <a
                    className="inline-block py-1 underline"
                    href={source.url}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {source.title}
                  </a>
                  , {checked}
                </span>
              </li>
            ))}
          </ul>
          <h3 className="font-semibold text-foreground">{t("local")}</h3>
          <ul>
            {pages.map(({ title, url }) => (
              <li key={url}>
                <a
                  className={LINK}
                  href={url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-sm">{t("elsewhere")}</p>
        </Card>

        <Card className="gap-3 p-5">
          <h2 className="font-semibold text-foreground text-xl">
            {t("before")}
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-foreground">
            {PREPARE.map((id) => (
              <li key={id}>{t(`prepare.${id}`)}</li>
            ))}
          </ul>
          <Link className={LINK} to="/me/travel/create">
            {t("plan")}
          </Link>
          <p className="text-muted-foreground text-sm">{t("planHint")}</p>
          {isFeatureEnabled("checklist") && (
            <Link className={LINK} search={{ country }} to="/tools/checklist">
              {t("checklist")}
            </Link>
          )}
        </Card>
      </div>
    </PageLayout>
  );
};

export default SafetyPage;
