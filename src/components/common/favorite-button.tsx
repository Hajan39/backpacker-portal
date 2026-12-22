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
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
        saved
          ? "bg-red-50 text-red-600 hover:bg-red-100"
          : "bg-white/90 text-slate-500 hover:bg-slate-100 hover:text-red-600",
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
