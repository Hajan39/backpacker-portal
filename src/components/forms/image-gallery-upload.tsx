import { Image as ImageIcon, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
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

type ImageSource = {
  type: "url" | "file";
  url: string;
  file?: File;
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
  const [previews, setPreviews] = useState<Map<string, string>>(new Map());

  // Combine existing images and new files
  const allImages: ImageSource[] = [
    ...images.map((url) => ({ type: "url" as const, url })),
    ...files.map((file) => {
      const url = previews.get(file.name) || URL.createObjectURL(file);
      if (!previews.has(file.name)) {
        setPreviews((prev) => new Map(prev).set(file.name, url));
      }
      return { type: "file" as const, url, file };
    }),
  ];

  const handleAddImages = (newFiles: File[]) => {
    const remainingSlots = maxImages - allImages.length;
    const filesToAdd = newFiles.slice(0, remainingSlots);

    // Create preview URLs for new files
    const newPreviews = new Map(previews);
    filesToAdd.forEach((file) => {
      if (!newPreviews.has(file.name)) {
        newPreviews.set(file.name, URL.createObjectURL(file));
      }
    });
    setPreviews(newPreviews);

    onChange(images, [...files, ...filesToAdd]);
  };

  const handleRemove = (index: number) => {
    if (index < images.length) {
      // Remove from existing images
      const newImages = images.filter((_, i) => i !== index);
      onChange(newImages, files);
    } else {
      // Remove from new files
      const fileIndex = index - images.length;
      const fileToRemove = files[fileIndex];

      // Revoke object URL to free memory
      const previewUrl = previews.get(fileToRemove.name);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviews((prev) => {
          const newMap = new Map(prev);
          newMap.delete(fileToRemove.name);
          return newMap;
        });
      }

      const newFiles = files.filter((_, i) => i !== fileIndex);
      onChange(images, newFiles);
    }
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
                  key={`${image.type}-${image.url}-${index}`}
                >
                  <div className="group relative">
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
                        className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                        onClick={() => handleRemove(index)}
                        size="sm"
                        type="button"
                        variant="destructive"
                      >
                        <X className="h-3 w-3" />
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
