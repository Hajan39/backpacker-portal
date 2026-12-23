import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";
import { cleanSearchTerm } from "@/utils/postgrest";
import type { EmployerChoice, ReviewDraft } from "./review-form";

type PublicSchema = Database["public"];
export type PublicEmployer = PublicSchema["Views"]["public_employers"]["Row"];
export type PublicReview =
  PublicSchema["Views"]["public_employer_reviews"]["Row"];
export type OwnReview = PublicSchema["Tables"]["employer_reviews"]["Row"] & {
  employers: PublicSchema["Tables"]["employers"]["Row"] | null;
};
export type ReviewStatus = "pending" | "approved" | "rejected";

export const PAGE_SIZE = 30;

const OWN_COLUMNS = "*, employers(id, name, town, country_code, kind, slug)";

export type EmployerFilters = {
  search: string;
  country: string;
  kind: string;
  sort: "newest" | "rating";
};

export async function listEmployers(filters: EmployerFilters, limit: number) {
  let query = supabase.from("public_employers").select("*");
  const term = cleanSearchTerm(filters.search);
  if (term) {
    query = query.or(`name.ilike.*${term}*,town.ilike.*${term}*`);
  }
  if (filters.country) {
    query = query.eq("country_code", filters.country);
  }
  if (filters.kind) {
    query = query.eq("kind", filters.kind);
  }
  if (filters.sort === "rating") {
    query = query
      .order("rating", { ascending: false })
      .order("review_count", { ascending: false });
  }
  const { data, error } = await query
    .order("updated_at", { ascending: false })
    .order("id")
    .limit(limit);
  if (error) {
    throw error;
  }
  return data;
}

export async function getEmployer(slug: string) {
  const { data, error } = await supabase
    .from("public_employers")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

export async function listReviews(slug: string) {
  const { data, error } = await supabase
    .from("public_employer_reviews")
    .select("*")
    .eq("employer_slug", slug)
    .order("approved_at", { ascending: false });
  if (error) {
    throw error;
  }
  return data;
}

/** Filtered by author: an admin may read everybody's. */
export async function listOwnReviews(userId: string): Promise<OwnReview[]> {
  const { data, error } = await supabase
    .from("employer_reviews")
    .select(OWN_COLUMNS)
    .eq("author_id", userId)
    .order("updated_at", { ascending: false });
  if (error) {
    throw error;
  }
  return data as unknown as OwnReview[];
}

export async function deleteReview(id: string) {
  const { error } = await supabase
    .from("employer_reviews")
    .delete()
    .eq("id", id);
  if (error) {
    throw error;
  }
}

export async function matchEmployers(name: string, country: string) {
  const { data, error } = await supabase.rpc("match_employers", {
    p_name: name,
    p_country: country,
  });
  if (error) {
    throw error;
  }
  return data;
}

/** An edit names the review; a new one an existing employer or its details. */
function target(employer: EmployerChoice, reviewId?: string) {
  if (reviewId) {
    return { p_review_id: reviewId };
  }
  if (employer.slug) {
    return { p_employer_slug: employer.slug };
  }
  return {
    p_name: employer.name,
    p_town: employer.town,
    p_country: employer.country,
    p_kind: employer.kind,
  };
}

export async function saveReview(
  employer: EmployerChoice,
  draft: ReviewDraft,
  reviewId?: string
) {
  const { error } = await supabase.rpc("save_employer_review", {
    p_worked_from: `${draft.from}-01`,
    p_worked_to: `${draft.to}-01`,
    p_role: draft.role,
    p_rating_pay: draft.ratingPay,
    p_rating_conditions: draft.ratingConditions,
    p_rating_accommodation: draft.ratingAccommodation || undefined,
    p_would_return: draft.wouldReturn === true,
    p_text: draft.text,
    p_show_name: draft.showName,
    ...target(employer, reviewId),
  });
  if (error) {
    throw error;
  }
  // Tells the admins there is something to approve.
  deliverNotifications();
}

export async function employerForJob(job: {
  company: string;
  country: string | null;
  location: string | null;
}) {
  const { data, error } = await supabase.rpc("employer_for_job", {
    p_company: job.company,
    p_country: job.country || undefined,
    p_location: job.location || undefined,
  });
  if (error) {
    throw error;
  }
  return data[0] ?? null;
}

export async function listForModeration(
  status: ReviewStatus
): Promise<OwnReview[]> {
  const { data, error } = await supabase
    .from("employer_reviews")
    .select(OWN_COLUMNS)
    .eq("status", status)
    .order("updated_at")
    .limit(100);
  if (error) {
    throw error;
  }
  return data as unknown as OwnReview[];
}

export async function moderateReview(
  review: { id: string; updated_at: string },
  status: "approved" | "rejected",
  reason: string,
  reply: string
) {
  const { error } = await supabase.rpc("moderate_employer_review", {
    p_review_id: review.id,
    p_seen: review.updated_at,
    p_status: status,
    p_reason: reason,
    p_reply: reply,
  });
  if (error) {
    throw error;
  }
}
