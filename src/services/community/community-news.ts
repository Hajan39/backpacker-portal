import { supabase } from "@/settings/supabase";

export type CommunityPost = {
  id: string;
  kind: "tip" | "question" | "story";
  text: string;
  createdAt: string;
  href: string;
};

/** Fewer than this look like an empty site, so nothing is shown. */
const ENOUGH = 3;
const SHOWN = 4;

/** Newest first; empty until members wrote enough of them. */
export const pickNews = (posts: CommunityPost[]): CommunityPost[] =>
  posts.length < ENOUGH
    ? []
    : [...posts]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, SHOWN);

/** The latest tips under guides, questions and public travel stories. */
export async function getCommunityNews(): Promise<CommunityPost[]> {
  const newest = { ascending: false };
  const [tips, questions, stories] = await Promise.all([
    supabase
      .from("question_answers")
      .select(
        "id, body, created_at, guide:questions!question_answers_question_id_fkey!inner(guide_slug)"
      )
      .not("guide.guide_slug", "is", null)
      // The author already sees a tip that waits; it is no news yet.
      .is("waiting_since", null)
      .order("created_at", newest)
      .limit(SHOWN),
    supabase
      .from("public_questions")
      .select("id, title, created_at")
      .order("created_at", newest)
      .limit(SHOWN),
    supabase
      .from("travel_logs")
      .select("id, title, created_at")
      .eq("visibility", "PUBLIC")
      .not("created_at", "is", null)
      .order("created_at", newest)
      .limit(SHOWN),
  ]);
  const failure = tips.error ?? questions.error ?? stories.error;
  if (failure) {
    throw failure;
  }
  return pickNews([
    ...(tips.data ?? []).map(
      ({ id, body, created_at, guide }): CommunityPost => ({
        id,
        kind: "tip",
        text: body,
        createdAt: created_at,
        href: `/guides/${guide.guide_slug}#tips`,
      })
    ),
    ...(questions.data ?? []).map(
      ({ id, title, created_at }): CommunityPost => ({
        id,
        kind: "question",
        text: title,
        createdAt: created_at,
        href: `/questions/${id}`,
      })
    ),
    ...(stories.data ?? []).map(
      ({ id, title, created_at }): CommunityPost => ({
        id,
        kind: "story",
        text: title,
        createdAt: created_at ?? "",
        href: `/travel-logs/${id}`,
      })
    ),
  ]);
}
