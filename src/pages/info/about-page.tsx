import {
  Briefcase,
  Car,
  Eye,
  Globe,
  Heart,
  Shield,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import { FeatureGrid } from "@/components/common/feature-card";
import { AboutPageSEO } from "../../components/seo/seo-wrapper";

const AboutPage: React.FC = () => {
  const { t } = useTranslation();

  const features = [
    {
      icon: <Briefcase className="h-8 w-8" />,
      title: t("about.features.jobs.title"),
      description: t("about.features.jobs.description"),
    },
    {
      icon: <Car className="h-8 w-8" />,
      title: t("about.features.vehicles.title"),
      description: t(
        "about.features.vehicles.buySellDescription",
        "Buy or sell a vehicle for your adventure."
      ),
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: t("about.features.community.title"),
      description: t("about.features.community.description"),
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: t("about.features.safety.title"),
      description: t(
        "about.features.safety.sourcesDescription",
        "Jobs are aggregated from public job feeds and members' postings and are not individually verified."
      ),
    },
  ];

  const values = [
    {
      icon: <Heart className="h-6 w-6" />,
      title: t("about.values.passion.title"),
      description: t("about.values.passion.description"),
    },
    {
      icon: <Target className="h-6 w-6" />,
      title: t("about.values.quality.title"),
      description: t(
        "about.values.quality.sourcesDescription",
        "Listings come from public job feeds and our members. We do not verify each one, so check the details before you commit."
      ),
    },
    {
      icon: <Eye className="h-6 w-6" />,
      title: t("about.values.transparency.title"),
      description: t("about.values.transparency.description"),
    },
    {
      icon: <Zap className="h-6 w-6" />,
      title: t("about.values.innovation.title"),
      description: t("about.values.innovation.description"),
    },
  ];

  return (
    <AboutPageSEO>
      <div className="min-h-screen bg-linear-to-b from-background to-card">
        {/* Hero Section */}
        <DarkHeroSection
          animatedIcons={[
            { Icon: Globe, position: "top-10 left-10" },
            {
              Icon: Users,
              position: "top-20 right-20",
              animationClass: "animate-float-delayed",
            },
            { Icon: Briefcase, position: "bottom-20 left-1/4" },
            {
              Icon: Car,
              position: "bottom-10 right-1/4",
              animationClass: "animate-float-delayed",
            },
          ]}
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
        />

        {/* Values Section */}
        <FeatureGrid
          columns={4}
          features={values}
          title={t("about.values.title")}
        />

        {/* Story Section */}
        <section className="bg-card py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-4xl rounded-lg border border-border bg-linear-to-br from-warning-soft to-warning-soft/50 p-8 shadow-sm">
              <div className="text-center">
                <h3 className="mb-6 font-bold text-3xl text-foreground">
                  {t("about.story.title")}
                </h3>
                <p className="mb-6 text-foreground text-lg leading-relaxed">
                  {t("about.story.description")}
                </p>
                <p className="font-medium text-foreground text-lg">
                  {t("about.story.vision")}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AboutPageSEO>
  );
};

export default AboutPage;
