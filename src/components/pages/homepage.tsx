import { Link } from '@tanstack/react-router';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { Button } from '../ui';

const Homepage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero Section */}
      <section className="relative px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <h1 className="mb-6 font-bold text-4xl text-gray-900 md:text-6xl">
              {t('homepage.hero.title')}
            </h1>
            <p className="mx-auto mb-8 max-w-3xl text-gray-600 text-xl md:text-2xl">
              {t('homepage.hero.subtitle')}
            </p>

            {!currentUser && (
              <div className="flex flex-col justify-center gap-4 sm:flex-row">
                <Button className="px-8 py-3" size="lg">
                  {t('homepage.hero.getStarted')}
                </Button>
                <Button className="px-8 py-3" size="lg" variant="secondary">
                  {t('homepage.hero.learnMore')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="mb-4 font-bold text-3xl text-gray-900 md:text-4xl">
              {t('homepage.features.title')}
            </h2>
            <p className="mx-auto max-w-2xl text-gray-600 text-xl">
              {t('homepage.features.subtitle')}
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Job Opportunities */}
            <div className="rounded-lg bg-gradient-to-br from-green-50 to-green-100 p-8 text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-500">
                <svg
                  className="h-8 w-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Job Opportunities</title>
                  <path
                    d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2V6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
              </div>
              <h3 className="mb-4 font-semibold text-gray-900 text-xl">
                {t('homepage.features.jobs.title')}
              </h3>
              <p className="mb-6 text-gray-600">
                {t('homepage.features.jobs.description')}
              </p>
              {currentUser && (
                <Link to="/jobs">
                  <Button size="sm" variant="secondary">
                    {t('homepage.features.jobs.cta')}
                  </Button>
                </Link>
              )}
            </div>

            {/* Travel Community */}
            <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-8 text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-500">
                <svg
                  className="h-8 w-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Travel Community</title>
                  <path
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
              </div>
              <h3 className="mb-4 font-semibold text-gray-900 text-xl">
                {t('homepage.features.community.title')}
              </h3>
              <p className="mb-6 text-gray-600">
                {t('homepage.features.community.description')}
              </p>
              <Button disabled size="sm" variant="secondary">
                {t('homepage.features.community.cta')}
              </Button>
            </div>

            {/* Resources */}
            <div className="rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 p-8 text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-purple-500">
                <svg
                  className="h-8 w-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Resources</title>
                  <path
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
              </div>
              <h3 className="mb-4 font-semibold text-gray-900 text-xl">
                {t('homepage.features.resources.title')}
              </h3>
              <p className="mb-6 text-gray-600">
                {t('homepage.features.resources.description')}
              </p>
              <Button disabled size="sm" variant="secondary">
                {t('homepage.features.resources.cta')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="mb-4 font-bold text-3xl text-gray-900">
              {t('homepage.stats.title')}
            </h2>
          </div>

          <div className="grid gap-8 text-center md:grid-cols-4">
            <div>
              <div className="mb-2 font-bold text-4xl text-blue-600">50+</div>
              <div className="text-gray-600">
                {t('homepage.stats.countries')}
              </div>
            </div>
            <div>
              <div className="mb-2 font-bold text-4xl text-blue-600">1000+</div>
              <div className="text-gray-600">{t('homepage.stats.jobs')}</div>
            </div>
            <div>
              <div className="mb-2 font-bold text-4xl text-blue-600">5000+</div>
              <div className="text-gray-600">
                {t('homepage.stats.travelers')}
              </div>
            </div>
            <div>
              <div className="mb-2 font-bold text-4xl text-blue-600">24/7</div>
              <div className="text-gray-600">{t('homepage.stats.support')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {!currentUser && (
        <section className="bg-blue-600 py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="mb-4 font-bold text-3xl text-white md:text-4xl">
              {t('homepage.cta.title')}
            </h2>
            <p className="mb-8 text-blue-100 text-xl">
              {t('homepage.cta.subtitle')}
            </p>
            <Button
              className="bg-white text-blue-600 hover:bg-gray-50"
              size="lg"
              variant="secondary"
            >
              {t('homepage.cta.button')}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
};

export default Homepage;
