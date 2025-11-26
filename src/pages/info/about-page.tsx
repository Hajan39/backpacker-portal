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
import { StatsSection } from "@/components/common/stats-section";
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
      description: t("about.features.vehicles.description"),
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: t("about.features.community.title"),
      description: t("about.features.community.description"),
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: t("about.features.safety.title"),
      description: t("about.features.safety.description"),
    },
  ];

  const stats = [
    {
      icon: <Globe className="h-6 w-6" />,
      value: "50+",
      label: t("about.stats.countries"),
    },
    {
      icon: <Users className="h-6 w-6" />,
      value: "10,000+",
      label: t("about.stats.users"),
    },
    {
      icon: <Briefcase className="h-6 w-6" />,
      value: "5,000+",
      label: t("about.stats.jobs"),
    },
    {
      icon: <Car className="h-6 w-6" />,
      value: "2,000+",
      label: t("about.stats.vehicles"),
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
      description: t("about.values.quality.description"),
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
      <div className="min-h-screen bg-linear-to-b from-slate-50 to-white">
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

        {/* Stats Section */}
        <StatsSection
          backgroundColor="bg-white"
          stats={stats}
          title={t("about.stats.title")}
        />

        {/* Values Section */}
        <FeatureGrid
          columns={4}
          features={values}
          title={t("about.values.title")}
        />

        {/* Story Section */}
        <section className="bg-white py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-4xl rounded-lg border border-slate-200 bg-linear-to-br from-amber-50 to-amber-100/50 p-8 shadow-sm">
              <div className="text-center">
                <h3 className="mb-6 font-bold text-3xl text-slate-800">
                  {t("about.story.title")}
                </h3>
                <p className="mb-6 text-lg text-slate-700 leading-relaxed">
                  {t("about.story.description")}
                </p>
                <p className="font-medium text-lg text-slate-700">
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
