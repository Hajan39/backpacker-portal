import { useAuth } from '@contexts/auth/auth-context';
import { UserService } from '@services/user/user-service';
import { createLazyFileRoute, Link } from '@tanstack/react-router';
import {
  Filter as FilterIcon,
  Languages,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { UserProfile } from '@/types/user';
import { canAccessCommunity } from '@/utils/auth-utils';
import GuestRestrictionBanner from '../components/common/guest-restriction-banner';
import { PageLayout } from '../components/common/page-layout';
import { CommunityPageSEO } from '../components/seo/seo-wrapper';

type CommunityFilters = {
  search?: string;
  location?: string;
  languages?: string[];
  interests?: string[];
};

const CommunityPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [filteredProfiles, setFilteredProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<CommunityFilters>({});
  const [showFilters, setShowFilters] = useState(false);

  // Constants
  const MAX_PROFILES_TO_LOAD = 48;
  const MAX_LANGUAGES_TO_DISPLAY = 3;

  // Check if user can access community - memoized to prevent unnecessary recalculations
  const canAccess = useMemo(
    () => canAccessCommunity(currentUser),
    [currentUser]
  );

  useEffect(() => {
    if (!canAccess) {
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        const result =
          await UserService.getPublicProfiles(MAX_PROFILES_TO_LOAD);
        setProfiles(result);
        setFilteredProfiles(result);
      } catch (e: unknown) {
        setError(
          e instanceof Error ? e.message : t('community.error.loadFailed')
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [canAccess, t]);

  // Filter profiles based on search and filters
  useEffect(() => {
    let filtered = [...profiles];

    // Search filter
    if (searchQuery.trim()) {
      const searchLower = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (profile) =>
          profile.display_name?.toLowerCase().includes(searchLower) ||
          profile.email?.toLowerCase().includes(searchLower) ||
          profile.bio?.toLowerCase().includes(searchLower) ||
          profile.location?.toLowerCase().includes(searchLower)
      );
    }

    // Location filter
    if (filters.location) {
      const location = filters.location.toLowerCase();
      filtered = filtered.filter((profile) =>
        profile.location?.toLowerCase().includes(location)
      );
    }

    // Languages filter
    if (filters.languages && filters.languages.length > 0) {
      filtered = filtered.filter((profile) =>
        filters.languages?.some((lang) =>
          profile.profile_data?.languages?.some((profileLang: string) =>
            profileLang?.toLowerCase().includes(lang.toLowerCase())
          )
        )
      );
    }

    setFilteredProfiles(filtered);
  }, [profiles, searchQuery, filters]);

  const clearFilters = () => {
    setSearchQuery('');
    setFilters({});
  };

  const hasActiveFilters =
    searchQuery.trim() || Object.values(filters).some(Boolean);

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <CommunityPageSEO>
        <PageLayout
          description={t('community.seo.description')}
          title={t('community.seo.title')}
        >
          <GuestRestrictionBanner
            actionType="both"
            message={t('community.restriction.message')}
            title={t('community.restriction.title')}
          />
        </PageLayout>
      </CommunityPageSEO>
    );
  }

  return (
    <CommunityPageSEO>
      <PageLayout
        description={t('community.seo.description')}
        title={t('community.seo.title')}
      >
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="mb-8 text-center">
              <h1 className="mb-4 font-bold text-4xl text-gray-900">
                {t('community.title', 'Traveler Community')}
              </h1>
              <p className="mx-auto max-w-2xl text-gray-600 text-lg">
                {t(
                  'community.description',
                  'Connect with fellow travelers from around the world'
                )}
              </p>
            </div>

            {/* Search and Actions Bar */}
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              {/* Search Bar */}
              <div className="relative max-w-md flex-1">
                <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 text-gray-400" />
                <input
                  className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    'community.search.placeholder',
                    'Search travelers...'
                  )}
                  type="text"
                  value={searchQuery}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  onClick={() => setShowFilters(!showFilters)}
                  type="button"
                >
                  <FilterIcon className="h-4 w-4" />
                  {t('community.filters.title', 'Filters')}
                </button>
              </div>
            </div>

            {/* Filters */}
            {showFilters && (
              <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-medium text-gray-900">
                    {t('community.filters.title', 'Filters')}
                  </h3>
                  {hasActiveFilters && (
                    <button
                      className="text-primary-600 text-sm hover:text-primary-700"
                      onClick={clearFilters}
                      type="button"
                    >
                      {t('community.filters.clearAll', 'Clear all')}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {/* Location Filter */}
                  <div>
                    <label
                      className="mb-2 block font-medium text-gray-700 text-sm"
                      htmlFor="location-filter"
                    >
                      {t('community.filters.location', 'Location')}
                    </label>
                    <input
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      id="location-filter"
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          location: e.target.value,
                        }))
                      }
                      placeholder="e.g. Prague"
                      type="text"
                      value={filters.location || ''}
                    />
                  </div>

                  {/* Languages Filter */}
                  <div>
                    <label
                      className="mb-2 block font-medium text-gray-700 text-sm"
                      htmlFor="languages-filter"
                    >
                      {t('community.filters.languages', 'Languages')}
                    </label>
                    <input
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      id="languages-filter"
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          languages: e.target.value
                            .split(',')
                            .map((l) => l.trim())
                            .filter(Boolean),
                        }))
                      }
                      placeholder="e.g. English, Czech"
                      type="text"
                      value={filters.languages?.join(', ') || ''}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Results Count */}
            <div className="mb-6 flex items-center justify-between">
              <p className="text-gray-600 text-sm">
                {t('community.results', 'Showing {{count}} travelers', {
                  count: filteredProfiles.length,
                })}
              </p>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
                <span className="ml-3 text-gray-600">
                  {t('common.loading', 'Loading...')}
                </span>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="mb-6 rounded-md border border-error-200 bg-error-50 p-3 text-error-800">
                {error}
              </div>
            )}

            {/* Community Grid */}
            {!(loading || error) && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProfiles.length > 0 ? (
                  filteredProfiles.map((profile) => (
                    <Link
                      className="block h-full focus:outline-none focus:ring-2 focus:ring-primary-500"
                      key={profile.id || profile.id}
                      params={{ id: profile.id || profile.id }}
                      to="/users/$id"
                    >
                      <div className="flex h-full cursor-pointer flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-primary-200 hover:shadow-md">
                        <div className="mb-3 flex items-center gap-3">
                          {profile.profile_picture ? (
                            <img
                              alt={profile.display_name || profile.email}
                              className="h-12 w-12 rounded-full object-cover"
                              height={48}
                              src={profile.profile_picture}
                              width={48}
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700 ring-1 ring-primary-200">
                              {(profile.display_name || profile.email || '?')
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-primary-800">
                              {profile.display_name || profile.email}
                            </div>
                            {profile.location && (
                              <div className="flex items-center gap-1 text-primary-700 text-sm">
                                <MapPin className="h-3 w-3" />
                                <span>{profile.location}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {profile.bio && (
                          <p className="mb-3 line-clamp-3 text-primary-700 text-sm">
                            {profile.bio}
                          </p>
                        )}

                        {profile.profile_data?.languages && profile.profile_data?.languages.length > 0 && (
                          <div className="mt-auto pt-3">
                            <div className="mb-1 flex items-center gap-1 text-primary-600 text-xs">
                              <Languages className="h-3 w-3" />
                              <span>Languages:</span>
                            </div>
                            <div className="text-primary-600 text-xs">
                              {profile.profile_data?.languages
                                .slice(0, MAX_LANGUAGES_TO_DISPLAY)
                                .join(' • ')}
                              {profile.profile_data?.languages.length >
                                MAX_LANGUAGES_TO_DISPLAY && (
                                  <span className="text-primary-400">
                                    {' '}
                                    +
                                    {profile.profile_data?.languages.length -
                                      MAX_LANGUAGES_TO_DISPLAY}
                                  </span>
                                )}
                            </div>
                          </div>
                        )}
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="col-span-full py-12 text-center">
                    <div className="mx-auto mb-4 h-16 w-16 text-gray-400">
                      <Users className="h-full w-full" />
                    </div>
                    <h3 className="mb-2 font-medium text-gray-900 text-lg">
                      {t('community.noResults.title', 'No travelers found')}
                    </h3>
                    <p className="text-gray-500">
                      {t(
                        'community.noResults.description',
                        'Try adjusting your filters or search term'
                      )}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </PageLayout>
    </CommunityPageSEO>
  );
};

export const Route = createLazyFileRoute('/community')({
  component: CommunityPage,
});
