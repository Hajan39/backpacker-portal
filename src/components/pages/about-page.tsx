import {
  Briefcase,
  Car,
  Eye,
  Globe,
  Heart,
  Shield,
  Target,
  Users,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AboutPageSEO } from '../seo/seo-wrapper';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

const AboutPage: React.FC = () => {
  const { t } = useTranslation();

  const features = [
    {
      icon: <Briefcase className="h-8 w-8 text-primary-600" />,
      title: t('about.features.jobs.title', 'Jobs Around the World'),
      description: t(
        'about.features.jobs.description',
        'Find work abroad that allows you to travel and earn money.'
      ),
    },
    {
      icon: <Car className="h-8 w-8 text-primary-600" />,
      title: t('about.features.vehicles.title', 'Vehicles for Travelers'),
      description: t(
        'about.features.vehicles.description',
        'Rent or buy a vehicle for your adventure.'
      ),
    },
    {
      icon: <Users className="h-8 w-8 text-primary-600" />,
      title: t('about.features.community.title', 'Traveler Community'),
      description: t(
        'about.features.community.description',
        'Connect with other travelers and share experiences.'
      ),
    },
    {
      icon: <Shield className="h-8 w-8 text-primary-600" />,
      title: t('about.features.safety.title', 'Safety and Trust'),
      description: t(
        'about.features.safety.description',
        'Verified profiles and security measures for all users.'
      ),
    },
  ];

  const stats = [
    {
      icon: <Globe className="h-6 w-6 text-primary-600" />,
      value: '50+',
      label: t('about.stats.countries', 'Countries'),
    },
    {
      icon: <Users className="h-6 w-6 text-primary-600" />,
      value: '10,000+',
      label: t('about.stats.users', 'Users'),
    },
    {
      icon: <Briefcase className="h-6 w-6 text-primary-600" />,
      value: '5,000+',
      label: t('about.stats.jobs', 'Job Offers'),
    },
    {
      icon: <Car className="h-6 w-6 text-primary-600" />,
      value: '2,000+',
      label: t('about.stats.vehicles', 'Vehicles'),
    },
  ];

  const values = [
    {
      icon: <Heart className="h-6 w-6 text-primary-600" />,
      title: t('about.values.passion.title', 'Passion for Travel'),
      description: t(
        'about.values.passion.description',
        'We understand the desire for adventure and new experiences.'
      ),
    },
    {
      icon: <Target className="h-6 w-6 text-primary-600" />,
      title: t('about.values.quality.title', 'Service Quality'),
      description: t(
        'about.values.quality.description',
        'We provide only verified and quality offers.'
      ),
    },
    {
      icon: <Eye className="h-6 w-6 text-primary-600" />,
      title: t('about.values.transparency.title', 'Transparency'),
      description: t(
        'about.values.transparency.description',
        'All information is clear and understandable.'
      ),
    },
    {
      icon: <Zap className="h-6 w-6 text-primary-600" />,
      title: t('about.values.innovation.title', 'Innovation'),
      description: t(
        'about.values.innovation.description',
        'We continuously improve our platform based on user needs.'
      ),
    },
  ];

  return (
    <AboutPageSEO>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="container mx-auto px-4 py-16">
            <div className="mx-auto max-w-4xl text-center">
              <Badge
                className="mb-4 bg-white text-primary-800"
                variant="secondary"
              >
                {t('about.hero.badge', 'O nás')}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t('about.hero.title', 'BackpackerPortal')}
              </h1>
              <p className="mb-8 text-primary-100 text-xl md:text-2xl">
                {t(
                  'about.hero.subtitle',
                  'Vaše brána k práci, vozidlům a komunitě cestovatelů po celém světě'
                )}
              </p>
              <p className="text-lg text-primary-200">
                {t(
                  'about.hero.description',
                  'Spojujeme cestovatele s příležitostmi, které mění životy a otevírají nové obzory.'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Mission Section */}
        <div className="container mx-auto px-4 py-16">
          <div className="mx-auto mb-16 max-w-3xl text-center">
            <h2 className="mb-6 font-bold text-3xl text-gray-900 md:text-4xl">
              {t('about.mission.title', 'Naše mise')}
            </h2>
            <p className="text-gray-600 text-lg">
              {t(
                'about.mission.description',
                'Chceme umožnit každému cestovateli najít práci, dopravu a komunitu kdekoli na světě. Věříme, že cestování by mělo být dostupné, bezpečné a obohacující pro všechny.'
              )}
            </p>
          </div>

          {/* Features Grid */}
          <div className="mb-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <Card
                className="text-center transition-shadow hover:shadow-lg"
                key={`feature-${feature.title}-${feature.description}`}
              >
                <CardHeader>
                  <div className="mx-auto mb-4">{feature.icon}</div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Stats Section */}
          <div className="mb-16 rounded-2xl bg-white p-8 shadow-lg">
            <h3 className="mb-8 text-center font-bold text-2xl text-gray-900">
              {t('about.stats.title', 'Naše čísla')}
            </h3>
            <div className="grid gap-8 md:grid-cols-4">
              {stats.map((stat, index) => (
                <div
                  className="text-center"
                  key={`stat-${index}-${stat.label}`}
                >
                  <div className="mb-3 flex justify-center">{stat.icon}</div>
                  <div className="mb-2 font-bold text-3xl text-primary-600">
                    {stat.value}
                  </div>
                  <div className="text-gray-600">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Values Section */}
          <div className="mb-16 text-center">
            <h3 className="mb-8 font-bold text-3xl text-gray-900">
              {t('about.values.title', 'Naše hodnoty')}
            </h3>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {values.map((value, index) => (
                <Card
                  className="text-center transition-shadow hover:shadow-lg"
                  key={`value-${index}-${value.title}`}
                >
                  <CardHeader>
                    <div className="mx-auto mb-4">{value.icon}</div>
                    <CardTitle className="text-lg">{value.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Story Section */}
          <div className="rounded-2xl bg-white p-8 shadow-lg">
            <div className="mx-auto max-w-4xl text-center">
              <h3 className="mb-6 font-bold text-3xl text-gray-900">
                {t('about.story.title', 'Náš příběh')}
              </h3>
              <p className="mb-6 text-gray-600 text-lg">
                {t(
                  'about.story.description',
                  'BackpackerPortal vznikl z touhy po tom, aby cestování bylo dostupnější a jednodušší. Jako bývalí cestovatelé jsme zažili problémy s hledáním práce, dopravy a spojení s místní komunitou.'
                )}
              </p>
              <p className="text-gray-600 text-lg">
                {t(
                  'about.story.vision',
                  'Dnes budujeme platformu, která tyto problémy řeší a umožňuje každému cestovateli žít svůj sen o dobrodružství a objevování.'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AboutPageSEO>
  );
};

export default AboutPage;
