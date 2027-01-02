import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";
import { ViewAsOthers } from "@/components/common/owner-bar";
import { PageLayout } from "@/components/common/page-layout";
import {
  ListingForm,
  listingToFormData,
} from "@/components/forms/listings/listing-form";
import { OffersList } from "@/components/listings/offers-list";
import { TransferStatus } from "@/components/listings/transfer-status";
import { RentalSettings } from "@/components/rentals/rental-offer-form";
import { SEOHead } from "@/components/seo/seo-head";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  deleteListing,
  getListingOffers,
  getListingWithDetails,
  publishListing,
  unpublishListing,
  updateListing,
} from "@/services/listings/listings-service";
import { forgetPhotos } from "@/services/photos-service";
import { isFeatureEnabled } from "@/settings/features";
import { refresh } from "@/settings/refresh";
import type { CreateListingData } from "@/types/listings";
import { getListingStatusLabel } from "@/utils/listing-labels";
import { rentalRefusal } from "@/utils/rental-refusal";
import { isNoRow } from "@/utils/supabase-helpers";

const EditListingPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const { id } = useParams({ from: "/me/listings/$id" });
  const [error, setError] = useState<string | null>(null);
  const {
    data: listing = null,
    isPending: loading,
    error: loadError,
  } = useQuery({
    queryKey: ["listing", id],
    queryFn: () => getListingWithDetails(id),
  });
  // The same key as OffersList, so it is loaded once.
  const { data: offers = [] } = useQuery({
    queryKey: ["offers", id],
    queryFn: () => getListingOffers(id),
    enabled: listing?.status === "for_sale",
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSubmit = async (data: CreateListingData) => {
    if (!(currentUser && listing)) {
      throw new Error(
        t(
          "listings.edit.notAllowed",
          "You must be logged in and own this listing to edit it"
        )
      );
    }

    // Convert CreateListingData to UpdateListingData by adding listing_id to locations
    // The form only knows "owned" and "for sale". A listing that is mid-transfer
    // or sold keeps its status, otherwise saving any edit would undo the sale.
    const statusIsEditable =
      listing.status === "owned" || listing.status === "for_sale";
    const updateData = {
      ...data,
      status: statusIsEditable
        ? data.status
        : (listing.status as CreateListingData["status"]),
      locations: data.locations?.map((loc) => ({
        ...loc,
        listing_id: id,
      })),
    };

    await updateListing(id, updateData);
    if (data.photos) {
      await forgetPhotos(listing.photos ?? [], data.photos);
    }
    refresh(queryClient, "listings");

    // Handle sale status change
    const isForSale = data.status === "for_sale";
    if (!statusIsEditable) {
      navigate({ to: "/me/listings" });
      return;
    }
    if (isForSale && listing.status !== "for_sale") {
      await publishListing(id, {
        price: data.sale?.price || 0,
        currency: (data.sale?.currency || "CZK") as "CZK" | "EUR" | "USD",
      });
    } else if (!isForSale && listing.status === "for_sale") {
      await unpublishListing(id);
    } else if (isForSale && data.sale) {
      // Update price if already for sale
      await publishListing(id, {
        price: data.sale.price,
        currency: (data.sale.currency || "CZK") as "CZK" | "EUR" | "USD",
      });
    }

    refresh(queryClient, "listings");
    navigate({ to: "/me/listings" });
  };

  const handleDelete = (): void => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await deleteListing(id);
      refresh(queryClient, "listings");
      navigate({ to: "/me/listings" });
    } catch (err) {
      console.error("Error deleting listing:", err);
      setError(
        rentalRefusal(t, err) ??
          t("listings.delete.error", "Failed to delete listing")
      );
    }
  };

  if (loading) {
    return (
      <PageLayout title={t("listings.edit.title", "Edit Listing")}>
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">
            {t("common.loading", "Loading...")}
          </p>
        </div>
      </PageLayout>
    );
  }

  if (loadError && !(listing || isNoRow(loadError.cause))) {
    return (
      <PageLayout title={t("listings.edit.title", "Edit Listing")}>
        <Card>
          <CardContent>
            <Notice tone="danger">{t("error.loadFailed")}</Notice>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (!(currentUser && listing)) {
    return (
      <PageLayout title={t("listings.edit.title", "Edit Listing")}>
        <Card>
          <CardContent>
            <p className="text-center text-muted-foreground">
              {t("listings.detail.notFound", "Listing not found")}
            </p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  // Only the owner can edit their listing
  if (currentUser.id !== listing.owner_id) {
    return (
      <PageLayout title={t("listings.edit.title", "Edit Listing")}>
        <Card>
          <CardContent>
            <p className="text-center text-muted-foreground">
              {t(
                "listings.edit.notOwner",
                "You don't have permission to edit this listing."
              )}
            </p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout maxWidth="lg" title={t("listings.edit.title", "Edit Listing")}>
      <SEOHead
        description="Edit your marketplace listing."
        noIndex={true}
        title={t("listings.edit.title", "Edit Listing")}
      />
      {/* Back Button */}
      <Button
        className="-mt-4 mb-4 -ml-4 flex items-center gap-2"
        onClick={() => navigate({ to: "/me/listings" })}
        variant="ghost"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("listings.backToMyListings", "Back to My Listings")}
      </Button>

      {/* Header with Delete Button */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge className="mr-auto" variant="secondary">
          {listing.status ? getListingStatusLabel(t, listing.status) : ""}
        </Badge>
        <ViewAsOthers
          params={{ listingId: id }}
          to="/marketplace/listings/$listingId"
        />
        <Button
          className="flex items-center gap-2"
          onClick={handleDelete}
          size="sm"
          variant="destructive"
        >
          <Trash2 className="h-4 w-4" />
          {t("common.delete", "Delete")}
        </Button>
      </div>

      {error && (
        <Notice className="mb-4" role="alert" tone="danger">
          {error}
        </Notice>
      )}

      <div className="space-y-8">
        {/* Somebody is waiting for an answer, so this goes first. */}
        {listing.status === "for_sale" && offers.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>
                {t("listings.offers.title", "Offers from Buyers")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <OffersList
                askingPrice={listing.sale?.price}
                currency={listing.sale?.currency || undefined}
                listingId={id}
              />
            </CardContent>
          </Card>
        )}

        <ListingForm
          cancelLabel={t("common.cancel", "Cancel")}
          editing
          initialValues={listingToFormData(listing)}
          onCancel={() => navigate({ to: "/me/listings" })}
          onSubmit={handleSubmit}
          submitLabel={t("common.saveChanges", "Save Changes")}
        />

        {isFeatureEnabled("rentals") &&
          listing.category !== "vehicle" &&
          (listing.status === "owned" || listing.status === "for_sale") && (
            <RentalSettings listing={listing} />
          )}

        {/* Transfer Status Section */}
        {listing.status === "pending_transfer" && currentUser && (
          <TransferStatus listingId={id} userId={currentUser.id} />
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        confirmLabel={t("common.delete", "Delete")}
        description={t(
          "listings.deleteConfirmDesc",
          "Are you sure you want to delete this listing? This action cannot be undone."
        )}
        onConfirm={confirmDelete}
        onOpenChange={setShowDeleteConfirm}
        open={showDeleteConfirm}
        title={t("listings.deleteConfirm", "Delete Listing")}
        variant="destructive"
      />
    </PageLayout>
  );
};

export default EditListingPage;
