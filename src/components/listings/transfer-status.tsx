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
import { Check, Loader2, Package, User, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  cancelTransfer,
  confirmTransferAsBuyer,
  confirmTransferAsSeller,
  getListingTransfer,
  getListingWithDetails,
} from "@/services/listings/listings-service";

type TransferStatusProps = {
  listingId: string;
  userId: string;
};

export function TransferStatus({ listingId, userId }: TransferStatusProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: listing, isLoading: listingLoading } = useQuery({
    queryKey: ["listing", listingId],
    queryFn: () => getListingWithDetails(listingId),
  });

  const { data: transfer, isLoading: transferLoading } = useQuery({
    queryKey: ["transfer", listingId],
    queryFn: () => getListingTransfer(listingId),
    enabled: listing?.status === "pending_transfer",
  });

  const confirmAsBuyerMutation = useMutation({
    mutationFn: (transferId: string) => confirmTransferAsBuyer(transferId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfer", listingId] });
      queryClient.invalidateQueries({ queryKey: ["listing", listingId] });
      queryClient.invalidateQueries({ queryKey: ["myListings"] });
    },
  });

  const confirmAsSellerMutation = useMutation({
    mutationFn: (transferId: string) => confirmTransferAsSeller(transferId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfer", listingId] });
      queryClient.invalidateQueries({ queryKey: ["listing", listingId] });
      queryClient.invalidateQueries({ queryKey: ["myListings"] });
    },
  });

  const cancelTransferMutation = useMutation({
    mutationFn: (transferId: string) => cancelTransfer(transferId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfer", listingId] });
      queryClient.invalidateQueries({ queryKey: ["listing", listingId] });
      queryClient.invalidateQueries({ queryKey: ["myListings"] });
    },
  });

  if (listingLoading || transferLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
          <p className="mt-4 text-muted-foreground">
            {t("common.loading", "Loading...")}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (
    listing === undefined ||
    listing === null ||
    transfer === undefined ||
    transfer === null
  ) {
    return null;
  }

  const isBuyer = transfer.buyer_id === userId;
  const isSeller = transfer.seller_id === userId;
  const buyerConfirmed = transfer.buyer_confirmed === true;
  const sellerConfirmed = transfer.seller_confirmed === true;
  const isCompleted = transfer.status === "completed";
  const isCancelled = transfer.status === "cancelled";

  const getStatusBadge = () => {
    if (isCompleted) {
      return (
        <Badge className="bg-green-100 text-green-800">
          {t("listings.transfer.status.completed", "Completed")}
        </Badge>
      );
    }
    if (isCancelled) {
      return (
        <Badge variant="destructive">
          {t("listings.transfer.status.cancelled", "Cancelled")}
        </Badge>
      );
    }
    if (buyerConfirmed && sellerConfirmed) {
      return (
        <Badge className="bg-blue-100 text-blue-800">
          {t("listings.transfer.status.processing", "Processing")}
        </Badge>
      );
    }
    return (
      <Badge variant="secondary">
        {t("listings.transfer.status.pending", "Pending Confirmation")}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>
              {t("listings.transfer.title", "Ownership Transfer")}
            </CardTitle>
            <CardDescription>
              {isCompleted
                ? t(
                    "listings.transfer.completedDesc",
                    "This transfer has been completed"
                  )
                : t(
                    "listings.transfer.pendingDesc",
                    "Both parties must confirm to complete the transfer"
                  )}
            </CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-6">
          {/* Transfer Details */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <div className="mb-2 flex items-center gap-2 text-muted-foreground text-sm">
                <User className="h-4 w-4" />
                {t("listings.transfer.seller", "Seller")}
              </div>
              <div className="font-medium">
                {isSeller
                  ? t("common.you", "You")
                  : t("common.otherParty", "Other Party")}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <div className="mb-2 flex items-center gap-2 text-muted-foreground text-sm">
                <Package className="h-4 w-4" />
                {t("listings.transfer.buyer", "Buyer")}
              </div>
              <div className="font-medium">
                {isBuyer
                  ? t("common.you", "You")
                  : transfer.buyer_email ||
                    t("common.otherParty", "Other Party")}
              </div>
            </div>
          </div>

          {/* Sale Details */}
          <div className="rounded-lg border border-border bg-muted/50 p-4">
            <div className="mb-1 text-muted-foreground text-sm">
              {t("listings.transfer.finalPrice", "Final Price")}
            </div>
            <div className="font-bold text-2xl">
              {transfer.final_price.toLocaleString()}{" "}
              {transfer.currency || "EUR"}
            </div>
          </div>

          {/* Confirmation Status */}
          <div className="space-y-3">
            <div className="font-medium text-sm">
              {t("listings.transfer.confirmationStatus", "Confirmation Status")}
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-3 rounded-lg border border-border p-3">
                {sellerConfirmed ? (
                  <Check className="h-5 w-5 text-green-600" />
                ) : (
                  <X className="h-5 w-5 text-muted-foreground" />
                )}
                <span
                  className={
                    sellerConfirmed ? "text-green-600" : "text-muted-foreground"
                  }
                >
                  {isSeller
                    ? t(
                        "listings.transfer.youConfirmed",
                        "You confirmed delivery"
                      )
                    : t(
                        "listings.transfer.sellerConfirmed",
                        "Seller confirmed delivery"
                      )}
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-border p-3">
                {buyerConfirmed ? (
                  <Check className="h-5 w-5 text-green-600" />
                ) : (
                  <X className="h-5 w-5 text-muted-foreground" />
                )}
                <span
                  className={
                    buyerConfirmed ? "text-green-600" : "text-muted-foreground"
                  }
                >
                  {isBuyer
                    ? t(
                        "listings.transfer.youReceived",
                        "You confirmed receipt"
                      )
                    : t(
                        "listings.transfer.buyerReceived",
                        "Buyer confirmed receipt"
                      )}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          {isCompleted === false && isCancelled === false && (
            <div className="space-y-3 border-t pt-4">
              {isBuyer && !buyerConfirmed && (
                <Button
                  className="w-full"
                  disabled={confirmAsBuyerMutation.isPending}
                  onClick={() => {
                    const confirmed = window.confirm(
                      t(
                        "listings.transfer.confirmReceiptPrompt",
                        "Confirm that you have received the item?"
                      )
                    );
                    if (confirmed) {
                      confirmAsBuyerMutation.mutate(transfer.id);
                    }
                  }}
                  size="lg"
                >
                  {confirmAsBuyerMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("common.confirming", "Confirming...")}
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      {t("listings.transfer.confirmReceipt", "Confirm Receipt")}
                    </>
                  )}
                </Button>
              )}

              {isSeller && !sellerConfirmed && (
                <Button
                  className="w-full"
                  disabled={confirmAsSellerMutation.isPending}
                  onClick={() => {
                    const confirmed = window.confirm(
                      t(
                        "listings.transfer.confirmDeliveryPrompt",
                        "Confirm that you have delivered the item?"
                      )
                    );
                    if (confirmed) {
                      confirmAsSellerMutation.mutate(transfer.id);
                    }
                  }}
                  size="lg"
                >
                  {confirmAsSellerMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("common.confirming", "Confirming...")}
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      {t(
                        "listings.transfer.confirmDelivery",
                        "Confirm Delivery"
                      )}
                    </>
                  )}
                </Button>
              )}

              {(isBuyer || isSeller) && !buyerConfirmed && !sellerConfirmed && (
                <Button
                  className="w-full"
                  disabled={cancelTransferMutation.isPending}
                  onClick={() => {
                    const confirmed = window.confirm(
                      t(
                        "listings.transfer.cancelPrompt",
                        "Cancel this transfer? The listing will return to for sale status."
                      )
                    );
                    if (confirmed) {
                      cancelTransferMutation.mutate(transfer.id);
                    }
                  }}
                  variant="outline"
                >
                  {cancelTransferMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("common.cancelling", "Cancelling...")}
                    </>
                  ) : (
                    <>
                      <X className="mr-2 h-4 w-4" />
                      {t("listings.transfer.cancel", "Cancel Transfer")}
                    </>
                  )}
                </Button>
              )}
            </div>
          )}

          {/* Error Display */}
          {(confirmAsBuyerMutation.error ||
            confirmAsSellerMutation.error ||
            cancelTransferMutation.error) && (
            <div className="rounded-lg bg-destructive/10 p-3 text-destructive text-sm">
              {(() => {
                if (confirmAsBuyerMutation.error instanceof Error) {
                  return confirmAsBuyerMutation.error.message;
                }
                if (confirmAsSellerMutation.error instanceof Error) {
                  return confirmAsSellerMutation.error.message;
                }
                if (cancelTransferMutation.error instanceof Error) {
                  return cancelTransferMutation.error.message;
                }
                return t("common.error", "An error occurred");
              })()}
            </div>
          )}

          {/* Completion Message */}
          {isCompleted && (
            <div className="rounded-lg bg-green-50 p-4 text-green-800">
              <div className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5" />
                <div>
                  <div className="font-medium">
                    {t(
                      "listings.transfer.completedTitle",
                      "Transfer Completed"
                    )}
                  </div>
                  <p className="mt-1 text-sm">
                    {isBuyer
                      ? t(
                          "listings.transfer.youAreNowOwner",
                          "You are now the owner of this item."
                        )
                      : t(
                          "listings.transfer.ownershipTransferred",
                          "Ownership has been transferred to the buyer."
                        )}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
