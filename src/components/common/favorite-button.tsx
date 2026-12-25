import { Heart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFavorite } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

type FavoriteButtonProps = {
  itemType: "listing" | "job";
  itemId: string;
  className?: string;
};

export function FavoriteButton({
  itemType,
  itemId,
  className,
}: FavoriteButtonProps) {
  const { t } = useTranslation();
  const { saved, toggle, pending, available } = useFavorite(itemType, itemId);

  if (!available) {
    return null;
  }

  const handleClick = (event: React.MouseEvent) => {
    // Cards are clickable as a whole.
    event.preventDefault();
    event.stopPropagation();
    void toggle();
  };

  return (
    <button
      aria-label={
        saved
          ? t("favorites.remove", "Remove from favorites")
          : t("favorites.add", "Add to favorites")
      }
      aria-pressed={saved}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        saved
          ? "bg-danger-soft text-danger hover:bg-danger-soft"
          : "bg-card/90 text-muted-foreground hover:bg-muted hover:text-danger",
        className
      )}
      disabled={pending}
      onClick={handleClick}
      type="button"
    >
      <Heart
        aria-hidden="true"
        className={cn("size-5", saved && "fill-current")}
      />
    </button>
  );
}
