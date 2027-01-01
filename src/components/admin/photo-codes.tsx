/** A free promotion for whoever sent a photo of our sticker. */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Notice } from "@/components/common/notice";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useCopy } from "@/hooks/use-copy";
import {
  getBoostDiscounts,
  getBoostPrices,
} from "@/services/boost/boost-prices";
import {
  addPhotoCode,
  isPhotoCode,
  photoReply,
} from "@/services/boost/photo-codes";
import { problemOf } from "./admin-texts";
import { Field } from "./field";
import { PHOTO_OFFER } from "./print-files";

export function PhotoCodes() {
  const queryClient = useQueryClient();
  const { copied, copy } = useCopy();
  const prices = useQuery({
    queryKey: ["boost-prices"],
    queryFn: getBoostPrices,
  });
  const discounts = useQuery({
    queryKey: ["boost-discounts"],
    queryFn: getBoostDiscounts,
  });
  const add = useMutation({
    mutationFn: addPhotoCode,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["boost-discounts"] }),
  });
  const price = prices.data?.find(({ kind }) => kind === "listing");
  const given = discounts.data?.filter(isPhotoCode).length;
  const reply = add.data && price ? photoReply(add.data, price.days) : null;
  const failure = add.error ?? prices.error ?? discounts.error;
  return (
    <Card className="mb-8 gap-3 p-4 sm:p-4">
      <h2 className="font-semibold text-xl">Odměna za fotku</h2>
      <p className="text-sm">
        Kdo pošle fotku auta se samolepkou, dostane kód na jedno zvýraznění
        inzerátu zdarma. Vytvořte kód, odpověď zkopírujte a pošlete e-mailem.
      </p>
      {given !== undefined && (
        <p className="text-muted-foreground text-sm">
          Vytvořené kódy: {given}. Kartička slibuje odměnu za prvních{" "}
          {PHOTO_OFFER.photos} fotek.
        </p>
      )}
      {price && !price.on_sale && (
        <Notice tone="warning">
          Zvýraznění zboží teď není v prodeji, takže kód nepůjde použít. Zapněte
          ho v Placených inzerátech.
        </Notice>
      )}
      {price && price.days !== PHOTO_OFFER.days && (
        <Notice tone="warning">
          Kartička slibuje {PHOTO_OFFER.days} dní, v Placených inzerátech je
          nastaveno {price.days}.
        </Notice>
      )}
      {failure && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(failure)}
        </p>
      )}
      <Button
        className="self-start"
        disabled={!price?.on_sale}
        loading={add.isPending}
        onClick={() => add.mutate()}
      >
        Vytvořit kód
      </Button>
      {reply && (
        <>
          <Field
            help="Text s kódem. Zkopírujte ho a pošlete."
            label="Odpověď k odeslání"
          >
            {(id) => (
              <Textarea id={id} lang="en" readOnly rows={12} value={reply} />
            )}
          </Field>
          <Button
            className="self-start"
            onClick={() => copy(reply)}
            variant="outline"
          >
            <span aria-live="polite">
              {copied ? "Zkopírováno" : "Zkopírovat odpověď"}
            </span>
          </Button>
        </>
      )}
    </Card>
  );
}
