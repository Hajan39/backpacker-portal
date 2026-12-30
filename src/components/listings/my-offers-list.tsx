import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Badge } from "@ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ui/card";
import { AlertCircle, CheckCircle, Clock, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { LoadFailed } from "@/components/common/load-failed";
import { MyPendingOffer } from "@/components/listings/counter-offer";
import { cn } from "@/lib/utils";
import { getMyOffers } from "@/services/listings/listings-service";
import type { ListingOfferWithListing } from "@/types/listings";

type MyOffersListProps = {
  buyerId: string;
};

export function MyOffersList({ buyerId }: MyOffersListProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;

  const {
    data: offers,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["myOffers", buyerId],
    queryFn: () => getMyOffers(buyerId),
  });

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "accepted":
        return <CheckCircle className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      case "withdrawn":
      case "cancelled":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string | null) => {
    const statusConfig = {
      pending: {
        label: t("listings.offers.status.pending", "Pending"),
        variant: "default" as const,
        className: "",
      },
      accepted: {
        label: t("listings.offers.status.accepted", "Accepted"),
        variant: "default" as const,
        className: "bg-success-soft text-success",
      },
      rejected: {
        label: t("listings.offers.status.rejected", "Rejected"),
        variant: "destructive" as const,
        className: "",
      },
      withdrawn: {
        label: t("listings.offers.status.withdrawn", "Withdrawn"),
        variant: "secondary" as const,
        className: "",
      },
      // The handover was called off.
      cancelled: {
        label: t("listings.transfer.status.cancelled", "Cancelled"),
        variant: "secondary" as const,
        className: "",
      },
    };

    const config =
      statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;

    return (
      <Badge className={config.className || undefined} variant={config.variant}>
        <span className="mr-1">{getStatusIcon(status)}</span>
        {config.label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-primary border-b-2" />
        <span className="ml-3 text-muted-foreground">
          {t("common.loading", "Loading...")}
        </span>
      </div>
    );
  }

  if (isError) {
    return <LoadFailed onRetry={() => void refetch()} />;
  }

  if (!offers || offers.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">
            {t("listings.offers.myEmpty", "You haven't made any offers yet")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {offers.map((offer: ListingOfferWithListing) => {
        const { listing } = offer;
        const listingImage = listing?.photos?.[0];
        const sellerName =
          listing?.owner?.display_name ||
          listing?.owner?.name ||
          t("common.unknown", "Unknown");

        return (
          <Card
            // Sold to somebody else, it cannot be opened any more.
            className={cn(listing && clickableCardClass)}
            key={offer.id}
          >
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-1 gap-4">
                  {/* Listing Image */}
                  {listingImage && (
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg">
                      <img
                        alt={
                          listing?.title || t("search.types.listing", "Listing")
                        }
                        className="h-full w-full object-cover"
                        height="80"
                        loading="lazy"
                        src={listingImage}
                        width="80"
                      />
                    </div>
                  )}

                  {/* Offer Details */}
                  <div className="flex-1">
                    <CardTitle className="text-lg">
                      {listing ? (
                        <Link
                          className={cardLinkClass}
                          params={{ listingId: listing.id }}
                          to="/marketplace/listings/$listingId"
                        >
                          {listing.title}
                        </Link>
                      ) : (
                        t("listings.offers.unknownListing", "Unknown Listing")
                      )}
                    </CardTitle>
                    <CardDescription>
                      {t("listings.offers.sellerLabel", "Seller")}: {sellerName}
                    </CardDescription>
                    <div className="mt-1 text-muted-foreground text-sm">
                      {t("listings.offers.offeredOn", "Offered on")}{" "}
                      {new Date(offer.created_at || "").toLocaleDateString(
                        locale,
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }
                      )}
                    </div>
                  </div>
                </div>

                {/* Status Badge */}
                {getStatusBadge(offer.status)}
              </div>
            </CardHeader>

            <CardContent>
              <div className="space-y-4">
                {/* Price Comparison */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-muted-foreground text-sm">
                      {t("listings.offers.askingPrice", "Asking Price")}
                    </div>
                    <div className="font-semibold text-lg">
                      {listing?.sale?.[0]?.price?.toLocaleString(locale)}{" "}
                      {listing?.sale?.[0]?.currency || "EUR"}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground text-sm">
                      {t("listings.offers.yourOffer", "Your Offer")}
                    </div>
                    <div className="font-bold text-lg text-primary">
                      {offer.offered_price.toLocaleString(locale)}{" "}
                      {offer.currency}
                    </div>
                  </div>
                </div>

                {/* Message */}
                {offer.message && (
                  <div className="rounded-lg bg-muted p-3">
                    <div className="text-muted-foreground text-sm">
                      {t("listings.offers.yourMessage", "Your message")}:
                    </div>
                    <p className="mt-1 text-sm">{offer.message}</p>
                  </div>
                )}

                <div className="relative z-10 empty:hidden">
                  <MyPendingOffer offer={offer} />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
