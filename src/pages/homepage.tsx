import { useTranslation } from "react-i18next";
import { InviteCard } from "@/components/common/invite-card";
import { LandingStats } from "@/components/common/landing-stats";
import { BrowseCategories } from "@/components/home/browse-categories";
import { BrowseCountries } from "@/components/home/browse-countries";
import { GuidesTeaser } from "@/components/home/guides-teaser";
import { HomeHero } from "@/components/home/home-hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { LatestJobs } from "@/components/home/latest-jobs";
import { SignupCta } from "@/components/home/signup-cta";
import { RecentJobs } from "@/components/jobs/recent-jobs";
import { requestAuth } from "@/components/layout/auth-events";
import { useAuth } from "@/contexts/auth/auth-context";
import { SEOWrapper } from "../components/seo/seo-wrapper";

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <SEOWrapper
      description={t("homepage.seo.description")}
      keywords={[
        "backpacker jobs",
        "travel jobs",
        "seasonal jobs",
        "working holiday jobs",
        "remote jobs",
        "work abroad",
        "backpacker portal",
      ]}
      ogImage="/images/backpacker.webp"
      ogType="website"
      title={t("homepage.seo.title")}
    >
      <div className="bg-page-wash pb-6">
        <HomeHero />
        <LandingStats />
        <LatestJobs />
        <RecentJobs />
        <BrowseCountries />
        <BrowseCategories />
        <GuidesTeaser />
        <HowItWorks />

        {/* Invite / referral (logged-in only). Restyled from here so the
            heading and background match the rest of the page. */}
        <div className="[&>section]:bg-transparent [&_.font-heading]:font-sans">
          <InviteCard />
        </div>

        {!currentUser && (
          <SignupCta onRegister={() => requestAuth({ mode: "register" })} />
        )}
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
