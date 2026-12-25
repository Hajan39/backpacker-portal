import type React from "react";
import { useTranslation } from "react-i18next";
import type { BreadcrumbItem } from "./breadcrumbs";
import { Breadcrumbs } from "./breadcrumbs";
import { sectionName } from "./section-names";
import type { SEOHeadProps } from "./seo-head";
import { SEOHead } from "./seo-head";
import { BreadcrumbStructuredData, JobStructuredData } from "./structured-data";

const SITE_ORIGIN = "https://www.backpackerportal.com";

export type SEOWrapperProps = SEOHeadProps & {
  children: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  className?: string;
};

export const SEOWrapper: React.FC<SEOWrapperProps> = ({
  children,
  breadcrumbs,
  className = "",
  ...seoProps
}) => {
  const { t, i18n } = useTranslation();
  // English titles are written for search engines and stay as they are.
  const section = breadcrumbs?.find((item) => item.isCurrentPage)?.name;
  const translated =
    section && i18n.language !== "en" ? sectionName(t, section) : undefined;

  return (
    <div data-testid="helmet">
      {/* SEO Head with meta tags */}
      <SEOHead {...seoProps} title={translated ?? seoProps.title} />

      {/* Breadcrumbs navigation + structured data */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div
          className={`hidden border-slate-200/70 border-b bg-white sm:block ${className}`}
          data-page-breadcrumbs={true}
        >
          <BreadcrumbStructuredData
            items={breadcrumbs
              .filter((b) => b.url && b.url !== "#")
              .map((b) => ({
                name: b.name,
                url: b.url.startsWith("http")
                  ? b.url
                  : `${SITE_ORIGIN}${b.url}`,
              }))}
          />
          <Breadcrumbs
            className="mx-auto max-w-7xl px-4 py-1.5 sm:px-6 lg:px-8"
            items={breadcrumbs}
          />
        </div>
      )}

      {/* Page content */}
      {children}
    </div>
  );
};

