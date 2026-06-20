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
    const { data: existing } = await supabase
      .from("user_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("item_type", itemType)
      .eq("item_id", itemId)
      .maybeSingle();

    if (existing) {
      await supabase.from("user_favorites").delete().eq("id", existing.id);
      return false; // removed
    }
    await supabase
      .from("user_favorites")
      .insert({ user_id: userId, item_type: itemType, item_id: itemId });
    return true; // added
  },

  async isFavorited(
    userId: string,
    itemType: "listing" | "job",
    itemId: string
  ): Promise<boolean> {
    const { data } = await supabase
      .from("user_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("item_type", itemType)
      .eq("item_id", itemId)
      .maybeSingle();
    return !!data;
  },
};
