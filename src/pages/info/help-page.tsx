import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { Input } from "@ui/input";
import {
  BookOpen,
  Briefcase,
  Car,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  MessageSquare,
  Search,
  Users,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/common/page-header";
import { HowItWorks } from "@/components/home/how-it-works";
import { HelpPageSEO } from "@/components/seo/seo-wrapper";
import { generateId } from "@/utils/utils";

const HelpPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  const helpCategories = useMemo(
    () => [
      {
        id: "getting-started",
        icon: <BookOpen className="h-6 w-6" />,
        title: t("help.categories.gettingStarted.title"),
        description: t("help.categories.gettingStarted.description"),
      },
      {
        id: "jobs",
        icon: <Briefcase className="h-6 w-6" />,
        title: t("help.categories.jobs.title"),
        description: t("help.categories.jobs.description"),
      },
      {
        id: "vehicles",
        icon: <Car className="h-6 w-6" />,
        title: t("help.categories.vehicles.title"),
        description: t(
          "help.categories.vehicles.buySellDescription",
          "Buying and selling vehicles"
        ),
      },
      {
        id: "community",
        icon: <Users className="h-6 w-6" />,
        title: t("help.categories.community.title"),
        description: t("help.categories.community.description"),
      },
      {
        id: "communication",
        icon: <MessageSquare className="h-6 w-6" />,
        title: t("help.categories.communication.title"),
        description: t("help.categories.communication.description"),
      },
      {
        id: "account",
        icon: <HelpCircle className="h-6 w-6" />,
        title: t("help.categories.account.title"),
        description: t("help.categories.account.description"),
      },
    ],
    [t]
  );

  const faqItems = useMemo(
    () => [
      {
        category: "getting-started",
        question: t("help.faq.howToStart.question"),
        answer: t("help.faq.howToStart.answer"),
      },
      {
        category: "getting-started",
        question: t("help.faq.registration.question"),
        answer: t("help.faq.registration.answer"),
      },
      {
        category: "jobs",
        question: t("help.faq.jobSearch.question"),
        answer: t("help.faq.jobSearch.answer"),
      },
      {
        category: "jobs",
        question: t("help.faq.jobApplication.question"),
        answer: t("help.faq.jobApplication.answer"),
      },
      {
        category: "vehicles",
        question: t("help.faq.vehiclePurchase.question"),
        answer: t("help.faq.vehiclePurchase.answer"),
      },
      {
        category: "community",
        question: t("help.faq.communityJoin.question"),
        answer: t(
          "help.faq.communityJoin.memberAnswer",
          "Sign up and fill in your profile. The community is a directory of members, and you can send any of them a direct message."
        ),
      },
      {
        category: "communication",
        question: t("help.faq.messaging.question"),
        answer: t("help.faq.messaging.answer"),
      },
      {
        category: "account",
        question: t("help.faq.profileEdit.question"),
        answer: t("help.faq.profileEdit.answer"),
      },
      {
        category: "account",
        question: t("help.faq.passwordChange.question"),
        answer: t(
          "help.faq.passwordChange.resetAnswer",
          'Sign out, open Sign in, choose "Forgot password" and follow the link we email you.'
        ),
      },
    ],
    [t]
  );

  const guides = [
    {
      title: t("help.guides.jobSearch.title"),
      description: t("help.guides.jobSearch.description"),
      link: "/guides/first-seasonal-job",
    },
    {
      title: t("help.guides.safety.title"),
      description: t("help.guides.safety.description"),
      link: "/guides/avoid-job-scams",
    },
  ];

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  }, []);

  const handleContactSupport = useCallback(() => {
    navigate({ to: "/info/contact" });
  }, [navigate]);

  const filteredFAQ = useMemo(
    () =>
      faqItems.filter(
        (item) =>
          item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.answer.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    [faqItems, searchQuery]
  );

  const groupedFAQ = useMemo(
    () =>
      filteredFAQ.reduce(
        (acc, item) => {
          if (!acc[item.category]) {
            acc[item.category] = [];
          }
          acc[item.category].push(item);
          return acc;
        },
        {} as Record<string, typeof faqItems>
      ),
    [filteredFAQ]
  );

  return (
    <HelpPageSEO>
      <div className="bg-background">
        {/* Hero Section */}
        <PageHeader
          description={t("help.hero.subtitle")}
          title={t("help.hero.title")}
        />

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {/* Search */}
          <div className="mb-6 max-w-2xl">
            <div className="relative">
              <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 transform text-muted-foreground" />
              <Input
                className="py-3 pr-4 pl-10 text-lg"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("help.search.placeholder")}
                type="text"
                value={searchQuery}
              />
            </div>
          </div>

          <HowItWorks />

          {/* Help Categories */}
          <div className="mb-10 grid gap-2 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {helpCategories.map((category) => (
              <button
                className="group cursor-pointer rounded-xl border border-border bg-card p-4 text-left shadow-xs transition-all hover:border-primary-line max-sm:grid max-sm:grid-cols-[auto_1fr_auto] max-sm:items-center max-sm:gap-x-3 sm:p-6"
                key={category.id}
                onClick={() => toggleSection(category.id)}
                type="button"
              >
                <div className="flex items-center justify-between max-sm:contents sm:mb-4">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary-text transition-all max-sm:row-span-2 sm:size-12">
                    <div className="h-6 w-6 [&>svg]:h-full [&>svg]:w-full">
                      {category.icon}
                    </div>
                  </div>
                  {expandedSections[category.id] ? (
                    <ChevronDown className="size-5 text-muted-foreground max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1" />
                  ) : (
                    <ChevronRight className="size-5 text-muted-foreground max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1" />
                  )}
                </div>
                <h3 className="font-semibold text-base text-foreground max-sm:col-start-2 max-sm:row-start-1 sm:mb-2 sm:text-lg">
                  {category.title}
                </h3>
                <p className="text-muted-foreground text-sm max-sm:col-start-2">
                  {category.description}
                </p>
              </button>
            ))}
          </div>

          {/* FAQ Sections */}
          <div className="space-y-8">
            {Object.entries(groupedFAQ).map(([categoryId, items]) => {
              const category = helpCategories.find(
                (cat) => cat.id === categoryId
              );
              if (!category) {
                return null;
              }

              return (
                <div key={categoryId}>
                  {expandedSections[categoryId] && (
                    <div className="rounded-xl border border-border bg-card shadow-xs">
                      <div className="border-border border-b p-6">
                        <h2 className="flex items-center gap-3 font-semibold text-2xl text-foreground">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary-text">
                            <div className="h-6 w-6 [&>svg]:h-full [&>svg]:w-full">
                              {category.icon}
                            </div>
                          </div>
                          {category.title}
                        </h2>
                      </div>
                      <div className="p-6">
                        <div className="space-y-4">
                          {items.map((item) => (
                            <div
                              className="border-border border-b pb-4 last:border-b-0"
                              key={`help-item-${generateId()}`}
                            >
                              <h4 className="mb-2 font-medium text-foreground">
                                {item.question}
                              </h4>
                              <p className="text-muted-foreground text-sm">
                                {item.answer}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Guides Section */}
          <div className="mt-16">
            <h2 className="mb-4 font-semibold text-2xl text-foreground">
              {t("help.guides.title")}
            </h2>
            <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
              {guides.map((guide) => (
                // The guides are served by the server, outside the router.
                <a
                  className="group rounded-xl border border-border bg-card p-6 shadow-xs transition-all hover:border-primary-line"
                  href={guide.link}
                  key={guide.link}
                >
                  <h3 className="mb-3 font-semibold text-foreground text-lg">
                    {guide.title}
                  </h3>
                  <p className="text-muted-foreground">{guide.description}</p>
                </a>
              ))}
            </div>
          </div>

          {/* Contact Support */}
          <div className="mt-16 text-center">
            <div className="mx-auto max-w-2xl rounded-xl border border-border bg-card p-8 shadow-xs">
              <h3 className="mb-4 font-semibold text-2xl text-foreground">
                {t("help.contact.title")}
              </h3>
              <p className="mb-6 text-muted-foreground">
                {t("help.contact.description")}
              </p>
              <Button onClick={handleContactSupport} size="lg">
                {t("help.contact.button")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </HelpPageSEO>
  );
};

export default HelpPage;
