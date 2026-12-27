import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";
import { COMMON_COUNTRIES, countryName } from "@/utils/job-format";

type Views = Database["public"]["Views"];
export type Question = Omit<Views["public_questions"]["Row"], "top_answers">;
export type Answer = Views["public_answers"]["Row"];
export type QuestionComment = Views["public_question_comments"]["Row"];
export type PostKind = "question" | "answer" | "question_comment";

export const SORTS = ["newest", "active", "unanswered"] as const;
export type QuestionSort = (typeof SORTS)[number];
export type QuestionFilters = {
  q?: string;
  country?: string;
  sort?: QuestionSort;
};
export type QuestionDraft = {
  title: string;
  body: string;
  country: string;
  place: string;
  context: string;
  /** Separated by commas. */
  tags: string;
};

export const PAGE_SIZE = 20;

const COLUMNS =
  "id, title, body, country_code, place, context, tags, language, accepted_answer_id, answer_count, search, created_at, updated_at, edited_at, author_id, author_name, mine";

const PUNCTUATION = /[\s.,;:!?"“”„«»()[\]{}<>&/\\|_+*#%@=~^$-]+/g;
const APOSTROPHES = /['’‘`´]/g;

/** The way employer_name_key() writes a text in the database. */
const searchKey = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(APOSTROPHES, "")
    .replace(PUNCTUATION, " ")
    .trim();

/**
 * Words to look for and the country somebody typed among them: a question
 * holds "NZ" and not its name in sixteen languages.
 */
export function parseSearch(
  text: string,
  language: string
): { words: string[]; country?: string } {
  let key = ` ${searchKey(text)} `;
  for (const code of COMMON_COUNTRIES) {
    for (const name of [countryName(code, language), countryName(code, "en")]) {
      const found = ` ${searchKey(name)} `;
      if (key.includes(found)) {
        key = key.replace(found, " ");
        return { words: key.split(" ").filter(Boolean), country: code };
      }
    }
  }
  return { words: key.split(" ").filter(Boolean) };
}

export async function listQuestions(
  filters: QuestionFilters,
  page: number,
  language: string
): Promise<{ questions: Question[]; total: number }> {
  const { words, country } = parseSearch(filters.q ?? "", language);
  let query = supabase
    .from("public_questions")
    .select(COLUMNS, { count: "exact" });
  for (const word of words.slice(0, 8)) {
    query = query.ilike("search", `%${word}%`);
  }
  const wanted = filters.country ?? country;
  if (wanted) {
    query = query.eq("country_code", wanted);
  }
  if (filters.sort === "unanswered") {
    query = query.eq("answer_count", 0);
  }
  const { data, error, count } = await query
    .order(filters.sort === "active" ? "updated_at" : "created_at", {
      ascending: false,
    })
    .order("id")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  // A page behind the last one is an empty page.
  if (error && error.code !== "PGRST103") {
    throw error;
  }
  return { questions: (data ?? []) as Question[], total: count ?? 0 };
}

export async function getQuestion(id: string): Promise<Question | null> {
  const { data, error } = await supabase
    .from("public_questions")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  // An address that is no id is a question that does not exist.
  if (error && error.code !== "22P02") {
    throw error;
  }
  return data as Question | null;
}

export async function getAnswers(
  questionId: string
): Promise<{ answers: Answer[]; comments: QuestionComment[] }> {
  const [answers, comments] = await Promise.all([
    supabase
      .from("public_answers")
      .select("*")
      .eq("question_id", questionId)
      .order("helpful", { ascending: false })
      .order("created_at"),
    supabase
      .from("public_question_comments")
      .select("*")
      .eq("question_id", questionId)
      .order("created_at"),
  ]);
  if (answers.error || comments.error) {
    throw answers.error ?? comments.error;
  }
  return { answers: answers.data, comments: comments.data };
}

/** The tips under a guide are the answers of the row that holds its address. */
export async function getGuideTips(slug: string) {
  const { data, error } = await supabase
    .from("questions")
    .select("id")
    .eq("guide_slug", slug)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data && { id: data.id, ...(await getAnswers(data.id)) };
}

export async function getGuideOfTips(id: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("questions")
    .select("guide_slug")
    .eq("id", id)
    .maybeSingle();
  if (error && error.code !== "22P02") {
    throw error;
  }
  return data?.guide_slug ?? null;
}

const splitTags = (tags: string) =>
  tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 5);

export async function saveQuestion(
  draft: QuestionDraft,
  language: string,
  id?: string
): Promise<string> {
  const { data, error } = await supabase.rpc("save_question", {
    p_id: id ?? null,
    p_title: draft.title,
    p_country: draft.country,
    p_body: draft.body,
    p_place: draft.place,
    p_context: draft.context,
    p_tags: splitTags(draft.tags),
    p_language: language,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function saveAnswer(
  questionId: string,
  body: string,
  logId: string | null,
  id?: string
): Promise<void> {
  const { error } = await supabase.rpc("save_answer", {
    p_id: id ?? null,
    p_question: questionId,
    p_body: body,
    p_log: logId,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function saveComment(
  questionId: string,
  answerId: string | null,
  body: string,
  id?: string
): Promise<void> {
  const { error } = await supabase.rpc("save_question_comment", {
    p_id: id ?? null,
    p_question: questionId,
    p_answer: answerId,
    p_body: body,
  });
  if (error) {
    throw error;
  }
}

export async function deletePost(kind: PostKind, id: string): Promise<void> {
  const { error } = await supabase.rpc("delete_question_post", {
    p_kind: kind,
    p_id: id,
  });
  if (error) {
    throw error;
  }
}

export async function voteAnswer(id: string, helpful: boolean): Promise<void> {
  const { error } = await supabase.rpc("vote_answer", {
    p_answer: id,
    p_helpful: helpful,
  });
  if (error) {
    throw error;
  }
}

export async function acceptAnswer(
  questionId: string,
  answerId: string | null
): Promise<void> {
  const { error } = await supabase.rpc("accept_answer", {
    p_question: questionId,
    p_answer: answerId,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

/** Public stories of the member, to put next to an answer. */
export async function myPublicLogs(
  userId: string
): Promise<{ id: string; title: string }[]> {
  const { data, error } = await supabase
    .from("travel_logs")
    .select("id, title")
    .eq("user_id", userId)
    .eq("visibility", "PUBLIC")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    throw error;
  }
  return data;
}

export type PostProblem =
  | "limit"
  | "links"
  | "again"
  | "hasAnswers"
  | "newAccount"
  | "failed";

const MESSAGES: Record<string, PostProblem> = {
  too_many_links: "links",
  said_before: "again",
  has_answers: "hasAnswers",
  new_account: "newAccount",
  too_many_writes: "limit",
};
export const postProblem = (error: unknown): PostProblem =>
  MESSAGES[(error as { message?: string } | null)?.message ?? ""] ?? "failed";
