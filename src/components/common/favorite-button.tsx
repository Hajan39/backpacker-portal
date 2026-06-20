import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { cn } from "@/lib/utils";
import { FavoritesService } from "@/services/favorites/favorites-service";

type FavoriteButtonProps = {
  itemType: "listing" | "job";
  itemId: string;
  className?: string;
  size?: "sm" | "default";
};

export function FavoriteButton({
  itemType,
  itemId,
  className,
  size = "sm",
}: FavoriteButtonProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [favorited, setFavorited] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    FavoritesService.isFavorited(currentUser.id, itemType, itemId)
      .then(setFavorited)
      .catch(() => {
        // silently ignore errors checking favorite status
      });
  }, [currentUser, itemType, itemId]);

  if (!currentUser) {
    return null;
  }

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) {
      return;
    }
    setLoading(true);
    try {
      const added = await FavoritesService.toggle(
        currentUser.id,
        itemType,
        itemId
      );
      setFavorited(added);
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      aria-label={
        favorited
          ? t("favorites.remove", "Odebrat z oblíbených")
          : t("favorites.add", "Přidat do oblíbených")
      }
      className={cn(
        "rounded-full p-1.5 transition-colors",
        favorited
          ? "bg-red-50 text-red-500 hover:bg-red-100"
          : "bg-white/80 text-gray-400 hover:bg-gray-100 hover:text-red-400",
        size === "sm" ? "h-7 w-7" : "h-9 w-9",
        className
      )}
      disabled={loading}
      onClick={handleToggle}
      type="button"
    >
      <Heart className={cn("h-4 w-4", favorited && "fill-current")} />
    </button>
  );
}
