import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Badge } from "@ui/badge";
import { Button } from "@ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ui/card";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  ExternalLink,
  XCircle,
} from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  getMyOffers,
  markOfferAsReadByBuyer,
} from "@/services/listings/listings-service";
import type { ListingOffer } from "@/types/listings";

type MyOffersListProps = {
  buyerId: string;
};

export function MyOffersList({ buyerId }: MyOffersListProps) {
  const { t } = useTranslation();

  const {
    data: offers,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["myOffers", buyerId],
    queryFn: () => getMyOffers(buyerId),
  });

  // Mark all visible offers as read when component mounts
  useEffect(() => {
    if (!offers || offers.length === 0) {
      return;
    }

    const markOffersAsRead = async () => {
      const unreadOffers = offers.filter(
        (offer) =>
          offer.read_by_buyer === false &&
          (offer.status === "accepted" || offer.status === "rejected")
      );

      if (unreadOffers.length > 0) {
        await Promise.all(
          unreadOffers.map((offer) => markOfferAsReadByBuyer(offer.id, buyerId))
        );
        // Refetch to update the UI
        void refetch();
      }
    };

    void markOffersAsRead();
  }, [offers, buyerId, refetch]);

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "accepted":
        return <CheckCircle className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      case "withdrawn":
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
        className: "bg-green-100 text-green-800",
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
        <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
        <span className="ml-3 text-gray-600">
          {t("common.loading", "Loading...")}
        </span>
      </div>
    );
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
      {offers.map((offer: ListingOffer & { listing?: unknown }) => {
        const listing = offer.listing as
          | {
              id?: string;
              title?: string;
              status?: string;
              sale?: { price?: number; currency?: string };
              category?: string;
              images?: string[];
              owner?: {
                id?: string;
                full_name?: string;
                username?: string;
                avatar_url?: string;
              };
            }
          | undefined;
        const listingImage = listing?.images?.[0];
        const sellerName =
          listing?.owner?.full_name || listing?.owner?.username || "Unknown";

        return (
          <Card key={offer.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-1 gap-4">
                  {/* Listing Image */}
                  {listingImage && (
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg">
                      <img
                        alt={listing?.title || "Listing"}
                        className="h-full w-full object-cover"
                        height="80"
                        src={listingImage}
                        width="80"
                      />
                    </div>
                  )}

                  {/* Offer Details */}
                  <div className="flex-1">
                    <CardTitle className="text-lg">
                      {listing?.title ||
                        t("listings.offers.unknownListing", "Unknown Listing")}
                    </CardTitle>
                    <CardDescription>
                      {t("listings.offers.sellerLabel", "Seller")}: {sellerName}
                    </CardDescription>
                    <div className="mt-1 text-muted-foreground text-sm">
                      {t("listings.offers.offeredOn", "Offered on")}{" "}
                      {new Date(offer.created_at || "").toLocaleDateString(
                        "cs-CZ",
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
                      {listing?.sale?.price?.toLocaleString()}{" "}
                      {listing?.sale?.currency || "EUR"}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground text-sm">
                      {t("listings.offers.yourOffer", "Your Offer")}
                    </div>
                    <div className="font-bold text-lg text-primary">
                      {offer.offered_price.toLocaleString()} {offer.currency}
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

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-2">
                  <Button asChild size="sm" variant="outline">
                    <Link
                      params={{ id: listing?.id }}
                      to="/marketplace/listings/$id"
                    >
                      <ExternalLink className="mr-2 h-4 w-4" />
                      {t("listings.offers.viewListing", "View Listing")}
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
