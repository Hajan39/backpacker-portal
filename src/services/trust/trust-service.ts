import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { Database, Tables } from "@/types/database.types";

type Functions = Database["public"]["Functions"];
export type MemberTrust = Functions["member_trust"]["Returns"][number];
export type MemberReview = Functions["member_reviews"]["Returns"][number];

export const REPORT_TARGETS = [
  "member",
  "listing",
  "job",
  "ride",
  "member_review",
  "employer_review",
  "question",
  "answer",
  "question_comment",
  "experience",
  "story",
  "stay",
  "spot",
] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export const REPORT_REASONS = [
  "scam",
  "fake",
  "abuse",
  "illegal",
  "spam",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = [
  "open",
  "escalated",
  "resolved",
  "dismissed",
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export type Report = Tables<"reports"> & {
  report_events: Tables<"report_events">[];
};

/** Null when the profile is hidden or gone. */
export async function getMemberTrust(
  memberId: string
): Promise<MemberTrust | null> {
  const { data, error } = await supabase.rpc("member_trust", {
    p_member: memberId,
  });
  if (error) {
    throw error;
  }
  return data[0] ?? null;
}

export async function getMemberReviews(
  memberId: string
): Promise<MemberReview[]> {
  const { data, error } = await supabase.rpc("member_reviews", {
    p_member: memberId,
    p_limit: 100,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function showsDeals(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("profile_visibility")
    .select("show_deals")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data?.show_deals ?? false;
}

export async function setShowsDeals(
  userId: string,
  shown: boolean
): Promise<void> {
  const { error } = await supabase
    .from("profile_visibility")
    .upsert({ user_id: userId, show_deals: shown });
  if (error) {
    throw error;
  }
}

/** False when the member has reported the same thing already. */
export async function sendReport(
  type: ReportTarget,
  id: string,
  reason: ReportReason,
  details: string
): Promise<boolean> {
  const { data, error } = await supabase.rpc("create_report", {
    p_type: type,
    p_id: id,
    p_reason: reason,
    p_details: details,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
  return data;
}

/** For moderators; everybody else gets nothing. */
export async function listReports(
  status: ReportStatus,
  type: ReportTarget | ""
): Promise<Report[]> {
  let query = supabase
    .from("reports")
    .select("*, report_events(*)")
    .eq("status", status);
  if (type) {
    query = query.eq("target_type", type);
  }
  const { data, error } = await query
    .order("created_at")
    .order("id", { referencedTable: "report_events" })
    .limit(100);
  if (error) {
    throw error;
  }
  return data;
}

export async function decideReport(
  report: Pick<Report, "id" | "updated_at">,
  status: ReportStatus,
  note: string,
  /** Takes it down; its author reads this. */
  takeDown?: string
): Promise<void> {
  const { error } = await supabase.rpc("decide_report", {
    p_report: report.id,
    p_seen: report.updated_at,
    p_status: status,
    p_note: note,
    p_take_down: takeDown !== undefined,
    p_reason: takeDown,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}
