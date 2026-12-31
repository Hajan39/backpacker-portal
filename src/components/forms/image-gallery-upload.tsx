import {
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  Plus,
  X,
} from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import { PHOTO_TYPES } from "@/services/photos-service";

// Phones call every photo "image.jpg", so a preview belongs to the file itself.
const previews = new WeakMap<File, string>();

function previewOf(file: File): string {
  const known = previews.get(file);
  if (known) {
    return known;
  }
  const url = URL.createObjectURL(file);
  previews.set(file, url);
  return url;
}

const addressOf = (photo: Photo) =>
  typeof photo === "string" ? photo : previewOf(photo);

/** A photo that is stored, by its address, or one that was just chosen. */
export type Photo = string | File;

type PhotoGalleryProps = {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  maxImages?: number;
  /** Buttons that change the order. */
  sortable?: boolean;
  className?: string;
};

export function PhotoGallery({
  photos,
  onChange,
  maxImages = 10,
  sortable = false,
  className,
}: PhotoGalleryProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleRemove = (index: number) => {
    onChange(photos.filter((_, i) => i !== index));
  };

  const handleMove = (index: number, to: number) => {
    const photo = photos[index];
    // At either end the button stays, so that the keyboard does not lose it.
    if (photo && to >= 0 && to < photos.length) {
      const others = photos.filter((_, i) => i !== index);
      onChange([...others.slice(0, to), photo, ...others.slice(to)]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    onChange([...photos, ...selectedFiles].slice(0, maxImages));
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const canAddMore = photos.length < maxImages;

  return (
    <div className={cn("space-y-3", className)}>
      <input
        accept={PHOTO_TYPES}
        className="hidden"
        disabled={!canAddMore}
        multiple
        onChange={handleFileSelect}
        ref={fileInputRef}
        type="file"
      />

      {photos.length > 0 ? (
        <div className="relative">
          <Carousel className="w-full">
            <CarouselContent
              className={cn(
                "-ml-2 md:-ml-4",
                // All in sight while they are put in order.
                sortable && "flex-wrap gap-y-2"
              )}
            >
              {photos.map((photo, index) => (
                <CarouselItem
                  className="basis-auto pl-2 md:pl-4"
                  key={
                    sortable ? addressOf(photo) : `${addressOf(photo)}-${index}`
                  }
                >
                  <div className="relative">
                    <div className="relative h-32 w-32 overflow-hidden rounded-lg border-2 border-border bg-muted">
                      <img
                        alt={t("ui.image.preview", "Preview {{number}}", {
                          number: index + 1,
                        })}
                        className="h-full w-full object-cover"
                        height={128}
                        src={addressOf(photo)}
                        width={128}
                      />
                      <Button
                        aria-label={`${t("common.remove", "Remove")} ${index + 1}`}
                        className="absolute top-1 right-1 h-8 w-8 p-0 shadow-sm"
                        onClick={() => handleRemove(index)}
                        size="sm"
                        type="button"
                        variant="destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {sortable && photos.length > 1 && (
                    <div className="flex justify-between">
                      <Button
                        aria-disabled={index === 0}
                        aria-label={t("ui.image.earlier", {
                          number: index + 1,
                        })}
                        className="aria-disabled:opacity-50"
                        onClick={() => handleMove(index, index - 1)}
                        size="icon"
                        type="button"
                        variant="ghost"
                      >
                        <ArrowLeft aria-hidden="true" className="size-5" />
                      </Button>
                      <Button
                        aria-disabled={index === photos.length - 1}
                        aria-label={t("ui.image.later", { number: index + 1 })}
                        className="aria-disabled:opacity-50"
                        onClick={() => handleMove(index, index + 1)}
                        size="icon"
                        type="button"
                        variant="ghost"
                      >
                        <ArrowRight aria-hidden="true" className="size-5" />
                      </Button>
                    </div>
                  )}
                </CarouselItem>
              ))}

              {canAddMore && (
                <CarouselItem className="basis-auto pl-2 md:pl-4">
                  <button
                    className="relative flex h-32 w-32 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-border border-dashed bg-muted transition-colors hover:bg-muted/80"
                    onClick={() => fileInputRef.current?.click()}
                    type="button"
                  >
                    <Plus className="mb-1 h-6 w-6 text-muted-foreground" />
                    <span className="px-2 text-center text-muted-foreground text-xs">
                      {t("ui.image.add", "Add image")}
                    </span>
                  </button>
                </CarouselItem>
              )}
            </CarouselContent>
            {!sortable && photos.length > 1 && (
              <>
                <CarouselPrevious className="-left-12" />
                <CarouselNext className="-right-12" />
              </>
            )}
          </Carousel>
        </div>
      ) : (
        <button
          className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-border border-dashed bg-muted transition-colors hover:bg-muted/80"
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          <ImageIcon className="mb-2 h-8 w-8 text-muted-foreground" />
          <span className="text-muted-foreground text-sm">
            {t("ui.image.add", "Add image")}
          </span>
        </button>
      )}
    </div>
  );
}

type ImageGalleryUploadProps = {
  images: string[]; // URLs from existing data
  files?: File[]; // New files to upload
  onChange: (urls: string[], files: File[]) => void;
  maxImages?: number;
  className?: string;
};

/** For forms that keep what is stored and what is new apart. */
export function ImageGalleryUpload({
  images,
  files = [],
  onChange,
  ...more
}: ImageGalleryUploadProps) {
  return (
    <PhotoGallery
      {...more}
      onChange={(photos) =>
        onChange(
          photos.filter((photo) => typeof photo === "string"),
          photos.filter((photo) => typeof photo !== "string")
        )
      }
      photos={[...images, ...files]}
    />
  );
}
