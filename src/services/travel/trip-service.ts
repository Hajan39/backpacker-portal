import { deliverNotifications } from "@/services/notifications/notifications-service";
import type { TripBudget } from "@/services/travel/trip-budget";
import type { RideOnPlan } from "@/services/travel/trip-rides";
import { siteOrigin } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

export type PlanStop = Tables<"travel_plan_stops">;
export type PlanMember = Tables<"travel_plan_members">;
export type PlanChange = Tables<"travel_plan_changes">;
export type PlanLink = Omit<
  Tables<"travel_plan_links">,
  "token_hash" | "content_changed_at"
>;
export type TripContact = Tables<"trip_contacts">;
export type MemberRole = "editor" | "viewer";
export type LinkKind = "invite" | "share";

export type StopDraft = {
  title: string;
  day: string;
  place: string;
  note: string;
  link: string;
  cost: string;
  currency: string;
};

export type SharedTrip = {
  title: string;
  by: string;
  start_date: string | null;
  end_date: string | null;
  destinations: string[] | null;
  notes: string | null;
  expires_at: string;
  changed_at: string;
  stops: Pick<PlanStop, "day" | "title" | "place" | "note">[];
  /** Both only when the owner turned them on for links. */
  budget: Omit<TripBudget, "settling"> | null;
  rides: Omit<RideOnPlan, "id" | "cancelled_at">[];
};

export type TripProblem = "conflict" | "limit" | "failed";

/** What the database answers when somebody else was faster. */
const PROBLEMS: Record<string, TripProblem> = {
  PT409: "conflict",
  PT429: "limit",
  "54000": "limit",
};
export const tripProblem = (error: unknown): TripProblem =>
  PROBLEMS[(error as { code?: string } | null)?.code ?? ""] ?? "failed";

/** Sums per currency, in the order in which they first appear. */
export function costTotals(
  stops: Pick<PlanStop, "cost" | "currency">[]
): [currency: string, sum: number][] {
  const sums = new Map<string, number>();
  for (const { cost, currency } of stops) {
    if (cost !== null && currency) {
      sums.set(currency, (sums.get(currency) ?? 0) + Number(cost));
    }
  }
  return [...sums];
}

/** The secret stays behind the #, which no browser sends to a server. */
export const linkAddress = (kind: LinkKind, secret: string): string =>
  `${siteOrigin()}/trip${kind === "invite" ? "/join" : ""}#${secret}`;

export function check<T>(result: { data: T; error: unknown }): NonNullable<T> {
  if (result.error) {
    throw result.error;
  }
  return result.data as NonNullable<T>;
}

export const planStops = async (planId: string): Promise<PlanStop[]> =>
  check(
    await supabase
      .from("travel_plan_stops")
      .select("*")
      .eq("plan_id", planId)
      .order("position")
      .order("id")
  );

/** `version` is the one the member was looking at; none for a new stop. */
export async function savePlanStop(
  planId: string,
  id: string,
  version: number | null,
  draft: StopDraft
): Promise<void> {
  const link = draft.link.trim();
  check(
    await supabase.rpc("save_plan_stop", {
      p_plan: planId,
      p_id: id,
      p_version: version,
      p_title: draft.title,
      p_day: draft.day || null,
      p_place: draft.place,
      p_note: draft.note,
      p_link: link && !link.includes(":") ? `https://${link}` : link,
      p_cost: draft.cost === "" ? null : Number(draft.cost),
      p_currency: draft.currency,
    })
  );
}

export async function deletePlanStop(stop: PlanStop): Promise<void> {
  check(
    await supabase.rpc("delete_plan_stop", {
      p_id: stop.id,
      p_version: stop.version,
    })
  );
}

export async function movePlanStop(id: string, up: boolean): Promise<void> {
  check(await supabase.rpc("move_plan_stop", { p_id: id, p_up: up }));
}

export const planMembers = async (planId: string): Promise<PlanMember[]> =>
  check(
    await supabase
      .from("travel_plan_members")
      .select("*")
      .eq("plan_id", planId)
      .order("joined_at")
  );

/** No role takes the member off the plan. */
export async function setPlanMember(
  planId: string,
  memberId: string,
  role: MemberRole | null
): Promise<void> {
  check(
    await supabase.rpc("set_plan_member", {
      p_plan: planId,
      p_user: memberId,
      p_role: role,
    })
  );
  deliverNotifications();
}

export const planChanges = async (planId: string): Promise<PlanChange[]> =>
  check(
    await supabase
      .from("travel_plan_changes")
      .select("*")
      .eq("plan_id", planId)
      .order("id", { ascending: false })
      .limit(50)
  );

export const planLinks = async (planId: string): Promise<PlanLink[]> =>
  check(
    await supabase
      .from("travel_plan_links")
      .select("id, plan_id, kind, role, expires_at, created_at")
      .eq("plan_id", planId)
      .gt("expires_at", new Date().toISOString())
      .order("created_at")
  );

/** The address; it is given out this once. */
export async function createPlanLink(
  planId: string,
  kind: LinkKind,
  days: number,
  role: MemberRole
): Promise<string> {
  const secret = check(
    await supabase.rpc("create_plan_link", {
      p_plan: planId,
      p_kind: kind,
      p_days: days,
      p_role: kind === "invite" ? role : null,
    })
  );
  return linkAddress(kind, secret);
}

export async function revokePlanLink(id: string): Promise<void> {
  check(await supabase.rpc("revoke_plan_link", { p_id: id }));
}

export async function planInvite(secret: string) {
  const rows = check(await supabase.rpc("plan_invite", { p_secret: secret }));
  return rows[0] ?? null;
}

export const acceptPlanInvite = async (secret: string): Promise<string> =>
  check(await supabase.rpc("accept_plan_invite", { p_secret: secret }));

export async function sharedTrip(secret: string): Promise<SharedTrip | null> {
  const { data, error } = await supabase.rpc("shared_trip", {
    p_secret: secret,
  });
  if (error) {
    throw error;
  }
  return data as SharedTrip | null;
}

export async function tripContact(planId: string): Promise<TripContact | null> {
  const { data, error } = await supabase
    .from("trip_contacts")
    .select("*")
    .eq("plan_id", planId)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

export async function saveTripContact(contact: TripContact): Promise<void> {
  check(await supabase.from("trip_contacts").upsert(contact));
}

export async function deleteTripContact(planId: string): Promise<void> {
  check(await supabase.from("trip_contacts").delete().eq("plan_id", planId));
}
