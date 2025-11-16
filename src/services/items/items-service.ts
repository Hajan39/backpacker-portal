import { supabase } from "@/settings/supabase";
import type {
  CreateItemData,
  Item,
  ItemQueryOptions,
  ItemWithDetails,
  UpdateItemData,
} from "@/types/items";

export class ItemsService {
  /**
   * Get all items with optional filtering
   */
  static async getItems(
    options?: ItemQueryOptions
  ): Promise<ItemWithDetails[]> {
    try {
      let query = supabase
        .from("listings")
        .select(`
        *,
        users!listings_owner_id_fkey(id, name, email, profile_picture)
      `)
        .neq("category", "vehicle"); // Exclude vehicles

      if (options?.filters) {
        const { filters } = options;

        if (filters.category) {
          query = query.eq("category", filters.category);
        }

        if (filters.condition) {
          query = query.eq("condition", filters.condition);
        }

        if (filters.min_price !== undefined) {
          query = query.gte("price", filters.min_price);
        }

        if (filters.max_price !== undefined) {
          query = query.lte("price", filters.max_price);
        }

        if (filters.search) {
          query = query.or(
            `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`
          );
        }

        if (filters.owner_id) {
          query = query.eq("owner_id", filters.owner_id);
        }
      }

      if (options?.sort) {
        query = query.order(options.sort.by, {
          ascending: options.sort.order === "asc",
        });
      }

      if (options?.pagination) {
        const { limit, offset } = options.pagination;
        query = query.range(offset, offset + limit - 1);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch items: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      // If it's a network error, provide more context
      if (error instanceof TypeError && error.message.includes("Failed to fetch")) {
        throw new Error(
          "Failed to fetch items: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
    }
  }

  /**
   * Get a single item by ID
   */
  static async getItemById(id: string): Promise<ItemWithDetails | null> {
    const { data, error } = await supabase
      .from("listings")
      .select(`
        *,
        users!listings_owner_id_fkey(id, name, email, profile_picture)
      `)
      .eq("id", id)
      .neq("category", "vehicle")
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch item: ${error.message}`);
    }

    return data;
  }

  /**
   * Create a new item
   */
  static async createItem(
    itemData: CreateItemData,
    ownerId: string
  ): Promise<Item> {
    const { data, error } = await supabase
      .from("listings")
      .insert({
        ...itemData,
        owner_id: ownerId,
        status: "active",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create item: ${error.message}`);
    }

    return data;
  }

  /**
   * Update an item
   */
  static async updateItem(id: string, updates: UpdateItemData): Promise<Item> {
    const { data, error } = await supabase
      .from("listings")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update item: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete an item
   */
  static async deleteItem(id: string): Promise<void> {
    const { error } = await supabase.from("listings").delete().eq("id", id);

    if (error) {
      throw new Error(`Failed to delete item: ${error.message}`);
    }
  }

  /**
   * Get user's items
   */
  static async getUserItems(userId: string): Promise<ItemWithDetails[]> {
    const { data, error } = await supabase
      .from("listings")
      .select(`
        *,
        users!listings_owner_id_fkey(id, name, email, profile_picture)
      `)
      .eq("owner_id", userId)
      .neq("category", "vehicle");

    if (error) {
      throw new Error(`Failed to fetch user items: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get item statistics
   */
  static async getItemStats(): Promise<any> {
    const { data, error } = await supabase
      .from("listings")
      .select("status, category, condition")
      .neq("category", "vehicle");

    if (error) {
      throw new Error(`Failed to fetch item stats: ${error.message}`);
    }

    const stats = {
      total: data.length,
      byStatus: {} as Record<string, number>,
      byCategory: {} as Record<string, number>,
      byCondition: {} as Record<string, number>,
    };

    data.forEach((item) => {
      stats.byStatus[item.status || ""] =
        (stats.byStatus[item.status || ""] || 0) + 1;
      stats.byCategory[item.category || ""] =
        (stats.byCategory[item.category || ""] || 0) + 1;
      stats.byCondition[item.condition || ""] =
        (stats.byCondition[item.condition || ""] || 0) + 1;
    });

    return stats;
  }
}
