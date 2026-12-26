import { useQueries } from "@tanstack/react-query";
import { UserService } from "@/services/user/user-service";
import type { Conversation } from "@/types/messages";
import type { UserProfile } from "@/types/user";

/**
 * The people of the conversations by their id. Each is asked for once, not
 * again with every message that arrives.
 */
export function useMessageParticipants(
  conversations: Conversation[],
  currentUser: Pick<UserProfile, "id"> | null
): Record<string, UserProfile | null> {
  const ids = currentUser
    ? [...new Set(conversations.flatMap((c) => c.participant_ids))]
    : [];
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["message-participant", id],
      queryFn: () => UserService.getProfile(id),
      staleTime: 5 * 60_000,
    })),
    combine: (results) =>
      Object.fromEntries(
        results.map(({ data }, index) => [ids[index], data ?? null])
      ),
  });
}
