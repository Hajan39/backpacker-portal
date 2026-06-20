import { useNavigate } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { JobCard } from "@/components/jobs/job-card";
import { ListingCard } from "@/components/listings/listing-card";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  type FavoriteItem,
  FavoritesService,
} from "@/services/favorites/favorites-service";
import { JobsService } from "@/services/jobs/jobs-service";
import { getListingWithDetails } from "@/services/listings/listings-service";
import type { Job } from "@/types/jobs";
import type { ListingWithDetails } from "@/types/listings";

const FavoritesPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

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
          Promise.all(
            listingIds.map((id) => getListingWithDetails(id).catch(() => null))
          ),
          Promise.all(
            jobIds.map((id) => JobsService.getJobById(id).catch(() => null))
          ),
        ]);

        setFavoriteListings(
          listings.filter((l): l is ListingWithDetails => l !== null)
        );
        setFavoriteJobs(jobs.filter((j): j is Job => j !== null));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t("favorites.loadError", "Failed to load favorites")
        );
      } finally {
        setLoading(false);
      }
    };

    void loadFavorites();
  }, [currentUser, t]);

  if (!currentUser) {
    return (
      <PageLayout title={t("favorites.title", "Oblíbené")}>
        <p className="text-center text-gray-500">
          {t("common.loginRequired", "Please log in to view your favorites")}
        </p>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      description={t(
        "favorites.description",
        "Vaše uložené inzeráty a pracovní nabídky"
      )}
      heroAnimatedIcons={[
        { icon: Heart, position: "left-10 top-10", animation: "float-slow" },
        {
          icon: Heart,
          position: "right-20 top-20",
          animation: "float-delayed",
        },
        { icon: Heart, position: "left-20 bottom-20", animation: "float" },
        {
          icon: Heart,
          position: "right-10 bottom-10",
          animation: "float-slow",
        },
      ]}
      heroBadge={t("favorites.badge", "Vaše oblíbené")}
      maxWidth="2xl"
      title={t("favorites.title", "Oblíbené")}
      useHeroMode={true}
    >
      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
          <span className="ml-3 text-gray-600">
            {t("common.loading", "Loading...")}
          </span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      {/* Content */}
      {!(loading || error) &&
        (favoriteListings.length === 0 && favoriteJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Heart className="mb-4 h-12 w-12 text-gray-300" />
            <p className="text-gray-500 text-lg">
              {t("favorites.empty", "Zatím žádné oblíbené")}
            </p>
            <p className="mt-1 text-gray-400 text-sm">
              {t(
                "favorites.emptyHint",
                "Klikni na srdíčko u inzerátu nebo pracovní nabídky."
              )}
            </p>
          </div>
        ) : (
          <>
            {/* Listings section */}
            {favoriteListings.length > 0 && (
              <section className="mb-10">
                <h2 className="mb-4 font-semibold text-gray-800 text-xl">
                  {t("favorites.listings", "Oblíbené inzeráty")} (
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
                <h2 className="mb-4 font-semibold text-gray-800 text-xl">
                  {t("favorites.jobs", "Oblíbené pracovní nabídky")} (
                  {favoriteJobs.length})
                </h2>
                <div className="rounded-lg bg-white shadow">
                  {favoriteJobs.map((job) => (
                    <JobCard
                      job={job}
                      key={job.id}
                      onViewDetails={(jobId) =>
                        void navigate({
                          to: "/marketplace/jobs/$jobId",
                          params: { jobId },
                        })
                      }
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        ))}
    </PageLayout>
  );
};

export default FavoritesPage;
