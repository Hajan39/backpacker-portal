import { useTranslation } from "react-i18next";
import { InviteCard } from "@/components/common/invite-card";
import { AssistantTeaser } from "@/components/home/assistant-teaser";
import { GuidesTeaser } from "@/components/home/guides-teaser";
import { HomeAreas } from "@/components/home/home-areas";
import { HomeHero } from "@/components/home/home-hero";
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
        "used camping gear",
        "campervan for sale",
        "backpacker portal",
      ]}
      ogType="website"
      title={t("homepage.seo.title")}
    >
      <div className="bg-page-wash pb-6">
        <HomeHero />
        <HomeAreas />
        <LatestJobs />
        <RecentJobs />
        <GuidesTeaser />
        <AssistantTeaser />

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
