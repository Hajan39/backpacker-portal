import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  REACTION_EMOJIS,
  type ReactionCounts,
  type ReactionEmoji,
  ReactionsService,
  type UserReactions,
} from "@/services/travel-logs/reactions-service";

type TravelLogReactionsProps = {
  logId: string;
  className?: string;
};

export function TravelLogReactions({
  logId,
  className = "",
}: TravelLogReactionsProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [counts, setCounts] = useState<ReactionCounts>({
    "👍": 0,
    "❤️": 0,
    "😄": 0,
    "🌍": 0,
  });
  const [userReactions, setUserReactions] = useState<UserReactions>(new Set());
  const [loading, setLoading] = useState<ReactionEmoji | null>(null);

  useEffect(() => {
    ReactionsService.getForLog(logId, currentUser?.id)
      .then(({ counts: c, userReactions: ur }) => {
        setCounts(c);
        setUserReactions(ur);
      })
      .catch(() => {
        // silently ignore load errors
      });
  }, [logId, currentUser?.id]);

  const handleToggle = async (emoji: ReactionEmoji) => {
    if (!currentUser || loading) {
      return;
    }
    setLoading(emoji);

    // Optimistic update
    const wasReacted = userReactions.has(emoji);
    setCounts((prev) => ({
      ...prev,
      [emoji]: wasReacted ? Math.max(0, prev[emoji] - 1) : prev[emoji] + 1,
    }));
    setUserReactions((prev) => {
      const next = new Set(prev);
      if (wasReacted) {
        next.delete(emoji);
      } else {
        next.add(emoji);
      }
      return next;
    });

    try {
      await ReactionsService.toggle(logId, currentUser.id, emoji);
    } catch {
      // Revert optimistic update on error
      setCounts((prev) => ({
        ...prev,
        [emoji]: wasReacted ? prev[emoji] + 1 : Math.max(0, prev[emoji] - 1),
      }));
      setUserReactions((prev) => {
        const next = new Set(prev);
        if (wasReacted) {
          next.add(emoji);
        } else {
          next.delete(emoji);
        }
        return next;
      });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {REACTION_EMOJIS.map((emoji) => {
        const count = counts[emoji];
        const reacted = userReactions.has(emoji);
        return (
          <button
            aria-label={`${emoji} ${count}`}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm transition-colors ${
              reacted
                ? "border-primary-line bg-primary-soft text-primary"
                : "border-border bg-card text-muted-foreground hover:border-input hover:bg-muted"
            } ${currentUser ? "cursor-pointer" : "cursor-default"} disabled:opacity-50`}
            disabled={!currentUser || loading === emoji}
            key={emoji}
            onClick={() => handleToggle(emoji)}
            type="button"
          >
            <span>{emoji}</span>
            {count > 0 && <span className="font-medium">{count}</span>}
          </button>
        );
      })}
      {!currentUser && (
        <p className="self-center text-muted-foreground text-xs">
          {t("reactions.loginToReact", "Sign in to react")}
        </p>
      )}
    </div>
  );
}
