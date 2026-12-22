import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  type FavoriteItem,
  FavoritesService,
} from "@/services/favorites/favorites-service";
import { mergeGuestSavedJobs } from "@/services/favorites/merge-guest-saved-jobs";
import { savedJobs, toggleSavedJob } from "@/utils/saved-jobs-storage";

const favoritesKey = (userId: string | undefined) => ["favorites", userId];

export function useGuestSavedJobIds(): string[] {
  const raw = useSyncExternalStore(savedJobs.subscribe, savedJobs.readRaw);
  return useMemo(() => savedJobs.parse(raw), [raw]);
}

/** The signed-in user's favourites; one request shared by every heart. */
export function useAccountFavorites() {
  const { currentUser } = useAuth();
  return useQuery({
    queryKey: favoritesKey(currentUser?.id),
    queryFn: () => FavoritesService.getMyFavorites(currentUser?.id ?? ""),
    enabled: !!currentUser,
  });
}

/**
 * Saved state of one item. Guests can save jobs (kept in this browser);
 * listings need an account.
 */
export function useFavorite(itemType: "listing" | "job", itemId: string) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const guestIds = useGuestSavedJobIds();
  const { data: favorites } = useAccountFavorites();
  const [pending, setPending] = useState(false);

  const matches = (item: FavoriteItem) =>
    item.item_type === itemType && item.item_id === itemId;

  const saved = currentUser
    ? Boolean(favorites?.some(matches))
    : guestIds.includes(itemId);

  const toggle = async () => {
    if (!currentUser) {
      toggleSavedJob(itemId);
      return;
    }
    if (pending) {
      return;
    }
    setPending(true);
    const key = favoritesKey(currentUser.id);
    queryClient.setQueryData<FavoriteItem[]>(key, (items = []) =>
      saved
        ? items.filter((item) => !matches(item))
        : [
            {
              id: itemId,
              item_type: itemType,
              item_id: itemId,
              created_at: new Date().toISOString(),
            },
            ...items,
          ]
    );
    try {
      await FavoritesService.toggle(currentUser.id, itemType, itemId);
    } catch (error) {
      console.error("Error saving favourite:", error);
    } finally {
      await queryClient.invalidateQueries({ queryKey: key });
      setPending(false);
    }
  };

  return {
    saved,
    toggle,
    pending,
    available: Boolean(currentUser) || itemType === "job",
  };
}

/** Moves jobs saved while signed out into the account after sign-in. */
export function useMergeGuestSavedJobs() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const userId = currentUser?.id;

  useEffect(() => {
    if (!userId) {
      return;
    }
    mergeGuestSavedJobs(userId)
      .then((merged) => {
        if (merged) {
          return queryClient.invalidateQueries({
            queryKey: favoritesKey(userId),
          });
        }
      })
      .catch((error: unknown) => {
        // They stay in this browser and are retried on the next visit.
        console.error("Error merging saved jobs:", error);
      });
  }, [userId, queryClient]);
}
