import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/common/page-header";
import { AboutPageSEO } from "@/components/seo/seo-wrapper";
import { CONTACT_CONFIG } from "@/settings/contact-config";

const AboutPage: React.FC = () => {
  const { t } = useTranslation();
  return (
    <AboutPageSEO>
      <PageHeader title={t("footer.about.aboutUs")} />
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-4 text-foreground">
          <p>{t("about.hero.description")}</p>
          <p>{t("about.features.safety.sourcesDescription")}</p>
          <p>
            {t("homepage.how.who", {
              name: CONTACT_CONFIG.company.legalName,
              id: CONTACT_CONFIG.company.registrationNumber,
            })}
          </p>
        </div>
      </div>
    </AboutPageSEO>
  );
};

export default AboutPage;
