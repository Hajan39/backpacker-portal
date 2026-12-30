import { Briefcase, Car } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type SectionCard,
  SectionCards,
} from "@/components/common/section-cards";
import { MainPageLayout } from "@/components/layouts/main-page-layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { MarketplacePageSEO } from "@/components/seo/seo-wrapper";

const MarketplaceIndexPage: React.FC = () => {
  const { t } = useTranslation();

  const marketplaceSections: SectionCard[] = [
    {
      title: t("navigation.jobs", "Jobs"),
      description: t(
        "marketplace.jobs.description",
        "Find travel jobs and opportunities worldwide"
      ),
      icon: Briefcase,
      to: "/marketplace/jobs",
      createTo: "/me/jobs/create",
      createLabel: t("jobs.createNew"),
      color: "text-primary",
      bgColor: "bg-info-soft",
    },
    {
      title: t("navigation.marketplace", "Marketplace"),
      description: t(
        "listings.description",
        "Browse vehicles, gear, and equipment for sale"
      ),
      icon: Car,
      to: "/marketplace/listings",
      createTo: "/me/listings/create",
      createLabel: t("listings.createNew"),
      color: "text-success",
      bgColor: "bg-success-soft",
    },
  ];

  return (
    <MarketplacePageSEO>
      <MainPageLayout
        title={t("marketplace.title", "Backpacker Marketplace")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <Breadcrumbs
          items={[
            {
              name: t("navigation.marketplace", "Marketplace"),
              url: "/marketplace",
              isCurrentPage: true,
            },
          ]}
        />
        <div data-short-page>
          <SectionCards sections={marketplaceSections} />
        </div>
      </MainPageLayout>
    </MarketplacePageSEO>
  );
};

export default MarketplaceIndexPage;
