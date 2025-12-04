import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ui/dialog";
import { Input } from "@ui/input";
import { Label } from "@ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@ui/select";
import { Textarea } from "@ui/textarea";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { createOffer } from "@/services/listings/listings-service";
import type { ListingWithDetails } from "@/types/listings";
import { getAllCurrencies, getPopularCurrencies } from "@/utils/currency";

type MakeOfferDialogProps = {
  listing: ListingWithDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function MakeOfferDialog({
  listing,
  open,
  onOpenChange,
}: MakeOfferDialogProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [offeredPrice, setOfferedPrice] = useState<string>(
    listing.sale?.price.toString() || ""
  );
  const [currency, setCurrency] = useState<string>(
    listing.sale?.currency || "EUR"
  );
  const [message, setMessage] = useState<string>("");

  const createOfferMutation = useMutation({
    mutationFn: () => {
      if (!currentUser) {
        throw new Error("You must be logged in to make an offer");
      }

      const price = Number.parseFloat(offeredPrice);
      if (Number.isNaN(price) || price <= 0) {
        throw new Error("Please enter a valid price");
      }

      console.log("[MakeOfferDialog] Creating offer:", {
        listingId: listing.id,
        buyerId: currentUser.id,
        price,
        currency,
        message: message.trim() || undefined,
      });

      return createOffer(
        listing.id,
        currentUser.id,
        price,
        currency,
        message.trim() || undefined
      );
    },
    onSuccess: (offer) => {
      console.log("[MakeOfferDialog] Offer created successfully:", offer);
      
      // Show success notification
      toast.success(
        t("listings.offerSuccess", "Offer submitted successfully!"),
        {
          description: t(
            "listings.offerSuccessDescription",
            "The seller will be notified about your offer."
          ),
        }
      );
      
      queryClient.invalidateQueries({ queryKey: ["listing", listing.id] });
      queryClient.invalidateQueries({ queryKey: ["offers", listing.id] });
      onOpenChange(false);
      
      // Reset form
      setOfferedPrice(listing.sale?.price.toString() || "");
      setCurrency(listing.sale?.currency || "EUR");
      setMessage("");
    },
    onError: (error) => {
      console.error("[MakeOfferDialog] Failed to create offer:", error);
      
      // Show error notification
      toast.error(
        t("listings.offerError", "Failed to create offer"),
        {
          description: error instanceof Error ? error.message : "Please try again",
        }
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createOfferMutation.mutate();
  };

  const askingPrice = listing.sale?.price || 0;
  const offeredPriceNum = Number.parseFloat(offeredPrice) || 0;
  const priceDifference = askingPrice - offeredPriceNum;
  const percentDifference =
    askingPrice > 0 ? ((priceDifference / askingPrice) * 100).toFixed(1) : "0";

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t("listings.makeOffer", "Make an Offer")}</DialogTitle>
          <DialogDescription>
            {t(
              "listings.makeOfferDescription",
              "Submit your offer to the seller. They will be notified and can accept or reject it."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Asking Price Display */}
            <div className="rounded-lg bg-muted p-4">
              <div className="text-muted-foreground text-sm">
                {t("listings.askingPrice", "Asking Price")}
              </div>
              <div className="font-bold text-2xl">
                {askingPrice.toLocaleString()} {listing.sale?.currency || "EUR"}
              </div>
            </div>

            {/* Offered Price */}
            <div className="grid grid-cols-3 items-center gap-4">
              <Label className="col-span-3" htmlFor="offered-price">
                {t("listings.yourOffer", "Your Offer")} *
              </Label>
              <Input
                className="col-span-2"
                id="offered-price"
                min="0"
                onChange={(e) => setOfferedPrice(e.target.value)}
                placeholder="0"
                required
                step="0.01"
                type="number"
                value={offeredPrice}
              />
              <Select onValueChange={setCurrency} value={currency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  <SelectGroup>
                    <SelectLabel>Popular</SelectLabel>
                    {getPopularCurrencies().map((code) => {
                      const curr = getAllCurrencies().find((c) => c.code === code);
                      return curr ? (
                        <SelectItem key={code} value={code}>
                          <span className="flex items-center gap-2">
                            <span className="font-medium">{curr.symbol_native}</span>
                            <span>{code}</span>
                          </span>
                        </SelectItem>
                      ) : null;
                    })}
                  </SelectGroup>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>All</SelectLabel>
                    {getAllCurrencies()
                      .filter((c) => !getPopularCurrencies().includes(c.code))
                      .map((curr) => (
                        <SelectItem key={curr.code} value={curr.code}>
                          <span className="flex items-center gap-2">
                            <span className="font-medium">{curr.symbol_native}</span>
                            <span>{curr.code}</span>
                          </span>
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {/* Price Comparison */}
            {offeredPriceNum > 0 && currency === listing.sale?.currency && (
              <div className="rounded-lg border border-border p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {t("listings.difference", "Difference")}
                  </span>
                  <span
                    className={
                      priceDifference > 0 ? "text-red-600" : "text-green-600"
                    }
                  >
                    {priceDifference > 0 ? "-" : "+"}
                    {Math.abs(priceDifference).toLocaleString()} (
                    {Math.abs(Number.parseFloat(percentDifference))}%)
                  </span>
                </div>
              </div>
            )}

            {/* Message */}
            <div className="grid gap-2">
              <Label htmlFor="message">
                {t("listings.message", "Message")}{" "}
                <span className="text-muted-foreground">
                  ({t("common.optional", "optional")})
                </span>
              </Label>
              <Textarea
                id="message"
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t(
                  "listings.messagePlaceholder",
                  "Add a message to the seller (optional)"
                )}
                rows={3}
                value={message}
              />
            </div>

            {/* Error Display */}
            {createOfferMutation.error && (
              <div className="rounded-lg bg-destructive/10 p-3 text-destructive text-sm">
                {createOfferMutation.error instanceof Error
                  ? createOfferMutation.error.message
                  : t("listings.offerError", "Failed to create offer")}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button disabled={createOfferMutation.isPending} type="submit">
              {createOfferMutation.isPending
                ? t("common.submitting", "Submitting...")
                : t("listings.submitOffer", "Submit Offer")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
