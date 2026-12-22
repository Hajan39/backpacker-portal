import { Button } from "@ui/button";
import Modal from "@ui/modal";
import {
  BookOpen,
  CheckCircle,
  Clock,
  Code,
  Globe,
  History,
  Lightbulb,
  MessageSquare,
  Smartphone,
  Star,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { generateId } from "@/utils/utils";
import { FAQPageSEO } from "../../components/seo/seo-wrapper";

type FAQItem = {
  id: string;
  question: string;
  answer: string;
  category: "general" | "future" | "technical";
};

type FutureFeature = {
  id: string;
  title: string;
  description: string;
  status: "planned" | "in-progress" | "completed";
  priority: "low" | "medium" | "high";
  estimatedVersion: string;
  icon: React.ReactNode;
};

type ChangelogEntry = {
  version: string;
  date: string;
  changes: string[];
  type: "feature" | "improvement" | "bugfix" | "breaking";
};

const FAQPage: React.FC = () => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<
    "general" | "future" | "technical"
  >("general");
  const [showChangelog, setShowChangelog] = useState(false);

  const faqData: FAQItem[] = [
    {
      id: "what-is",
      question: t("faq.general.whatIs"),
      answer: t("faq.general.whatIsAnswer"),
      category: "general",
    },
    {
      id: "how-to-use",
      question: t("faq.general.howToUse"),
      answer: t("faq.general.howToUseAnswer"),
      category: "general",
    },
    {
      id: "safety",
      question: t("faq.general.safety"),
      answer: t(
        "faq.general.securityAnswer",
        "Sign-in is handled by Supabase Auth, data is sent over encrypted connections, and you control your cookie consent."
      ),
      category: "general",
    },
    {
      id: "whats-next",
      question: t("faq.future.whatsNext"),
      answer: t("faq.future.whatsNextAnswer"),
      category: "future",
    },
    {
      id: "mobile-app",
      question: t("faq.future.mobileApp"),
      answer: t("faq.future.mobileAppAnswer"),
      category: "future",
    },
    {
      id: "languages",
      question: t("faq.future.languages"),
      answer: t("faq.future.languagesAnswer"),
      category: "future",
    },
    {
      id: "performance",
      question: t("faq.technical.performance"),
      answer: t("faq.technical.performanceAnswer"),
      category: "technical",
    },
    {
      id: "tech-stack",
      question: t("faq.technical.techStack"),
      answer: t(
        "faq.technical.stackAnswer",
        "React 19, TypeScript, TanStack Router, Supabase, Tailwind CSS and Vite."
      ),
      category: "technical",
    },
  ];

  const futureFeatures: FutureFeature[] = [
    {
      id: "vehicle-rental",
      title: t("faq.features.vehicleRental"),
      description: t("faq.features.vehicleRentalDesc"),
      status: "planned",
      priority: "high",
      estimatedVersion: "v2.0",
      icon: <BookOpen className="h-5 w-5" />,
    },
    {
      id: "offline-support",
      title: t("faq.features.offlineSupport"),
      description: t("faq.features.offlineSupportDesc"),
      status: "planned",
      priority: "medium",
      estimatedVersion: "v1.8",
      icon: <Zap className="h-5 w-5" />,
    },
    {
      id: "dark-mode",
      title: t("faq.features.darkMode"),
      description: t("faq.features.darkModeDesc"),
      status: "planned",
      priority: "medium",
      estimatedVersion: "v1.7",
      icon: <Star className="h-5 w-5" />,
    },
    {
      id: "mobile-apps",
      title: t("faq.features.mobileApps"),
      description: t("faq.features.mobileAppsDesc"),
      status: "planned",
      priority: "high",
      estimatedVersion: "v2.1",
      icon: <Smartphone className="h-5 w-5" />,
    },
    {
      id: "ai-recommendations",
      title: t("faq.features.aiRecommendations"),
      description: t("faq.features.aiRecommendationsDesc"),
      status: "planned",
      priority: "low",
      estimatedVersion: "v2.5",
      icon: <Lightbulb className="h-5 w-5" />,
    },
    {
      id: "advanced-search",
      title: t("faq.features.advancedSearch"),
      description: t("faq.features.advancedSearchDesc"),
      status: "in-progress",
      priority: "medium",
      estimatedVersion: "v1.6",
      icon: <Code className="h-5 w-5" />,
    },
    {
      id: "pwa-features",
      title: t("faq.features.pwaFeatures"),
      description: t("faq.features.pwaFeaturesDesc"),
      status: "planned",
      priority: "medium",
      estimatedVersion: "v1.9",
      icon: <Globe className="h-5 w-5" />,
    },
    {
      id: "multi-language",
      title: t("faq.features.multiLanguage"),
      description: t("faq.features.multiLanguageDesc"),
      status: "planned",
      priority: "low",
      estimatedVersion: "v2.2",
      icon: <MessageSquare className="h-5 w-5" />,
    },
  ];

  const changelog: ChangelogEntry[] = [
    {
      version: "v1.5.0",
      date: "2024-12-19",
      type: "feature",
      changes: [
        "Added complete footer with FAQ and changelog",
        "Improved homepage for vehicle marketplace",
        "Added translations for all new features",
      ],
    },
    {
      version: "v1.4.0",
      date: "2024-12-18",
      type: "feature",
      changes: [
        "Implemented GDPR compliance system",
        "Added cookie banner and privacy settings",
        "Created community feedback system",
      ],
    },
    {
      version: "v1.3.0",
      date: "2024-12-17",
      type: "feature",
      changes: [
        "Added virtual scrolling for long lists",
        "Implemented lazy loading for all routes",
        "Optimized bundle size with code splitting",
      ],
    },
    {
      version: "v1.2.0",
      date: "2024-12-16",
      type: "feature",
      changes: [
        "Added file upload system with validation",
        "Implemented image optimization",
        "Created malware scanner service",
      ],
    },
    {
      version: "v1.1.0",
      date: "2024-12-15",
      type: "feature",
      changes: [
        "Added vehicle marketplace",
        "Implemented job management system",
        "Created community and messaging",
      ],
    },
    {
      version: "v1.0.0",
      date: "2024-12-14",
      type: "feature",
      changes: [
        "First public version of Backpacker Portal",
        "Basic authentication and user profiles",
        "Hosted backend with authentication and database",
      ],
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-800 bg-green-100";
      case "in-progress":
        return "text-blue-800 bg-blue-100";
      case "planned":
        return "text-yellow-800 bg-yellow-100";
      default:
        return "text-gray-800 bg-gray-100";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "text-red-800 bg-red-100";
      case "medium":
        return "text-yellow-800 bg-yellow-100";
      case "low":
        return "text-green-800 bg-green-100";
      default:
        return "text-gray-800 bg-gray-100";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "feature":
        return "text-blue-800 bg-blue-100";
      case "improvement":
        return "text-green-800 bg-green-100";
      case "bugfix":
        return "text-red-800 bg-red-100";
      case "breaking":
        return "text-purple-800 bg-purple-100";
      default:
        return "text-gray-800 bg-gray-100";
    }
  };

  return (
    <FAQPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="mb-4 font-bold text-4xl text-gray-900 md:text-5xl">
              {t("faq.page.heading", "FAQ")}
            </h1>
            <p className="mx-auto max-w-3xl text-gray-600 text-xl">
              {t("faq.page.subtitle")}
            </p>
          </div>

          {/* Category Tabs */}
          <div className="mb-8 flex justify-center">
            <div className="flex space-x-1 rounded-lg bg-white p-1 shadow-sm">
              {[
                {
                  key: "general",
                  label: t("faq.categories.general"),
                },
                { key: "future", label: t("faq.categories.future") },
                {
                  key: "technical",
                  label: t("faq.categories.technical"),
                },
              ].map((category) => (
                <button
                  className={`rounded-md px-4 py-2 font-medium text-sm transition-colors ${
                    selectedCategory === category.key
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                  key={category.key}
                  onClick={() =>
                    setSelectedCategory(
                      category.key as "general" | "future" | "technical"
                    )
                  }
                  type="button"
                >
                  {category.label}
                </button>
              ))}
            </div>
          </div>

          {/* FAQ Content */}
          <div className="mb-16">
            <div className="grid gap-6 md:grid-cols-2">
              {faqData
                .filter((item) => item.category === selectedCategory)
                .map((item) => (
                  <div
                    className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
                    key={item.id}
                  >
                    <h3 className="mb-3 font-semibold text-gray-900 text-lg">
                      {item.question}
                    </h3>
                    <p className="text-gray-600 leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                ))}
            </div>
          </div>

          {/* Future Features */}
          <div className="mb-16">
            <div className="mb-8 text-center">
              <h2 className="mb-4 font-bold text-3xl text-gray-900">
                {t("faq.futureFeatures.title")}
              </h2>
              <p className="mx-auto max-w-2xl text-gray-600 text-xl">
                {t("faq.futureFeatures.subtitle")}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {futureFeatures.map((feature) => (
                <div
                  className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                  key={feature.id}
                >
                  <div className="mb-4 flex items-center gap-3">
                    <div className="text-blue-600">{feature.icon}</div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {feature.title}
                      </h3>
                      <div className="flex gap-2">
                        <span
                          className={`rounded-full px-2 py-1 font-medium text-xs ${getStatusColor(
                            feature.status
                          )}`}
                        >
                          {t(`faq.status.${feature.status}`)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-1 font-medium text-xs ${getPriorityColor(
                            feature.priority
                          )}`}
                        >
                          {t(`faq.priority.${feature.priority}`)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="mb-4 text-gray-600 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      {t("faq.features.estimatedVersion")}:{" "}
                      {feature.estimatedVersion}
                    </span>
                    <Clock className="h-4 w-4 text-gray-400" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Changelog Button */}
          <div className="text-center">
            <Button
              className="bg-gray-800 hover:bg-gray-900"
              onClick={() => setShowChangelog(true)}
              size="lg"
            >
              <History className="mr-2 h-5 w-5" />
              {t("faq.viewChangelog")}
            </Button>
          </div>

          {/* Changelog Modal */}
          <Modal
            onClose={() => setShowChangelog(false)}
            open={showChangelog}
            title="Changelog"
          >
            <div className="max-h-96 space-y-6 overflow-y-auto">
              {changelog.map((entry) => (
                <div
                  className="border-gray-200 border-b pb-4 last:border-b-0"
                  key={entry.version}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-gray-900 text-lg">
                        {entry.version}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-1 font-medium text-xs ${getTypeColor(
                          entry.type
                        )}`}
                      >
                        {t(`faq.changelog.${entry.type}`)}
                      </span>
                    </div>
                    <span className="text-gray-500 text-sm">{entry.date}</span>
                  </div>
                  <ul className="space-y-1">
                    {entry.changes.map((change) => (
                      <li
                        className="flex items-start gap-2 text-gray-600 text-sm"
                        key={`change-${generateId()}`}
                      >
                        <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                        {change}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Modal>
        </div>
      </div>
    </FAQPageSEO>
  );
};

export default FAQPage;
