import { useNavigate } from "@tanstack/react-router";
import { Badge } from "@ui/badge";
import { Button } from "@ui/button";
import {
  BarChart3,
  CheckCircle,
  Clock,
  Cookie,
  Globe,
  Info,
  Settings,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { ContentCard } from "@/components/common/content-card";
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import { TwoColumnInfoGrid } from "@/components/common/two-column-info-grid";
import { BROWSER_STORAGE } from "@/settings/browser-storage";
import { generateId } from "@/utils/utils";
import { CookiesPageSEO } from "../../components/seo/seo-wrapper";

const CookiesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const lastUpdated = "2026-12-25";

  const cookieTypes = [
    {
      icon: <CheckCircle className="h-6 w-6 text-accent" />,
      title: t("cookies.types.essential.title"),
      description: t("cookies.types.essential.description"),
      examples: [
        t("cookies.types.essential.examples.session"),
        t("cookies.types.essential.examples.security"),
        t("cookies.types.essential.examples.preferences"),
      ],
      duration: t("cookies.details.duration.untilCleared"),
      color: "bg-accent-soft border-accent-line",
      required: true,
    },
    {
      icon: <BarChart3 className="h-6 w-6 text-muted-foreground" />,
      title: t("cookies.types.analytics.title"),
      description: t("cookies.types.analytics.description"),
      examples: [
        t("cookies.types.analytics.examples.visits"),
        t("cookies.types.analytics.examples.pages"),
        t("cookies.types.analytics.examples.behavior"),
      ],
      duration: t("cookies.types.analytics.duration"),
      color: "bg-muted border-border",
      required: false,
    },
  ];

  const manageCookies = () => {
    // Otevřeme cookie banner pro správu cookies
    const cookieBanner = document.querySelector("[data-cookie-banner]");
    if (cookieBanner) {
      // Scroll na cookie banner
      cookieBanner.scrollIntoView({ behavior: "smooth" });
    } else {
      // Fallback: zobrazíme toast nebo navigujeme na settings
      // Můžeme také otevřít modal nebo navigovat na settings
      navigate({ to: "/me/settings" });
    }
  };

  const handleContactSupport = () => {
    navigate({ to: "/info/contact" });
  };

  return (
    <CookiesPageSEO>
      <div className="min-h-screen bg-muted">
        <DarkHeroSection
          animatedIcons={[
            {
              Icon: Cookie,
              position: "top-20 left-10",
              animationClass: "animate-bounce",
            },
            {
              Icon: Globe,
              position: "top-32 right-20",
              animationClass: "animate-pulse delay-300",
            },
          ]}
          badge={t("cookies.hero.badge")}
          description={
            <>
              <p className="text-night-muted text-xl md:text-2xl">
                {t("cookies.hero.subtitle")}
              </p>
              <div className="mt-6 text-night-muted">
                {t("cookies.hero.lastUpdated")}: {lastUpdated}
              </div>
            </>
          }
          title={t("cookies.hero.title")}
        />

        <div className="container mx-auto px-4 py-16">
          {/* Introduction */}
          <ContentCard
            className="mb-16"
            icon={Cookie}
            maxWidth="4xl"
            title={t("cookies.introduction.title")}
          >
            <p className="mb-4 text-muted-foreground">
              {t("cookies.introduction.description")}
            </p>
            <p className="text-muted-foreground">
              {t("cookies.introduction.importance")}
            </p>
          </ContentCard>

          {/* Cookie Types */}
          <div className="mx-auto mb-16 max-w-6xl">
            <h2 className="mb-8 text-center font-semibold text-3xl text-foreground">
              {t("cookies.types.title")}
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {cookieTypes.map((type) => (
                <div
                  className={`border-2 ${type.color}`}
                  key={`cookie-type-${generateId()}`}
                >
                  <div className="border-border border-b p-6">
                    <div className="mb-4 flex items-center justify-between">
                      {type.icon}
                      {type.required && (
                        <Badge className="text-xs" variant="secondary">
                          {t("cookies.types.required")}
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-foreground text-xl">
                      {type.title}
                    </h3>
                  </div>
                  <div className="p-6">
                    <p className="mb-4 text-muted-foreground text-sm">
                      {type.description}
                    </p>
                    <div className="mb-4">
                      <h4 className="mb-2 font-semibold text-foreground text-sm">
                        {t("cookies.types.examples")}
                      </h4>
                      <ul className="space-y-1 text-muted-foreground text-sm">
                        {type.examples.map((example) => (
                          <li
                            className="flex items-start gap-2"
                            key={`example-${generateId()}`}
                          >
                            <div className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-input" />
                            {example}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Clock className="h-4 w-4" />
                      {t("cookies.types.duration")}: {type.duration}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cookie Management */}
          <ContentCard
            className="mb-16"
            icon={Settings}
            maxWidth="4xl"
            separateHeader
            title={t("cookies.management.title")}
          >
            <div className="space-y-4">
              <p className="text-foreground">
                {t("cookies.management.description")}
              </p>
              <TwoColumnInfoGrid
                boxes={[
                  {
                    title: t("cookies.management.browser.title"),
                    content: t("cookies.management.browser.description"),
                    variant: "amber",
                  },
                  {
                    title: t("cookies.management.platform.title"),
                    content: t("cookies.management.platform.description"),
                    variant: "slate",
                  },
                ]}
              />
              <div className="pt-4 text-center">
                <Button onClick={manageCookies} size="lg">
                  {t("cookies.management.button")}
                </Button>
              </div>
            </div>
          </ContentCard>

          {/* Detailed Cookie List */}
          <div className="mx-auto mb-16 max-w-6xl">
            <h2 className="mb-8 text-center font-semibold text-3xl text-foreground">
              {t("cookies.details.title")}
            </h2>
            <p className="mx-auto mb-8 max-w-3xl text-center text-foreground">
              {t("cookies.details.note")}
            </p>
            <div className="rounded-lg border border-border bg-card shadow-sm">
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
                      {BROWSER_STORAGE.map((item) => (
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

          {/* Third-Party Cookies */}
          <ContentCard
            className="mb-16"
            icon={Globe}
            maxWidth="4xl"
            separateHeader
            title={t("cookies.thirdParty.title")}
          >
            <div className="space-y-4">
              <p className="text-foreground">
                {t("cookies.thirdParty.description")}
              </p>
              <div className="rounded-lg border border-accent-line bg-accent-soft p-4">
                <div className="flex items-start gap-3">
                  <Info className="mt-0.5 h-5 w-5 text-accent" />
                  <div>
                    <h4 className="mb-1 font-semibold text-accent">
                      {t("cookies.thirdParty.important")}
                    </h4>
                    <p className="text-accent text-sm">
                      {t("cookies.thirdParty.warning")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </ContentCard>

          {/* Contact Information */}
          <ContentCard
            maxWidth="4xl"
            separateHeader
            title={t("cookies.contact.title")}
          >
            <p className="mb-6 text-foreground">
              {t("cookies.contact.description")}
            </p>
            <div className="text-center">
              <Button
                onClick={handleContactSupport}
                size="lg"
                variant="outline"
              >
                {t("cookies.contact.button")}
              </Button>
            </div>
          </ContentCard>
        </div>
      </div>
    </CookiesPageSEO>
  );
};

export default CookiesPage;
