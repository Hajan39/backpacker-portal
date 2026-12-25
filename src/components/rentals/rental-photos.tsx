import { useQuery } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { type ChangeEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { PHOTO_TYPES } from "@/services/photos-service";
import {
  addRentalPhoto,
  deleteRentalPhotos,
  getRentalPhotos,
  type PhotoStage,
} from "@/services/rentals/rental-photos";
import type { Rental } from "@/services/rentals/rentals-service";
import { cardClass, ErrorText, useRentalChange } from "./rental-ui";

// Links to the photos live for five minutes.
const REFRESH_MS = 240_000;
const CAN_ADD: Record<PhotoStage, string[]> = {
  handover: ["approved", "active"],
  return: ["active", "returned"],
};

/** Evidence of the condition, for the two people of this rental only. */
export function RentalPhotos({
  rental,
  userId,
  names,
}: {
  rental: Rental;
  userId: string;
  names: Record<string, string>;
}) {
  const { t } = useTranslation("rentals");
  const { busy, run } = useRentalChange();
  const [failed, setFailed] = useState(false);
  const { data: photos = [], isError } = useQuery({
    queryKey: ["rentals", "photos", rental.id],
    queryFn: () => getRentalPhotos(rental.id),
    refetchInterval: REFRESH_MS,
  });
  const locked = rental.status === "active" || rental.status === "returned";

  const add = async (
    stage: PhotoStage,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const input = event.currentTarget;
    const files = [...(input.files ?? [])];
    setFailed(false);
    const done = await run(async () => {
      for (const file of files) {
        await addRentalPhoto(rental.id, stage, file);
      }
    });
    setFailed(!done);
    input.value = "";
  };

  return (
    <section className={cardClass} data-testid="rental-photos">
      <div>
        <h2 className="font-semibold text-foreground text-xl">
          {t("photos.title")}
        </h2>
        <p className="text-foreground text-sm">{t("photos.text")}</p>
      </div>
      {isError && <ErrorText>{t("loadError")}</ErrorText>}
      {(["handover", "return"] as const).map((stage) => {
        const shown = photos.filter((photo) => photo.stage === stage);
        const canAdd = CAN_ADD[stage].includes(rental.status);
        if (!canAdd && shown.length === 0) {
          return null;
        }
        return (
          <div className="space-y-3" key={stage}>
            <h3 className="font-medium text-foreground">
              {t(`photos.${stage}`)}
            </h3>
            {shown.length === 0 && (
              <p className="text-muted-foreground text-sm">
                {t("photos.none")}
              </p>
            )}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shown.map((photo, index) => (
                <li className="space-y-1" key={photo.path}>
                  <a href={photo.url} rel="noopener noreferrer" target="_blank">
                    {/* biome-ignore lint/correctness/useImageSize: the size of a member's photo is not known */}
                    <img
                      alt={t("photos.alt", {
                        number: index + 1,
                        name: names[photo.uploaderId] ?? t("detail.gone"),
                        interpolation: { escapeValue: false },
                      })}
                      className="aspect-square w-full rounded-lg object-cover"
                      src={photo.url}
                    />
                  </a>
                  {photo.uploaderId === userId && !locked && (
                    <Button
                      aria-label={t("photos.remove", { number: index + 1 })}
                      disabled={busy}
                      onClick={() =>
                        void run(() => deleteRentalPhotos([photo.path]))
                      }
                      size="sm"
                      variant="outline"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {canAdd && (
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input bg-card px-4 font-medium text-foreground focus-within:outline-2 focus-within:outline-ring">
                <Camera aria-hidden className="size-4" />
                {t("photos.add")}
                <span className="sr-only">: {t(`photos.${stage}`)}</span>
                <input
                  accept={PHOTO_TYPES}
                  className="sr-only"
                  disabled={busy}
                  multiple
                  onChange={(event) => void add(stage, event)}
                  type="file"
                />
              </label>
            )}
          </div>
        );
      })}
      <ErrorText>{failed ? t("photos.failed") : undefined}</ErrorText>
    </section>
  );
}
