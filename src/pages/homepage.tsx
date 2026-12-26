import { useTranslation } from "react-i18next";
import { InviteCard } from "@/components/common/invite-card";
import { AssistantTeaser } from "@/components/home/assistant-teaser";
import { GuidesTeaser } from "@/components/home/guides-teaser";
import { HomeAreas } from "@/components/home/home-areas";
import { HomeHero } from "@/components/home/home-hero";
import { JobSearchForm } from "@/components/home/job-search-form";
import { LatestJobs } from "@/components/home/latest-jobs";
import { MemberBoard } from "@/components/home/member-board";
import { SignupCta } from "@/components/home/signup-cta";
import { RecentJobs } from "@/components/jobs/recent-jobs";
import { requestAuth } from "@/components/layout/auth-events";
import { useAuth } from "@/contexts/auth/auth-context";
import { hasStoredSession } from "@/utils/boot-screen";
import { SEOWrapper } from "../components/seo/seo-wrapper";

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, loading } = useAuth();
  // Until the session is read, somebody who was signed in still counts.
  const isMember = Boolean(currentUser) || (loading && hasStoredSession());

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
        {isMember ? (
          <>
            <MemberBoard />
            <div className="px-4 sm:px-6 max-sm:[&>form]:mt-0">
              <JobSearchForm />
            </div>
            <LatestJobs />
            <RecentJobs />
            {/* On a phone the tabs and the menu lead to the same places. */}
            <div className="max-sm:hidden">
              <HomeAreas />
            </div>
          </>
        ) : (
          <>
            <HomeHero />
            <HomeAreas />
            <LatestJobs />
            <RecentJobs />
          </>
        )}
        <div className={isMember ? "max-sm:hidden" : undefined}>
          <GuidesTeaser />
          <AssistantTeaser />
        </div>

        {/* Invite / referral (logged-in only). Restyled from here so the
            heading and background match the rest of the page. */}
        <div className="[&>section]:bg-transparent [&_.font-heading]:font-sans">
          <InviteCard />
        </div>

        {!isMember && (
          <SignupCta onRegister={() => requestAuth({ mode: "register" })} />
        )}
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
