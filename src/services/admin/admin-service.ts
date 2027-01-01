import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";

/**
 * Everything here goes through functions of the database that ask for the role
 * themselves and write down what was done (docs/administration.md). This code
 * decides nothing about rights.
 */
type Functions = Database["public"]["Functions"];
export type ContentItem = Functions["admin_content"]["Returns"][number];
export type ContactMessage = Functions["admin_messages"]["Returns"][number];
export type FeedbackItem = Functions["admin_feedback"]["Returns"][number];

export const CONTENT_TYPES = [
  "listing",
  "job",
  "imported_job",
  "ride",
  "story",
  "plan",
  "question",
  "answer",
  "question_comment",
  "member_review",
  "employer_review",
  "experience",
  "feedback",
  "feedback_comment",
  "stay",
  "spot",
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];
type Counted<Counts> = Partial<Record<ContentType, Counts>>;
/**
 * The kinds the database counts, in our order. The web may know a kind sooner
 * than the database does, and a missing one must not break the page.
 */
export const countedContent = <Counts>(content: Counted<Counts>) =>
  CONTENT_TYPES.flatMap((type) => {
    const counts = content[type];
    return counts ? [{ type, counts }] : [];
  });
export const CONTENT_STATES = [
  "all",
  "live",
  "hidden",
  "waiting",
  "ended",
] as const;
export type ContentState = (typeof CONTENT_STATES)[number];
export const MEMBER_FILTERS = [
  "all",
  "new",
  "reported",
  "blocked",
  "admins",
] as const;
export type MemberFilter = (typeof MEMBER_FILTERS)[number];
export const PROFILE_PARTS = ["picture", "bio", "name", "links"] as const;
export type ProfilePart = (typeof PROFILE_PARTS)[number];
export const FEEDBACK_STATUSES = [
  "open",
  "under-review",
  "planned",
  "in-progress",
  "completed",
  "rejected",
  "duplicate",
] as const;

export type Overview = {
  waiting: Record<
    | "posts"
    | "reports"
    | "employer_checks"
    | "employer_reviews"
    | "messages"
    | "feedback"
    | "payments"
    | "seo",
    number
  >;
  members: Record<"total" | "week" | "active" | "blocked" | "admins", number>;
  newsletter: number;
  imported_jobs: number;
  content: Counted<Record<"live" | "hidden" | "week", number>>;
};

export type MemberDetail = {
  id: string;
  name: string;
  picture: string | null;
  bio: string | null;
  location: string | null;
  role: string;
  visible: boolean | null;
  created_at: string;
  last_login: string | null;
  email: string | null;
  email_confirmed: boolean;
  block: { reason: string; until: string | null; created_at: string } | null;
  content: Counted<Record<"live" | "hidden" | "total", number>>;
  reports: { total: number; open: number };
  reports_sent: number;
  open_deals: number;
};

function result<T>({
  data,
  error,
}: {
  data: T;
  error: unknown;
}): NonNullable<T> {
  if (error) {
    throw error;
  }
  return data as NonNullable<T>;
}
function check({ error }: { error: unknown }) {
  if (error) {
    throw error;
  }
}

export const getOverview = async () =>
  result(await supabase.rpc("admin_overview")) as unknown as Overview;

export const findMembers = async (
  search: string,
  filter: MemberFilter,
  page: number
) =>
  result(
    await supabase.rpc("admin_members", {
      p_search: search,
      p_filter: filter,
      p_page: page,
    })
  );

export const getMember = async (id: string) =>
  result(
    await supabase.rpc("admin_member", { p_member: id })
  ) as unknown as MemberDetail;

export const findContent = async (query: {
  type: ContentType;
  state: ContentState;
  search: string;
  member?: string;
  page: number;
}) =>
  result(
    await supabase.rpc("admin_content", {
      p_type: query.type,
      p_state: query.state,
      p_search: query.search,
      p_member: query.member,
      p_page: query.page,
    })
  );

