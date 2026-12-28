import { supabase } from "@/settings/supabase";

export type Thumb = "up" | "down";
export type Rating = Record<Thumb, number>;

const SIGNS: Record<Thumb, string> = { up: "👍", down: "👎" };
/** The database counts no more in one call. */
const AT_ONCE = 100;
const NONE: Rating = { up: 0, down: 0 };

/** How many thumbs each of the stories has. Who gave them stays private. */
export async function getRatings(
  logIds: string[]
): Promise<Record<string, Rating>> {
  const parts: string[][] = [];
  for (let at = 0; at < logIds.length; at += AT_ONCE) {
    parts.push(logIds.slice(at, at + AT_ONCE));
  }
  const answers = await Promise.all(
    parts.map((p_logs) => supabase.rpc("story_ratings", { p_logs }))
  );
  return Object.fromEntries(
    answers.flatMap(({ data, error }) => {
      if (error) {
        throw error;
      }
      return data.map(({ log_id, up, down }) => [log_id, { up, down }]);
    })
  );
}

/** One story, with what the member gave it. */
export async function getRating(
  logId: string,
  userId?: string
): Promise<Rating & { mine: Thumb | null }> {
  const [ratings, own] = await Promise.all([
    getRatings([logId]),
    userId
      ? supabase
          .from("travel_log_reactions")
          .select("emoji")
          .eq("log_id", logId)
          .eq("user_id", userId)
          .in("emoji", [SIGNS.up, SIGNS.down])
          .maybeSingle()
      : { data: null, error: null },
  ]);
  if (own.error) {
    throw own.error;
  }
  const mine = (["up", "down"] as const).find(
    (thumb) => SIGNS[thumb] === own.data?.emoji
  );
  return { ...NONE, ...ratings[logId], mine: mine ?? null };
}

/** The database keeps one thumb for each member; null takes it back. */
export async function rateStory(
  logId: string,
  userId: string,
  thumb: Thumb | null
): Promise<void> {
  const ratings = supabase.from("travel_log_reactions");
  const { error } = thumb
    ? await ratings.insert({
        log_id: logId,
        user_id: userId,
        emoji: SIGNS[thumb],
      })
    : await ratings
        .delete()
        .eq("log_id", logId)
        .eq("user_id", userId)
        .in("emoji", [SIGNS.up, SIGNS.down]);
  if (error) {
    throw error;
  }
}
