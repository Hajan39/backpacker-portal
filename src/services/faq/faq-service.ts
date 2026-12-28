import { supabase } from "@/settings/supabase";

/**
 * Questions added in the administration. They are read by everybody once they are
 * published; writing goes through functions of the database that ask for the role
 * (docs/administration.md).
 */
export type FaqText = { question: string; answer: string };
export type FaqTexts = Record<string, FaqText>;
export type FaqEntry = {
  id: string;
  published: boolean;
  texts: FaqTexts;
  updated_at: string;
};
export const FAQ_LIMITS = { question: 300, answer: 3000 } as const;

/** The language of the reader, else English, else whatever there is. */
export function faqIn(
  texts: FaqTexts,
  language: string
): (FaqText & { language: string }) | undefined {
  const code = [language, "en", "cs", ...Object.keys(texts).sort()].find(
    (one) => texts[one]
  );
  return code ? { ...texts[code], language: code } : undefined;
}

/** Czech or English has to be there before a question goes on the site. */
export const canPublish = (texts: FaqTexts) => Boolean(texts.cs || texts.en);

/** Without the languages nobody filled in. Null when one is only half done. */
export function filledTexts(texts: FaqTexts): FaqTexts | null {
  const filled = Object.entries(texts)
    .map(
      ([code, { question, answer }]) =>
        [code, { question: question.trim(), answer: answer.trim() }] as const
    )
    .filter(([, { question, answer }]) => question || answer);
  return filled.length > 0 &&
    filled.every(([, { question, answer }]) => question && answer)
    ? Object.fromEntries(filled)
    : null;
}

export async function getPublishedFaq() {
  const { data, error } = await supabase
    .from("faq_entries")
    .select("id, texts")
    .order("position")
    .order("id");
  if (error) {
    throw error;
  }
  // A check in the database holds the shape.
  return data as unknown as Pick<FaqEntry, "id" | "texts">[];
}

export async function getAllFaq() {
  const { data, error } = await supabase.rpc("admin_faq");
  if (error) {
    throw error;
  }
  return data as unknown as FaqEntry[];
}

type Version = Pick<FaqEntry, "id" | "updated_at">;

/** Changes the one that was read, or adds a new one that is not published. */
export async function saveFaq(texts: FaqTexts, entry?: Version) {
  const { error } = await supabase.rpc("admin_save_faq", {
    p_texts: texts,
    p_id: entry?.id,
    p_seen: entry?.updated_at,
  });
  if (error) {
    throw error;
  }
}

export async function setFaq(
  entry: Version,
  action: "published" | "hidden" | "deleted"
) {
  const { error } = await supabase.rpc("admin_set_faq", {
    p_id: entry.id,
    p_seen: entry.updated_at,
    p_action: action,
  });
  if (error) {
    throw error;
  }
}

export async function moveFaq(id: string, up: boolean) {
  const { error } = await supabase.rpc("admin_move_faq", {
    p_id: id,
    p_up: up,
  });
  if (error) {
    throw error;
  }
}