export async function hideContent(type: string, id: string, reason: string) {
  check(
    await supabase.rpc("admin_hide", {
      p_type: type,
      p_id: id,
      p_reason: reason,
    })
  );
  deliverNotifications();
}

export async function restoreContent(type: string, id: string) {
  check(await supabase.rpc("admin_restore", { p_type: type, p_id: id }));
  deliverNotifications();
}

/** The database says which files; the storage asks it again for each. */
async function deleteFiles() {
  const files = result(await supabase.rpc("admin_photos_to_delete"));
  for (const bucket of new Set(files.map((file) => file.bucket))) {
    const names = files
      .filter((file) => file.bucket === bucket)
      .map(({ name }) => name);
    const { data, error } = await supabase.storage.from(bucket).remove(names);
    if (error || data.length < names.length) {
      throw new Error("files_left");
    }
  }
}

export async function removePhotos(
  type: string,
  id: string,
  photos: string[],
  reason: string
) {
  check(
    await supabase.rpc("admin_remove_photos", {
      p_type: type,
      p_id: id,
      p_photos: photos,
      p_reason: reason,
    })
  );
  deliverNotifications();
  await deleteFiles();
}

export async function blockMember(
  id: string,
  block: { reason: string; days?: number; note: string; hideContent: boolean }
) {
  check(
    await supabase.rpc("admin_block_member", {
      p_member: id,
      p_reason: block.reason,
      p_days: block.days,
      p_note: block.note,
      p_hide_content: block.hideContent,
    })
  );
  deliverNotifications();
}

export async function unblockMember(id: string, note: string) {
  check(
    await supabase.rpc("admin_unblock_member", { p_member: id, p_note: note })
  );
  deliverNotifications();
}

export async function setRole(
  id: string,
  role: "USER" | "ADMIN",
  note: string
) {
  check(
    await supabase.rpc("admin_set_role", {
      p_member: id,
      p_role: role,
      p_note: note,
    })
  );
  deliverNotifications();
}

export async function cleanProfile(
  id: string,
  parts: ProfilePart[],
  reason: string
) {
  check(
    await supabase.rpc("admin_clean_profile", {
      p_member: id,
      p_parts: parts,
      p_reason: reason,
    })
  );
  deliverNotifications();
  if (parts.includes("picture")) {
    await deleteFiles();
  }
}

export type WaitingPost = Functions["admin_waiting_posts"]["Returns"][number];

export const getWaitingPosts = async () =>
  result(await supabase.rpc("admin_waiting_posts"));

export type PostSignal = Functions["admin_post_signals"]["Returns"][number];

/** Hints about what waits; a post without any is not in the list. */
export const getPostSignals = async () =>
  result(await supabase.rpc("admin_post_signals"));

/** Publishes the post, or sends it back with a reason. */
export async function decidePost(
  { type, id, seen }: Pick<WaitingPost, "type" | "id" | "seen">,
  reason?: string
) {
  check(
    await supabase.rpc("admin_decide_post", {
      p_type: type,
      p_id: id,
      p_seen: seen,
      p_approve: reason === undefined,
      p_reason: reason,
    })
  );
  deliverNotifications();
}

export const getMessages = async (status: string, page: number) =>
  result(
    await supabase.rpc("admin_messages", { p_status: status, p_page: page })
  );

export const setMessage = async (
  id: string,
  status: "pending" | "read" | "responded" | "deleted"
) =>
  check(
    await supabase.rpc("admin_set_message", { p_id: id, p_status: status })
  );

export const getFeedbackItems = async (state: string, page: number) =>
  result(
    await supabase.rpc("admin_feedback", { p_state: state, p_page: page })
  );

export const setFeedbackStatus = async (id: string, status: string) =>
  check(
    await supabase.rpc("admin_set_feedback", { p_id: id, p_status: status })
  );

export const getHistory = async (page: number, member?: string) =>
  result(
    await supabase.rpc("admin_history", { p_member: member, p_page: page })
  );
