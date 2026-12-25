import { Briefcase, Car, Globe, MapPin, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SectionCards } from "@/components/common/section-cards";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { MarketplacePageSEO } from "@/components/seo/seo-wrapper";

const MarketplaceIndexPage: React.FC = () => {
  const { t } = useTranslation();

  const marketplaceSections = [
    {
      title: t("navigation.jobs", "Jobs"),
      description: t(
        "marketplace.jobs.description",
        "Find travel jobs and opportunities worldwide"
      ),
      icon: Briefcase,
      to: "/marketplace/jobs",
      createTo: "/me/jobs/create",
      color: "text-primary",
      bgColor: "bg-info-soft",
    },
    {
      title: t("navigation.vehicles", "Vehicles"),
      description: t(
        "listings.description",
        "Browse vehicles, gear, and equipment for sale"
      ),
      icon: Car,
      to: "/marketplace/listings",
      createTo: "/me/listings/create",
      color: "text-success",
      bgColor: "bg-success-soft",
    },
  ];

  return (
    <MarketplacePageSEO>
      <MainPageLayout
        description={t(
          "marketplace.subtitle",
          "Find everything you need for your backpacking adventures"
        )}
        heroAnimatedIcons={[
          {
            Icon: Briefcase,
            position: "top-10 left-10 md:left-20",
            animationClass: "animate-float-slow",
          },
          {
            Icon: ShoppingBag,
            position: "bottom-10 right-10 md:right-20",
            animationClass: "animate-float-delayed",
          },
          {
            Icon: MapPin,
            position: "top-20 right-10 md:right-32",
            animationClass: "animate-float",
          },
          {
            Icon: Globe,
            position: "bottom-20 left-10 md:left-32",
            animationClass: "animate-float-slow",
          },
        ]}
        title={t("marketplace.title", "Backpacker Marketplace")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <div className="bg-muted py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Breadcrumbs
              items={[
                {
                  name: t("navigation.marketplace", "Marketplace"),
                  url: "/marketplace",
                  isCurrentPage: true,
                },
              ]}
            />
            <SectionCards maxWidth="2xl" sections={marketplaceSections} />
          </div>
        </div>
      </MainPageLayout>
    </MarketplacePageSEO>
  );
};

export default MarketplaceIndexPage;
