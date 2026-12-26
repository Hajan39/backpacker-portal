import { useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/settings/supabase";
import type { Conversation } from "@/types/messages";

/**
 * Hook for handling conversation URL parameters (?convId=...)
 * Loads and sets active conversation from URL, including direct loading for new conversations
 */
export function useConversationUrlParams(
  conversations: Conversation[],
  activeConversationId: string | null,
  setActiveConversationId: (id: string | null) => void
) {
  const [directConversation, setDirectConversation] =
    useState<Conversation | null>(null);
  const search: { convId?: string } = useSearch({
    from: "/me/messages" as string,
  });
  const convId = search?.convId;

  // The address decides; without a conversation in it the list is shown.
  useEffect(() => {
    setActiveConversationId(convId ?? null);
  }, [convId, setActiveConversationId]);

  // Check when conversations load and load direct conversation if needed
  useEffect(() => {
    if (convId && !activeConversationId && conversations.length > 0) {
      setActiveConversationId(convId);
    }

    // If convId is set but not in conversations list, load it directly
    // (happens for new conversations without messages yet)
    if (convId && !conversations.find((c) => c.id === convId)) {
      const loadDirectConversation = async () => {
        try {
          const { data: conv, error } = await supabase
            .from("conversations")
            .select("*")
            .eq("id", convId)
            .single();

          if (!error && conv) {
            setDirectConversation(conv as Conversation);
            setActiveConversationId(convId);
          }
        } catch (err) {
          console.error(
            "[useConversationUrlParams] Failed to load direct conversation:",
            err
          );
        }
      };

      void loadDirectConversation();
    }
  }, [conversations, activeConversationId, setActiveConversationId, convId]);

  return directConversation;
}
