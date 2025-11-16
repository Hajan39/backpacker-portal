import { useNavigate } from '@tanstack/react-router';
import { Badge } from '@ui/badge';
import { Button } from '@ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import { Input } from '@ui/input';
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
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { generateId } from '@/utils/utils';
import { HelpPageSEO } from '../../components/seo/seo-wrapper';

const HelpPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  const helpCategories = useMemo(
    () => [
      {
        id: 'getting-started',
        icon: <BookOpen className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.gettingStarted.title'),
        description: t('help.categories.gettingStarted.description'),
        color: 'bg-blue-50 border-blue-200',
      },
      {
        id: 'jobs',
        icon: <Briefcase className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.jobs.title'),
        description: t('help.categories.jobs.description'),
        color: 'bg-green-50 border-green-200',
      },
      {
        id: 'vehicles',
        icon: <Car className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.vehicles.title'),
        description: t('help.categories.vehicles.description'),
        color: 'bg-purple-50 border-purple-200',
      },
      {
        id: 'community',
        icon: <Users className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.community.title'),
        description: t('help.categories.community.description'),
        color: 'bg-orange-50 border-orange-200',
      },
      {
        id: 'communication',
        icon: <MessageSquare className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.communication.title'),
        description: t('help.categories.communication.description'),
        color: 'bg-pink-50 border-pink-200',
      },
      {
        id: 'account',
        icon: <HelpCircle className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.account.title'),
        description: t('help.categories.account.description'),
        color: 'bg-gray-50 border-gray-200',
      },
    ],
    [t]
  );

  const faqItems = useMemo(
    () => [
      {
        category: 'getting-started',
        question: t('help.faq.howToStart.question'),
        answer: t('help.faq.howToStart.answer'),
      },
      {
        category: 'getting-started',
        question: t('help.faq.registration.question'),
        answer: t('help.faq.registration.answer'),
      },
      {
        category: 'jobs',
        question: t('help.faq.jobSearch.question'),
        answer: t('help.faq.jobSearch.answer'),
      },
      {
        category: 'jobs',
        question: t('help.faq.jobApplication.question'),
        answer: t('help.faq.jobApplication.answer'),
      },
      {
        category: 'vehicles',
        question: t('help.faq.vehicleRental.question'),
        answer: t('help.faq.vehicleRental.answer'),
      },
      {
        category: 'vehicles',
        question: t('help.faq.vehiclePurchase.question'),
        answer: t('help.faq.vehiclePurchase.answer'),
      },
      {
        category: 'community',
        question: t('help.faq.communityJoin.question'),
        answer: t('help.faq.communityJoin.answer'),
      },
      {
        category: 'communication',
        question: t('help.faq.messaging.question'),
        answer: t('help.faq.messaging.answer'),
      },
      {
        category: 'account',
        question: t('help.faq.profileEdit.question'),
        answer: t('help.faq.profileEdit.answer'),
      },
      {
        category: 'account',
        question: t('help.faq.passwordChange.question'),
        answer: t('help.faq.passwordChange.answer'),
      },
    ],
    [t]
  );

  const guides = [
    {
      title: t('help.guides.profile.title'),
      description: t('help.guides.profile.description'),
      link: '#',
    },
    {
      title: t('help.guides.jobSearch.title'),
      description: t('help.guides.jobSearch.description'),
      link: '#',
    },
    {
      title: t('help.guides.safety.title'),
      description: t('help.guides.safety.description'),
      link: '#',
    },
  ];

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  }, []);

  const handleContactSupport = useCallback(() => {
    navigate({ to: '/info/contact' });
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
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="container mx-auto px-4 py-16">
            <div className="mx-auto max-w-4xl text-center">
              <Badge
                className="mb-4 bg-white text-primary-800"
                variant="secondary"
              >
                {t('help.hero.badge')}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t('help.hero.title')}
              </h1>
              <p className="text-primary-100 text-xl md:text-2xl">
                {t('help.hero.subtitle')}
              </p>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-16">
          {/* Search */}
          <div className="mx-auto mb-12 max-w-2xl">
            <div className="relative">
              <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 transform text-gray-400" />
              <Input
                className="py-3 pr-4 pl-10 text-lg"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('help.search.placeholder')}
                type="text"
                value={searchQuery}
              />
            </div>
          </div>

          {/* Help Categories */}
          <div className="mb-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {helpCategories.map((category) => (
              <Card
                className={`cursor-pointer border-2 transition-shadow hover:shadow-lg ${category.color}`}
                key={category.id}
                onClick={() => toggleSection(category.id)}
              >
                <CardContent className="p-6">
                  <div className="mb-4 flex items-center justify-between">
                    {category.icon}
                    {expandedSections[category.id] ? (
                      <ChevronDown className="h-5 w-5 text-gray-500" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-gray-500" />
                    )}
                  </div>
                  <h3 className="mb-2 font-semibold text-gray-900 text-lg">
                    {category.title}
                  </h3>
                  <p className="text-gray-600 text-sm">
                    {category.description}
                  </p>
                </CardContent>
              </Card>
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
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-3">
                          {category.icon}
                          {category.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {items.map((item) => (
                            <div
                              className="border-gray-200 border-b pb-4 last:border-b-0"
                              key={`help-item-${generateId()}`}
                            >
                              <h4 className="mb-2 font-medium text-gray-900">
                                {item.question}
                              </h4>
                              <p className="text-gray-600 text-sm">
                                {item.answer}
                              </p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              );
            })}
          </div>

          {/* Guides Section */}
          <div className="mt-16">
            <h2 className="mb-8 text-center font-bold text-3xl text-gray-900">
              {t('help.guides.title')}
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {guides.map((guide) => (
                <Card
                  className="transition-shadow hover:shadow-lg"
                  key={`guide-${generateId()}`}
                >
                  <CardContent className="p-6">
                    <h3 className="mb-3 font-semibold text-gray-900 text-lg">
                      {guide.title}
                    </h3>
                    <p className="mb-4 text-gray-600">{guide.description}</p>
                    <Button className="w-full" variant="outline">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      {t('help.guides.readMore')}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Contact Support */}
          <div className="mt-16 text-center">
            <Card className="mx-auto max-w-2xl">
              <CardContent className="p-8">
                <h3 className="mb-4 font-bold text-2xl text-gray-900">
                  {t('help.contact.title')}
                </h3>
                <p className="mb-6 text-gray-600">
                  {t('help.contact.description')}
                </p>
                <Button onClick={handleContactSupport} size="lg">
                  {t('help.contact.button')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </HelpPageSEO>
  );
};

export default HelpPage;
