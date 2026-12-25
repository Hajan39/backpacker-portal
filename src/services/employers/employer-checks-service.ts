import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { Database, Tables } from "@/types/database.types";

export type EmployerCheck = Tables<"employer_verifications">;
export type EmployerCheckEvent = Tables<"employer_verification_events">;
export type JobSignal =
  Database["public"]["Functions"]["job_signals"]["Returns"][number];

export const CHECK_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "revoked",
] as const;
export type CheckStatus = (typeof CHECK_STATUSES)[number];

export type EmployerCheckDraft = {
  name: string;
  town: string;
  country: string;
  registerUrl: string;
  website: string;
  position: string;
  note: string;
};

export type CheckProblem = "duplicate" | "limit" | "invalid" | "failed";

const PROBLEMS: Record<string, CheckProblem> = {
  "23505": "duplicate",
  "54000": "limit",
  PT429: "limit",
  "23514": "invalid",
};

export const checkProblem = (error: unknown): CheckProblem =>
  PROBLEMS[(error as { code?: string } | null)?.code ?? ""] ?? "failed";

const HAS_SCHEME = /^[a-z]+:/i;

/** People write "example.com". */
export function webAddress(value: string): string {
  const text = value.trim();
  return !text || HAS_SCHEME.test(text) ? text : `https://${text}`;
}

/** Own ones: a moderator may read everybody's. */
export async function myEmployerChecks(
  userId: string
): Promise<EmployerCheck[]> {
  const { data, error } = await supabase
    .from("employer_verifications")
    .select("*")
    .eq("member_id", userId)
    .order("created_at", { ascending: false });
  if (error) {
    throw error;
  }
  return data;
}

export async function requestEmployerCheck(
  draft: EmployerCheckDraft,
  id?: string
): Promise<void> {
  const { error } = await supabase.rpc("request_employer_check", {
    p_name: draft.name,
    p_town: draft.town,
    p_country: draft.country,
    p_register_url: webAddress(draft.registerUrl),
    p_position: draft.position,
    p_website: webAddress(draft.website),
    p_note: draft.note,
    p_id: id,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function withdrawEmployerCheck(id: string): Promise<void> {
  const { error } = await supabase.rpc("withdraw_employer_check", { p_id: id });
  if (error) {
    throw error;
  }
}

/** The day the author of the advert was checked, or null. */
export async function jobCheckedSince(jobId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("job_checked_since", {
    p_job: jobId,
  });
  if (error) {
    throw error;
  }
  return data;
}

/** Address of the employer page to the day of the check. */
export async function checkedEmployers(): Promise<Record<string, string>> {
  const { data, error } = await supabase.rpc("checked_employers");
  if (error) {
    throw error;
  }
  return Object.fromEntries(
    data.map(({ slug, checked_since }) => [slug, checked_since])
  );
}

/** For moderators, like everything below. */
export async function listEmployerChecks(
  status: CheckStatus
): Promise<EmployerCheck[]> {
  const { data, error } = await supabase
    .from("employer_verifications")
    .select("*")
    .eq("status", status)
    .order("updated_at", { ascending: status === "pending" })
    .limit(100);
  if (error) {
    throw error;
  }
  return data;
}

export async function employerCheckHistory(
  ids: string[]
): Promise<EmployerCheckEvent[]> {
  if (ids.length === 0) {
    return [];
  }
  const { data, error } = await supabase
    .from("employer_verification_events")
    .select("*")
    .in("verification_id", ids)
    .order("id");
  if (error) {
    throw error;
  }
  return data;
}

export async function decideEmployerCheck(
  check: Pick<EmployerCheck, "id" | "updated_at">,
  status: Exclude<CheckStatus, "pending">,
  reason: string
): Promise<void> {
  const { error } = await supabase.rpc("decide_employer_check", {
    p_id: check.id,
    p_seen: check.updated_at,
    p_status: status,
    p_reason: reason,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function jobSignals(): Promise<JobSignal[]> {
  const { data, error } = await supabase.rpc("job_signals");
  if (error) {
    throw error;
  }
  return data;
}
