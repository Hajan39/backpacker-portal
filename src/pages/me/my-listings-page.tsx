import { useNavigate } from "@tanstack/react-router";
import { DollarSign, Package, Plus, ShoppingBag, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { ListingsList } from "@/components/listings/listings-list";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { useConfirmDialog } from "@/hooks/use-dialog";
import {
  deleteListing,
  getMyListings,
} from "@/services/listings/listings-service";
import type { ListingWithDetails } from "@/types/listings";
import { showError, showSuccess } from "@/utils/toast";

const MyListingsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const confirm = useConfirmDialog();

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

  const handleDelete = (listing: ListingWithDetails) => {
    confirm.setConfirmData({
      title: t("listings.delete.title", "Delete listing?"),
      description: t(
        "listings.delete.description",
        "Are you sure you want to delete this listing? This action cannot be undone."
      ),
      variant: "destructive",
      confirmText: t("common.delete", "Delete"),
      onConfirm: async () => {
        try {
          await deleteListing(listing.id);
          setListings((prev) => prev.filter((l) => l.id !== listing.id));
          showSuccess(
            t("listings.delete.success", "Listing deleted successfully")
          );
        } catch (err) {
          console.error("Error deleting listing:", err);
          showError(
            err instanceof Error
              ? err.message
              : t("listings.delete.error", "Failed to delete listing")
          );
        }
      },
    });
    confirm.openDialog();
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
      heroAnimatedIcons={[
        {
          icon: ShoppingBag,
          position: "left-10 top-10",
          animation: "float-slow",
        },
        { icon: Tag, position: "right-20 top-20", animation: "float-delayed" },
        { icon: Package, position: "left-20 bottom-20", animation: "float" },
        {
          icon: DollarSign,
          position: "right-10 bottom-10",
          animation: "float-slow",
        },
      ]}
      heroBadge={t("listings.my.badge", "Your Marketplace")}
      maxWidth="2xl"
      title={t("listings.my.title", "My Listings")}
      useHeroMode={true}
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
              <div className="text-gray-500 text-sm">
                {t("listings.stats.total", "Total")}
              </div>
              <div className="font-bold text-2xl">{listings.length}</div>
            </div>
            <div className="rounded-lg bg-white p-4 shadow">
              <div className="text-gray-500 text-sm">
                {t("listings.stats.inInventory", "In Inventory")}
              </div>
              <div className="font-bold text-2xl text-gray-700">
                {listings.filter((l) => l.status === "owned").length}
              </div>
            </div>
            <div className="rounded-lg bg-white p-4 shadow">
              <div className="text-gray-500 text-sm">
                {t("listings.stats.forSale", "For Sale")}
              </div>
              <div className="font-bold text-2xl text-green-600">
                {listings.filter((l) => l.status === "for_sale").length}
              </div>
            </div>
            <div className="rounded-lg bg-white p-4 shadow">
              <div className="text-gray-500 text-sm">
                {t("listings.stats.sold", "Sold")}
              </div>
              <div className="font-bold text-2xl text-amber-600">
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

          {confirm.confirmData && (
            <ConfirmDialog
              onOpenChange={confirm.closeDialog}
              open={confirm.isOpen}
              {...confirm.confirmData}
            />
          )}
        </>
      )}
    </PageLayout>
  );
};

export default MyListingsPage;
