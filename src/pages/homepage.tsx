import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import {
  ArrowRight,
  Car,
  Globe,
  Map,
  MapPin,
  MessageCircle,
  Package,
  Search,
  Star,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { useCallback, useMemo } from "react";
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

  const handleExploreTravel = useCallback(() => {
    navigate({ to: "/travel" });
  }, [navigate]);

  const handleNavigate = useCallback(
    (path: string) => {
      navigate({ to: path });
    },
    [navigate]
  );

  // Navigační položky pro Explore sekci
  const navigationItems = useMemo(
    () =>
      [
        {
          icon: Search,
          title: t("navigation.jobs", "Job Offers"),
          description: t(
            "homepage.quickNav.jobs.description",
            "Find travel jobs worldwide"
          ),
          path: "/marketplace/jobs",
          visible: true,
        },
        {
          icon: Package,
          title: t("navigation.listings", "Marketplace"),
          description: t(
            "homepage.quickNav.listings.description",
            "Buy and sell travel equipment"
          ),
          path: "/marketplace/listings",
          visible: true,
        },
        {
          icon: MapPin,
          title: t("navigation.travel", "Travel"),
          description: t(
            "homepage.quickNav.travel.description",
            "Plan and share your journeys"
          ),
          path: "/travel",
          visible: true,
        },
        {
          icon: Users,
          title: t("navigation.community", "Community"),
          description: t(
            "homepage.quickNav.community.description",
            "Connect with other travelers"
          ),
          path: "/community",
          visible: !!currentUser,
        },
        {
          icon: MessageCircle,
          title: t("navigation.messages", "Messages"),
          description: t(
            "homepage.quickNav.messages.description",
            "Your conversations"
          ),
          path: "/me/messages",
          visible: !!currentUser,
        },
        {
          icon: User,
          title: t("navigation.myProfile", "My Profile"),
          description: t(
            "homepage.quickNav.profile.description",
            "Manage your profile"
          ),
          path: "/me/profile",
          visible: !!currentUser,
        },
        {
          icon: UserPlus,
          title: t("homepage.hero.joinButton", "Join the Community"),
          description: t(
            "homepage.quickNav.register.description",
            "Sign up for free to access all features"
          ),
          path: "/auth/register",
          visible: !currentUser,
          isHighlighted: true,
          onClick: handleRegister,
        },
      ].filter((item) => item.visible),
    [t, currentUser, handleRegister]
  );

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
              <Package className="h-14 w-14 text-white" />
            </div>
            <div className="absolute right-1/4 bottom-10 animate-float-delayed">
              <Users className="h-18 w-18 text-white" />
            </div>
          </div>

          {/* Hero content */}
          <div className="relative z-20 mx-auto max-w-6xl px-4 py-16 text-center lg:py-24">
            {/* Main heading */}
            <h1 className="mb-4 font-bold font-heading text-4xl text-white drop-shadow-lg lg:text-5xl">
              {t("homepage.hero.title")}
            </h1>

            {/* Subtitle */}
            <p className="mx-auto mb-3 max-w-3xl text-lg text-slate-100 leading-relaxed drop-shadow-md lg:text-xl">
              {t("homepage.hero.subtitle")}
            </p>

            <p className="mx-auto mb-8 flex max-w-2xl items-center justify-center gap-2 text-base text-slate-200 drop-shadow-md lg:text-lg">
              <Globe className="h-4 w-4 shrink-0 lg:h-5 lg:w-5" />
              {t("homepage.hero.note")}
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
              <title>Wave divider</title>
              <path
                d="M0 74V0C240 49.3333 480 74 720 74C960 74 1200 49.3333 1440 0V74H0Z"
                fill="currentColor"
              />
            </svg>
          </div>
        </section>

        {/* Quick Navigation Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-slate-50 py-8">
          {/* Decorative background elements */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-0 left-0 h-48 w-48 rounded-full bg-amber-400 blur-3xl" />
            <div className="absolute right-0 bottom-0 h-48 w-48 rounded-full bg-amber-300 blur-3xl" />
          </div>

          <div className="container relative mx-auto px-4">
            <div className="mx-auto mb-6 max-w-2xl text-center">
              <h2 className="mb-1 font-bold font-heading text-2xl text-slate-800 lg:text-3xl">
                {t("homepage.quickNav.title", "Explore")}
              </h2>
              <p className="text-slate-600 text-xs md:text-sm">
                {t(
                  "homepage.quickNav.subtitle",
                  "Discover everything we offer"
                )}
              </p>
            </div>

            {/* Navigation Boxes */}
            <div className="mx-auto max-w-5xl">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {navigationItems.map((item) => {
                  const IconComponent = item.icon;
                  return (
                    <button
                      className={`group hover:-translate-y-0.5 relative flex items-center gap-4 overflow-hidden rounded-lg border bg-white p-3 shadow-sm transition-all hover:border-amber-400 hover:shadow-amber-100 hover:shadow-md md:p-4 ${
                        item.isHighlighted
                          ? "border-2 border-amber-400 bg-gradient-to-br from-amber-50 to-amber-100/50 shadow-md"
                          : "border-slate-200"
                      }`}
                      key={item.path}
                      onClick={
                        item.onClick || (() => handleNavigate(item.path))
                      }
                      type="button"
                    >
                      {/* Gradient overlay on hover */}
                      {!item.isHighlighted && (
                        <div className="absolute inset-0 bg-gradient-to-br from-amber-50/0 to-amber-50/0 transition-all group-hover:from-amber-50/50 group-hover:to-transparent" />
                      )}
                      {item.isHighlighted && (
                        <div className="absolute inset-0 bg-gradient-to-br from-amber-100/0 to-amber-200/0 transition-all group-hover:from-amber-100/30 group-hover:to-amber-200/20" />
                      )}

                      {/* Icon - Left */}
                      <div
                        className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white shadow-sm transition-all group-hover:scale-105 group-hover:shadow-md md:h-12 md:w-12 ${
                          item.isHighlighted
                            ? "bg-gradient-to-br from-amber-500 to-amber-600 shadow-md"
                            : "bg-gradient-to-br from-amber-500 to-amber-600"
                        }`}
                      >
                        <IconComponent className="h-5 w-5 md:h-6 md:w-6" />
                      </div>

                      {/* Content - Center */}
                      <div className="relative z-10 flex-1 text-left">
                        <h3
                          className={`mb-0.5 font-bold text-base text-slate-800 transition-colors md:text-lg ${
                            item.isHighlighted
                              ? "group-hover:text-amber-800"
                              : "group-hover:text-amber-700"
                          }`}
                        >
                          {item.title}
                        </h3>
                        <p
                          className={`text-xs leading-relaxed md:text-sm ${
                            item.isHighlighted
                              ? "text-slate-700"
                              : "text-slate-600"
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>

                      {/* Arrow - Right */}
                      <ArrowRight
                        className={`relative z-10 h-4 w-4 shrink-0 transition-all group-hover:translate-x-1 md:h-5 md:w-5 ${
                          item.isHighlighted
                            ? "text-amber-600 group-hover:text-amber-700"
                            : "text-slate-400 group-hover:text-amber-600"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="relative overflow-hidden bg-white py-8">
          {/* Decorative background elements */}
          <div className="absolute inset-0 opacity-5">
            <div className="-translate-y-1/2 absolute top-1/2 left-0 h-64 w-64 rounded-full bg-slate-300 blur-3xl" />
            <div className="-translate-y-1/2 absolute top-1/2 right-0 h-64 w-64 rounded-full bg-slate-200 blur-3xl" />
          </div>

          <div className="container relative mx-auto px-4">
            <div className="mx-auto mb-6 max-w-2xl text-center">
              <h2 className="mb-1 font-bold font-heading text-2xl text-slate-800 lg:text-3xl">
                {t("homepage.howItWorks.title", "How It Works")}
              </h2>
              <p className="text-slate-600 text-xs md:text-sm">
                {t(
                  "homepage.howItWorks.subtitle",
                  "Get started in just a few simple steps"
                )}
              </p>
            </div>

            {/* Steps Timeline */}
            <div className="mx-auto max-w-4xl">
              <div className="relative">
                {/* Connecting line for desktop */}
                <div className="lg:-translate-x-0.5 absolute top-0 left-6 hidden h-full w-0.5 bg-gradient-to-b from-slate-200 via-slate-300 to-slate-200 md:block lg:left-1/2" />

                <div className="space-y-4 md:space-y-5">
                  {/* Step 1 - Left */}
                  <div className="group relative flex flex-col items-start gap-3 md:flex-row md:items-center md:gap-4 lg:flex-row">
                    {/* Step number and icon */}
                    <div className="relative shrink-0 md:w-20 lg:w-24">
                      {/* Step number badge */}
                      <div className="-left-1 -top-1 absolute z-20 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 font-bold text-sm text-white shadow-md ring-2 ring-white transition-all group-hover:scale-105 md:left-0 lg:h-10 lg:w-10 lg:text-base">
                        1
                      </div>

                      {/* Icon container */}
                      <div className="ml-5 flex h-12 w-12 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-100 transition-all group-hover:scale-105 group-hover:ring-amber-200 md:ml-6 lg:h-14 lg:w-14">
                        <div className="h-5 w-5 text-slate-700 transition-colors group-hover:text-amber-600 lg:h-6 lg:w-6 [&>svg]:h-full [&>svg]:w-full">
                          <Search />
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all group-hover:border-amber-300 group-hover:shadow-md md:p-4">
                      <h3 className="mb-1 font-bold text-base text-slate-800 md:text-lg">
                        {t("homepage.howItWorks.step1.title", "Browse Offers")}
                      </h3>
                      <p className="text-slate-600 text-xs leading-relaxed md:text-sm">
                        {t(
                          "homepage.howItWorks.step1.description",
                          "Browse job and equipment offers without registration"
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Step 2 - Right */}
                  <div className="group relative flex flex-col items-start gap-3 md:flex-row md:items-center md:gap-4 lg:flex-row-reverse">
                    {/* Step number and icon */}
                    <div className="relative shrink-0 md:w-20 lg:w-24">
                      {/* Step number badge */}
                      <div className="-left-1 -top-1 absolute z-20 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 font-bold text-sm text-white shadow-md ring-2 ring-white transition-all group-hover:scale-105 md:left-0 lg:h-10 lg:w-10 lg:text-base">
                        2
                      </div>

                      {/* Icon container */}
                      <div className="ml-5 flex h-12 w-12 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-100 transition-all group-hover:scale-105 group-hover:ring-amber-200 md:ml-6 lg:h-14 lg:w-14">
                        <div className="h-5 w-5 text-slate-700 transition-colors group-hover:text-amber-600 lg:h-6 lg:w-6 [&>svg]:h-full [&>svg]:w-full">
                          <UserPlus />
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all group-hover:border-amber-300 group-hover:shadow-md md:p-4">
                      <h3 className="mb-1 font-bold text-base text-slate-800 md:text-lg">
                        {t("homepage.howItWorks.step2.title", "Sign Up")}
                      </h3>
                      <p className="text-slate-600 text-xs leading-relaxed md:text-sm">
                        {t(
                          "homepage.howItWorks.step2.description",
                          "Create an account and add your own offers"
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Step 3 - Left */}
                  <div className="group relative flex flex-col items-start gap-3 md:flex-row md:items-center md:gap-4 lg:flex-row">
                    {/* Step number and icon */}
                    <div className="relative shrink-0 md:w-20 lg:w-24">
                      {/* Step number badge */}
                      <div className="-left-1 -top-1 absolute z-20 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 font-bold text-sm text-white shadow-md ring-2 ring-white transition-all group-hover:scale-105 md:left-0 lg:h-10 lg:w-10 lg:text-base">
                        3
                      </div>

                      {/* Icon container */}
                      <div className="ml-5 flex h-12 w-12 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-100 transition-all group-hover:scale-105 group-hover:ring-amber-200 md:ml-6 lg:h-14 lg:w-14">
                        <div className="h-5 w-5 text-slate-700 transition-colors group-hover:text-amber-600 lg:h-6 lg:w-6 [&>svg]:h-full [&>svg]:w-full">
                          <MessageCircle />
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all group-hover:border-amber-300 group-hover:shadow-md md:p-4">
                      <h3 className="mb-1 font-bold text-base text-slate-800 md:text-lg">
                        {t("homepage.howItWorks.step3.title", "Communicate")}
                      </h3>
                      <p className="text-slate-600 text-xs leading-relaxed md:text-sm">
                        {t(
                          "homepage.howItWorks.step3.description",
                          "Communicate directly with interested parties via messages"
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Step 4 - Right */}
                  <div className="group relative flex flex-col items-start gap-3 md:flex-row md:items-center md:gap-4 lg:flex-row-reverse">
                    {/* Step number and icon */}
                    <div className="relative shrink-0 md:w-20 lg:w-24">
                      {/* Step number badge */}
                      <div className="-left-1 -top-1 absolute z-20 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-600 font-bold text-sm text-white shadow-md ring-2 ring-white transition-all group-hover:scale-105 md:left-0 lg:h-10 lg:w-10 lg:text-base">
                        4
                      </div>

                      {/* Icon container */}
                      <div className="ml-5 flex h-12 w-12 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-100 transition-all group-hover:scale-105 group-hover:ring-amber-200 md:ml-6 lg:h-14 lg:w-14">
                        <div className="h-5 w-5 text-slate-700 transition-colors group-hover:text-amber-600 lg:h-6 lg:w-6 [&>svg]:h-full [&>svg]:w-full">
                          <Package />
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all group-hover:border-amber-300 group-hover:shadow-md md:p-4">
                      <h3 className="mb-1 font-bold text-base text-slate-800 md:text-lg">
                        {t("homepage.howItWorks.step4.title", "Share Items")}
                      </h3>
                      <p className="text-slate-600 text-xs leading-relaxed md:text-sm">
                        {t(
                          "homepage.howItWorks.step4.description",
                          "Transfer items between users – your backpack grows with every journey"
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Travel Plans Section */}
        <section className="bg-white py-8">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-6 max-w-2xl text-center">
              <h2 className="mb-1 font-bold font-heading text-2xl text-slate-800 lg:text-3xl">
                {t("homepage.travel.title", "Travel Planning")}
              </h2>
            </div>

            <div className="mx-auto max-w-4xl">
              <div className="group relative flex flex-col items-start gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-amber-300 hover:shadow-md md:flex-row md:items-center md:gap-6 md:p-5">
                {/* Icon */}
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-sm transition-all group-hover:scale-105 md:h-16 md:w-16">
                  <MapPin className="h-6 w-6 md:h-7 md:w-7" />
                </div>

                {/* Content */}
                <div className="flex-1">
                  <h3 className="mb-2 font-bold text-base text-slate-800 md:text-lg">
                    {t(
                      "homepage.travel.feature.title",
                      "Plan & Share Your Adventures"
                    )}
                  </h3>
                  <p className="mb-3 text-slate-600 text-sm leading-relaxed md:text-base">
                    {t(
                      "homepage.travel.feature.description",
                      "Create travel plans, share your itineraries with the community, and discover new destinations from other travelers."
                    )}
                  </p>
                  <Button
                    className="transition-all hover:scale-105"
                    onClick={handleExploreTravel}
                    size="sm"
                    variant="amber"
                  >
                    {t("homepage.travel.cta", "Explore Travel Plans")}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Co získáš Section */}
        <section className="bg-gradient-to-b from-slate-50 to-white py-8">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-6 max-w-2xl text-center">
              <h2 className="mb-1 font-bold font-heading text-2xl text-slate-800 lg:text-3xl">
                {t("homepage.benefits.title")}
              </h2>
            </div>

            {/* Benefits Grid - Unified Compact Design */}
            <div className="mx-auto max-w-4xl">
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {benefits.map((benefit) => (
                  <div
                    className="group relative flex flex-col items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all hover:border-amber-300 hover:shadow-md md:p-4"
                    key={benefit.title}
                  >
                    {/* Icon */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-sm transition-all group-hover:scale-105">
                      <div className="h-5 w-5 [&>svg]:h-full [&>svg]:w-full">
                        {benefit.icon}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      <h3 className="mb-1 font-bold text-slate-800 text-sm md:text-base">
                        {benefit.title}
                      </h3>
                      <p className="text-slate-600 text-xs leading-relaxed md:text-sm">
                        {benefit.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="relative overflow-hidden bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 py-12">
          {/* Background image with overlay */}
          <div className="absolute inset-0">
            <img
              alt="Backpacker Community"
              className="h-full w-full object-cover opacity-10"
              src="/images/backpacker.webp"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-800/95 via-slate-700/95 to-slate-900/95" />
          </div>

          <div className="relative z-20 mx-auto max-w-3xl px-4 text-center">
            <h2 className="mb-3 font-bold font-heading text-2xl text-white drop-shadow-lg lg:text-3xl">
              {t("homepage.finalCta.title")}
            </h2>
            <p className="mb-6 text-slate-100 text-sm drop-shadow-md md:text-base">
              {t("homepage.finalCta.subtitle")}
            </p>
            {!currentUser && (
              <Button
                className="transition-all hover:scale-105"
                onClick={handleRegister}
                size="lg"
                variant="amber"
              >
                <UserPlus className="mr-2 h-5 w-5" />
                {t("homepage.finalCta.button")}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            )}
            {currentUser && (
              <Button
                className="transition-all hover:scale-105"
                onClick={handleExploreListings}
                size="lg"
                variant="amber"
              >
                <Search className="mr-2 h-5 w-5" />
                {t("homepage.hero.exploreButton")}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            )}
          </div>
        </section>
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
