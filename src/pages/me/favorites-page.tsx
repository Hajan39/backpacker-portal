import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { JobCard } from "@/components/jobs/job-card";
import { ListingCard } from "@/components/listings/listing-card";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  type FavoriteItem,
  FavoritesService,
} from "@/services/favorites/favorites-service";
import { JobsService } from "@/services/jobs/jobs-service";
import { getListingsByIds } from "@/services/listings/listings-service";
import type { Job } from "@/types/jobs";
import type { ListingWithDetails } from "@/types/listings";

/** The database gives them in any order; people expect the last saved first. */
const inOrder = <T extends { id: string }>(items: T[], ids: string[]): T[] =>
  ids.flatMap((id) => items.find((item) => item.id === id) ?? []);

const FavoritesPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favoriteListings, setFavoriteListings] = useState<
    ListingWithDetails[]
  >([]);
  const [favoriteJobs, setFavoriteJobs] = useState<Job[]>([]);

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    const loadFavorites = async () => {
      try {
        setLoading(true);
        setError(null);

        const favorites: FavoriteItem[] = await FavoritesService.getMyFavorites(
          currentUser.id
        );

        const listingIds = favorites
          .filter((f) => f.item_type === "listing")
          .map((f) => f.item_id);

        const jobIds = favorites
          .filter((f) => f.item_type === "job")
          .map((f) => f.item_id);

        const [listings, jobs] = await Promise.all([
          getListingsByIds(listingIds),
          JobsService.getJobsByIds(jobIds),
        ]);

        setFavoriteListings(inOrder(listings, listingIds));
        setFavoriteJobs(inOrder(jobs, jobIds));
      } catch (err) {
        console.error(err);
        setError(t("favorites.loadError", "Failed to load favorites"));
      } finally {
        setLoading(false);
      }
    };

    void loadFavorites();
  }, [currentUser, t]);

  if (!currentUser) {
    return (
      <PageLayout title={t("favorites.title", "Favorites")}>
        <p className="text-center text-muted-foreground">
          {t("common.loginRequired", "Please log in to view your favorites")}
        </p>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      description={t(
        "favorites.description",
        "Your saved listings and job offers"
      )}
      heroBadge={t("favorites.badge", "Your favorites")}
      maxWidth="2xl"
      title={t("favorites.title", "Favorites")}
      useHeroMode={true}
    >
      <SEOHead
        description="Your saved jobs and listings."
        noIndex={true}
        title={t("favorites.title", "Favorites")}
      />
      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner />
          <span className="ml-3 text-muted-foreground">
            {t("common.loading", "Loading...")}
          </span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div
          className="mb-4 rounded-lg border border-danger-line bg-danger-soft p-4 text-danger"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Content */}
      {!(loading || error) &&
        (favoriteListings.length === 0 && favoriteJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Heart className="mb-4 h-12 w-12 text-night-muted" />
            <p className="text-lg text-muted-foreground">
              {t("favorites.empty", "No favorites yet")}
            </p>
            <p className="mt-1 text-muted-foreground text-sm">
              {t(
                "favorites.emptyHint",
                "Tap the heart on a listing or job offer to save it here."
              )}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link to="/marketplace/jobs">{t("navigation.jobs")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/marketplace/listings">
                  {t("navigation.marketplace")}
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Listings section */}
            {favoriteListings.length > 0 && (
              <section className="mb-10">
                <h2 className="mb-4 font-semibold text-foreground text-xl">
                  {t("favorites.listings", "Favorite listings")} (
                  {favoriteListings.length})
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {favoriteListings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              </section>
            )}

            {/* Jobs section */}
            {favoriteJobs.length > 0 && (
              <section>
                <h2 className="mb-4 font-semibold text-foreground text-xl">
                  {t("favorites.jobs", "Favorite job offers")} (
                  {favoriteJobs.length})
                </h2>
                <Card className="gap-0 py-0">
                  {favoriteJobs.map((job) => (
                    <JobCard job={job} key={job.id} />
                  ))}
                </Card>
              </section>
            )}
          </>
        ))}
    </PageLayout>
  );
};

export default FavoritesPage;
