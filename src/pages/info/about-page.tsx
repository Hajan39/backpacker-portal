import { Briefcase, Car, Shield, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FeatureGrid } from "@/components/common/feature-card";
import { PageHeader } from "@/components/common/page-header";
import { CONTACT_CONFIG } from "@/settings/contact-config";
import { AboutPageSEO } from "../../components/seo/seo-wrapper";

const AboutPage: React.FC = () => {
  const { t } = useTranslation();

  const features = [
    {
      icon: <Briefcase className="size-5" />,
      title: t("about.features.jobs.title"),
      description: t("about.features.jobs.description"),
    },
    {
      icon: <Car className="size-5" />,
      title: t("about.features.vehicles.title"),
      description: t(
        "about.features.vehicles.buySellDescription",
        "Cars, vans and gear sold by members."
      ),
    },
    {
      icon: <Users className="size-5" />,
      title: t("about.features.community.title"),
      description: t("about.features.community.description"),
    },
    {
      icon: <Shield className="size-5" />,
      title: t("about.features.safety.title"),
      description: t(
        "about.features.safety.sourcesDescription",
        "Jobs are aggregated from public job feeds and members' postings and are not individually verified."
      ),
    },
  ];

  return (
    <AboutPageSEO>
      <div className="min-h-screen bg-linear-to-b from-background to-card">
        {/* Hero Section */}
        <PageHeader
          description={t("about.hero.description")}
          subtitle={t("about.hero.subtitle")}
          title={t("about.hero.title")}
        />

        {/* Mission Section with Features */}
        <FeatureGrid
          columns={4}
          features={features}
          subtitle={t("about.mission.description")}
          title={t("about.mission.title")}
          variant="compact"
        />

        {/* Story Section */}
        <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="max-w-4xl rounded-xl border border-border bg-primary-soft p-5 sm:p-6">
            <h2 className="mb-2 font-semibold text-foreground text-xl">
              {t("about.story.title")}
            </h2>
            <p className="text-base text-foreground leading-relaxed">
              {t("homepage.how.who", {
                name: CONTACT_CONFIG.company.legalName,
                id: CONTACT_CONFIG.company.registrationNumber,
              })}
            </p>
          </div>
        </section>
      </div>
    </AboutPageSEO>
  );
};

export default AboutPage;
