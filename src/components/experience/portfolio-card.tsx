import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ReportButton } from "@/components/trust/report-button";
import { Card, CardContent } from "@/components/ui/card";
import {
  getPortfolio,
  SECTIONS,
  years,
} from "@/services/experience/experience-service";
import { countryName } from "@/utils/job-format";

export const portfolioQuery = (memberId: string) => ({
  queryKey: ["portfolio", memberId],
  queryFn: () => getPortfolio(memberId),
});

/** What a member chose to show about their travels and work. */
export function PortfolioCard({
  memberId,
  own,
}: {
  memberId: string;
  own: boolean;
}) {
  const { t, i18n } = useTranslation("experience");
  const language = i18n.resolvedLanguage ?? "en";
  const { data } = useQuery(portfolioQuery(memberId));
  const entries = data?.entries ?? [];
  const logs = data?.logs ?? [];
  const checked = data?.checked ?? [];
  const empty = entries.length + logs.length + checked.length === 0;
  if (empty && !own) {
    return null;
  }
  return (
    <Card data-testid="portfolio">
      <CardContent className="space-y-5 pt-6">
        <h2 className="font-semibold text-foreground text-lg">{t("title")}</h2>
        {empty && <p className="text-foreground">{t("nothingShown")}</p>}
        {checked.length > 0 && (
          <section>
            <h3 className="mb-2 font-medium text-foreground">
              {t("switches.show_checked")}
            </h3>
            <ul className="space-y-2">
              {checked.map((business) => (
                <li
                  className="flex gap-2 text-foreground"
                  key={`${business.name}-${business.town}`}
                >
                  <BadgeCheck
                    aria-hidden
                    className="mt-0.5 size-5 shrink-0 text-primary"
                  />
                  <span className="wrap-anywhere">
                    {business.position}, {business.name}, {business.town},{" "}
                    {countryName(business.country_code, language)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-muted-foreground text-sm">
              {t("checkedNote")}
            </p>
          </section>
        )}
        {SECTIONS.map((section) => {
          const own_entries = entries.filter(
            (entry) => entry.section === section
          );
          return (
            own_entries.length > 0 && (
              <section key={section}>
                <h3 className="font-medium text-foreground">
                  {t(`sections.${section}`)}
                </h3>
                <p className="mb-2 text-muted-foreground text-sm">
                  {t("selfReported")}
                </p>
                <ul className="space-y-3">
                  {own_entries.map((entry) => (
                    <li className="wrap-anywhere" key={entry.id}>
                      <p className="text-foreground">{entry.title}</p>
                      <p className="text-muted-foreground text-sm">
                        {[
                          entry.country_code &&
                            countryName(entry.country_code, language),
                          years(entry.from_year, entry.to_year),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {entry.details && (
                        <p className="whitespace-pre-line text-foreground text-sm">
                          {entry.details}
                        </p>
                      )}
                      {!own && <ReportButton id={entry.id} type="experience" />}
                    </li>
                  ))}
                </ul>
              </section>
            )
          );
        })}
        {logs.length > 0 && (
          <section>
            <h3 className="mb-2 font-medium text-foreground">
              {t("switches.show_logs")}
            </h3>
            <ul className="space-y-1">
              {logs.map((log) => (
                <li key={log.id}>
                  <Link
                    className="wrap-anywhere inline-flex min-h-11 items-center text-primary underline underline-offset-2"
                    params={{ logId: log.id }}
                    to="/travel-logs/$logId"
                  >
                    {log.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {own && (
          <Link
            className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
            to="/me/experience"
          >
            {t("edit")}
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
