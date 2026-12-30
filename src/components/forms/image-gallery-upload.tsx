import { Image as ImageIcon, Plus, X } from "lucide-react";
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

type ImageSource = {
  type: "url" | "file";
  url: string;
};

type ImageGalleryUploadProps = {
  images: string[]; // URLs from existing data
  files?: File[]; // New files to upload
  onChange: (urls: string[], files: File[]) => void;
  maxImages?: number;
  className?: string;
};

export function ImageGalleryUpload({
  images,
  files = [],
  onChange,
  maxImages = 10,
  className,
}: ImageGalleryUploadProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Combine existing images and new files
  const allImages: ImageSource[] = [
    ...images.map((url) => ({ type: "url" as const, url })),
    ...files.map((file) => ({
      type: "file" as const,
      url: previewOf(file),
    })),
  ];

  const handleAddImages = (newFiles: File[]) => {
    const remainingSlots = maxImages - allImages.length;
    onChange(images, [...files, ...newFiles.slice(0, remainingSlots)]);
  };

  const handleRemove = (index: number) => {
    onChange(
      images.filter((_, i) => i !== index),
      files.filter((_, i) => i !== index - images.length)
    );
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    handleAddImages(selectedFiles);
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const canAddMore = allImages.length < maxImages;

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

      {allImages.length > 0 ? (
        <div className="relative">
          <Carousel className="w-full">
            <CarouselContent className="-ml-2 md:-ml-4">
              {allImages.map((image, index) => (
                <CarouselItem
                  className="basis-auto pl-2 md:pl-4"
                  // biome-ignore lint/suspicious/noArrayIndexKey: the same picture may be there twice
                  key={`${image.type}-${image.url}-${index}`}
                >
                  <div className="relative">
                    <div className="relative h-32 w-32 overflow-hidden rounded-lg border-2 border-border bg-muted">
                      <img
                        alt={t("ui.image.preview", "Preview {{number}}", {
                          number: index + 1,
                        })}
                        className="h-full w-full object-cover"
                        height={128}
                        src={image.url}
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
            {allImages.length > 1 && (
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
