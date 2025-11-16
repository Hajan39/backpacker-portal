import { Card, CardContent, CardHeader, CardTitle } from "@ui/card";
import {
  Briefcase,
  Car,
  Eye,
  Globe,
  Heart,
  Map,
  Shield,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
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
      <div className="min-h-screen">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-teal-500 to-green-500">
          {/* Animated background elements */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 left-10 animate-float">
              <Map className="h-16 w-16 text-white" />
            </div>
            <div className="absolute top-20 right-20 animate-float-delayed">
              <Globe className="h-20 w-20 text-white" />
            </div>
            <div className="absolute bottom-20 left-1/4 animate-float">
              <Users className="h-14 w-14 text-white" />
            </div>
            <div className="absolute right-1/4 bottom-10 animate-float-delayed">
              <Briefcase className="h-18 w-18 text-white" />
            </div>
          </div>

          <div className="relative mx-auto max-w-6xl px-4 py-24 text-center lg:py-32">
            <h1 className="mb-6 font-bold text-5xl text-white drop-shadow-lg lg:text-6xl">
              {t("about.hero.title")}
            </h1>
            <p className="mx-auto mb-4 max-w-3xl text-white/90 text-xl leading-relaxed drop-shadow-md md:text-2xl">
              {t("about.hero.subtitle")}
            </p>
            <p className="mx-auto max-w-2xl text-lg text-white/80 drop-shadow-md">
              {t("about.hero.description")}
            </p>
          </div>

          {/* Wave divider */}
          <div className="absolute right-0 bottom-0 left-0">
            <svg
              className="h-16 w-full text-white"
              fill="none"
              preserveAspectRatio="none"
              viewBox="0 0 1440 74"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M0 74V0C240 49.3333 480 74 720 74C960 74 1200 49.3333 1440 0V74H0Z"
                fill="currentColor"
              />
            </svg>
          </div>
        </section>

        {/* Mission Section */}
        <section className="bg-white py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <h2 className="mb-6 font-bold text-3xl text-gray-900 md:text-4xl">
                {t("about.mission.title")}
              </h2>
              <p className="text-gray-600 text-lg">
                {t("about.mission.description")}
              </p>
            </div>

            {/* Features Grid */}
            <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-4">
              {features.map((feature, index) => (
                <Card
                  className="group border-2 text-center transition-all hover:scale-105 hover:border-blue-300 hover:shadow-xl"
                  key={`feature-${index}-${feature.title}`}
                >
                  <CardHeader>
                    <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-teal-500 text-white shadow-lg transition-all group-hover:scale-110 group-hover:shadow-xl">
                      {feature.icon}
                    </div>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="relative overflow-hidden bg-gradient-to-r from-teal-500 via-blue-500 to-purple-600 py-20">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-5 left-10">
              <Globe className="h-32 w-32 text-white" />
            </div>
            <div className="absolute right-20 bottom-10">
              <Map className="h-28 w-28 text-white" />
            </div>
          </div>

          <div className="container relative mx-auto px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="mb-4 font-bold text-3xl text-white">
                {t("about.stats.title")}
              </h2>
            </div>
            <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-4">
              {stats.map((stat, index) => (
                <div
                  className="rounded-2xl border-2 border-white/20 bg-white/10 p-8 text-center shadow-xl backdrop-blur-sm"
                  key={`stat-${index}-${stat.label}`}
                >
                  <div className="mb-3 flex justify-center text-white">
                    <div className="rounded-lg bg-white/20 p-2">
                      {stat.icon}
                    </div>
                  </div>
                  <div className="mb-2 font-bold text-5xl text-white drop-shadow-lg">
                    {stat.value}
                  </div>
                  <div className="font-medium text-lg text-white/90">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="bg-gradient-to-b from-gray-50 to-white py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="mb-4 font-bold text-3xl text-gray-900">
                {t("about.values.title")}
              </h2>
            </div>
            <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-4">
              {values.map((value, index) => (
                <Card
                  className="group border-2 text-center transition-all hover:scale-105 hover:border-blue-300 hover:shadow-xl"
                  key={`value-${index}-${value.title}`}
                >
                  <CardHeader>
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-teal-500 text-white shadow-lg transition-all group-hover:shadow-xl">
                      {value.icon}
                    </div>
                    <CardTitle className="text-lg">{value.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="bg-white py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-4xl rounded-2xl border-2 border-blue-100 bg-gradient-to-br from-blue-50 to-teal-50 p-8 shadow-lg">
              <div className="text-center">
                <h3 className="mb-6 font-bold text-3xl text-gray-900">
                  {t("about.story.title")}
                </h3>
                <p className="mb-6 text-gray-700 text-lg leading-relaxed">
                  {t("about.story.description")}
                </p>
                <p className="font-medium text-gray-700 text-lg">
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
