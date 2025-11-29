import { useEffect, useState } from "react";
import { UserService } from "@/services/user/user-service";
import type { Conversation } from "@/types/messages";
import type { UserProfile } from "@/types/user";

/**
 * Hook for loading participant profiles from conversations
 */
export function useMessageParticipants(
  conversations: Conversation[],
  currentUser: Pick<UserProfile, "id"> | null
) {
  const [participants, setParticipants] = useState<
    Record<string, UserProfile | null>
  >({});

  useEffect(() => {
    const load = async () => {
      if (!currentUser) {
        setParticipants({});
        return;
      }

      // Collect all unique participant IDs
      const ids = new Set<string>();
      for (const c of conversations) {
        for (const id of c.participant_ids) {
          ids.add(id);
        }
      }

      if (ids.size === 0) {
        setParticipants({});
        return;
      }

      // Load all profiles in parallel
      const entries = await Promise.all(
        Array.from(ids).map(async (id) => {
          try {
            const prof = await UserService.getProfile(id);
            return [id, prof] as const;
          } catch {
            return [id, null] as const;
          }
        })
      );

      // Convert to map
      const map: Record<string, UserProfile | null> = {};
      for (const [id, prof] of entries) {
        map[id] = prof;
      }

      setParticipants(map);
    };

    void load();
  }, [conversations, currentUser]);

  return participants;
}

