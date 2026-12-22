import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { InviteCard } from "@/components/common/invite-card";
import { LandingStats } from "@/components/common/landing-stats";
import { BrowseCategories } from "@/components/home/browse-categories";
import { BrowseCountries } from "@/components/home/browse-countries";
import { HomeHero } from "@/components/home/home-hero";
import { LatestJobs } from "@/components/home/latest-jobs";
import { MoreFeatures } from "@/components/home/more-features";
import { SignupCta } from "@/components/home/signup-cta";
import { useAuth } from "@/contexts/auth/auth-context";
import { SEOWrapper } from "../components/seo/seo-wrapper";

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const handleJobSearch = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
      navigate({
        to: "/marketplace/jobs",
        search: (q ? { q } : {}) as never,
      });
    },
    [navigate]
  );

  const handleRegister = useCallback(() => {
    const registerButton = document.querySelector('[data-auth="register"]');
    if (registerButton instanceof HTMLElement) {
      registerButton.click();
    }
  }, []);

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
      <div className="bg-page-wash">
        <HomeHero onSearch={handleJobSearch} />
        <LandingStats />
        <LatestJobs />
        <BrowseCategories />
        <BrowseCountries />
        <MoreFeatures />

        {/* Invite / referral (logged-in only). Restyled from here so the
            heading and background match the rest of the page. */}
        <div className="[&>section]:bg-transparent [&_.font-heading]:font-sans">
          <InviteCard />
        </div>

        {!currentUser && <SignupCta onRegister={handleRegister} />}
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
