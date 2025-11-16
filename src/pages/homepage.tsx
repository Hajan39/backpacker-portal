import { useNavigate } from '@tanstack/react-router';
import { Button } from '@ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import {
  ArrowRight,
  Briefcase,
  Car,
  MessageCircle,
  Search,
  ShoppingBag,
  Star,
  UserPlus,
  Users,
  Package,
  Globe,
  Map,
} from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { SEOWrapper } from '../components/seo/seo-wrapper';
import { useAuth } from '@/contexts/auth/auth-context';

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const handleExploreListings = useCallback(() => {
    navigate({ to: '/marketplace/jobs' });
  }, [navigate]);

  const handleRegister = useCallback(() => {
    navigate({ to: '/auth/register' });
  }, [navigate]);

  // "Jak to funguje" kroky
  const howItWorks = [
    {
      icon: <Search className="h-8 w-8" />,
      title: t('homepage.howItWorks.step1.title'),
      description: t('homepage.howItWorks.step1.description'),
    },
    {
      icon: <UserPlus className="h-8 w-8" />,
      title: t('homepage.howItWorks.step2.title'),
      description: t('homepage.howItWorks.step2.description'),
    },
    {
      icon: <MessageCircle className="h-8 w-8" />,
      title: t('homepage.howItWorks.step3.title'),
      description: t('homepage.howItWorks.step3.description'),
    },
    {
      icon: <Package className="h-8 w-8" />,
      title: t('homepage.howItWorks.step4.title'),
      description: t('homepage.howItWorks.step4.description'),
    },
  ];

  // "Co získáš" funkce
  const benefits = [
    {
      icon: <Globe className="h-6 w-6" />,
      title: t('homepage.benefits.jobs.title'),
      description: t('homepage.benefits.jobs.description'),
    },
    {
      icon: <Car className="h-6 w-6" />,
      title: t('homepage.benefits.marketplace.title'),
      description: t('homepage.benefits.marketplace.description'),
    },
    {
      icon: <Package className="h-6 w-6" />,
      title: t('homepage.benefits.inventory.title'),
      description: t('homepage.benefits.inventory.description'),
    },
    {
      icon: <MessageCircle className="h-6 w-6" />,
      title: t('homepage.benefits.messages.title'),
      description: t('homepage.benefits.messages.description'),
    },
    {
      icon: <Star className="h-6 w-6" />,
      title: t('homepage.benefits.reputation.title'),
      description: t('homepage.benefits.reputation.description'),
    },
  ];

  return (
    <SEOWrapper
      description={t('homepage.seo.description')}
      keywords={[
        'backpacker portal',
        'travel jobs',
        'vehicle marketplace',
        'travel community',
        'backpacking equipment',
        'travelers marketplace',
        'work abroad',
        'camper van',
      ]}
      ogImage="/images/backpacker.webp"
      ogType="website"
      title={t('homepage.seo.title')}
    >
      <div className="min-h-screen">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-teal-500 to-green-500">
          {/* Animated background elements */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 left-10 animate-float">
              <Map className="h-16 w-16 text-white" />
            </div>
            <div className="absolute top-20 right-20 animate-float-delayed">
              <Globe className="h-20 w-20 text-white" />
            </div>
            <div className="absolute bottom-20 left-1/4 animate-float">
              <ShoppingBag className="h-14 w-14 text-white" />
            </div>
            <div className="absolute bottom-10 right-1/4 animate-float-delayed">
              <Users className="h-18 w-18 text-white" />
            </div>
          </div>

          {/* Hero content */}
          <div className="relative mx-auto max-w-6xl px-4 py-24 text-center lg:py-32">
            {/* Main heading */}
            <h1 className="mb-6 font-bold text-5xl text-white drop-shadow-lg lg:text-6xl">
              {t('homepage.hero.title')}
            </h1>

            {/* Subtitle */}
            <p className="mx-auto mb-4 max-w-3xl text-white/90 text-xl drop-shadow-md leading-relaxed">
              {t('homepage.hero.subtitle')}
            </p>

            <p className="mx-auto mb-10 max-w-2xl text-white/80 text-lg drop-shadow-md">
              {t('homepage.hero.note')}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
              <Button
                onClick={handleExploreListings}
                size="lg"
                className="bg-white text-blue-600 hover:bg-gray-100 shadow-xl hover:shadow-2xl transition-all hover:scale-105"
              >
                <Search className="mr-2 h-5 w-5" />
                {t('homepage.hero.exploreButton')}
              </Button>
              {!currentUser && (
                <Button
                  onClick={handleRegister}
                  size="lg"
                  variant="outline"
                  className="border-white bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 shadow-xl hover:shadow-2xl transition-all hover:scale-105"
                >
                  <UserPlus className="mr-2 h-5 w-5" />
                  {t('homepage.hero.joinButton')}
                </Button>
              )}
            </div>
          </div>

          {/* Wave divider */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg
              className="w-full h-16 text-white"
              viewBox="0 0 1440 74"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="none"
            >
              <path
                d="M0 74V0C240 49.3333 480 74 720 74C960 74 1200 49.3333 1440 0V74H0Z"
                fill="currentColor"
              />
            </svg>
          </div>
        </section>

        {/* Jak to funguje Section */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="mb-4 font-bold text-3xl text-gray-900">
                {t('homepage.howItWorks.title')}
              </h2>
            </div>

            {/* Steps */}
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
              {howItWorks.map((step, index) => (
                <div
                  className="relative text-center group"
                  key={`how-it-works-${index}`}
                >
                  {/* Step number */}
                  <div className="absolute -top-4 -left-4 w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-teal-500 text-white flex items-center justify-center font-bold text-xl shadow-lg z-10">
                    {index + 1}
                  </div>

                  {/* Icon */}
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-teal-500 text-white shadow-lg group-hover:shadow-xl transition-all group-hover:scale-110">
                    {step.icon}
                  </div>

                  {/* Content */}
                  <h3 className="mb-3 font-bold text-gray-900 text-lg">
                    {step.title}
                  </h3>
                  <p className="text-gray-600 text-sm">{step.description}</p>
                </div>
              ))}
            </div>

            {/* Example section */}
            <div className="mt-16 max-w-4xl mx-auto">
              <div className="bg-gradient-to-br from-blue-50 to-teal-50 rounded-2xl p-8 border-2 border-blue-100">
                <p className="text-gray-700 text-lg leading-relaxed text-center mb-6">
                  {t('homepage.howItWorks.example.intro')}
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <Briefcase className="h-6 w-6 text-blue-600 flex-shrink-0 mt-1" />
                    <div>
                      <p className="font-semibold text-gray-900">{t('homepage.howItWorks.example.step1')}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <ShoppingBag className="h-6 w-6 text-green-600 flex-shrink-0 mt-1" />
                    <div>
                      <p className="font-semibold text-gray-900">{t('homepage.howItWorks.example.step2')}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Car className="h-6 w-6 text-purple-600 flex-shrink-0 mt-1" />
                    <div>
                      <p className="font-semibold text-gray-900">{t('homepage.howItWorks.example.step3')}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MessageCircle className="h-6 w-6 text-orange-600 flex-shrink-0 mt-1" />
                    <div>
                      <p className="font-semibold text-gray-900">{t('homepage.howItWorks.example.step4')}</p>
                    </div>
                  </div>
                </div>
                <p className="text-gray-700 text-center mt-6 font-medium">
                  {t('homepage.howItWorks.example.outro')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Co získáš Section */}
        <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="mb-4 font-bold text-3xl text-gray-900">
                {t('homepage.benefits.title')}
              </h2>
            </div>

            {/* Benefits Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
              {benefits.map((benefit, index) => (
                <Card
                  className="group border-2 hover:border-blue-300 transition-all hover:shadow-xl hover:scale-105"
                  key={`benefit-${index}`}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-teal-500 text-white shadow-md">
                        {benefit.icon}
                      </div>
                      <span className="text-lg">{benefit.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">{benefit.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-teal-500 to-green-500 py-24">
          {/* Background decoration */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 right-10 animate-float">
              <Globe className="h-24 w-24 text-white" />
            </div>
            <div className="absolute bottom-10 left-20 animate-float-delayed">
              <Map className="h-20 w-20 text-white" />
            </div>
          </div>

          <div className="relative mx-auto max-w-4xl px-4 text-center">
            <h2 className="mb-6 font-bold text-4xl text-white lg:text-5xl drop-shadow-lg">
              {t('homepage.finalCta.title')}
            </h2>
            <p className="mb-10 text-white/90 text-xl drop-shadow-md">
              {t('homepage.finalCta.subtitle')}
            </p>
            {!currentUser && (
              <Button
                onClick={handleRegister}
                size="lg"
                className="bg-white text-blue-600 hover:bg-gray-100 shadow-2xl hover:shadow-2xl transition-all hover:scale-110 text-lg px-8 py-6"
              >
                <UserPlus className="mr-2 h-6 w-6" />
                {t('homepage.finalCta.button')}
                <ArrowRight className="ml-2 h-6 w-6" />
              </Button>
            )}
            {currentUser && (
              <Button
                onClick={handleExploreListings}
                size="lg"
                className="bg-white text-blue-600 hover:bg-gray-100 shadow-2xl hover:shadow-2xl transition-all hover:scale-110 text-lg px-8 py-6"
              >
                <Search className="mr-2 h-6 w-6" />
                {t('homepage.hero.exploreButton')}
                <ArrowRight className="ml-2 h-6 w-6" />
              </Button>
            )}
          </div>
        </section>
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
