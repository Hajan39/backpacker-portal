import type { Ride } from "@/services/rides/rides-service";
import { check } from "@/services/travel/trip-service";
import { supabase } from "@/settings/supabase";

export type RideOnPlan = Pick<
  Ride,
  | "id"
  | "from_town"
  | "to_town"
  | "country_code"
  | "departure_date"
  | "departure_time"
  | "seats"
  | "seats_taken"
  | "contribution"
  | "currency"
  | "cancelled_at"
>;

export type PlanRide = {
  ride_id: string;
  in_links: boolean;
  /** Null when the ride is over, or not for this member to see. */
  ride: RideOnPlan | null;
};

/** The next one first, those nobody can open any more last. */
export async function planRides(planId: string): Promise<PlanRide[]> {
  const rows: PlanRide[] = check(
    await supabase
      .from("travel_plan_rides")
      .select(
        "ride_id, in_links, ride:rides(id, from_town, to_town, country_code, departure_date, departure_time, seats, seats_taken, contribution, currency, cancelled_at)"
      )
      .eq("plan_id", planId)
      .order("added_at")
  );
  const when = ({ ride }: PlanRide) =>
    ride ? `${ride.departure_date} ${ride.departure_time}` : "9999";
  return rows.sort((a, b) => when(a).localeCompare(when(b)));
}

/** Adds the ride or says whether links show it; null takes it off the plan. */
export async function setPlanRide(
  planId: string,
  rideId: string,
  inLinks: boolean | null
): Promise<void> {
  check(
    await supabase.rpc("set_plan_ride", {
      p_plan: planId,
      p_ride: rideId,
      p_in_links: inLinks,
    })
  );
}
