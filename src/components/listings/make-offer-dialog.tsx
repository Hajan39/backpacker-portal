import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth/auth-context";
import { useSendOnce } from "@/hooks/use-send-once";
import { createOffer, updateOffer } from "@/services/listings/listings-service";
import { refresh } from "@/settings/refresh";
import type { ListingOffer, ListingWithDetails } from "@/types/listings";
import { getAllCurrencies, getPopularCurrencies } from "@/utils/currency";

type MakeOfferDialogProps = {
  listing: ListingWithDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The buyer's pending offer; when set the dialog updates it. */
  existingOffer?: ListingOffer | null;
};

export function MakeOfferDialog({
  listing,
  open,
  onOpenChange,
  existingOffer,
}: MakeOfferDialogProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  const initialPrice =
    (existingOffer?.offered_price ?? listing.sale?.price)?.toString() || "";
  const initialCurrency =
    existingOffer?.currency || listing.sale?.currency || "EUR";
  const initialMessage = existingOffer?.message ?? "";

  const [offeredPrice, setOfferedPrice] = useState<string>(initialPrice);
  const [currency, setCurrency] = useState<string>(initialCurrency);
  const [message, setMessage] = useState<string>(initialMessage);

  const createOfferMutation = useMutation({
    mutationFn: () => {
      if (!currentUser) {
        throw new Error(
          t(
            "listings.offerLoginRequired",
            "You must be logged in to make an offer"
          )
        );
      }

      const price = Number.parseFloat(offeredPrice);
      if (Number.isNaN(price) || price <= 0) {
        throw new Error(
          t("listings.offerInvalidPrice", "Please enter a valid price")
        );
      }

      if (existingOffer) {
        return updateOffer(
          existingOffer.id,
          price,
          currency,
          message.trim() || undefined
        );
      }

      return createOffer(
        listing.id,
        currentUser.id,
        price,
        currency,
        message.trim() || undefined
      );
    },
    onSuccess: () => {
      // Show success notification
      toast.success(
        existingOffer
          ? t("listings.offerUpdated", "Offer updated")
          : t("listings.offerSuccess", "Offer submitted successfully!"),
        {
          description: t(
            "listings.offerSuccessDescription",
            "The seller will be notified about your offer."
          ),
        }
      );
      refresh(queryClient, "listings");
      onOpenChange(false);

      // Reset form
      setOfferedPrice(initialPrice);
      setCurrency(initialCurrency);
      setMessage(initialMessage);
    },
    onError: (error) => {
      console.error("[MakeOfferDialog] Failed to create offer:", error);

      // Show error notification
      toast.error(t("listings.offerError", "Failed to create offer"), {
        description: t("common.tryAgain", "Please try again"),
      });
    },
  });

  const send = useSendOnce(() => createOfferMutation.mutateAsync());
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void send();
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
          <DialogTitle>
            {existingOffer
              ? t("listings.detail.updateOffer", "Update Offer")
              : t("listings.makeOffer", "Make an Offer")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "listings.makeOfferDescription",
              "Submit your offer to the seller. They will be notified and can accept or reject it."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <p className="text-sm">
              {t("listings.askingPrice", "Asking Price")}:{" "}
              <span className="font-semibold">
                {askingPrice.toLocaleString(locale)}{" "}
                {listing.sale?.currency || "EUR"}
              </span>
            </p>
            <div className="grid grid-cols-3 items-center gap-4">
              <div className="col-span-3">
                <Label help="offer.price" htmlFor="offered-price" required>
                  {t("listings.yourOffer", "Your Offer")}
                </Label>
              </div>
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
                <SelectTrigger aria-label={t("listings.form.currency")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  <SelectGroup>
                    <SelectLabel>
                      {t("common.currencies.popularShort", "Popular")}
                    </SelectLabel>
                    {getPopularCurrencies().map((code) => {
                      const curr = getAllCurrencies().find(
                        (c) => c.code === code
                      );
                      return curr ? (
                        <SelectItem key={code} value={code}>
                          <span className="flex items-center gap-2">
                            <span className="font-medium">
                              {curr.symbol_native}
                            </span>
                            <span>{code}</span>
                          </span>
                        </SelectItem>
                      ) : null;
                    })}
                  </SelectGroup>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>{t("common.all", "All")}</SelectLabel>
                    {getAllCurrencies()
                      .filter((c) => !getPopularCurrencies().includes(c.code))
                      .map((curr) => (
                        <SelectItem key={curr.code} value={curr.code}>
                          <span className="flex items-center gap-2">
                            <span className="font-medium">
                              {curr.symbol_native}
                            </span>
                            <span>{curr.code}</span>
                          </span>
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            {offeredPriceNum > 0 && currency === listing.sale?.currency && (
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {t("listings.difference", "Difference")}
                  </span>
                  <span
                    className={
                      priceDifference > 0 ? "text-danger" : "text-success"
                    }
                  >
                    {priceDifference > 0 ? "-" : "+"}
                    {Math.abs(priceDifference).toLocaleString(locale)} (
                    {Math.abs(Number.parseFloat(percentDifference))}%)
                  </span>
                </div>
              </div>
            )}
            <div className="grid gap-2">
              <Label help="offer.message" htmlFor="message">
                {t("listings.message", "Message")}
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
            {createOfferMutation.error && (
              <p className="text-danger text-sm" role="alert">
                {t("listings.offerError", "Failed to create offer")}
              </p>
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
              {createOfferMutation.isPending &&
                t("common.submitting", "Submitting...")}
              {!createOfferMutation.isPending &&
                (existingOffer
                  ? t("listings.detail.updateOffer", "Update Offer")
                  : t("listings.submitOffer", "Submit Offer"))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
