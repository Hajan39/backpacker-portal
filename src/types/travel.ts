import type { Tables, TablesInsert, TablesUpdate } from "../settings/supabase";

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

export type CreateTravelPlanData = TablesInsert<"travel_plans">;
export type UpdateTravelPlanData = TablesUpdate<"travel_plans">;
