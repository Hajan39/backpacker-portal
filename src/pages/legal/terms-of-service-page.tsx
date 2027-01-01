import { useTranslation } from "react-i18next";
import { useLegalLanguage } from "@/components/common/legal-language-note";
import { PageHeader } from "@/components/common/page-header";
import { LegalParts } from "@/components/legal/legal-parts";
import { TermsOfServicePageSEO } from "@/components/seo/seo-wrapper";
import { LEGAL_UPDATED, termsParts } from "@/settings/legal-texts";

const TermsOfServicePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const legal = useLegalLanguage("terms");
  return (
    <TermsOfServicePageSEO>
      <div className="bg-background" lang={legal.lang}>
        <PageHeader
          badge={t("terms.hero.badge")}
          description={t("terms.hero.subtitle")}
          title={t("terms.hero.title")}
        >
          <p className="mt-2 text-muted-foreground text-sm">
            {t("terms.hero.lastUpdated")}: {LEGAL_UPDATED.terms}
          </p>
        </PageHeader>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {legal.note}
          <LegalParts
            parts={termsParts(
              (key, values) => t(key, values ?? {}),
              i18n.language
            )}
          />
        </div>
      </div>
    </TermsOfServicePageSEO>
  );
};

export default TermsOfServicePage;
