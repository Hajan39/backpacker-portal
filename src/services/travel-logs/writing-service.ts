import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";
import { dbErrorKey } from "@/utils/db-error";

export type SimilarStory =
  Database["public"]["Functions"]["similar_stories"]["Returns"][number];

/** Public stories on the same subject, and the member's own in any state. */
export async function getSimilarStories(
  title: string,
  place: string,
  except: string | undefined,
  signal: AbortSignal
): Promise<SimilarStory[]> {
  const { data, error } = await supabase
    .rpc("similar_stories", {
      p_title: title,
      p_place: place,
      p_except: except,
    })
    .abortSignal(signal);
  if (error) {
    throw error;
  }
  return data;
}

/** How the text was written: a hint for the administrator, never for the author. */
export async function noteStoryWriting(
  storyId: string,
  pace: { seconds?: number; pasted: number }
): Promise<void> {
  await supabase.rpc("note_story_writing", {
    p_story: storyId,
    p_pasted: pace.pasted,
    p_seconds: pace.seconds && Math.round(pace.seconds),
  });
}

const REFUSALS = [
  "same_text",
  "text_empty",
  "text_repeats",
  "mostly_links",
  "confirm_email",
  "bad_photo",
] as const;

export type StoryRefusal = {
  /** A code of the database, "limit", or "generic" for anything else. */
  key: string;
  /** The story that says the same already. */
  existing?: { id: string; mine: boolean };
};

/** Why the database did not take a story. */
export function storyRefusal(error: unknown): StoryRefusal {
  const cause = (error as { cause?: unknown } | null)?.cause;
  const { code, details } = (cause ?? {}) as {
    code?: string;
    details?: string;
  };
  if (code === "PT429") {
    return { key: "limit" };
  }
  const key = dbErrorKey(cause, REFUSALS);
  if (key !== "same_text" || !details) {
    return { key };
  }
  return { key, existing: JSON.parse(details) };
}
