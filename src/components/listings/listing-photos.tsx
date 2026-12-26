import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ListingPhotosProps = {
  photos: string[];
  title: string;
};

/** One large photo, and all of them in small under it. */
export function ListingPhotos({ photos, title }: ListingPhotosProps) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(0);
  return (
    <>
      <div className="aspect-4/3 bg-muted-strong sm:aspect-video">
        <img
          alt={title}
          className="h-full w-full object-contain"
          height={600}
          src={photos[shown] ?? photos[0]}
          width={800}
        />
      </div>
      {photos.length > 1 && (
        <div className="flex gap-1 overflow-x-auto p-1">
          {photos.map((photo, index) => (
            <Button
              aria-label={t("listings.detail.photo", { number: index + 1 })}
              aria-pressed={index === shown}
              className={cn(
                "h-16 w-20 shrink-0 overflow-hidden rounded-md p-0 ring-inset sm:h-20 sm:w-28",
                index === shown && "outline-2 outline-primary"
              )}
              key={photo}
              onClick={() => setShown(index)}
              type="button"
              variant="ghost"
            >
              <img
                alt=""
                className="h-full w-full object-cover"
                height={300}
                loading="lazy"
                src={photo}
                width={400}
              />
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
