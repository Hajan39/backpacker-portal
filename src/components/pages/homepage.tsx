import { useNavigate } from '@tanstack/react-router';
import { Button } from '@ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import { ArrowRight, Briefcase, Car, MapPin, Star, Users } from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { SEOWrapper } from '../seo/seo-wrapper';

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleGetStarted = useCallback(() => {
    navigate({ to: '/' });
  }, [navigate]);

  const handleExploreJobs = useCallback(() => {
    navigate({ to: '/marketplace/jobs' });
  }, [navigate]);

  const handleExploreVehicles = useCallback(() => {
    navigate({
      to: '/marketplace/vehicles',
    });
  }, [navigate]);

  const handleJoinCommunity = useCallback(() => {
    navigate({ to: '/community' });
  }, [navigate]);

  const features = [
    {
      icon: <Briefcase className="h-8 w-8 text-primary-600" />,
      title: t('homepage.features.jobs.title'),
      description: t('homepage.features.jobs.description'),
    },
    {
      icon: <Car className="h-8 w-8 text-primary-600" />,
      title: t('homepage.features.vehicles.title'),
      description: t('homepage.features.vehicles.description'),
    },
    {
      icon: <Users className="h-8 w-8 text-primary-600" />,
      title: t('homepage.features.community.title'),
      description: t('homepage.features.community.description'),
    },
  ];

  const stats = [
    { number: '10k+', label: t('homepage.stats.users.label') },
    { number: '5k+', label: t('homepage.stats.jobs.label') },
    { number: '2k+', label: t('homepage.stats.vehicles.label') },
  ];

  const values = [
    {
      icon: <Star className="h-6 w-6 text-yellow-500" />,
      title: t('homepage.values.trust.title'),
      description: t('homepage.values.trust.description'),
    },
    {
      icon: <MapPin className="h-6 w-6 text-blue-500" />,
      title: t('homepage.values.global.title'),
      description: t('homepage.values.global.description'),
    },
  ];

  const testimonials = [
    {
      name: 'Sarah Johnson',
      location: t('homepage.testimonials.sarah.location'),
      text: t('homepage.testimonials.sarah.text'),
      rating: 5,
    },
    {
      name: 'Miguel Rodriguez',
      location: t('homepage.testimonials.miguel.location'),
      text: t('homepage.testimonials.miguel.text'),
      rating: 5,
    },
    {
      name: 'Emma Chen',
      location: t('homepage.testimonials.emma.location'),
      text: t('homepage.testimonials.emma.text'),
      rating: 5,
    },
  ];

  return (
    <SEOWrapper
      description="Connect with fellow travelers worldwide. Find travel jobs, buy/sell vehicles, and join our global backpacker community."
      keywords={[
        'backpacker portal',
        'travel jobs',
        'vehicle marketplace',
        'travel community',
        'digital nomad',
        'work abroad',
        'camper van',
        'backpacking',
      ]}
      ogImage="/images/backpacker.webp"
      ogType="website"
      title="Backpacker Portal - Travel Jobs, Vehicles & Community"
    >
      <div className="min-h-screen">
        {/* Hero Section - simplified */}
        <section className="bg-white">
          <div className="mx-auto max-w-5xl px-4 py-16 text-center">
            <h1 className="mb-4 font-bold text-4xl text-gray-900">
              {t('homepage.hero.title')}
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-gray-600">
              {t('homepage.hero.subtitle')}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button onClick={handleExploreJobs} size="lg">
                {t('homepage.hero.exploreJobs')}
              </Button>
              <Button
                onClick={handleExploreVehicles}
                size="lg"
                variant="outline"
              >
                {t('homepage.hero.exploreVehicles', 'Explore vehicles')}
              </Button>
            </div>
          </div>
        </section>

        {/* Features - concise */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <h2 className="mb-3 font-semibold text-2xl text-gray-900">
                {t('homepage.features.title')}
              </h2>
              <p className="text-gray-600">{t('homepage.features.subtitle')}</p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div
                  className="rounded-lg border bg-white p-6 text-center shadow-sm"
                  key={`feature-${feature.title}`}
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-50">
                    {feature.icon}
                  </div>
                  <h3 className="mb-2 font-medium text-gray-900">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-sm">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats - concise */}
        <section className="bg-gray-50 py-12">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <h2 className="mb-3 font-semibold text-2xl text-gray-900">
                {t('homepage.stats.title')}
              </h2>
              <p className="text-gray-600">{t('homepage.stats.subtitle')}</p>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {stats.map((stat) => (
                <div
                  className="text-center"
                  key={`stat-${crypto.randomUUID()}`}
                >
                  <div className="mb-1 font-bold text-3xl text-primary-600">
                    {stat.number}
                  </div>
                  <div className="text-gray-600">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Values - concise */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <h2 className="mb-3 font-semibold text-2xl text-gray-900">
                {t('homepage.values.title')}
              </h2>
              <p className="text-gray-600">{t('homepage.values.subtitle')}</p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {values.map((value) => (
                <div
                  className="rounded-lg border bg-white p-6 text-center shadow-sm"
                  key={`value-${value.title}`}
                >
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-gray-50">
                    {value.icon}
                  </div>
                  <h3 className="mb-2 font-medium text-gray-900">
                    {value.title}
                  </h3>
                  <p className="text-gray-600 text-sm">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Sections */}
        <section className="bg-gray-50 py-20">
          <div className="container mx-auto px-4">
            <div className="grid gap-8 md:grid-cols-3">
              <Card className="border-0 bg-white shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <Briefcase className="h-6 w-6 text-primary-600" />
                    {t('homepage.cta.jobs.title')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 text-gray-600">
                    {t('homepage.cta.jobs.description')}
                  </p>
                  <Button
                    className="w-full"
                    onClick={handleExploreJobs}
                    variant="outline"
                  >
                    {t('homepage.cta.jobs.button')}
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-0 bg-white shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <Car className="h-6 w-6 text-primary-600" />
                    {t('homepage.cta.vehicles.title')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 text-gray-600">
                    {t('homepage.cta.vehicles.description')}
                  </p>
                  <Button
                    className="w-full"
                    onClick={handleExploreVehicles}
                    variant="outline"
                  >
                    {t('homepage.cta.vehicles.button')}
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-0 bg-white shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <Users className="h-6 w-6 text-primary-600" />
                    {t('homepage.cta.community.title')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 text-gray-600">
                    {t('homepage.cta.community.description')}
                  </p>
                  <Button
                    className="w-full"
                    onClick={handleJoinCommunity}
                    variant="outline"
                  >
                    {t('homepage.cta.community.button')}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Testimonials - optional trimmed */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <h2 className="mb-3 font-semibold text-2xl text-gray-900">
                {t('homepage.testimonials.title')}
              </h2>
              <p className="text-gray-600">
                {t('homepage.testimonials.subtitle')}
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((testimonial) => (
                <div
                  className="rounded-lg border bg-white p-6 shadow-sm"
                  key={`testimonial-${testimonial.name}`}
                >
                  <div className="mb-3 flex">
                    {new Array(testimonial.rating).fill(null).map((_, i) => (
                      <Star
                        className="h-5 w-5 fill-yellow-400 text-yellow-400"
                        key={`star-${testimonial.name}-${i}`}
                      />
                    ))}
                  </div>
                  <p className="mb-3 text-gray-700 italic">
                    "{testimonial.text}"
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary-600" />
                    <div>
                      <div className="font-medium text-gray-900">
                        {testimonial.name}
                      </div>
                      <div className="flex items-center gap-1 text-gray-500 text-sm">
                        <MapPin className="h-4 w-4" />
                        {testimonial.location}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA - minimal */}
        <section className="py-12">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <h2 className="mb-3 font-semibold text-2xl text-gray-900">
              {t('homepage.finalCta.title')}
            </h2>
            <p className="mb-6 text-gray-600">
              {t('homepage.finalCta.subtitle')}
            </p>
            <Button onClick={handleGetStarted} size="lg">
              {t('homepage.finalCta.button')}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </section>
      </div>
    </SEOWrapper>
  );
};

export default HomePage;
