import { FavoritesService } from "@/services/favorites/favorites-service";
import { removeSavedJobs, savedJobs } from "@/utils/saved-jobs-storage";

let running: Promise<number> | null = null;

async function merge(userId: string): Promise<number> {
  const ids = savedJobs.read();
  if (ids.length === 0) {
    return 0;
  }
  await FavoritesService.addJobs(userId, ids);
  // Only clear what was stored: a failed insert above keeps everything.
  removeSavedJobs(ids);
  return ids.length;
}

/** Resolves to the number of jobs moved. Concurrent calls share one run. */
export function mergeGuestSavedJobs(userId: string): Promise<number> {
  running ??= merge(userId).finally(() => {
    running = null;
  });
  return running;
}
