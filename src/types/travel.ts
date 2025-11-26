import type { Tables, TablesInsert, TablesUpdate } from "../settings/supabase";

// Type aliases for easier migration
export type CreateTravelPlanData = TablesInsert<"travel_plans">;
export type UpdateTravelPlanData = TablesUpdate<"travel_plans">;

export type TravelPlan = Tables<"travel_plans"> & {
  itinerary: TravelItineraryItem[];
};

export type TravelItineraryItem = {
  id: string;
  date?: string; // ISO date
  title: string;
  note?: string;
  location?: string;
};
