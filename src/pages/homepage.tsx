import { useTranslation } from "react-i18next";
import { AssistantTeaser } from "@/components/home/assistant-teaser";
import { CommunityNews } from "@/components/home/community-news";
import { GuidesTeaser } from "@/components/home/guides-teaser";
import { HomeAreas } from "@/components/home/home-areas";
import { HomeHero } from "@/components/home/home-hero";
import { JobSearchForm } from "@/components/home/job-search-form";
import { LatestJobs } from "@/components/home/latest-jobs";
import { MemberBoard } from "@/components/home/member-board";
import { SignupCta } from "@/components/home/signup-cta";
import { InviteCard } from "@/components/invite/invite-card";
import { InviteWelcome } from "@/components/invite/invite-welcome";
import { RecentJobs } from "@/components/jobs/recent-jobs";
import { requestAuth } from "@/components/layout/auth-events";
import { SEOWrapper } from "@/components/seo/seo-wrapper";
import { useAuth } from "@/contexts/auth/auth-context";
import { hasStoredSession } from "@/utils/boot-screen";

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
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 [&>form]:mt-0">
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
            <div className="mx-auto max-w-7xl px-4 pt-4 empty:hidden sm:px-6">
              <InviteWelcome />
            </div>
            <HomeHero />
            <HomeAreas />
            <LatestJobs />
            <RecentJobs />
          </>
        )}
        <CommunityNews />
        <div className={isMember ? "max-sm:hidden" : undefined}>
          <GuidesTeaser />
          <AssistantTeaser />
        </div>

        <InviteCard />

        {!isMember && (
          <SignupCta onRegister={() => requestAuth({ mode: "register" })} />
        )}
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
