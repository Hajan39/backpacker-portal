import { useAuth } from "@contexts/auth/auth-context";
import { UserService } from "@services/user/user-service";
import { Link } from "@tanstack/react-router";
import {
  Globe,
  Heart,
  Languages,
  MapPin,
  MessageCircle,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ActiveFilter } from "@/components/common/active-filters";
import { EmptyState } from "@/components/common/empty-state";
import { FilterInput } from "@/components/common/filter-input";
import { ResultsGrid } from "@/components/common/results-grid";
import type { UserProfile } from "@/types/user";
import { canAccessCommunity } from "@/utils/auth-utils";
import GuestRestrictionBanner from "../components/common/guest-restriction-banner";
import { MainPageLayout } from "../components/layouts/main-page-layout";
import { CommunityPageSEO } from "../components/seo/seo-wrapper";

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
  const [searchQuery, setSearchQuery] = useState("");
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
          e instanceof Error ? e.message : t("community.error.loadFailed")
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
    setSearchQuery("");
    setFilters({});
  };

  const hasActiveFilters =
    searchQuery.trim() || Object.values(filters).some(Boolean);

  // Create active filters array for display
  const activeFilters = useMemo<ActiveFilter[]>(() => {
    const result: ActiveFilter[] = [];

    if (searchQuery.trim()) {
      result.push({
        label: t("common.search", "Search"),
        value: searchQuery,
        onRemove: () => setSearchQuery(""),
      });
    }

    if (filters.location) {
      result.push({
        label: t("community.filters.location", "Location"),
        value: filters.location,
        onRemove: () =>
          setFilters((prev) => {
            const { location: _location, ...rest } = prev;
            return rest;
          }),
      });
    }

    if (filters.languages && filters.languages.length > 0) {
      result.push({
        label: t("community.filters.languages", "Languages"),
        value: filters.languages.join(", "),
        onRemove: () =>
          setFilters((prev) => {
            const { languages: _languages, ...rest } = prev;
            return rest;
          }),
      });
    }

    return result;
  }, [filters, searchQuery, t]);

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <CommunityPageSEO>
        <MainPageLayout
          description={t("community.seo.description")}
          title={t("community.seo.title")}
          usePageLayout={true}
        >
          <GuestRestrictionBanner
            actionType="both"
            message={t("community.restriction.message")}
            title={t("community.restriction.title")}
          />
        </MainPageLayout>
      </CommunityPageSEO>
    );
  }

  const filtersContent = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <FilterInput
        id="location-filter"
        label={t("community.filters.location", "Location")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            location: value,
          }))
        }
        placeholder="e.g. Prague"
        value={filters.location || ""}
      />

      <FilterInput
        id="languages-filter"
        label={t("community.filters.languages", "Languages")}
        onChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            languages: value
              .split(",")
              .map((l) => l.trim())
              .filter(Boolean),
          }))
        }
        placeholder="e.g. English, Czech"
        value={filters.languages?.join(", ") || ""}
      />
    </div>
  );

  return (
    <CommunityPageSEO>
      <MainPageLayout
        activeFilters={activeFilters}
        description={t(
          "community.description",
          "Connect with fellow travelers from around the world"
        )}
        error={error}
        filtersContent={filtersContent}
        hasActiveFilters={Boolean(hasActiveFilters)}
        heroAnimatedIcons={[
          {
            Icon: Users,
            position: "top-10 left-10 md:left-20",
            animationClass: "animate-float-slow",
          },
          {
            Icon: Globe,
            position: "bottom-10 right-10 md:right-20",
            animationClass: "animate-float-delayed",
          },
          {
            Icon: Heart,
            position: "top-20 right-10 md:right-32",
            animationClass: "animate-float",
          },
          {
            Icon: MessageCircle,
            position: "bottom-20 left-10 md:left-32",
            animationClass: "animate-float-slow",
          },
        ]}
        loading={loading}
        onClearFilters={clearFilters}
        onSearchChange={setSearchQuery}
        onToggleFilters={() => setShowFilters(!showFilters)}
        resultsCount={filteredProfiles.length}
        resultsLabel={t("community.results", "Showing {{count}} travelers", {
          count: filteredProfiles.length,
        })}
        searchPlaceholder={t(
          "community.search.placeholder",
          "Search travelers..."
        )}
        searchQuery={searchQuery}
        showFilters={showFilters}
        title={t("community.title", "Traveler Community")}
        useHeroMode={true}
        usePageLayout={false}
      >
        <ResultsGrid>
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
                        {(profile.display_name || profile.email || "?")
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

                  {profile.profile_data?.languages &&
                    profile.profile_data?.languages.length > 0 && (
                      <div className="mt-auto pt-3">
                        <div className="mb-1 flex items-center gap-1 text-primary-600 text-xs">
                          <Languages className="h-3 w-3" />
                          <span>Languages:</span>
                        </div>
                        <div className="text-primary-600 text-xs">
                          {profile.profile_data?.languages
                            .slice(0, MAX_LANGUAGES_TO_DISPLAY)
                            .join(" • ")}
                          {profile.profile_data?.languages.length >
                            MAX_LANGUAGES_TO_DISPLAY && (
                            <span className="text-primary-400">
                              {" "}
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
            <EmptyState
              description={t(
                "community.noResults.description",
                "Try adjusting your filters or search term"
              )}
              icon={Users}
              title={t("community.noResults.title", "No travelers found")}
            />
          )}
        </ResultsGrid>
      </MainPageLayout>
    </CommunityPageSEO>
  );
};

export default CommunityPage;
