import type { User } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";
import type {
  CreateTravelPlanData,
  TravelPlan,
  UpdateTravelPlanData,
} from "@/types/travel";
import { AuthorizationError, requireAuthentication } from "@/utils/auth-utils";

export const TravelService = {
  async getMyPlans(currentUser: User | null): Promise<TravelPlan[]> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    const { data, error } = await supabase
      .from("travel_plans")
      .select("*")
      .eq("owner_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch travel plans: ${error.message}`);
    }

    return data as TravelPlan[];
  },

  async getPublicPlans(options?: {
    limit?: number;
    offset?: number;
  }): Promise<TravelPlan[]> {
    try {
      const { limit = 20, offset = 0 } = options || {};

      const { data, error } = await supabase
        .from("travel_plans")
        .select("*")
        .eq("visibility", "PUBLIC")
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(
          `Failed to fetch public travel plans: ${error.message}`
        );
      }

      return (data as TravelPlan[]) || [];
    } catch (error) {
      // If it's a network error, provide more context
      if (
        error instanceof TypeError &&
        error.message.includes("Failed to fetch")
      ) {
        throw new Error(
          "Failed to fetch public travel plans: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
    }
  },

  async getSharedWithMe(currentUser: User | null): Promise<TravelPlan[]> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    const { data, error } = await supabase
      .from("travel_plans")
      .select("*")
      .contains("participant_ids", [currentUser.id])
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch shared travel plans: ${error.message}`);
    }

    return data as TravelPlan[];
  },

  async getById(id: string): Promise<TravelPlan | null> {
    const { data, error } = await supabase
      .from("travel_plans")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch travel plan: ${error.message}`);
    }

    return data as TravelPlan;
  },

  async createPlan(
    data: CreateTravelPlanData,
    currentUser: User | null
  ): Promise<TravelPlan> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    const { data: travelPlan, error } = await supabase
      .from("travel_plans")
      .insert({
        owner_id: currentUser.id,
        title: data.title,
        start_date: data.start_date || null,
        end_date: data.end_date || null,
        destinations: data.destinations || [],
        notes: data.notes || null,
        participant_ids: data.participant_ids || [],
        itinerary: data.itinerary || [],
        visibility: data.visibility || "PRIVATE",
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create travel plan: ${error.message}`);
    }

    return travelPlan as TravelPlan;
  },

  async updatePlan(
    id: string,
    data: UpdateTravelPlanData,
    currentUser: User | null
  ): Promise<TravelPlan> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    // Check ownership
    const { data: existing, error: fetchError } = await supabase
      .from("travel_plans")
      .select("owner_id")
      .eq("id", id)
      .single();

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        throw new Error("Travel plan not found");
      }
      throw new Error(`Failed to fetch travel plan: ${fetchError.message}`);
    }

    if (existing.owner_id !== currentUser.id) {
      throw new AuthorizationError("Only owner can update plan");
    }

    // Build update object with snake_case keys
    const updateData: Record<string, unknown> = {};
    if (data.title !== undefined) {
      updateData.title = data.title;
    }
    if (data.start_date !== undefined) {
      updateData.start_date = data.start_date;
    }
    if (data.end_date !== undefined) {
      updateData.end_date = data.end_date;
    }
    if (data.destinations !== undefined) {
      updateData.destinations = data.destinations;
    }
    if (data.notes !== undefined) {
      updateData.notes = data.notes;
    }
    if (data.participant_ids !== undefined) {
      updateData.participant_ids = data.participant_ids;
    }
    if (data.itinerary !== undefined) {
      updateData.itinerary = data.itinerary;
    }
    if (data.visibility !== undefined) {
      updateData.visibility = data.visibility;
    }

    const { data: updated, error } = await supabase
      .from("travel_plans")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update travel plan: ${error.message}`);
    }

    return updated as TravelPlan;
  },

  async deletePlan(id: string, currentUser: User | null): Promise<void> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    // Check ownership
    const { data: existing, error: fetchError } = await supabase
      .from("travel_plans")
      .select("owner_id")
      .eq("id", id)
      .single();

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        return; // Already deleted or doesn't exist
      }
      throw new Error(`Failed to fetch travel plan: ${fetchError.message}`);
    }

    if (existing.owner_id !== currentUser.id) {
      throw new AuthorizationError("Only owner can delete plan");
    }

    const { error } = await supabase.from("travel_plans").delete().eq("id", id);

    if (error) {
      throw new Error(`Failed to delete travel plan: ${error.message}`);
    }
  },
};
