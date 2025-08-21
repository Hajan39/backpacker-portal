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
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FAQPageSEO } from '../seo/seo-wrapper';
import { Button } from '../ui/button';
import Modal from '../ui/modal';

type FAQItem = {
  id: string;
  question: string;
  answer: string;
  category: 'general' | 'future' | 'technical';
};

type FutureFeature = {
  id: string;
  title: string;
  description: string;
  status: 'planned' | 'in-progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  estimatedVersion: string;
  icon: React.ReactNode;
};

type ChangelogEntry = {
  version: string;
  date: string;
  changes: string[];
  type: 'feature' | 'improvement' | 'bugfix' | 'breaking';
};

const FAQPage: React.FC = () => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<
    'general' | 'future' | 'technical'
  >('general');
  const [showChangelog, setShowChangelog] = useState(false);

  const faqData: FAQItem[] = [
    {
      id: 'what-is',
      question: t('faq.general.whatIs', 'What is Backpacker Portal?'),
      answer: t(
        'faq.general.whatIsAnswer',
        'Backpacker Portal is a platform for travelers that connects people looking for jobs, buying and selling vehicles, and building community. The goal is to create a safe and useful environment for backpackers.'
      ),
      category: 'general',
    },
    {
      id: 'how-to-use',
      question: t('faq.general.howToUse', 'How to use the platform?'),
      answer: t(
        'faq.general.howToUseAnswer',
        'Register, create a profile and start browsing job offers, vehicles or join the community. All features are intuitive and easy to use.'
      ),
      category: 'general',
    },
    {
      id: 'safety',
      question: t('faq.general.safety', 'Is the platform safe?'),
      answer: t(
        'faq.general.safetyAnswer',
        'Yes, we use Firebase Authentication, GDPR compliance, cookie consent and other security measures. All data is encrypted and protected.'
      ),
      category: 'general',
    },
    {
      id: 'whats-next',
      question: t('faq.future.whatsNext', 'What features are you planning?'),
      answer: t(
        'faq.future.whatsNextAnswer',
        "We're planning vehicle rental, offline support, dark mode, PWA features, advanced search, AI recommendations and much more. Follow our development roadmap!"
      ),
      category: 'future',
    },
    {
      id: 'mobile-app',
      question: t('faq.future.mobileApp', 'Will there be a mobile app?'),
      answer: t(
        'faq.future.mobileAppAnswer',
        "Yes! We're planning native mobile apps for iOS and Android with push notifications, offline mode and better UX for mobile devices."
      ),
      category: 'future',
    },
    {
      id: 'languages',
      question: t('faq.future.languages', 'What languages do you support?'),
      answer: t(
        'faq.future.languagesAnswer',
        'Currently Czech and English. We plan to add Spanish, German, French and other European languages.'
      ),
      category: 'future',
    },
    {
      id: 'performance',
      question: t('faq.technical.performance', 'How is performance optimized?'),
      answer: t(
        'faq.technical.performanceAnswer',
        'We use lazy loading, code splitting, virtual scrolling, image optimization, caching and other modern techniques for maximum speed.'
      ),
      category: 'technical',
    },
    {
      id: 'tech-stack',
      question: t('faq.technical.techStack', 'What technologies do you use?'),
      answer: t(
        'faq.technical.techStackAnswer',
        'React 18, TypeScript, TanStack Router, Firebase, Tailwind CSS, Vite and other modern tools for the best performance and developer experience.'
      ),
      category: 'technical',
    },
  ];

  const futureFeatures: FutureFeature[] = [
    {
      id: 'vehicle-rental',
      title: t('faq.features.vehicleRental', 'Půjčování vozidel'),
      description: t(
        'faq.features.vehicleRentalDesc',
        'Rozšíření současného marketu o možnost půjčování vozidel na krátkodobé i dlouhodobé období s pojištěním a rating systémem.'
      ),
      status: 'planned',
      priority: 'high',
      estimatedVersion: 'v2.0',
      icon: <BookOpen className="h-5 w-5" />,
    },
    {
      id: 'offline-support',
      title: t('faq.features.offlineSupport', 'Offline podpora'),
      description: t(
        'faq.features.offlineSupportDesc',
        'Service Worker pro offline přístup k základním funkcím, synchronizace dat při obnovení připojení.'
      ),
      status: 'planned',
      priority: 'medium',
      estimatedVersion: 'v1.8',
      icon: <Zap className="h-5 w-5" />,
    },
    {
      id: 'dark-mode',
      title: t('faq.features.darkMode', 'Dark mode'),
      description: t(
        'faq.features.darkModeDesc',
        'Tmavý režim pro lepší čtení v noci a úsporu baterie na mobilních zařízeních.'
      ),
      status: 'planned',
      priority: 'medium',
      estimatedVersion: 'v1.7',
      icon: <Star className="h-5 w-5" />,
    },
    {
      id: 'mobile-apps',
      title: t('faq.features.mobileApps', 'Mobilní aplikace'),
      description: t(
        'faq.features.mobileAppsDesc',
        'Nativní aplikace pro iOS a Android s push notifikacemi a lepším UX.'
      ),
      status: 'planned',
      priority: 'high',
      estimatedVersion: 'v2.1',
      icon: <Smartphone className="h-5 w-5" />,
    },
    {
      id: 'ai-recommendations',
      title: t('faq.features.aiRecommendations', 'AI doporučení'),
      description: t(
        'faq.features.aiRecommendationsDesc',
        'Inteligentní doporučení prací, vozidel a cestovatelů na základě uživatelských preferencí a chování.'
      ),
      status: 'planned',
      priority: 'low',
      estimatedVersion: 'v2.5',
      icon: <Lightbulb className="h-5 w-5" />,
    },
    {
      id: 'advanced-search',
      title: t('faq.features.advancedSearch', 'Pokročilé vyhledávání'),
      description: t(
        'faq.features.advancedSearchDesc',
        'Full-text search, filtry podle lokace, ceny, dostupnosti a dalších kritérií.'
      ),
      status: 'in-progress',
      priority: 'medium',
      estimatedVersion: 'v1.6',
      icon: <Code className="h-5 w-5" />,
    },
    {
      id: 'pwa-features',
      title: t('faq.features.pwaFeatures', 'PWA funkce'),
      description: t(
        'faq.features.pwaFeaturesDesc',
        'Progressive Web App s instalací na domovskou obrazovku, offline mode a push notifikacemi.'
      ),
      status: 'planned',
      priority: 'medium',
      estimatedVersion: 'v1.9',
      icon: <Globe className="h-5 w-5" />,
    },
    {
      id: 'multi-language',
      title: t('faq.features.multiLanguage', 'Vícejazyčnost'),
      description: t(
        'faq.features.multiLanguageDesc',
        'Podpora pro španělštinu, němčinu, francouzštinu a další evropské jazyky.'
      ),
      status: 'planned',
      priority: 'low',
      estimatedVersion: 'v2.2',
      icon: <MessageSquare className="h-5 w-5" />,
    },
  ];

  const changelog: ChangelogEntry[] = [
    {
      version: 'v1.5.0',
      date: '2024-12-19',
      type: 'feature',
      changes: [
        'Přidána kompletní patička s FAQ a changelog',
        'Vylepšena homepage pro vehicle marketplace',
        'Přidány překlady pro všechny nové funkce',
      ],
    },
    {
      version: 'v1.4.0',
      date: '2024-12-18',
      type: 'feature',
      changes: [
        'Implementován GDPR compliance systém',
        'Přidán cookie banner a privacy settings',
        'Vytvořen community feedback systém',
      ],
    },
    {
      version: 'v1.3.0',
      date: '2024-12-17',
      type: 'feature',
      changes: [
        'Přidán virtual scrolling pro dlouhé seznamy',
        'Implementováno lazy loading pro všechny routes',
        'Optimalizován bundle size s code splitting',
      ],
    },
    {
      version: 'v1.2.0',
      date: '2024-12-16',
      type: 'feature',
      changes: [
        'Přidán file upload systém s validací',
        'Implementováno image optimization',
        'Vytvořen malware scanner service',
      ],
    },
    {
      version: 'v1.1.0',
      date: '2024-12-15',
      type: 'feature',
      changes: [
        'Přidán vehicle marketplace',
        'Implementován job management systém',
        'Vytvořena komunita a messaging',
      ],
    },
    {
      version: 'v1.0.0',
      date: '2024-12-14',
      type: 'feature',
      changes: [
        'První veřejná verze Backpacker Portal',
        'Základní autentifikace a uživatelské profily',
        'Firebase backend a hosting',
      ],
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-500 bg-green-100';
      case 'in-progress':
        return 'text-blue-500 bg-blue-100';
      case 'planned':
        return 'text-yellow-500 bg-yellow-100';
      default:
        return 'text-gray-500 bg-gray-100';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-500 bg-red-100';
      case 'medium':
        return 'text-yellow-500 bg-yellow-100';
      case 'low':
        return 'text-green-500 bg-green-100';
      default:
        return 'text-gray-500 bg-gray-100';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'feature':
        return 'text-blue-500 bg-blue-100';
      case 'improvement':
        return 'text-green-500 bg-green-100';
      case 'bugfix':
        return 'text-red-500 bg-red-100';
      case 'breaking':
        return 'text-purple-500 bg-purple-100';
      default:
        return 'text-gray-500 bg-gray-100';
    }
  };

  return (
    <FAQPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="mb-4 font-bold text-4xl text-gray-900 md:text-5xl">
              {t('faq.page.title', 'FAQ & Plány')}
            </h1>
            <p className="mx-auto max-w-3xl text-gray-600 text-xl">
              {t(
                'faq.page.subtitle',
                'Odpovědi na často kladené otázky a přehled plánovaných funkcí pro Backpacker Portal'
              )}
            </p>
          </div>

          {/* Category Tabs */}
          <div className="mb-8 flex justify-center">
            <div className="flex space-x-1 rounded-lg bg-white p-1 shadow-sm">
              {[
                {
                  key: 'general',
                  label: t('faq.categories.general', 'Obecné'),
                },
                { key: 'future', label: t('faq.categories.future', 'Budoucí') },
                {
                  key: 'technical',
                  label: t('faq.categories.technical', 'Technické'),
                },
              ].map((category) => (
                <button
                  className={`rounded-md px-4 py-2 font-medium text-sm transition-colors ${
                    selectedCategory === category.key
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  key={category.key}
                  onClick={() =>
                    setSelectedCategory(
                      category.key as 'general' | 'future' | 'technical'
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
                {t('faq.futureFeatures.title', 'Plánované funkce')}
              </h2>
              <p className="mx-auto max-w-2xl text-gray-600 text-xl">
                {t(
                  'faq.futureFeatures.subtitle',
                  'Co připravujeme pro budoucí verze Backpacker Portal'
                )}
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
                          {t(`faq.status.${feature.status}`, feature.status)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-1 font-medium text-xs ${getPriorityColor(
                            feature.priority
                          )}`}
                        >
                          {t(
                            `faq.priority.${feature.priority}`,
                            feature.priority
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="mb-4 text-gray-600 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      {t('faq.features.estimatedVersion', 'Verze')}:{' '}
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
              {t('faq.viewChangelog', 'Zobrazit Changelog')}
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
                        {t(`faq.changelog.${entry.type}`, entry.type)}
                      </span>
                    </div>
                    <span className="text-gray-500 text-sm">{entry.date}</span>
                  </div>
                  <ul className="space-y-1">
                    {entry.changes.map((change) => (
                      <li
                        className="flex items-start gap-2 text-gray-600 text-sm"
                        key={`change-${crypto.randomUUID()}`}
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
