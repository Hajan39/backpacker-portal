import { useNavigate } from '@tanstack/react-router';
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
import { HelpPageSEO } from '../seo/seo-wrapper';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';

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
        title: t('help.categories.gettingStarted.title', 'Getting Started'),
        description: t(
          'help.categories.gettingStarted.description',
          'Basic information about using the platform'
        ),
        color: 'bg-blue-50 border-blue-200',
      },
      {
        id: 'jobs',
        icon: <Briefcase className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.jobs.title', 'Jobs'),
        description: t(
          'help.categories.jobs.description',
          'How to find and get jobs'
        ),
        color: 'bg-green-50 border-green-200',
      },
      {
        id: 'vehicles',
        icon: <Car className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.vehicles.title', 'Vehicles'),
        description: t(
          'help.categories.vehicles.description',
          'Vehicle rental and purchase'
        ),
        color: 'bg-purple-50 border-purple-200',
      },
      {
        id: 'community',
        icon: <Users className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.community.title', 'Community'),
        description: t(
          'help.categories.community.description',
          'Connecting with other travelers'
        ),
        color: 'bg-orange-50 border-orange-200',
      },
      {
        id: 'communication',
        icon: <MessageSquare className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.communication.title', 'Communication'),
        description: t(
          'help.categories.communication.description',
          'Messages and notifications'
        ),
        color: 'bg-pink-50 border-pink-200',
      },
      {
        id: 'account',
        icon: <HelpCircle className="h-6 w-6 text-primary-600" />,
        title: t('help.categories.account.title', 'Account and Settings'),
        description: t(
          'help.categories.account.description',
          'Profile management and settings'
        ),
        color: 'bg-gray-50 border-gray-200',
      },
    ],
    [t]
  );

  const faqItems = useMemo(
    () => [
      {
        category: 'getting-started',
        question: t(
          'help.faq.howToStart.question',
          'Jak začít používat BackpackerPortal?'
        ),
        answer: t(
          'help.faq.howToStart.answer',
          'Zaregistrujte se, vytvořte profil a začněte procházet nabídky práce, vozidel nebo se připojte ke komunitě cestovatelů.'
        ),
      },
      {
        category: 'getting-started',
        question: t('help.faq.registration.question', 'Je registrace zdarma?'),
        answer: t(
          'help.faq.registration.answer',
          'Ano, základní registrace je zcela zdarma. Některé prémiové funkce mohou být placené.'
        ),
      },
      {
        category: 'jobs',
        question: t(
          'help.faq.jobSearch.question',
          'Jak najít práci v zahraničí?'
        ),
        answer: t(
          'help.faq.jobSearch.answer',
          'Použijte vyhledávání podle lokace, typu práce a dalších kritérií. Kontaktujte zaměstnavatele přímo přes platformu.'
        ),
      },
      {
        category: 'jobs',
        question: t(
          'help.faq.jobApplication.question',
          'Jak se přihlásit na práci?'
        ),
        answer: t(
          'help.faq.jobApplication.answer',
          "Klikněte na nabídku práce, přečtěte si detaily a použijte tlačítko 'Kontaktovat' pro spojení s zaměstnavatelem."
        ),
      },
      {
        category: 'vehicles',
        question: t(
          'help.faq.vehicleRental.question',
          'Jak si pronajmout vozidlo?'
        ),
        answer: t(
          'help.faq.vehicleRental.answer',
          'Procházejte dostupná vozidla, kontaktujte majitele a domluvte si podmínky pronájmu.'
        ),
      },
      {
        category: 'vehicles',
        question: t(
          'help.faq.vehiclePurchase.question',
          'Můžu si koupit vozidlo přes platformu?'
        ),
        answer: t(
          'help.faq.vehiclePurchase.answer',
          'Ano, některá vozidla jsou nabízena k prodeji. Vždy si ověřte detaily s majitelem.'
        ),
      },
      {
        category: 'community',
        question: t(
          'help.faq.communityJoin.question',
          'Jak se připojit ke komunitě?'
        ),
        answer: t(
          'help.faq.communityJoin.answer',
          'Vytvořte profil, přidejte se ke skupinám podle vašich zájmů a začněte komunikovat s ostatními.'
        ),
      },
      {
        category: 'communication',
        question: t(
          'help.faq.messaging.question',
          'Jak poslat zprávu jinému uživateli?'
        ),
        answer: t(
          'help.faq.messaging.answer',
          "Přejděte na profil uživatele a použijte tlačítko 'Poslat zprávu' nebo jděte do sekce Zprávy."
        ),
      },
      {
        category: 'account',
        question: t(
          'help.faq.profileEdit.question',
          'Jak upravit svůj profil?'
        ),
        answer: t(
          'help.faq.profileEdit.answer',
          'Jděte do Nastavení > Profil a upravte své údaje, fotografie a preference.'
        ),
      },
      {
        category: 'account',
        question: t('help.faq.passwordChange.question', 'Jak změnit heslo?'),
        answer: t(
          'help.faq.passwordChange.answer',
          'V Nastavení > Bezpečnost můžete změnit své heslo nebo nastavit dvoufaktorovou autentizaci.'
        ),
      },
    ],
    [t]
  );

  const guides = [
    {
      title: t('help.guides.profile.title', 'Vytvoření perfektního profilu'),
      description: t(
        'help.guides.profile.description',
        'Naučte se, jak vytvořit atraktivní profil, který zaujme zaměstnavatele a komunitu.'
      ),
      link: '#',
    },
    {
      title: t('help.guides.jobSearch.title', 'Průvodce hledáním práce'),
      description: t(
        'help.guides.jobSearch.description',
        'Tipy a triky pro efektivní hledání práce v zahraničí.'
      ),
      link: '#',
    },
    {
      title: t('help.guides.safety.title', 'Bezpečnost při cestování'),
      description: t(
        'help.guides.safety.description',
        'Důležité informace o bezpečnosti při práci a cestování v zahraničí.'
      ),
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
                {t('help.hero.badge', 'Nápověda')}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t('help.hero.title', 'Jak vám můžeme pomoci?')}
              </h1>
              <p className="text-primary-100 text-xl md:text-2xl">
                {t(
                  'help.hero.subtitle',
                  'Najděte odpovědi na vaše otázky a naučte se používat BackpackerPortal'
                )}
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
                placeholder={t(
                  'help.search.placeholder',
                  'Hledejte v nápovědě...'
                )}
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
                              key={`help-item-${crypto.randomUUID()}`}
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
              {t('help.guides.title', 'Uživatelské průvodce')}
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {guides.map((guide) => (
                <Card
                  className="transition-shadow hover:shadow-lg"
                  key={`guide-${crypto.randomUUID()}`}
                >
                  <CardContent className="p-6">
                    <h3 className="mb-3 font-semibold text-gray-900 text-lg">
                      {guide.title}
                    </h3>
                    <p className="mb-4 text-gray-600">{guide.description}</p>
                    <Button className="w-full" variant="outline">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      {t('help.guides.readMore', 'Přečíst více')}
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
                  {t('help.contact.title', 'Nenašli jste odpověď?')}
                </h3>
                <p className="mb-6 text-gray-600">
                  {t(
                    'help.contact.description',
                    'Náš tým podpory je tu pro vás. Kontaktujte nás a my vám rádi pomůžeme.'
                  )}
                </p>
                <Button onClick={handleContactSupport} size="lg">
                  {t('help.contact.button', 'Kontaktovat podporu')}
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
