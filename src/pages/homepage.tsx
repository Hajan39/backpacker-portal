import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ui/card";
import {
  ArrowRight,
  Briefcase,
  Car,
  Globe,
  Map,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  Star,
  UserPlus,
  Users,
} from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { SEOWrapper } from "../components/seo/seo-wrapper";

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const handleExploreListings = useCallback(() => {
    navigate({ to: "/marketplace/jobs" });
  }, [navigate]);

  const handleRegister = useCallback(() => {
    navigate({ to: "/auth/register" });
  }, [navigate]);

  // "Jak to funguje" kroky
  const howItWorks = [
    {
      icon: <Search className="h-8 w-8" />,
      title: t("homepage.howItWorks.step1.title"),
      description: t("homepage.howItWorks.step1.description"),
    },
    {
      icon: <UserPlus className="h-8 w-8" />,
      title: t("homepage.howItWorks.step2.title"),
      description: t("homepage.howItWorks.step2.description"),
    },
    {
      icon: <MessageCircle className="h-8 w-8" />,
      title: t("homepage.howItWorks.step3.title"),
      description: t("homepage.howItWorks.step3.description"),
    },
    {
      icon: <Package className="h-8 w-8" />,
      title: t("homepage.howItWorks.step4.title"),
      description: t("homepage.howItWorks.step4.description"),
    },
  ];

  // "Co získáš" funkce
  const benefits = [
    {
      icon: <Globe className="h-6 w-6" />,
      title: t("homepage.benefits.jobs.title"),
      description: t("homepage.benefits.jobs.description"),
    },
    {
      icon: <Car className="h-6 w-6" />,
      title: t("homepage.benefits.marketplace.title"),
      description: t("homepage.benefits.marketplace.description"),
    },
    {
      icon: <Package className="h-6 w-6" />,
      title: t("homepage.benefits.inventory.title"),
      description: t("homepage.benefits.inventory.description"),
    },
    {
      icon: <MessageCircle className="h-6 w-6" />,
      title: t("homepage.benefits.messages.title"),
      description: t("homepage.benefits.messages.description"),
    },
    {
      icon: <Star className="h-6 w-6" />,
      title: t("homepage.benefits.reputation.title"),
      description: t("homepage.benefits.reputation.description"),
    },
  ];

  return (
    <SEOWrapper
      description={t("homepage.seo.description")}
      keywords={[
        "backpacker portal",
        "travel jobs",
        "vehicle marketplace",
        "travel community",
        "backpacking equipment",
        "travelers marketplace",
        "work abroad",
        "camper van",
      ]}
      ogImage="/images/backpacker.webp"
      ogType="website"
      title={t("homepage.seo.title")}
    >
      <div className="min-h-screen">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900">
          {/* Background image with overlay */}
          <div className="absolute inset-0">
            <img
              alt="Backpacker"
              className="h-full w-full object-cover opacity-10"
              src="/images/backpacker.webp"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-slate-800/95 via-slate-700/95 to-slate-900/95" />
          </div>

          {/* Animated background elements */}
          <div className="absolute inset-0 z-10 opacity-10">
            <div className="absolute top-10 left-10 animate-float">
              <Map className="h-16 w-16 text-white" />
            </div>
            <div className="absolute top-20 right-20 animate-float-delayed">
              <Globe className="h-20 w-20 text-white" />
            </div>
            <div className="absolute bottom-20 left-1/4 animate-float">
              <ShoppingBag className="h-14 w-14 text-white" />
            </div>
            <div className="absolute right-1/4 bottom-10 animate-float-delayed">
              <Users className="h-18 w-18 text-white" />
            </div>
          </div>

          {/* Hero content */}
          <div className="relative z-20 mx-auto max-w-6xl px-4 py-24 text-center lg:py-32">
            {/* Main heading */}
            <h1
              className="mb-6 font-bold text-5xl text-white drop-shadow-lg lg:text-6xl"
              style={{ fontFamily: "'Dancing Script', cursive" }}
            >
              {t("homepage.hero.title")}
            </h1>

            {/* Subtitle */}
            <p
              className="mx-auto mb-4 max-w-3xl text-slate-100 text-xl leading-relaxed drop-shadow-md"
              style={{ fontFamily: "'Dancing Script', cursive" }}
            >
              {t("homepage.hero.subtitle")}
            </p>

            <p
              className="mx-auto mb-10 max-w-2xl text-lg text-slate-200 drop-shadow-md"
              style={{ fontFamily: "'Dancing Script', cursive" }}
            >
              {t("homepage.hero.note")}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
              <Button
                className="bg-amber-600 text-white shadow-xl transition-all hover:scale-105 hover:bg-amber-700 hover:shadow-2xl"
                onClick={handleExploreListings}
                size="lg"
                style={{
                  fontFamily: "'Dancing Script', cursive",
                  fontSize: "1.25rem",
                }}
              >
                <Search className="mr-2 h-5 w-5" />
                {t("homepage.hero.exploreButton")}
              </Button>
              {!currentUser && (
                <Button
                  className="border-slate-300 bg-slate-800/30 text-white shadow-xl backdrop-blur-sm transition-all hover:scale-105 hover:bg-slate-800/50 hover:shadow-2xl"
                  onClick={handleRegister}
                  size="lg"
                  style={{
                    fontFamily: "'Dancing Script', cursive",
                    fontSize: "1.25rem",
                  }}
                  variant="outline"
                >
                  <UserPlus className="mr-2 h-5 w-5" />
                  {t("homepage.hero.joinButton")}
                </Button>
              )}
            </div>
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

        {/* Jak to funguje Section */}
        <section className="bg-gradient-to-b from-slate-50 to-slate-100 py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2
                className="mb-4 font-bold text-3xl text-slate-800"
                style={{ fontFamily: "'Dancing Script', cursive" }}
              >
                {t("homepage.howItWorks.title")}
              </h2>
            </div>

            {/* Steps */}
            <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2 lg:grid-cols-4">
              {howItWorks.map((step, index) => (
                <div
                  className="group relative text-center"
                  key={`how-it-works-${index}`}
                >
                  {/* Step number */}
                  <div className="-top-4 -left-4 absolute z-10 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-slate-700 to-slate-900 font-bold text-white text-xl shadow-lg">
                    {index + 1}
                  </div>

                  {/* Icon */}
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-lg transition-all group-hover:scale-110 group-hover:shadow-xl">
                    {step.icon}
                  </div>

                  {/* Content */}
                  <h3
                    className="mb-3 font-bold text-lg text-slate-800"
                    style={{ fontFamily: "'Dancing Script', cursive" }}
                  >
                    {step.title}
                  </h3>
                  <p className="text-slate-600 text-sm">{step.description}</p>
                </div>
              ))}
            </div>

            {/* Example section with images */}
            <div className="mx-auto mt-16 max-w-6xl">
              <div className="grid items-center gap-8 md:grid-cols-2">
                {/* Left side - Images */}
                <div className="grid gap-4">
                  <div className="relative overflow-hidden rounded-2xl border-2 border-slate-300 shadow-xl">
                    <img
                      alt="Travel Jobs"
                      className="h-48 w-full object-cover"
                      src="/images/jobs.webp"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                    <div className="absolute right-4 bottom-4 left-4">
                      <p
                        className="font-bold text-lg text-white drop-shadow-lg"
                        style={{ fontFamily: "'Dancing Script', cursive" }}
                      >
                        {t("homepage.howItWorks.example.step1")}
                      </p>
                    </div>
                  </div>
                  <div className="relative overflow-hidden rounded-2xl border-2 border-slate-300 shadow-xl">
                    <img
                      alt="Camper Van"
                      className="h-48 w-full object-cover"
                      src="/images/camper.webp"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                    <div className="absolute right-4 bottom-4 left-4">
                      <p
                        className="font-bold text-lg text-white drop-shadow-lg"
                        style={{ fontFamily: "'Dancing Script', cursive" }}
                      >
                        {t("homepage.howItWorks.example.step3")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right side - Text content */}
                <div className="rounded-2xl border-2 border-slate-200 bg-white p-8 shadow-lg">
                  <p
                    className="mb-6 text-center text-lg text-slate-800 leading-relaxed"
                    style={{ fontFamily: "'Dancing Script', cursive" }}
                  >
                    {t("homepage.howItWorks.example.intro")}
                  </p>
                  <div className="grid gap-4">
                    <div className="flex items-start gap-3">
                      <Briefcase className="mt-1 h-6 w-6 flex-shrink-0 text-slate-700" />
                      <div>
                        <p
                          className="font-semibold text-slate-800"
                          style={{ fontFamily: "'Dancing Script', cursive" }}
                        >
                          {t("homepage.howItWorks.example.step1")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <ShoppingBag className="mt-1 h-6 w-6 flex-shrink-0 text-slate-700" />
                      <div>
                        <p
                          className="font-semibold text-slate-800"
                          style={{ fontFamily: "'Dancing Script', cursive" }}
                        >
                          {t("homepage.howItWorks.example.step2")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Car className="mt-1 h-6 w-6 flex-shrink-0 text-slate-700" />
                      <div>
                        <p
                          className="font-semibold text-slate-800"
                          style={{ fontFamily: "'Dancing Script', cursive" }}
                        >
                          {t("homepage.howItWorks.example.step3")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MessageCircle className="mt-1 h-6 w-6 flex-shrink-0 text-slate-700" />
                      <div>
                        <p
                          className="font-semibold text-slate-800"
                          style={{ fontFamily: "'Dancing Script', cursive" }}
                        >
                          {t("homepage.howItWorks.example.step4")}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p
                    className="mt-6 text-center font-medium text-slate-800"
                    style={{ fontFamily: "'Dancing Script', cursive" }}
                  >
                    {t("homepage.howItWorks.example.outro")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Co získáš Section */}
        <section className="bg-white py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2
                className="mb-4 font-bold text-3xl text-slate-800"
                style={{ fontFamily: "'Dancing Script', cursive" }}
              >
                {t("homepage.benefits.title")}
              </h2>
            </div>

            {/* Benefits Grid */}
            <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-3">
              {benefits.map((benefit, index) => {
                // Add images to specific benefits
                const benefitImages = [
                  "/images/jobs.webp", // Jobs
                  "/images/camper.webp", // Marketplace
                  null, // Inventory
                  null, // Messages
                  null, // Reputation
                ];

                return (
                  <Card
                    className="group overflow-hidden border-2 border-slate-200 bg-white transition-all hover:scale-105 hover:border-slate-400 hover:shadow-xl"
                    key={`benefit-${index}`}
                  >
                    {benefitImages[index] && (
                      <div className="relative h-32 overflow-hidden">
                        <img
                          alt={benefit.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                          src={benefitImages[index]}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent" />
                      </div>
                    )}
                    <CardHeader>
                      <CardTitle className="flex items-center gap-3">
                        <div className="rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 p-3 text-white shadow-md">
                          {benefit.icon}
                        </div>
                        <span
                          className="text-lg text-slate-800"
                          style={{ fontFamily: "'Dancing Script', cursive" }}
                        >
                          {benefit.title}
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-600">{benefit.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="relative overflow-hidden bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 py-24">
          {/* Background image with overlay */}
          <div className="absolute inset-0">
            <img
              alt="Backpacker Community"
              className="h-full w-full object-cover opacity-10"
              src="/images/backpacker.webp"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-800/95 via-slate-700/95 to-slate-900/95" />
          </div>

          {/* Background decoration */}
          <div className="absolute inset-0 z-10 opacity-10">
            <div className="absolute top-10 right-10 animate-float">
              <Globe className="h-24 w-24 text-white" />
            </div>
            <div className="absolute bottom-10 left-20 animate-float-delayed">
              <Map className="h-20 w-20 text-white" />
            </div>
          </div>

          <div className="relative z-20 mx-auto max-w-4xl px-4 text-center">
            <h2
              className="mb-6 font-bold text-4xl text-white drop-shadow-lg lg:text-5xl"
              style={{ fontFamily: "'Dancing Script', cursive" }}
            >
              {t("homepage.finalCta.title")}
            </h2>
            <p
              className="mb-10 text-slate-100 text-xl drop-shadow-md"
              style={{ fontFamily: "'Dancing Script', cursive" }}
            >
              {t("homepage.finalCta.subtitle")}
            </p>
            {!currentUser && (
              <Button
                className="bg-amber-600 px-8 py-6 text-lg text-white shadow-2xl transition-all hover:scale-110 hover:bg-amber-700 hover:shadow-2xl"
                onClick={handleRegister}
                size="lg"
                style={{ fontFamily: "'Dancing Script', cursive" }}
              >
                <UserPlus className="mr-2 h-6 w-6" />
                {t("homepage.finalCta.button")}
                <ArrowRight className="ml-2 h-6 w-6" />
              </Button>
            )}
            {currentUser && (
              <Button
                className="bg-amber-600 px-8 py-6 text-lg text-white shadow-2xl transition-all hover:scale-110 hover:bg-amber-700 hover:shadow-2xl"
                onClick={handleExploreListings}
                size="lg"
                style={{ fontFamily: "'Dancing Script', cursive" }}
              >
                <Search className="mr-2 h-6 w-6" />
                {t("homepage.hero.exploreButton")}
                <ArrowRight className="ml-2 h-6 w-6" />
              </Button>
            )}
          </div>
        </section>
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
