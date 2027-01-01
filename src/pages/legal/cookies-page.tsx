import { useNavigate } from "@tanstack/react-router";
import { Badge } from "@ui/badge";
import { Button } from "@ui/button";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/common/page-header";
import { LegalParts } from "@/components/legal/legal-parts";
import { CookiesPageSEO } from "@/components/seo/seo-wrapper";
import { OPEN_COOKIE_SETTINGS } from "@/services/gdpr/gdpr-service";
import { APP_STORAGE, BROWSER_STORAGE } from "@/settings/browser-storage";
import { cookiesParts, LEGAL_UPDATED } from "@/settings/legal-texts";
import { hasAnalytics, isApp } from "@/settings/platform";

/** The apps have no statistics, so nothing of Google is stored there. */
const STORED = isApp
  ? [
      ...BROWSER_STORAGE.filter((i) => i.purpose !== "analytics"),
      ...APP_STORAGE,
    ]
  : BROWSER_STORAGE;

const CookiesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // The last one, what the browser stores, is a table here.
  const parts = cookiesParts((key, values) => t(key, values ?? {}));

  const manageCookies = () => {
    window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));
  };

  const handleContactSupport = () => {
    navigate({ to: "/info/contact" });
  };

  return (
    <CookiesPageSEO>
      <div className="bg-background">
        <PageHeader
          badge={t("cookies.hero.badge")}
          description={t("cookies.hero.subtitle")}
          title={t("cookies.hero.title")}
        >
          <p className="mt-2 text-muted-foreground text-sm">
            {t("cookies.hero.lastUpdated")}: {LEGAL_UPDATED.cookies}
          </p>
        </PageHeader>

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <LegalParts parts={parts.slice(0, -1)} />
          {hasAnalytics && (
            <Button className="mt-4 mb-10" onClick={manageCookies}>
              {t("cookies.management.button")}
            </Button>
          )}

          {/* Detailed Cookie List */}
          <div className="mb-10">
            <h2 className="mb-4 font-semibold text-2xl text-foreground">
              {t("cookies.details.title")}
            </h2>
            <p className="mb-6 max-w-3xl text-foreground">
              {t("cookies.details.note")}
            </p>
            <div className="rounded-xl border border-border bg-card shadow-xs">
              <div className="p-6">
                <section
                  aria-label={t("cookies.details.title")}
                  className="overflow-x-auto"
                  // Wider than a phone: the keyboard must be able to scroll it.
                  // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable
                  tabIndex={0}
                >
                  <table className="w-full">
                    <thead>
                      <tr className="border-border border-b">
                        <th className="px-4 py-3 text-left font-semibold text-foreground">
                          {t("cookies.details.table.name")}
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-foreground">
                          {t("cookies.details.table.purpose")}
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-foreground">
                          {t("cookies.details.table.provider")}
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-foreground">
                          {t("cookies.details.table.duration")}
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-foreground">
                          {t("cookies.details.table.type")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {STORED.map((item) => (
                        <tr
                          className="border-border border-b"
                          key={item.purpose}
                        >
                          <td className="px-4 py-3 font-mono text-foreground text-sm">
                            {item.names.join(", ")}
                          </td>
                          <td className="px-4 py-3 text-foreground text-sm">
                            {t(`cookies.details.purpose.${item.purpose}`)}
                          </td>
                          <td className="px-4 py-3 text-foreground text-sm">
                            {item.provider}
                          </td>
                          <td className="px-4 py-3 text-foreground text-sm">
                            {t(`cookies.details.duration.${item.duration}`)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge className="text-xs" variant="secondary">
                              {item.where}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            </div>
          </div>

          <h2 className="font-semibold text-foreground text-xl">
            {t("cookies.contact.title")}
          </h2>
          <p className="mt-2 mb-4 text-muted-foreground">
            {t("cookies.contact.description")}
          </p>
          <Button onClick={handleContactSupport} variant="outline">
            {t("cookies.contact.button")}
          </Button>
        </div>
      </div>
    </CookiesPageSEO>
  );
};

export default CookiesPage;
