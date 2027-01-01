import { useTranslation } from "react-i18next";
import { useLegalLanguage } from "@/components/common/legal-language-note";
import { PageHeader } from "@/components/common/page-header";
import { LegalParts } from "@/components/legal/legal-parts";
import { PrivacyPolicyPageSEO } from "@/components/seo/seo-wrapper";
import { isCaptchaOn } from "@/services/auth/captcha";
import { LEGAL_UPDATED, privacyParts } from "@/settings/legal-texts";

const PrivacyPolicyPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const legal = useLegalLanguage("privacy");
  return (
    <PrivacyPolicyPageSEO>
      <div className="bg-background" lang={legal.lang}>
        <PageHeader
          badge={t("privacy.hero.badge")}
          description={t("privacy.hero.subtitle")}
          title={t("privacy.hero.title")}
        >
          <p className="mt-2 text-muted-foreground text-sm">
            {t("privacy.lastUpdated")}: {LEGAL_UPDATED.privacy}
          </p>
        </PageHeader>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {legal.note}
          <LegalParts
            parts={privacyParts(
              (key, values) => t(key, values ?? {}),
              i18n.language,
              isCaptchaOn
            )}
          />
        </div>
      </div>
    </PrivacyPolicyPageSEO>
  );
};

export default PrivacyPolicyPage;
