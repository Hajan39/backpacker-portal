import { supabase } from "@/settings/supabase";

export type FavoriteItem = {
  id: string;
  item_type: "listing" | "job";
  item_id: string;
  created_at: string;
};

export const FavoritesService = {
  async getMyFavorites(userId: string): Promise<FavoriteItem[]> {
    const { data, error } = await supabase
      .from("user_favorites")
      .select("id, item_type, item_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) {
      throw error;
    }
    return (data ?? []) as FavoriteItem[];
  },

  async toggle(
    userId: string,
    itemType: "listing" | "job",
    itemId: string
  ): Promise<boolean> {
    // Check if already favorited
    const { data: existing, error: lookupError } = await supabase
      .from("user_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("item_type", itemType)
      .eq("item_id", itemId)
      .maybeSingle();
    if (lookupError) {
      throw lookupError;
    }

    const { error } = existing
      ? await supabase.from("user_favorites").delete().eq("id", existing.id)
      : await supabase
          .from("user_favorites")
          .insert({ user_id: userId, item_type: itemType, item_id: itemId });
    if (error) {
      throw error;
    }
    return !existing;
  },

  /** Adds the jobs the user has not saved yet. */
  async addJobs(userId: string, jobIds: string[]): Promise<void> {
    const saved = await this.getMyFavorites(userId);
    const have = new Set(
      saved.filter((f) => f.item_type === "job").map((f) => f.item_id)
    );
    const missing = jobIds.filter((id) => !have.has(id));
    if (missing.length === 0) {
      return;
    }
    const { error } = await supabase.from("user_favorites").insert(
      missing.map((id) => ({
        user_id: userId,
        item_type: "job" as const,
        item_id: id,
      }))
    );
    if (error) {
      throw error;
    }
  },
};
