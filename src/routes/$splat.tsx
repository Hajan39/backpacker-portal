import { createFileRoute } from '@tanstack/react-router';
import { Badge } from '@ui/badge';
import { Button } from '@ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import { Home, Search, ArrowLeft, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';

const NotFoundPage: React.FC = () => {
  const { t } = useTranslation();

  const popularPages = [
    {
      title: t('nav.jobs', 'Job Offers'),
      path: '/marketplace/jobs',
      icon: <Search className="h-5 w-5" />,
      description: t('nav.jobsDesc', 'Find travel jobs worldwide'),
    },
    {
      title: t('nav.vehicles', 'Vehicles'),
      path: '/marketplace/vehicles',
      icon: <MapPin className="h-5 w-5" />,
      description: t('nav.vehiclesDesc', 'Buy and sell vehicles'),
    },
    {
      title: t('nav.community', 'Community'),
      path: '/community',
      icon: <Home className="h-5 w-5" />,
      description: t('nav.communityDesc', 'Connect with travelers'),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50 flex items-center justify-center px-4">
      <div className="max-w-2xl mx-auto text-center">
        {/* 404 Illustration */}
        <div className="mb-8">
          <div className="text-9xl font-bold text-primary-600 mb-4">404</div>
          <div className="text-6xl mb-4">🗺️</div>
          <Badge variant="secondary" className="text-sm">
            {t('error.pageNotFound', 'Page Not Found')}
          </Badge>
        </div>

        {/* Error Message */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-2xl">
              {t('error.404Title', 'Oops! This page seems to have wandered off')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-6">
              {t(
                'error.404Message',
                "The page you're looking for doesn't exist or has been moved. Don't worry, let's get you back on track!"
              )}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <Button asChild variant="default">
                <Link to="/">
                  <Home className="mr-2 h-4 w-4" />
                  {t('error.goHome', 'Go Home')}
                </Link>
              </Button>

              <Button
                variant="outline"
                onClick={() => window.history.back()}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('error.goBack', 'Go Back')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Popular Pages */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              {t('error.popularPages', 'Explore Popular Pages')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {popularPages.map((page) => (
                <Link
                  key={page.path}
                  to={page.path}
                  className="block p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors group"
                >
                  <div className="flex items-center mb-2">
                    <div className="text-primary-600 mr-3 group-hover:scale-110 transition-transform">
                      {page.icon}
                    </div>
                    <h3 className="font-semibold text-gray-900 group-hover:text-primary-700">
                      {page.title}
                    </h3>
                  </div>
                  <p className="text-sm text-gray-600 group-hover:text-gray-700">
                    {page.description}
                  </p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Help Section */}
        <div className="mt-8 text-sm text-gray-500">
          <p>
            {t('error.needHelp', 'Need help?')}{' '}
            <Link to="/contact" className="text-primary-600 hover:underline">
              {t('error.contactSupport', 'Contact Support')}
            </Link>{' '}
            |{' '}
            <Link to="/faq" className="text-primary-600 hover:underline">
              {t('nav.faq', 'FAQ')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export const Route = createFileRoute('/$splat')({
  component: NotFoundPage,
});
