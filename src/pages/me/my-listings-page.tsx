import { useNavigate, useSearch } from "@tanstack/react-router";
import { DollarSign, Package, ShoppingBag, Tag, Tent } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { MyItemsPageLayout } from "@/components/common/my-items-page-layout";
import { InviteNudge } from "@/components/invite/invite-nudge";
import { ListingsList } from "@/components/listings/listings-list";
import { MyOffersList } from "@/components/listings/my-offers-list";
import { MyRentals } from "@/components/rentals/my-rentals";
import { RateDeals } from "@/components/reviews/rate-deals";
import { SEOHead } from "@/components/seo/seo-head";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/auth/auth-context";
import { useConfirmDialog } from "@/hooks/use-dialog";
import { useNotifications } from "@/hooks/use-notifications";
import {
  deleteListing,
  getMyListings,
} from "@/services/listings/listings-service";
import { getRentalOffers } from "@/services/rentals/rentals-service";
import { isFeatureEnabled } from "@/settings/features";
import type { ListingWithDetails } from "@/types/listings";
import { rentalRefusal } from "@/utils/rental-refusal";
import { showError, showSuccess } from "@/utils/toast";

const MyListingsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const search = useSearch({ from: "/me/listings" });
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const confirm = useConfirmDialog();
  // News about offers: the seller's lead to a listing of mine, the buyer's
  // to the public page or the list of my offers.
  const offerNews = useNotifications().unread.filter((item) =>
    item.subject.startsWith("offer:")
  );
  const unreadAsSeller = offerNews.filter((item) =>
    item.link.startsWith("/me/listings/")
  ).length;
  const unreadAsBuyer = offerNews.length - unreadAsSeller;
  const lending = isFeatureEnabled("rentals");
  const rentalNews = useNotifications().unread.filter((item) =>
    item.link.startsWith("/me/rentals/")
  ).length;

  // Get active tab from URL or default to "listings"
  const activeTab = (search as { tab?: string })?.tab || "listings";

  useEffect(() => {
    const loadListings = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const data = await getMyListings(currentUser.id);
        setListings(data);
        if (lending) {
          // Only a badge: without it the list is still the list.
          const offers = await getRentalOffers(data.map(({ id }) => id)).catch(
            () => ({}) as Awaited<ReturnType<typeof getRentalOffers>>
          );
          setListings(data.map((l) => ({ ...l, rental: offers[l.id] })));
        }
      } catch (err) {
        console.error("Error loading listings:", err);
        setError(t("listings.my.loadError", "Failed to load listings"));
      } finally {
        setLoading(false);
      }
    };

    loadListings();
  }, [currentUser, t, lending]);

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
            rentalRefusal(t, err) ??
              t("listings.delete.error", "Failed to delete listing")
          );
        }
      },
    });
    confirm.openDialog();
  };

  if (!currentUser) {
    return null;
  }

  const handleTabChange = (value: string) => {
    void navigate({
      to: "/me/listings",
      search: { tab: value },
    });
  };

  return (
    <MyItemsPageLayout
      createLabel={t("listings.create", "Create Listing")}
      description={t(
        "listings.my.description",
        "Manage your items and vehicles in the marketplace"
      )}
      emptyDescription={t(
        "listings.my.empty",
        "You don't have any listings yet. Create your first listing!"
      )}
      emptyIcon={Package}
      emptyTitle={t("listings.my.emptyTitle", "No listings")}
      error={error}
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
      isEmpty={false}
      isLoading={false}
      onCreateClick={() => navigate({ to: "/me/listings/create" })}
      title={t("listings.my.title", "My Listings")}
    >
      <SEOHead
        description="Manage your marketplace listings."
        noIndex={true}
        title="My Listings"
      />
      <RateDeals />
      {/* Tabs */}
      <Tabs onValueChange={handleTabChange} value={activeTab}>
        <TabsList
          className={`mb-4 grid h-auto w-full sm:mb-6 ${lending ? "grid-cols-3" : "grid-cols-2"}`}
        >
          <TabsTrigger
            className="relative min-h-11 whitespace-normal px-1 text-xs leading-tight sm:px-3 sm:text-sm"
            value="listings"
          >
            <Package className="mr-2 hidden h-4 w-4 sm:block" />
            {t("listings.tabs.myListings", "My Listings")}
            {/* Badge for offers received on my listings */}
            {unreadAsSeller > 0 && (
              <span className="-right-2 -top-2 absolute inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 font-semibold text-white text-xs">
                {unreadAsSeller > 99 ? "99+" : unreadAsSeller}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            className="relative min-h-11 whitespace-normal px-1 text-xs leading-tight sm:px-3 sm:text-sm"
            value="offers"
          >
            <Tag className="mr-2 hidden h-4 w-4 sm:block" />
            {t("listings.tabs.myOffers", "My Offers")}
            {/* Badge for my offers that were answered */}
            {unreadAsBuyer > 0 && (
              <span className="-right-2 -top-2 absolute inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 font-semibold text-white text-xs">
                {unreadAsBuyer > 99 ? "99+" : unreadAsBuyer}
              </span>
            )}
          </TabsTrigger>
          {lending && (
            <TabsTrigger
              className="relative min-h-11 whitespace-normal px-1 text-xs leading-tight sm:px-3 sm:text-sm"
              value="rentals"
            >
              <Tent className="mr-2 hidden h-4 w-4 sm:block" />
              {t("listings.rental.tab", "Lending")}
              {rentalNews > 0 && (
                <span className="-right-2 -top-2 absolute inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 font-semibold text-white text-xs">
                  {rentalNews > 99 ? "99+" : rentalNews}
                </span>
              )}
            </TabsTrigger>
          )}
        </TabsList>

        {/* My Listings Tab */}
        <TabsContent value="listings">
          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner />
              <span className="ml-3 text-muted-foreground">
                {t("common.loading", "Loading...")}
              </span>
            </div>
          )}

          {/* Content */}
          {!loading && (
            <>
              {/* Stats */}
              <div className="mb-4 grid grid-cols-4 gap-2 sm:mb-6 md:gap-4">
                <Card className="gap-0 px-1 py-2 max-sm:text-center sm:p-4">
                  <div className="break-words text-muted-foreground text-xs sm:text-sm">
                    {t("listings.stats.total", "Total")}
                  </div>
                  <div className="font-semibold text-lg sm:text-2xl">
                    {listings.length}
                  </div>
                </Card>
                <Card className="gap-0 px-1 py-2 max-sm:text-center sm:p-4">
                  <div className="break-words text-muted-foreground text-xs sm:text-sm">
                    {t("listings.stats.inInventory", "In Inventory")}
                  </div>
                  <div className="font-semibold text-foreground text-lg sm:text-2xl">
                    {listings.filter((l) => l.status === "owned").length}
                  </div>
                </Card>
                <Card className="gap-0 px-1 py-2 max-sm:text-center sm:p-4">
                  <div className="break-words text-muted-foreground text-xs sm:text-sm">
                    {t("listings.stats.forSale", "For Sale")}
                  </div>
                  <div className="font-semibold text-foreground text-lg sm:text-2xl">
                    {listings.filter((l) => l.status === "for_sale").length}
                  </div>
                </Card>
                <Card className="gap-0 px-1 py-2 max-sm:text-center sm:p-4">
                  <div className="break-words text-muted-foreground text-xs sm:text-sm">
                    {t("listings.stats.sold", "Sold")}
                  </div>
                  <div className="font-semibold text-foreground text-lg sm:text-2xl">
                    {listings.filter((l) => l.status === "sold").length}
                  </div>
                </Card>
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
              {listings.some(({ status }) => status === "sold") && (
                <InviteNudge />
              )}
            </>
          )}
        </TabsContent>

        {/* My Offers Tab */}
        <TabsContent value="offers">
          {currentUser && <MyOffersList buyerId={currentUser.id} />}
        </TabsContent>

        {lending && (
          <TabsContent value="rentals">
            <MyRentals userId={currentUser.id} />
          </TabsContent>
        )}
      </Tabs>

      {/* Delete Confirmation Dialog */}
      {confirm.confirmData && (
        <ConfirmDialog
          onOpenChange={confirm.closeDialog}
          open={confirm.isOpen}
          {...confirm.confirmData}
        />
      )}
    </MyItemsPageLayout>
  );
};

export default MyListingsPage;
