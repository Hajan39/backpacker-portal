import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  DollarSign,
  MapPin,
  MessageSquare,
  Package,
  XCircle,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AdSlot } from "@/components/ads/ad-slot";
import { BoostLink } from "@/components/boost/boost-link";
import { TopBadge } from "@/components/boost/top-badge";
import { CarSaleLink } from "@/components/car-sale/car-sale-link";
import { readPrefill } from "@/components/car-sale/contract";
import { LoadFailed } from "@/components/common/load-failed";
import { Notice } from "@/components/common/notice";
import { OthersOnly, OwnerBar } from "@/components/common/owner-bar";
import { PageLayout } from "@/components/common/page-layout";
import { PriceDisplay } from "@/components/common/price-display";
import { ShareButton } from "@/components/common/share-button";
import { MyPendingOffer } from "@/components/listings/counter-offer";
import { ListingPhotos } from "@/components/listings/listing-photos";
import { MakeOfferDialog } from "@/components/listings/make-offer-dialog";
import { TransferStatus } from "@/components/listings/transfer-status";
import { RequestRental } from "@/components/rentals/request-rental";
import { MemberRatingLine } from "@/components/reviews/member-rating";
import { RateDeals } from "@/components/reviews/rate-deals";
import { ListingDetailSEO } from "@/components/seo/seo-wrapper";
import { ReportButton } from "@/components/trust/report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { NotFound } from "@/pages/not-found-page";
import { trackStep } from "@/services/analytics/steps";
import {
  getListingTransfer,
  getListingWithOwner,
  getMyOfferForListing,
} from "@/services/listings/listings-service";
import { getRentalOffer } from "@/services/rentals/rentals-service";
import { isFeatureEnabled } from "@/settings/features";
import type { CreateConversationData } from "@/types/messages";
import type { CurrencyCode } from "@/utils/currency";
import {
  getListingCategoryLabel,
  getListingConditionLabel,
  getListingStatusLabel,
} from "@/utils/listing-labels";
import { showError } from "@/utils/toast";

const LocationsMap = lazy(() =>
  import("@/components/maps/locations-map").then((m) => ({
    default: m.LocationsMap,
  }))
);

const ListingDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
  const navigate = useNavigate();
  const { currentUser, isSessionReady } = useAuth();
  const { openOrStartConversation } = useMessages();
  const { listingId } = useParams({ from: "/marketplace/listings/$listingId" });
  const [showOfferDialog, setShowOfferDialog] = useState(false);
  const [contactingLoading, setContactingLoading] = useState(false);

  const {
    data: listing = null,
    isPending: loading,
    isError: failed,
    refetch: reload,
  } = useQuery({
    // A buyer may open an item that is no longer public.
    queryKey: ["listing", listingId, "public", currentUser?.id],
    queryFn: () => getListingWithOwner(listingId),
    retry: 1,
  });

  const viewed = listing?.category;
  useEffect(() => {
    if (viewed) {
      trackStep("view_item", { category: viewed });
    }
  }, [viewed]);

  // The signed-in visitor's own offer and transfer, never other people's
  const isVisitor = Boolean(
    currentUser && listing && currentUser.id !== listing.owner_id
  );
  const { data: myOffer = null } = useQuery({
    queryKey: ["my-offer", listingId, currentUser?.id],
    queryFn: () => getMyOfferForListing(listingId),
    enabled: isSessionReady && isVisitor,
  });
  const { data: transfer, isLoading: transferLoading } = useQuery({
    queryKey: ["transfer", listingId],
    queryFn: () => getListingTransfer(listingId),
    enabled: isSessionReady && isVisitor,
  });

  const { data: rentalOffer = null, isLoading: offerLoading } = useQuery({
    queryKey: ["rentals", "offer", listingId],
    queryFn: () => getRentalOffer(listingId),
    enabled: isFeatureEnabled("rentals") && listing !== null,
  });
  const forRent = rentalOffer?.active ? rentalOffer : null;

  // What is for sale can be shown without knowing whether it is also lent.
  const waitsForOffer = offerLoading && listing?.status !== "for_sale";

  if (loading || transferLoading || waitsForOffer) {
    return (
      <PageLayout title={t("listings.detail.title", "Listing Details")}>
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">
            {t("listings.detail.loading")}
          </p>
        </div>
      </PageLayout>
    );
  }

  if (failed) {
    return (
      <PageLayout title={t("listings.detail.title", "Listing Details")}>
        <LoadFailed onRetry={() => void reload()} />
      </PageLayout>
    );
  }

  if (!listing) {
    return (
      <NotFound
        actions={
          <>
            <Button asChild size="lg">
              <Link to="/marketplace/listings">
                {t("listings.detail.backToListings")}
              </Link>
            </Button>
            {/* A buyer still sees an item that is no longer public. */}
            {!currentUser && (
              <Button
                onClick={() =>
                  document
                    .querySelector<HTMLElement>('[data-auth="login"]')
                    ?.click()
                }
                size="lg"
                variant="outline"
              >
                {t("auth.signIn", "Sign In")}
              </Button>
            )}
          </>
        }
        title={t("listings.detail.notFound")}
      />
    );
  }

  const isOwner = currentUser?.id === listing.owner_id;
  const isForSale = listing.status === "for_sale";

  const hasPendingTransfer =
    isVisitor &&
    transfer?.buyer_id === currentUser?.id &&
    (transfer?.status === "pending" || transfer?.status === "in_progress");

  // Non-owners should only see listings for sale or for rent, or ones they
  // are buying
  if (!(isOwner || isForSale || forRent || hasPendingTransfer)) {
    return (
      <PageLayout title={t("listings.detail.title", "Listing Details")}>
        <Notice tone="warning">
          {t(
            "listings.detail.notAvailable",
            "This listing is not currently available."
          )}
        </Notice>
      </PageLayout>
    );
  }

  const handleContactSeller = async (): Promise<void> => {
    if (!currentUser) {
      return;
    }
    if (!listing) {
      return;
    }
    if (contactingLoading) {
      return;
    }

    setContactingLoading(true);

    try {
      const data: CreateConversationData = {
        type: "LISTING",
        topic_ref_type: "LISTING",
        topic_ref_id: listing.id,
        participant_ids: [listing.owner_id],
      };

      const convId = await openOrStartConversation(data);
      trackStep("seller_contacted", { category: listing.category });

      if (!convId) {
        throw new Error(
          t("messages.startFailed", "Failed to start conversation")
        );
      }

      await navigate({ to: "/me/messages", search: { convId } });
    } catch (err) {
      console.error("Error starting conversation:", err);
      showError(
        t("messages.startFailed", "Failed to start conversation"),
        t("common.tryAgain")
      );
    } finally {
      setContactingLoading(false);
    }
  };

  // The owner sees the same buttons, only they do nothing.
  const mayWrite =
    isOwner || (isVisitor && Boolean(isForSale || myOffer || forRent));
  const hasOfferBox =
    (isForSale && listing.sale) ||
    listing.owner?.name ||
    (!currentUser && isForSale) ||
    mayWrite;

  return (
    <ListingDetailSEO
      description={listing.description?.slice(0, 160)}
      image={listing.photos?.[0] ?? undefined}
      title={listing.title}
    >
      <PageLayout maxWidth="2xl" title={listing.title}>
        {/* Back Button */}
        <Button
          className="mb-1 -ml-3 flex items-center gap-2 px-3 text-muted-foreground"
          onClick={() => navigate({ to: "/marketplace/listings" })}
          variant="ghost"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("listings.detail.backToListings")}
        </Button>

        {isOwner && (
          <OwnerBar visible={isForSale || forRent !== null}>
            <Button asChild>
              <Link params={{ id: listing.id }} to="/me/listings/$id">
                {t("common.edit", "Edit")}
              </Link>
            </Button>
            <BoostLink listing={listing} />
            {/* Nobody else gets it, so it is not among what others see. */}
            {listing.vehicle_details?.vin && (
              <p className="w-full break-all text-muted-foreground text-sm">
                {t("listings.detail.vin")}:{" "}
                <span className="font-medium text-foreground">
                  {listing.vehicle_details.vin}
                </span>
              </p>
            )}
          </OwnerBar>
        )}
        {/* Main Content */}
        {/* A phone shows the price and what to do right under the photos. */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3 lg:grid-rows-[auto_1fr] lg:gap-6">
          <Card className="gap-0 overflow-hidden py-0 lg:col-span-2">
            {/* Images Gallery */}
            <div className="relative">
              {listing.photos && listing.photos.length > 0 ? (
                <ListingPhotos photos={listing.photos} title={listing.title} />
              ) : (
                <div className="flex aspect-video items-center justify-center bg-muted-strong">
                  <Package className="h-16 w-16 text-muted-foreground" />
                </div>
              )}
              {listing.promoted_until && (
                <TopBadge className="absolute top-4 left-4" />
              )}
            </div>

            <div className="p-4">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      {getListingCategoryLabel(t, listing.category)}
                    </Badge>
                    {listing.condition && (
                      <Badge variant="outline">
                        {getListingConditionLabel(t, listing.condition)}
                      </Badge>
                    )}
                    <Badge variant={isForSale ? "default" : "secondary"}>
                      {listing.status
                        ? getListingStatusLabel(t, listing.status)
                        : ""}
                    </Badge>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ShareButton
                    contentType="listing"
                    id={listing.id}
                    title={listing.title}
                  />
                </div>
              </div>
            </div>
          </Card>

          {hasOfferBox && (
            <Card className="lg:sticky lg:top-24 lg:col-start-3 lg:row-span-2 lg:row-start-1">
              <CardContent>
                {/* Price */}
                {isForSale && listing.sale && (
                  <div className="mb-4">
                    <div className="text-muted-foreground text-sm">
                      {t("listings.detail.price", "Price")}
                    </div>
                    <PriceDisplay
                      amount={listing.sale.price}
                      className="font-semibold text-3xl text-foreground tracking-tight"
                      currency={listing.sale.currency as CurrencyCode}
                      locale={i18n.language}
                    />
                  </div>
                )}

                {/* Seller Info & Actions */}
                <div>
                  <div className="flex flex-col gap-4">
                    <div>
                      {listing.owner?.name && (
                        <>
                          <h3 className="text-muted-foreground text-sm">
                            {t("listings.detail.seller")}
                          </h3>
                          <Link
                            className="font-medium text-primary hover:underline"
                            params={{ uid: listing.owner_id }}
                            to="/users/$uid"
                          >
                            {listing.owner.name}
                          </Link>
                          <div>
                            <MemberRatingLine userId={listing.owner_id} />
                          </div>
                        </>
                      )}
                      {typeof listing.seller_business === "boolean" && (
                        <p className="mt-1 text-muted-foreground text-sm">
                          {listing.seller_business
                            ? t("listings.detail.sellerBusiness")
                            : t("listings.detail.sellerPrivate")}
                        </p>
                      )}
                    </div>
                    {!currentUser && isForSale && (
                      <Button
                        className="flex w-full items-center gap-2"
                        onClick={() =>
                          document
                            .querySelector<HTMLElement>('[data-auth="login"]')
                            ?.click()
                        }
                        type="button"
                      >
                        {t(
                          "listings.detail.signInToOffer",
                          "Sign in to make an offer"
                        )}
                      </Button>
                    )}
                    {mayWrite && (
                      <OthersOnly preview={isOwner}>
                        <div className="space-y-3">
                          {/* Show existing offer if any */}
                          {myOffer &&
                            (myOffer.status === "pending" ||
                              myOffer.status === "accepted") && (
                              <Card
                                className={
                                  myOffer.status === "accepted"
                                    ? "border-success-line bg-success-soft"
                                    : "border-primary-line bg-primary-soft"
                                }
                              >
                                <CardContent className="pt-4">
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2">
                                        {myOffer.status === "pending" && (
                                          <Clock className="h-5 w-5 text-warning" />
                                        )}
                                        {myOffer.status === "accepted" && (
                                          <CheckCircle className="h-5 w-5 text-success" />
                                        )}
                                        <span className="font-semibold text-foreground">
                                          {t(
                                            "listings.detail.yourOffer",
                                            "Your Offer"
                                          )}
                                        </span>
                                      </div>
                                      <div className="mt-2 flex items-baseline gap-2">
                                        <span className="font-bold text-2xl text-primary">
                                          {myOffer.offered_price.toLocaleString(
                                            locale
                                          )}
                                        </span>
                                        <span className="text-muted-foreground">
                                          {myOffer.currency}
                                        </span>
                                        {myOffer.status === "pending" && (
                                          <Badge
                                            className="ml-2"
                                            variant="outline"
                                          >
                                            {t(
                                              "listings.offers.status.pending",
                                              "Pending"
                                            )}
                                          </Badge>
                                        )}
                                        {myOffer.status === "accepted" && (
                                          <Badge className="ml-2 bg-success-soft text-success">
                                            {t(
                                              "listings.offers.status.accepted",
                                              "Accepted"
                                            )}
                                          </Badge>
                                        )}
                                      </div>
                                      {myOffer.message && (
                                        <p className="mt-2 text-muted-foreground text-sm">
                                          {myOffer.message}
                                        </p>
                                      )}
                                      <p className="mt-2 text-muted-foreground text-xs">
                                        {t(
                                          "listings.detail.offeredOn",
                                          "Offered on"
                                        )}{" "}
                                        {new Date(
                                          myOffer.created_at || ""
                                        ).toLocaleDateString(locale)}
                                      </p>
                                    </div>
                                    {myOffer.status === "pending" && (
                                      <Button
                                        onClick={() => setShowOfferDialog(true)}
                                        size="sm"
                                        variant="outline"
                                      >
                                        {t(
                                          "listings.detail.updateOffer",
                                          "Update Offer"
                                        )}
                                      </Button>
                                    )}
                                  </div>
                                  <MyPendingOffer offer={myOffer} />
                                </CardContent>
                              </Card>
                            )}
                          {isForSale &&
                            myOffer &&
                            myOffer.status === "rejected" && (
                              <>
                                {/* Show rejected offer with option to make new one */}
                                <Card className="border-danger-line bg-danger-soft">
                                  <CardContent className="pt-4">
                                    <div className="flex items-start gap-3">
                                      <XCircle className="h-5 w-5 shrink-0 text-danger" />
                                      <div className="flex-1">
                                        <div className="font-semibold text-foreground">
                                          {t(
                                            "listings.detail.offerRejected",
                                            "Your offer was rejected"
                                          )}
                                        </div>
                                        <p className="mt-1 text-muted-foreground text-sm">
                                          {t(
                                            "listings.detail.rejectedOffer",
                                            "Offered"
                                          )}
                                          :{" "}
                                          {myOffer.offered_price.toLocaleString(
                                            locale
                                          )}{" "}
                                          {myOffer.currency}
                                        </p>
                                        <p className="mt-1 text-muted-foreground text-xs">
                                          {new Date(
                                            myOffer.created_at || ""
                                          ).toLocaleDateString(locale)}
                                        </p>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                                <Button
                                  className="flex w-full items-center gap-2"
                                  onClick={() => setShowOfferDialog(true)}
                                  variant="default"
                                >
                                  <DollarSign className="h-4 w-4" />
                                  {t(
                                    "listings.detail.makeNewOffer",
                                    "Make New Offer"
                                  )}
                                </Button>
                              </>
                            )}
                          {isForSale &&
                            !["pending", "accepted", "rejected"].includes(
                              myOffer?.status ?? ""
                            ) && (
                              <Button
                                className="flex w-full items-center gap-2"
                                onClick={() => setShowOfferDialog(true)}
                                variant="default"
                              >
                                <DollarSign className="h-4 w-4" />
                                {t("listings.detail.makeOffer")}
                              </Button>
                            )}

                          <Button
                            className="flex w-full items-center gap-2"
                            disabled={contactingLoading}
                            loading={contactingLoading}
                            onClick={handleContactSeller}
                            variant="outline"
                          >
                            <MessageSquare className="h-4 w-4" />
                            {t("listings.detail.contactSeller")}
                          </Button>
                        </div>
                      </OthersOnly>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="lg:col-span-2">
            <CardContent>
              {/* Location */}
              {(listing.primary_location ||
                (listing.locations && listing.locations.length > 0)) && (
                <div className="mb-6">
                  <div className="mb-4 flex items-start gap-2">
                    <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <h3 className="mb-1 font-semibold text-lg">
                        {t("listings.detail.location")}
                      </h3>
                      {listing.primary_location && (
                        <p className="text-foreground">
                          {[
                            listing.primary_location.city,
                            listing.primary_location.country,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      )}
                      {listing.locations && listing.locations.length > 1 && (
                        <p className="mt-1 text-muted-foreground text-sm">
                          {t("listings.detail.locationsAvailable", {
                            count: listing.locations.length,
                          })}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Map */}
                  {listing.locations?.some(
                    (loc) => loc.latitude !== null && loc.longitude !== null
                  ) && (
                    <div className="mt-4">
                      <Suspense
                        fallback={
                          <div className="flex h-72 items-center justify-center rounded-lg border bg-muted/50">
                            <p className="text-muted-foreground text-sm">
                              {t("common.loadingMap", "Loading map…")}
                            </p>
                          </div>
                        }
                      >
                        <LocationsMap
                          height="18rem"
                          locations={listing.locations.map((loc, idx) => ({
                            cityName: loc.city || "",
                            countryName: loc.country || "",
                            latitude: loc.latitude || null,
                            longitude: loc.longitude || null,
                            isPrimary: loc.is_primary || idx === 0,
                          }))}
                        />
                      </Suspense>
                    </div>
                  )}
                </div>
              )}

              {/* Vehicle Details */}
              {listing.category === "vehicle" && listing.vehicle_details && (
                <div className="mb-6 rounded-lg bg-muted p-4">
                  <h3 className="mb-3 font-semibold text-lg">
                    {t("listings.detail.vehicleDetails")}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <div>
                      <span className="text-muted-foreground text-sm">
                        {t("listings.detail.make")}
                      </span>
                      <p className="font-medium">
                        {listing.vehicle_details.make}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-sm">
                        {t("listings.detail.model")}
                      </span>
                      <p className="font-medium">
                        {listing.vehicle_details.model}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-sm">
                        {t("listings.detail.year")}
                      </span>
                      <p className="font-medium">
                        {listing.vehicle_details.year}
                      </p>
                    </div>
                    {listing.vehicle_details.mileage_km && (
                      <div>
                        <span className="text-muted-foreground text-sm">
                          {t("listings.detail.mileage")}
                        </span>
                        <p className="font-medium">
                          {listing.vehicle_details.mileage_km.toLocaleString(
                            locale
                          )}{" "}
                          km
                        </p>
                      </div>
                    )}
                    {listing.vehicle_details.inspection_valid_until && (
                      <div>
                        <span className="text-muted-foreground text-sm">
                          {t("listings.detail.inspectionValid")}
                        </span>
                        <p className="font-medium">
                          {new Date(
                            listing.vehicle_details.inspection_valid_until
                          ).toLocaleDateString(locale)}
                        </p>
                      </div>
                    )}
                  </div>
                  {listing.vehicle_details.equipment &&
                    listing.vehicle_details.equipment.length > 0 && (
                      <div className="mt-4">
                        <span className="text-muted-foreground text-sm">
                          {t("listings.detail.equipment")}
                        </span>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {listing.vehicle_details.equipment.map((item) => (
                            <Badge key={item} variant="outline">
                              {item}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  {listing.vehicle_details.inspection_notes && (
                    <div className="mt-4">
                      <span className="text-muted-foreground text-sm">
                        {t("listings.detail.inspectionNotes")}
                      </span>
                      <p className="mt-1 text-foreground">
                        {listing.vehicle_details.inspection_notes}
                      </p>
                    </div>
                  )}
                  {isFeatureEnabled("carsale") &&
                    (isOwner || myOffer?.status === "accepted") && (
                      <CarSaleLink
                        prefill={readPrefill({
                          make: listing.vehicle_details.make,
                          model: listing.vehicle_details.model,
                          year: listing.vehicle_details.year,
                          odometer: listing.vehicle_details.mileage_km,
                          // Only a price that was agreed: the asking price in the
                          // seller's contract could differ from the buyer's.
                          ...(myOffer?.status === "accepted" && {
                            price: myOffer.offered_price,
                            currency: myOffer.currency,
                          }),
                        })}
                      />
                    )}
                </div>
              )}

              {/* Description */}
              <div className="mb-6">
                <h3 className="mb-2 font-semibold text-lg">
                  {t("listings.detail.description")}
                </h3>
                <p className="whitespace-pre-wrap text-foreground">
                  {listing.description}
                </p>
              </div>

              {/* Created date */}
              <div className="mb-6 flex items-center gap-1 text-muted-foreground text-sm">
                <Calendar className="h-4 w-4" />
                <span>
                  {t("listings.detail.listedOn")}{" "}
                  {new Date(listing.created_at || "").toLocaleDateString(
                    locale
                  )}
                </span>
              </div>

              {/* Buyer's pending transfer */}
              {hasPendingTransfer && currentUser && (
                <div className="mb-6">
                  <TransferStatus
                    listingId={listing.id}
                    userId={currentUser.id}
                  />
                </div>
              )}

              {forRent && <RequestRental isOwner={isOwner} offer={forRent} />}

              <RateDeals contextId={listing.id} />

              {!isOwner && <ReportButton id={listing.id} type="listing" />}
            </CardContent>
          </Card>
          <div className="mt-6 empty:hidden">
            <AdSlot category={listing.category} place="market" />
          </div>
        </div>

        {/* Make Offer Dialog */}
        {listing && (
          <MakeOfferDialog
            existingOffer={myOffer?.status === "pending" ? myOffer : null}
            key={`${myOffer?.id}-${myOffer?.updated_at}`}
            listing={listing}
            onOpenChange={setShowOfferDialog}
            open={showOfferDialog}
          />
        )}
      </PageLayout>
    </ListingDetailSEO>
  );
};

export default ListingDetailPage;
