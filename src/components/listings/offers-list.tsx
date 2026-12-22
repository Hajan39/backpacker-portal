import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@ui/badge";
import { Button } from "@ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ui/card";
import { ConfirmDialog } from "@ui/confirm-dialog";
import { Check, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  acceptOffer,
  getListingOffers,
  markOfferAsReadBySeller,
  rejectOffer,
} from "@/services/listings/listings-service";
import type { ListingOffer } from "@/types/listings";

type OffersListProps = {
  listingId: string;
  askingPrice?: number;
  currency?: string;
};

export function OffersList({
  listingId,
  askingPrice = 0,
  currency = "EUR",
}: OffersListProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [confirmAccept, setConfirmAccept] = useState<string | null>(null);
  const [confirmReject, setConfirmReject] = useState<string | null>(null);

  const {
    data: offers,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["offers", listingId],
    queryFn: () => getListingOffers(listingId),
  });

  // Mark all pending offers as read when seller views them
  useEffect(() => {
    if (!(offers && currentUser) || offers.length === 0) {
      return;
    }

    const markOffersAsRead = async () => {
      const unreadOffers = offers.filter(
        (offer) => offer.read_by_seller === false && offer.status === "pending"
      );

      if (unreadOffers.length > 0) {
        await Promise.all(
          unreadOffers.map((offer) =>
            markOfferAsReadBySeller(offer.id, currentUser.id)
          )
        );
        // Refetch to update the UI
        void refetch();
      }
    };

    void markOffersAsRead();
  }, [offers, currentUser, refetch]);

  const acceptOfferMutation = useMutation({
    mutationFn: (offerId: string) => acceptOffer(offerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers", listingId] });
      queryClient.invalidateQueries({ queryKey: ["listing", listingId] });
      queryClient.invalidateQueries({ queryKey: ["myListings"] });
    },
  });

  const rejectOfferMutation = useMutation({
    mutationFn: (offerId: string) => rejectOffer(offerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers", listingId] });
    },
  });

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "pending": {
        return (
          <Badge variant="secondary">
            {t("listings.offers.status.pending", "Pending")}
          </Badge>
        );
      }
      case "accepted": {
        return (
          <Badge className="bg-green-100 text-green-800">
            {t("listings.offers.status.accepted", "Accepted")}
          </Badge>
        );
      }
      case "rejected": {
        return (
          <Badge variant="destructive">
            {t("listings.offers.status.rejected", "Rejected")}
          </Badge>
        );
      }
      case "cancelled": {
        return (
          <Badge variant="outline">
            {t("listings.offers.status.cancelled", "Cancelled")}
          </Badge>
        );
      }
      case "expired": {
        return (
          <Badge variant="outline">
            {t("listings.offers.status.expired", "Expired")}
          </Badge>
        );
      }
      default: {
        return <Badge>{status || "Unknown"}</Badge>;
      }
    }
  };

  const calculateDifference = (offeredPrice: number) => {
    const diff = askingPrice - offeredPrice;
    const percent = askingPrice > 0 ? (diff / askingPrice) * 100 : 0;
    return {
      amount: diff,
      percent: percent.toFixed(1),
    };
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="py-8">
            <div className="h-24 w-full animate-pulse rounded-lg bg-muted" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-8">
            <div className="h-24 w-full animate-pulse rounded-lg bg-muted" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!offers || offers.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">
            {t("listings.offers.empty", "No offers yet")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {offers.map((offer: ListingOffer) => {
        const diff = calculateDifference(offer.offered_price);
        const isPending = offer.status === "pending";

        return (
          <Card key={offer.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                      <User className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        {t("listings.offers.buyerOffer", "Buyer's Offer")}
                      </CardTitle>
                      <CardDescription>
                        {new Date(offer.created_at || "").toLocaleDateString(
                          locale,
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </CardDescription>
                    </div>
                  </div>
                </div>
                {getStatusBadge(offer.status)}
              </div>
            </CardHeader>

            <CardContent>
              <div className="space-y-4">
                {/* Offered Price */}
                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <div className="mb-1 text-muted-foreground text-sm">
                    {t("listings.offers.offeredPrice", "Offered Price")}
                  </div>
                  <div className="flex items-baseline justify-between">
                    <div className="font-bold text-2xl">
                      {offer.offered_price.toLocaleString(locale)}{" "}
                      {offer.currency || currency}
                    </div>
                    {askingPrice > 0 && (
                      <div
                        className={`text-sm ${
                          diff.amount > 0 ? "text-red-600" : "text-green-600"
                        }`}
                      >
                        {diff.amount > 0 ? "-" : "+"}
                        {Math.abs(diff.amount).toLocaleString(locale)} (
                        {Math.abs(Number.parseFloat(diff.percent))}%)
                      </div>
                    )}
                  </div>
                </div>

                {/* Message */}
                {offer.message && (
                  <div>
                    <div className="mb-1 font-medium text-sm">
                      {t("listings.offers.message", "Message")}
                    </div>
                    <p className="text-muted-foreground text-sm">
                      {offer.message}
                    </p>
                  </div>
                )}

                {/* Actions */}
                {isPending && (
                  <div className="flex gap-2 pt-2">
                    <Button
                      className="flex-1"
                      disabled={acceptOfferMutation.isPending}
                      onClick={() => {
                        setConfirmAccept(offer.id);
                      }}
                      variant="default"
                    >
                      <Check className="mr-2 h-4 w-4" />
                      {acceptOfferMutation.isPending
                        ? t("common.accepting", "Accepting...")
                        : t("listings.offers.accept", "Accept Offer")}
                    </Button>
                    <Button
                      className="flex-1"
                      disabled={rejectOfferMutation.isPending}
                      onClick={() => {
                        setConfirmReject(offer.id);
                      }}
                      variant="outline"
                    >
                      <X className="mr-2 h-4 w-4" />
                      {rejectOfferMutation.isPending
                        ? t("common.rejecting", "Rejecting...")
                        : t("listings.offers.reject", "Reject")}
                    </Button>
                  </div>
                )}

                {/* Error Display */}
                {(acceptOfferMutation.error || rejectOfferMutation.error) && (
                  <div className="rounded-lg bg-destructive/10 p-3 text-destructive text-sm">
                    {(() => {
                      if (acceptOfferMutation.error instanceof Error) {
                        return acceptOfferMutation.error.message;
                      }
                      if (rejectOfferMutation.error instanceof Error) {
                        return rejectOfferMutation.error.message;
                      }
                      return t("listings.offers.error", "An error occurred");
                    })()}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        confirmLabel={t("listings.offers.accept", "Accept Offer")}
        description={t(
          "listings.offers.confirmAcceptDesc",
          "Accept this offer? This will start the transfer process."
        )}
        onConfirm={() => {
          if (confirmAccept) {
            acceptOfferMutation.mutate(confirmAccept);
          }
        }}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmAccept(null);
          }
        }}
        open={confirmAccept !== null}
        title={t("listings.offers.confirmAccept", "Accept Offer")}
        variant="default"
      />

      <ConfirmDialog
        confirmLabel={t("listings.offers.reject", "Reject")}
        description={t(
          "listings.offers.confirmRejectDesc",
          "Reject this offer? This action cannot be undone."
        )}
        onConfirm={() => {
          if (confirmReject) {
            rejectOfferMutation.mutate(confirmReject);
          }
        }}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmReject(null);
          }
        }}
        open={confirmReject !== null}
        title={t("listings.offers.confirmReject", "Reject Offer")}
        variant="destructive"
      />
    </div>
  );
}
