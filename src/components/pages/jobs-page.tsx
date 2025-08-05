import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui';

const JobOffersPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-4 font-bold text-3xl text-gray-900">
            {t('jobs.title')}
          </h1>
          <p className="mb-6 text-gray-600 text-lg">{t('jobs.description')}</p>

          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex-1">
              <input
                className="w-full rounded-md border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={t('jobs.searchPlaceholder')}
                type="text"
              />
            </div>
            <Button>{t('jobs.search')}</Button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-8 rounded-lg bg-white p-6 shadow-sm">
          <h3 className="mb-4 font-semibold text-gray-900 text-lg">
            {t('jobs.filters.title')}
          </h3>

          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="location"
              >
                {t('jobs.filters.location')}
              </label>
              <select className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">{t('jobs.filters.allLocations')}</option>
                <option value="europe">Europe</option>
                <option value="asia">Asia</option>
                <option value="america">America</option>
                <option value="oceania">Oceania</option>
              </select>
            </div>

            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="category"
              >
                {t('jobs.filters.category')}
              </label>
              <select className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">{t('jobs.filters.allCategories')}</option>
                <option value="hospitality">Hospitality</option>
                <option value="agriculture">Agriculture</option>
                <option value="tourism">Tourism</option>
                <option value="retail">Retail</option>
              </select>
            </div>

            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="duration"
              >
                {t('jobs.filters.duration')}
              </label>
              <select className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">{t('jobs.filters.allDurations')}</option>
                <option value="short">1-3 months</option>
                <option value="medium">3-6 months</option>
                <option value="long">6+ months</option>
              </select>
            </div>

            <div>
              <label
                className="mb-2 block font-medium text-gray-700 text-sm"
                htmlFor="accommodation"
              >
                {t('jobs.filters.accommodation')}
              </label>
              <select className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">{t('jobs.filters.any')}</option>
                <option value="provided">Provided</option>
                <option value="not-provided">Not provided</option>
              </select>
            </div>
          </div>
        </div>

        {/* Job Cards */}
        <div className="space-y-6">
          {/* Sample Job Card 1 */}
          <div className="rounded-lg bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <h3 className="font-semibold text-gray-900 text-xl">
                    Hotel Receptionist - Prague
                  </h3>
                  <span className="ml-3 rounded-full bg-green-100 px-2 py-1 font-medium text-green-800 text-xs">
                    New
                  </span>
                </div>

                <div className="mb-3 flex flex-wrap items-center text-gray-600 text-sm">
                  <span className="mr-4 flex items-center">
                    <svg
                      className="mr-1 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Location</title>
                      <path
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                      <path
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    Prague, Czech Republic
                  </span>
                  <span className="mr-4 flex items-center">
                    <svg
                      className="mr-1 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Duration</title>
                      <path
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    6 months
                  </span>
                  <span className="mr-4 flex items-center">
                    <svg
                      className="mr-1 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Accommodation</title>
                      <path
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    Accommodation included
                  </span>
                </div>

                <p className="mb-4 text-gray-600">
                  Looking for enthusiastic individuals to join our hotel team in
                  beautiful Prague. Great opportunity to improve language skills
                  and gain hospitality experience.
                </p>

                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-blue-100 px-3 py-1 font-medium text-blue-800 text-xs">
                    Hospitality
                  </span>
                  <span className="rounded-full bg-purple-100 px-3 py-1 font-medium text-purple-800 text-xs">
                    English required
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-end md:mt-0 md:ml-6">
                <div className="mb-2 font-bold text-2xl text-gray-900">
                  €1,200/month
                </div>
                <Button size="sm">{t('jobs.viewDetails')}</Button>
              </div>
            </div>
          </div>

          {/* Sample Job Card 2 */}
          <div className="rounded-lg bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <h3 className="font-semibold text-gray-900 text-xl">
                    Fruit Picker - Tasmania
                  </h3>
                  <span className="ml-3 rounded-full bg-yellow-100 px-2 py-1 font-medium text-xs text-yellow-800">
                    Featured
                  </span>
                </div>

                <div className="mb-3 flex flex-wrap items-center text-gray-600 text-sm">
                  <span className="mr-4 flex items-center">
                    <svg
                      className="mr-1 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Location</title>
                      <path
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                      <path
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    Tasmania, Australia
                  </span>
                  <span className="mr-4 flex items-center">
                    <svg
                      className="mr-1 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Location</title>
                      <path
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    3 months
                  </span>
                  <span className="mr-4 flex items-center">
                    <svg
                      className="mr-1 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Duration</title>
                      <path
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    Shared accommodation
                  </span>
                </div>

                <p className="mb-4 text-gray-600">
                  Seasonal fruit picking position in beautiful Tasmania. Perfect
                  for extending your working holiday visa and exploring
                  Australia.
                </p>

                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-green-100 px-3 py-1 font-medium text-green-800 text-xs">
                    Agriculture
                  </span>
                  <span className="rounded-full bg-orange-100 px-3 py-1 font-medium text-orange-800 text-xs">
                    No experience needed
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-end md:mt-0 md:ml-6">
                <div className="mb-2 font-bold text-2xl text-gray-900">
                  AUD $25/hour
                </div>
                <Button size="sm">{t('jobs.viewDetails')}</Button>
              </div>
            </div>
          </div>

          {/* No more jobs message */}
          <div className="py-12 text-center">
            <div className="mb-4 text-gray-400">
              <svg
                className="mx-auto h-16 w-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>No more results</title>
                <path
                  d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2V6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                />
              </svg>
            </div>
            <h3 className="mb-2 font-medium text-gray-900 text-lg">
              {t('jobs.noMoreResults')}
            </h3>
            <p className="mb-4 text-gray-600">
              {t('jobs.noMoreResultsDescription')}
            </p>
            <Button variant="secondary">{t('jobs.createAlert')}</Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobOffersPage;
