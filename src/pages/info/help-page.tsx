import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { Input } from "@ui/input";
import {
  BookOpen,
  Briefcase,
  Car,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  Search,
  Users,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import { generateId } from "@/utils/utils";
import { HelpPageSEO } from "../../components/seo/seo-wrapper";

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
      title: t("help.guides.profile.title"),
      description: t("help.guides.profile.description"),
      link: "#",
    },
    {
      title: t("help.guides.jobSearch.title"),
      description: t("help.guides.jobSearch.description"),
      link: "#",
    },
    {
      title: t("help.guides.safety.title"),
      description: t("help.guides.safety.description"),
      link: "#",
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
      <div className="min-h-screen bg-white">
        {/* Hero Section */}
        <DarkHeroSection
          animatedIcons={[
            { Icon: HelpCircle, position: "top-10 left-10" },
            {
              Icon: BookOpen,
              position: "top-20 right-20",
              animationClass: "animate-float-delayed",
            },
            { Icon: Search, position: "bottom-20 left-1/4" },
            {
              Icon: MessageSquare,
              position: "bottom-10 right-1/4",
              animationClass: "animate-float-delayed",
            },
          ]}
          description={t("help.hero.subtitle")}
          title={t("help.hero.title")}
        />

        <div className="container mx-auto px-4 py-16">
          {/* Search */}
          <div className="mx-auto mb-12 max-w-2xl">
            <div className="relative">
              <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 transform text-gray-400" />
              <Input
                className="py-3 pr-4 pl-10 text-lg"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("help.search.placeholder")}
                type="text"
                value={searchQuery}
              />
            </div>
          </div>

          {/* Help Categories */}
          <div className="mb-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {helpCategories.map((category) => (
              <button
                className="group cursor-pointer rounded-lg border border-slate-200 bg-white p-6 text-left shadow-sm transition-all hover:border-amber-300 hover:shadow-md"
                key={category.id}
                onClick={() => toggleSection(category.id)}
                type="button"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-linear-to-br from-amber-600 to-amber-700 text-white shadow-sm transition-all group-hover:scale-105">
                    <div className="h-6 w-6 [&>svg]:h-full [&>svg]:w-full">
                      {category.icon}
                    </div>
                  </div>
                  {expandedSections[category.id] ? (
                    <ChevronDown className="h-5 w-5 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-slate-500" />
                  )}
                </div>
                <h3 className="mb-2 font-semibold text-lg text-slate-800">
                  {category.title}
                </h3>
                <p className="text-slate-600 text-sm">{category.description}</p>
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
                    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                      <div className="border-slate-200 border-b p-6">
                        <h2 className="flex items-center gap-3 font-bold text-2xl text-slate-800">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-linear-to-br from-amber-600 to-amber-700 text-white shadow-sm">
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
                              className="border-slate-200 border-b pb-4 last:border-b-0"
                              key={`help-item-${generateId()}`}
                            >
                              <h4 className="mb-2 font-medium text-slate-800">
                                {item.question}
                              </h4>
                              <p className="text-slate-600 text-sm">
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
            <h2 className="mb-8 text-center font-bold text-3xl text-slate-800">
              {t("help.guides.title")}
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {guides.map((guide) => (
                <div
                  className="group rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-amber-300 hover:shadow-md"
                  key={`guide-${generateId()}`}
                >
                  <h3 className="mb-3 font-semibold text-lg text-slate-800">
                    {guide.title}
                  </h3>
                  <p className="mb-4 text-slate-600">{guide.description}</p>
                  <Button className="w-full" variant="outline">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    {t("help.guides.readMore")}
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Contact Support */}
          <div className="mt-16 text-center">
            <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
              <h3 className="mb-4 font-bold text-2xl text-slate-800">
                {t("help.contact.title")}
              </h3>
              <p className="mb-6 text-slate-600">
                {t("help.contact.description")}
              </p>
              <Button onClick={handleContactSupport} size="lg" variant="amber">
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
