import { useNavigate } from '@tanstack/react-router';
import { Badge } from '@ui/badge';
import { Button } from '@ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import {
  ArrowRight,
  Briefcase,
  Car,
  MapPin,
  MessageSquare,
  Star,
  Users,
} from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { SEOWrapper } from '../seo/seo-wrapper';

const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleGetStarted = useCallback(() => {
    navigate({ to: '/auth/register' });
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
    {
      icon: <MessageSquare className="h-8 w-8 text-primary-600" />,
      title: t('homepage.features.messaging.title'),
      description: t('homepage.features.messaging.description'),
    },
  ];

  const stats = [
    {
      number: '10,000+',
      label: t('homepage.stats.users.label'),
    },
    {
      number: '5,000+',
      label: t('homepage.stats.jobs.label'),
    },
    {
      number: '2,000+',
      label: t('homepage.stats.vehicles.label'),
    },
    {
      number: '50+',
      label: t('homepage.stats.countries.label'),
    },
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
    {
      icon: <Star className="h-6 w-6 text-yellow-500" />,
      title: t('homepage.values.quality.title'),
      description: t('homepage.values.quality.description'),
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
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="container mx-auto px-4 py-20">
            <div className="mx-auto max-w-4xl text-center">
              <Badge
                className="mb-6 bg-white text-primary-800"
                variant="secondary"
              >
                {t('homepage.hero.badge')}
              </Badge>
              <h1 className="mb-6 font-bold text-5xl md:text-7xl">
                {t('homepage.hero.title')}
              </h1>
              <p className="mb-8 text-primary-100 text-xl md:text-2xl">
                {t('homepage.hero.subtitle')}
              </p>
              <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
                <Button
                  className="bg-white text-primary-800 hover:bg-gray-100"
                  onClick={handleGetStarted}
                  size="lg"
                >
                  {t('homepage.hero.getStarted')}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button
                  className="border-white text-white hover:bg-white hover:text-primary-800"
                  onClick={handleExploreJobs}
                  size="lg"
                  variant="outline"
                >
                  {t('homepage.hero.exploreJobs')}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-16 max-w-3xl text-center">
              <h2 className="mb-6 font-bold text-4xl text-gray-900">
                {t('homepage.features.title')}
              </h2>
              <p className="text-gray-600 text-lg">
                {t('homepage.features.subtitle')}
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <Card
                  className="border-0 bg-gray-50 text-center shadow-none"
                  key={`feature-${crypto.randomUUID()}`}
                >
                  <CardContent className="p-6">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-md">
                      {feature.icon}
                    </div>
                    <h3 className="mb-3 font-semibold text-gray-900 text-lg">
                      {feature.title}
                    </h3>
                    <p className="text-gray-600 text-sm">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="bg-gray-50 py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-16 max-w-3xl text-center">
              <h2 className="mb-6 font-bold text-4xl text-gray-900">
                {t('homepage.stats.title')}
              </h2>
              <p className="text-gray-600 text-lg">
                {t('homepage.stats.subtitle')}
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-4">
              {stats.map((stat) => (
                <div
                  className="text-center"
                  key={`stat-${crypto.randomUUID()}`}
                >
                  <div className="mb-2 font-bold text-4xl text-primary-600">
                    {stat.number}
                  </div>
                  <div className="text-gray-600">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-16 max-w-3xl text-center">
              <h2 className="mb-6 font-bold text-4xl text-gray-900">
                {t('homepage.values.title')}
              </h2>
              <p className="text-gray-600 text-lg">
                {t('homepage.values.subtitle')}
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {values.map((value) => (
                <Card
                  className="border-0 bg-gray-50 text-center shadow-none"
                  key={`value-${crypto.randomUUID()}`}
                >
                  <CardContent className="p-6">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md">
                      {value.icon}
                    </div>
                    <h3 className="mb-3 font-semibold text-gray-900 text-lg">
                      {value.title}
                    </h3>
                    <p className="text-gray-600 text-sm">{value.description}</p>
                  </CardContent>
                </Card>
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

        {/* Testimonials Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-16 max-w-3xl text-center">
              <h2 className="mb-6 font-bold text-4xl text-gray-900">
                {t('homepage.testimonials.title')}
              </h2>
              <p className="text-gray-600 text-lg">
                {t('homepage.testimonials.subtitle')}
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {testimonials.map((testimonial) => (
                <Card
                  className="border-0 bg-gray-50 shadow-none"
                  key={`testimonial-${crypto.randomUUID()}`}
                >
                  <CardContent className="p-6">
                    <div className="mb-4 flex">
                      {new Array(testimonial.rating).fill(null).map((_, i) => (
                        <Star
                          className="h-5 w-5 fill-yellow-400 text-yellow-400"
                          key={`star-${testimonial.name}-${i}`}
                        />
                      ))}
                    </div>
                    <p className="mb-4 text-gray-700 italic">
                      "{testimonial.text}"
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary-600" />
                      <div>
                        <div className="font-semibold text-gray-900">
                          {testimonial.name}
                        </div>
                        <div className="flex items-center gap-1 text-gray-500 text-sm">
                          <MapPin className="h-4 w-4" />
                          {testimonial.location}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-primary-600 py-20 text-white">
          <div className="container mx-auto px-4 text-center">
            <h2 className="mb-6 font-bold text-4xl">
              {t('homepage.finalCta.title')}
            </h2>
            <p className="mb-8 text-lg text-primary-100">
              {t('homepage.finalCta.subtitle')}
            </p>
            <Button
              className="bg-white text-primary-800 hover:bg-gray-100"
              onClick={handleGetStarted}
              size="lg"
            >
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
