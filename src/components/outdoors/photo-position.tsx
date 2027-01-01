import { useMutation } from "@tanstack/react-query";
import { ImageUp } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { placeNameAt } from "@/services/geocoding/geocoding-service";
import type { Point } from "@/services/outdoors/outdoor-places";
import { pointOfPhoto } from "@/services/outdoors/photo-point";

/** Marks where a photo was taken. Only the position is used, the photo stays here. */
export function PhotoPosition({
  onPoint,
  onName,
}: {
  onPoint: (point: Point) => void;
  /** The nearest village or town, when the map knows one. */
  onName: (name: string) => void;
}) {
  const { t, i18n } = useTranslation("outdoors");
  const input = useRef<HTMLInputElement>(null);
  const read = useMutation({
    mutationFn: async (photo: File) => {
      const point = await pointOfPhoto(photo);
      if (!point) {
        throw new Error("No position in the photo");
      }
      onPoint(point);
      const name = await placeNameAt(point, i18n.language);
      if (name) {
        onName(name);
      }
    },
  });
  return (
    <div className="space-y-1">
      {/* No `accept`: asked for pictures, Android hands over copies without the position. */}
      <input
        aria-label={t("spot.photo")}
        className="hidden"
        data-testid="spot-photo"
        onChange={(event) => {
          const photo = event.target.files?.[0];
          // The same photo can be chosen again.
          event.target.value = "";
          if (photo) {
            read.mutate(photo);
          }
        }}
        ref={input}
        tabIndex={-1}
        type="file"
      />
      <Button
        loading={read.isPending}
        onClick={() => input.current?.click()}
        type="button"
        variant="outline"
      >
        <ImageUp aria-hidden="true" className="mr-2 size-4" />
        {t("spot.photo")}
      </Button>
      <p className="text-muted-foreground text-sm">{t("spot.photoHint")}</p>
      <p
        className={read.isError ? "text-danger text-sm" : "text-sm"}
        role="status"
      >
        {read.isError && t("spot.photoNone")}
        {read.isSuccess && t("spot.photoFound")}
      </p>
    </div>
  );
}
