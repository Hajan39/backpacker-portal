import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { ConfirmDialog } from "@ui/confirm-dialog";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { Notice } from "@/components/common/notice";
import { SuggestPrice } from "@/components/listings/counter-offer";
import { MessageButton } from "@/components/meet/meet-ui";
import { MemberAvatar } from "@/components/user/member-avatar";
import { usePerson } from "@/hooks/use-person";
import {
  acceptOffer,
  getListingOffers,
  rejectOffer,
} from "@/services/listings/listings-service";
import { refresh } from "@/settings/refresh";
import type { ListingOffer } from "@/types/listings";

const SIGNED = { signDisplay: "exceptZero" } as const;
const PERCENT = { style: "percent", maximumFractionDigits: 1 } as const;

/** Who made the offer, and when. */
function Buyer({ id, when }: { id: string; when: string }) {
  const { name, person } = usePerson(id);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <MemberAvatar
        className="size-10"
        name={name}
        photo={person?.profile_picture}
      />
      <div className="min-w-0">
        <CardTitle className="wrap-anywhere text-lg">
          <Link
            className="inline-flex min-h-11 items-center text-primary underline underline-offset-2"
            params={{ uid: id }}
            to="/users/$uid"
          >
            {name}
          </Link>
        </CardTitle>
        <CardDescription>{when}</CardDescription>
      </div>
    </div>
  );
}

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
  const queryClient = useQueryClient();
  const [confirmAccept, setConfirmAccept] = useState<ListingOffer | null>(null);
  const [confirmReject, setConfirmReject] = useState<string | null>(null);

  const {
    data: offers,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["offers", listingId],
    queryFn: () => getListingOffers(listingId),
  });

  const acceptOfferMutation = useMutation({
    mutationFn: (offer: ListingOffer) =>
      acceptOffer(offer.id, offer.offered_price, offer.currency),
    onSuccess: () => {
      refresh(queryClient, "listings");
    },
    // The buyer may have changed the price or withdrawn the offer.
    onError: () => {
      refresh(queryClient, "listings");
    },
  });

  const rejectOfferMutation = useMutation({
    mutationFn: (offerId: string) => rejectOffer(offerId),
    onSuccess: () => {
      refresh(queryClient, "listings");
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
          <Badge className="bg-success-soft text-success">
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
      case "withdrawn": {
        return (
          <Badge variant="outline">
            {t("listings.offers.status.withdrawn", "Withdrawn")}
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
        return <Badge>{status || t("common.unknown", "Unknown")}</Badge>;
      }
    }
  };

  const calculateDifference = (offeredPrice: number) => {
    const diff = askingPrice - offeredPrice;
    return {
      amount: diff,
      share: askingPrice > 0 ? diff / askingPrice : 0,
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

  if (isError) {
    return <LoadFailed onRetry={() => void refetch()} />;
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
          <Card data-offer-price={offer.offered_price} key={offer.id}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Buyer
                  id={offer.buyer_id}
                  when={new Date(offer.created_at || "").toLocaleDateString(
                    locale,
                    {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                />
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
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <div className="font-bold text-2xl">
                      {offer.offered_price.toLocaleString(locale)}{" "}
                      {offer.currency || currency}
                    </div>
                    {askingPrice > 0 &&
                      (offer.currency || currency) === currency && (
                        <div
                          className={`text-sm ${
                            diff.amount > 0 ? "text-danger" : "text-success"
                          }`}
                        >
                          {(-diff.amount).toLocaleString(locale, SIGNED)} (
                          {Math.abs(diff.share).toLocaleString(locale, PERCENT)}
                          )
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
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      className="flex-1"
                      disabled={acceptOfferMutation.isPending}
                      onClick={() => {
                        setConfirmAccept(offer);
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

                {isPending && <SuggestPrice offer={offer} />}

                <MessageButton memberId={offer.buyer_id} />

                {/* Error Display */}
                {(acceptOfferMutation.error || rejectOfferMutation.error) && (
                  <Notice tone="danger">
                    {t("listings.offers.error", "An error occurred")}
                  </Notice>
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