// Convenience components for common page types
export const JobsPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Find Travel Jobs",
  description = "Discover amazing travel jobs and work opportunities around the world. Perfect for backpackers and digital nomads.",
  keywords = [
    "travel jobs",
    "backpacker jobs",
    "work abroad",
    "digital nomad",
    "seasonal work",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Jobs", url: "/marketplace/jobs", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const MarketplacePageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Backpacker Marketplace",
  description = "Browse vehicles, gear, and equipment for sale. Find everything you need for your backpacking adventures.",
  keywords = [
    "marketplace",
    "travel gear",
    "backpacking equipment",
    "travel vehicles",
    "buy sell",
    "travel items",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      {
        name: "Marketplace",
        url: "/marketplace/listings",
        isCurrentPage: true,
      },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const CommunityPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Travel Community",
  description = "Connect with fellow travelers, share experiences, and find travel companions in our global community.",
  keywords = [
    "travel community",
    "backpackers",
    "travel companions",
    "travel tips",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Community", url: "/community", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const AboutPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "About Backpacker Portal",
  description = "Learn about our mission to connect travelers worldwide through jobs, vehicles, and community. Built by backpackers, for backpackers.",
  keywords = ["about us", "mission", "travel platform", "backpacker community"],
}) => (
  <SEOWrapper
    breadcrumbs={[{ name: "About", url: "/info/about", isCurrentPage: true }]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const ContactPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Contact Us",
  description = "Get in touch with the Backpacker Portal team. We're here to help with any questions about jobs, vehicles, or community features.",
  keywords = ["contact", "support", "help", "customer service"],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Contact", url: "/info/contact", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const FAQPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Frequently Asked Questions",
  description = "Find answers to common questions about Backpacker Portal, such as how to use it, safety and languages.",
  keywords = ["FAQ", "help", "support", "questions", "answers"],
}) => (
  <SEOWrapper
    breadcrumbs={[{ name: "FAQ", url: "/faq", isCurrentPage: true }]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const HelpPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Help & Support",
  description = "Get help with using Backpacker Portal. Find guides, tutorials, and answers to common questions about jobs, vehicles, and community features.",
  keywords = ["help", "support", "guides", "tutorials", "how to"],
}) => (
  <SEOWrapper
    breadcrumbs={[{ name: "Help", url: "/info/help", isCurrentPage: true }]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const PrivacyPolicyPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Privacy Policy",
  description = "Learn about how Backpacker Portal collects, uses, and protects your personal data. Our commitment to privacy and data protection.",
  keywords = [
    "privacy policy",
    "data protection",
    "GDPR",
    "personal data",
    "privacy",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      {
        name: "Privacy Policy",
        url: "/legal/privacy-policy",
        isCurrentPage: true,
      },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const TermsOfServicePageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Terms of Service",
  description = "Read the terms and conditions for using Backpacker Portal. User obligations, prohibited activities, and platform rules.",
  keywords = [
    "terms of service",
    "terms and conditions",
    "user agreement",
    "platform rules",
    "legal",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      {
        name: "Terms of Service",
        url: "/legal/terms-of-service",
        isCurrentPage: true,
      },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const CookiesPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Cookie Policy",
  description = "Learn about how Backpacker Portal uses cookies to improve your experience. What we store in your browser and why.",
  keywords = [
    "cookie policy",
    "cookies",
    "privacy",
    "data collection",
    "web tracking",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Cookie Policy", url: "/legal/cookies", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const FeedbackPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Community Feedback",
  description = "Share your ideas, report bugs, and help improve Backpacker Portal. Your feedback drives our development priorities.",
  keywords = [
    "feedback",
    "community",
    "bug report",
    "feature request",
    "improvement",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[{ name: "Feedback", url: "/feedback", isCurrentPage: true }]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const CreateJobPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Create Job Offer",
  description = "Post a new job offer on Backpacker Portal. Reach travelers looking for work opportunities worldwide.",
  keywords = [
    "create job",
    "post job",
    "job offer",
    "hire travelers",
    "work abroad",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Jobs", url: "/marketplace/jobs", isCurrentPage: false },
      {
        name: "Create Job",
        url: "/me/jobs/create",
        isCurrentPage: true,
      },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const CreateVehiclePageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Create Vehicle Listing",
  description = "List your vehicle for sale on Backpacker Portal. Connect with travelers looking for transportation.",
  keywords = [
    "create vehicle",
    "sell vehicle",
    "vehicle listing",
    "travel vehicle",
    "camper van",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Vehicles", url: "/marketplace/vehicles", isCurrentPage: false },
      {
        name: "Create Vehicle",
        url: "/marketplace/vehicles/create",
        isCurrentPage: true,
      },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const MyJobsPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "My Job Offers",
  description = "Manage your job offers on Backpacker Portal. View, edit, and track your posted job listings.",
  keywords = [
    "my jobs",
    "job management",
    "posted jobs",
    "job offers",
    "job listings",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Jobs", url: "/marketplace/jobs", isCurrentPage: false },
      { name: "My Jobs", url: "/me/jobs", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const MyTravelPlansPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "My Travel Plans",
  description = "Manage your travel plans on Backpacker Portal. View, edit, and organize your travel itineraries.",
  keywords = [
    "my travel plans",
    "travel management",
    "travel itineraries",
    "travel planning",
    "trip organization",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Travel", url: "/travel", isCurrentPage: false },
      { name: "My Travel Plans", url: "/me/travel", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const ProfilePageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Profile",
  description = "Manage your profile on Backpacker Portal. Update your information, preferences, and account settings.",
  keywords = [
    "profile",
    "user profile",
    "account settings",
    "user preferences",
    "profile management",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[{ name: "Profile", url: "/me/profile", isCurrentPage: true }]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const SettingsPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Settings",
  description = "Manage your account settings and preferences on Backpacker Portal. Customize notifications, privacy, and account options.",
  keywords = [
    "settings",
    "account settings",
    "user preferences",
    "notifications",
    "privacy settings",
    "account options",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Profile", url: "/me/profile", isCurrentPage: false },
      { name: "Settings", url: "/me/settings", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const MessagesPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Messages",
  description = "Communicate with other users, workers, and vehicle sellers on Backpacker Portal. Send and receive messages in real-time.",
  keywords = [
    "messages",
    "messaging",
    "communication",
    "chat",
    "conversations",
    "user communication",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Messages", url: "/me/messages", isCurrentPage: true },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const TravelPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Travel Planning",
  description = "Plan your backpacking adventures on Backpacker Portal. Create, share, and discover travel plans with other travelers.",
  keywords = [
    "travel planning",
    "backpacking",
    "adventures",
    "travel plans",
    "destinations",
    "trip planning",
    "travel community",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[{ name: "Travel", url: "/travel", isCurrentPage: true }]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const CreateTravelPlanPageSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  keywords?: string[];
}> = ({
  children,
  title = "Create Travel Plan",
  description = "Create a new travel plan on Backpacker Portal. Plan your backpacking adventure and share it with fellow travelers.",
  keywords = [
    "create travel plan",
    "plan trip",
    "backpacking adventure",
    "travel planning",
    "trip itinerary",
    "travel destinations",
  ],
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Travel", url: "/travel", isCurrentPage: false },
      {
        name: "Create Plan",
        url: "/me/travel/create",
        isCurrentPage: true,
      },
    ]}
    description={description}
    keywords={keywords}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const JobDetailSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  company?: string;
  location?: string;
  salaryAmount?: number;
  salaryCurrency?: string;
  salaryFrequency?: string;
  employmentType?: string;
  datePosted?: string;
  validThrough?: string;
}> = ({
  children,
  title = "Job Offer",
  description = "View details of this job opportunity on BackpackerPortal.",
  company,
  location,
  salaryAmount,
  salaryCurrency,
  salaryFrequency,
  employmentType,
  datePosted,
  validThrough,
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Jobs", url: "/marketplace/jobs" },
      { name: title, url: "#", isCurrentPage: true },
    ]}
    description={description}
    ogType="job_posting"
    title={company ? `${title} @ ${company}` : title}
  >
    <JobStructuredData
      companyName={company ?? "Unknown"}
      datePosted={datePosted ?? new Date().toISOString().split("T")[0]}
      description={description}
      employmentType={employmentType}
      location={location ?? "Worldwide"}
      salaryAmount={salaryAmount}
      salaryCurrency={salaryCurrency}
      salaryFrequency={salaryFrequency}
      title={title}
      validThrough={validThrough}
    />
    {children}
  </SEOWrapper>
);

export const ListingDetailSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  image?: string;
}> = ({
  children,
  title = "Listing Details",
  description = "View details of this item for sale on BackpackerPortal Marketplace.",
  image,
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Marketplace", url: "/marketplace/listings" },
      { name: title, url: "#", isCurrentPage: true },
    ]}
    description={description}
    ogImage={image}
    ogType="website"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const TravelLogsPageSEO: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Travel Logs", url: "/travel-logs", isCurrentPage: true },
    ]}
    description="Explore travel stories and adventures shared by backpackers from around the world."
    keywords={[
      "travel logs",
      "travel stories",
      "backpacker adventures",
      "travel diary",
    ]}
    ogType="website"
    title="Travel Logs"
  >
    {children}
  </SEOWrapper>
);

export const TravelLogDetailSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
}> = ({
  children,
  title = "Travel Story",
  description = "Read this travel story from BackpackerPortal.",
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Travel Logs", url: "/travel-logs" },
      { name: title, url: "#", isCurrentPage: true },
    ]}
    description={description}
    ogType="article"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const PublicProfileSEO: React.FC<{
  children: React.ReactNode;
  name?: string;
  description?: string;
  noIndex?: boolean;
}> = ({
  children,
  noIndex,
  name = "Traveler Profile",
  description = "View this traveler's profile on BackpackerPortal.",
}) => (
  <SEOWrapper
    description={description}
    noIndex={noIndex}
    ogType="website"
    title={name}
  >
    {children}
  </SEOWrapper>
);

export const TravelPlanDetailSEO: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  destinations?: string[];
  noIndex?: boolean;
}> = ({
  children,
  noIndex,
  title = "Travel Plan",
  description = "View this travel plan on BackpackerPortal.",
  destinations,
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "Travel", url: "/travel" },
      { name: title, url: "#", isCurrentPage: true },
    ]}
    description={
      destinations?.length
        ? `${description} Destinations: ${destinations.join(", ")}.`
        : description
    }
    noIndex={noIndex}
    ogType="article"
    title={title}
  >
    {children}
  </SEOWrapper>
);

export const MyListingsSEO: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <SEOWrapper
    breadcrumbs={[
      { name: "My Listings", url: "/me/listings", isCurrentPage: true },
    ]}
    description="Manage your marketplace listings and offers."
    noIndex
    title="My Listings"
  >
    {children}
  </SEOWrapper>
);
