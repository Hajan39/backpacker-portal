import { supabase } from "@/settings/supabase";

export const REACTION_EMOJIS = ["👍", "❤️", "😄", "🌍"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export type ReactionCounts = Record<ReactionEmoji, number>;
export type UserReactions = Set<ReactionEmoji>;

export type ReactionsData = {
  counts: ReactionCounts;
  userReactions: UserReactions;
};

export const ReactionsService = {
  async getForLog(logId: string, userId?: string): Promise<ReactionsData> {
    const { data, error } = await supabase
      .from("travel_log_reactions")
      .select("emoji, user_id")
      .eq("log_id", logId);

    if (error) {
      throw error;
    }
    const rows = data ?? [];

    const counts: ReactionCounts = { "👍": 0, "❤️": 0, "😄": 0, "🌍": 0 };
    const userReactions = new Set<ReactionEmoji>();

    for (const row of rows) {
      const emoji = row.emoji as ReactionEmoji;
      if (emoji in counts) {
        counts[emoji]++;
        if (userId && row.user_id === userId) {
          userReactions.add(emoji);
        }
      }
    }

    return { counts, userReactions };
  },

  async toggle(
    logId: string,
    userId: string,
    emoji: ReactionEmoji
  ): Promise<void> {
    const { data: existing, error } = await supabase
      .from("travel_log_reactions")
      .select("id")
      .eq("log_id", logId)
      .eq("user_id", userId)
      .eq("emoji", emoji)
      .maybeSingle();

    if (error) {
      throw error;
    }

    const reactions = supabase.from("travel_log_reactions");
    const changed = existing
      ? await reactions.delete().eq("id", existing.id)
      : await reactions.insert({ log_id: logId, user_id: userId, emoji });
    if (changed.error) {
      throw changed.error;
    }
  },
};
