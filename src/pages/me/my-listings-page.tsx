import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { ListingsList } from "@/components/listings/listings-list";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  deleteListing,
  getMyListings,
} from "@/services/listings/listings-service";
import type { ListingWithDetails } from "@/types/listings";

const MyListingsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadListings = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const data = await getMyListings(currentUser.id);
        setListings(data);
      } catch (err) {
        console.error("Error loading listings:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load listings"
        );
      } finally {
        setLoading(false);
      }
    };

    loadListings();
  }, [currentUser]);

  const handleEdit = (listing: ListingWithDetails) => {
    navigate({
      to: "/me/listings/$id",
      params: { id: listing.id },
    });
  };

  const handleDelete = async (listing: ListingWithDetails) => {
    if (!window.confirm("Are you sure you want to delete this listing?")) {
      return;
    }

    try {
      await deleteListing(listing.id);
      setListings((prev) => prev.filter((l) => l.id !== listing.id));
    } catch (err) {
      console.error("Error deleting listing:", err);
      alert(err instanceof Error ? err.message : "Failed to delete listing");
    }
  };

  if (!currentUser) {
    return (
      <PageLayout title={t("listings.my.title", "My Listings")}>
        <p className="text-center text-gray-500">
          {t("common.loginRequired", "Please log in to view your listings")}
        </p>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      description={t(
        "listings.my.description",
        "Manage your items and vehicles in the marketplace"
      )}
      maxWidth="2xl"
      title={t("listings.my.title", "My Listings")}
    >
      {/* Header with Create Button */}
      <div className="mb-6 flex items-center justify-end">
        <Button
          className="flex items-center gap-2"
          onClick={() => navigate({ to: "/me/listings/create" })}
        >
          <Plus className="h-5 w-5" />
          {t("listings.create", "Create Listing")}
        </Button>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
          <span className="ml-3 text-gray-600">
            {t("common.loading", "Loading...")}
          </span>
        </div>
      )}

      {/* Content */}
      {!loading && (
        <>
          {/* Stats */}
          <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-lg bg-white p-4 shadow">
              <div className="text-gray-500 text-sm">Total</div>
              <div className="font-bold text-2xl">{listings.length}</div>
            </div>
            <div className="rounded-lg bg-white p-4 shadow">
              <div className="text-gray-500 text-sm">In Inventory</div>
              <div className="font-bold text-2xl">
                {listings.filter((l) => l.status === "owned").length}
              </div>
            </div>
            <div className="rounded-lg bg-white p-4 shadow">
              <div className="text-gray-500 text-sm">For Sale</div>
              <div className="font-bold text-2xl text-green-600">
                {listings.filter((l) => l.status === "for_sale").length}
              </div>
            </div>
            <div className="rounded-lg bg-white p-4 shadow">
              <div className="text-gray-500 text-sm">Sold</div>
              <div className="font-bold text-2xl text-blue-600">
                {listings.filter((l) => l.status === "sold").length}
              </div>
            </div>
          </div>

          <ListingsList
            emptyMessage={t(
              "listings.my.empty",
              "You don't have any listings yet. Create your first listing!"
            )}
            listings={listings}
            loading={false}
            onDelete={handleDelete}
            onEdit={handleEdit}
            showActions
          />
        </>
      )}
    </PageLayout>
  );
};

export default MyListingsPage;
