import type { User } from "@supabase/supabase-js";
import { trackStep } from "@/services/analytics/steps";
import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { TablesUpdate } from "@/types/database.types";
import type {
  CreateTravelPlanData,
  TravelPlan,
  UpdateTravelPlanData,
} from "@/types/travel";
import { AuthorizationError, requireAuthentication } from "@/utils/auth-utils";
import {
  fetchOne,
  handleNetworkError,
  pickDefined,
} from "@/utils/supabase-helpers";

/** The plan is not the one the member was looking at any more. */
export class PlanConflictError extends Error {}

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
        .order("id")
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(
          `Failed to fetch public travel plans: ${error.message}`
        );
      }

      return (data as TravelPlan[]) || [];
    } catch (error) {
      handleNetworkError("Failed to fetch public travel plans", error);
    }
  },

  async getSharedWithMe(currentUser: User | null): Promise<TravelPlan[]> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    const { data, error } = await supabase
      .from("travel_plans")
      .select("*, travel_plan_members!inner(user_id)")
      .eq("travel_plan_members.user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch shared travel plans: ${error.message}`);
    }

    return data as unknown as TravelPlan[];
  },

  getById(id: string): Promise<TravelPlan | null> {
    return fetchOne<TravelPlan>("travel_plans", id);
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

    trackStep("trip_created");
    void deliverNotifications();
    return travelPlan as TravelPlan;
  },

  async updatePlan(
    id: string,
    data: UpdateTravelPlanData,
    currentUser: User | null,
    /** `updated_at` of the version that was edited. */
    seen?: string | null
  ): Promise<TravelPlan> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    // Check ownership
    const existing = await fetchOne<{ owner_id: string }>(
      "travel_plans",
      id,
      "owner_id"
    );

    if (!existing) {
      throw new Error("Travel plan not found");
    }

    if (existing.owner_id !== currentUser.id) {
      throw new AuthorizationError("Only owner can update plan");
    }

    const updateData = pickDefined(data as Record<string, unknown>);

    let query = supabase
      .from("travel_plans")
      .update(updateData as TablesUpdate<"travel_plans">)
      .eq("id", id);
    if (seen) {
      query = query.eq("updated_at", seen);
    }
    const { data: updated, error } = await query.select().single();

    if (seen && error?.code === "PGRST116") {
      throw new PlanConflictError("The plan was changed meanwhile");
    }
    if (error) {
      throw new Error(`Failed to update travel plan: ${error.message}`);
    }

    return updated as TravelPlan;
  },

  /** Takes the signed-in member off somebody else's plan. */
  async leavePlan(id: string): Promise<void> {
    const { error } = await supabase.rpc("leave_travel_plan", {
      p_plan_id: id,
    });
    if (error) {
      throw new Error(`Failed to leave the travel plan: ${error.message}`);
    }
  },

  async deletePlan(id: string, currentUser: User | null): Promise<void> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    // Check ownership
    const existing = await fetchOne<{ owner_id: string }>(
      "travel_plans",
      id,
      "owner_id"
    );

    if (!existing) {
      return; // Already deleted or doesn't exist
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
