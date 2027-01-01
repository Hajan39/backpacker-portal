import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@ui/button";
import { ConfirmDialog } from "@ui/confirm-dialog";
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
import { Textarea } from "@ui/textarea";
import { Check, Scale } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  acceptOffer,
  suggestPrice,
  withdrawOffer,
} from "@/services/listings/listings-service";
import type { ListingOffer } from "@/types/listings";
import { formatPrice } from "@/utils/currency";

const MAX_NOTE = 1000;

/** Everything that shows this offer or the listing it is for. */
function useRefreshOffer({ listing_id: listingId }: ListingOffer) {
  const queryClient = useQueryClient();
  return () => {
    for (const queryKey of [
      ["listing", listingId],
      ["offers", listingId],
      ["my-offer", listingId],
      ["transfer", listingId],
      ["myOffers"],
    ]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  };
}

function Failed() {
  const { t } = useTranslation();
  return (
    <p className="text-danger text-sm" role="alert">
      {t("listings.counter.failed", "That did not work. Please try again.")}
    </p>
  );
}

/** The seller answers a pending offer with another price. */
export function SuggestPrice({ offer }: { offer: ListingOffer }) {
  const { t, i18n } = useTranslation();
  const refresh = useRefreshOffer(offer);
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");

  const suggest = useMutation({
    mutationFn: () => suggestPrice(offer, Number(price), note.trim()),
    onSuccess: () => {
      setOpen(false);
      setPrice("");
      setNote("");
      refresh();
    },
  });

  return (
    <div className="space-y-2">
      {offer.counter_price !== null && (
        <p className="rounded-lg bg-primary-soft p-3 text-foreground text-sm">
          {t("listings.counter.waiting", {
            defaultValue: "You suggested {{price}}. Waiting for the buyer.",
            price: formatPrice(
              offer.counter_price,
              offer.currency,
              i18n.resolvedLanguage
            ),
          })}
        </p>
      )}
      <Button
        className="w-full"
        onClick={() => setOpen(true)}
        type="button"
        variant="outline"
      >
        <Scale className="mr-2 h-4 w-4" />
        {t("listings.counter.suggest", "Suggest another price")}
      </Button>

      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {t("listings.counter.suggest", "Suggest another price")}
            </DialogTitle>
            <DialogDescription>
              {t(
                "listings.counter.description",
                "The buyer can accept your price or change their offer."
              )}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              suggest.mutate();
            }}
          >
            <div className="space-y-2">
              <Label help="offer.counterPrice" htmlFor="counter-price" required>
                {t("listings.counter.price", "Your price")} ({offer.currency})
              </Label>
              <Input
                id="counter-price"
                inputMode="decimal"
                max="999999999"
                min="0.01"
                onChange={(event) => setPrice(event.target.value)}
                required
                step="0.01"
                type="number"
                value={price}
              />
            </div>
            <div className="space-y-2">
              <Label help="offer.counterNote" htmlFor="counter-note">
                {t("listings.counter.note", "Note (optional)")}
              </Label>
              <Textarea
                id="counter-note"
                maxLength={MAX_NOTE}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                value={note}
              />
            </div>
            {suggest.isError && <Failed />}
            <DialogFooter>
              <Button
                onClick={() => setOpen(false)}
                type="button"
                variant="outline"
              >
                {t("common.cancel", "Cancel")}
              </Button>
              <Button disabled={suggest.isPending} type="submit">
                {t("listings.counter.send", "Send")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** What the buyer can do with their own pending offer. */
export function MyPendingOffer({ offer }: { offer: ListingOffer }) {
  const { t, i18n } = useTranslation();
  const refresh = useRefreshOffer(offer);
  const [confirming, setConfirming] = useState<"accept" | "withdraw" | null>(
    null
  );

  const answer = useMutation({
    mutationFn: (action: "accept" | "withdraw") =>
      action === "accept" && offer.counter_price !== null
        ? acceptOffer(offer.id, offer.counter_price, offer.currency)
        : withdrawOffer(offer.id),
    // Also after a failure: the seller may have changed something meanwhile.
    onSettled: refresh,
  });

  if (offer.status !== "pending") {
    return null;
  }
  const price =
    offer.counter_price === null
      ? null
      : formatPrice(offer.counter_price, offer.currency, i18n.resolvedLanguage);
  const acceptLabel = t("listings.counter.accept", {
    defaultValue: "Accept {{price}}",
    price: price ?? "",
  });

  return (
    <div className="mt-4 space-y-3">
      {price && (
        <div className="rounded-lg border border-primary-line bg-card p-4">
          <p className="font-semibold text-foreground">
            {t("listings.counter.fromSeller", {
              defaultValue: "The seller suggests {{price}}",
              price,
            })}
          </p>
          {offer.counter_message && (
            <p className="wrap-anywhere mt-1 text-foreground text-sm">
              {offer.counter_message}
            </p>
          )}
          <Button
            className="mt-3 w-full"
            disabled={answer.isPending}
            onClick={() => setConfirming("accept")}
            type="button"
          >
            <Check className="mr-2 h-4 w-4" />
            {acceptLabel}
          </Button>
        </div>
      )}
      {answer.isError && <Failed />}
      <Button
        disabled={answer.isPending}
        onClick={() => setConfirming("withdraw")}
        size="sm"
        type="button"
        variant="ghost"
      >
        {t("listings.counter.withdraw", "Withdraw offer")}
      </Button>

      <ConfirmDialog
        confirmLabel={acceptLabel}
        description={t(
          "listings.counter.acceptHint",
          "Accepting starts the handover at this price."
        )}
        onConfirm={() => answer.mutate("accept")}
        onOpenChange={(open) => !open && setConfirming(null)}
        open={confirming === "accept"}
        title={acceptLabel}
      />
      <ConfirmDialog
        confirmLabel={t("listings.counter.withdraw", "Withdraw offer")}
        description={t(
          "listings.counter.withdrawConfirm",
          "Withdraw your offer? You can make a new one later."
        )}
        onConfirm={() => answer.mutate("withdraw")}
        onOpenChange={(open) => !open && setConfirming(null)}
        open={confirming === "withdraw"}
        title={t("listings.counter.withdraw", "Withdraw offer")}
        variant="destructive"
      />
    </div>
  );
}
