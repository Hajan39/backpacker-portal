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
  setActiveConversationId: (id: string) => void
) {
  const [directConversation, setDirectConversation] =
    useState<Conversation | null>(null);

  // Initial URL param check
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const convId = params.get("convId");
    console.log("[useConversationUrlParams] URL convId param:", convId);
    if (convId) {
      console.log(
        "[useConversationUrlParams] Setting active conversation to:",
        convId
      );
      setActiveConversationId(convId);
    }
  }, [setActiveConversationId]);

  // Check when conversations load and load direct conversation if needed
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const convId = params.get("convId");

    if (convId && !activeConversationId && conversations.length > 0) {
      console.log(
        "[useConversationUrlParams] Conversations loaded, setting active conversation to:",
        convId
      );
      setActiveConversationId(convId);
    }

    // If convId is set but not in conversations list, load it directly
    // (happens for new conversations without messages yet)
    if (convId && !conversations.find((c) => c.id === convId)) {
      console.log(
        "[useConversationUrlParams] Conversation not in list, loading directly:",
        convId
      );

      const loadDirectConversation = async () => {
        try {
          const { data: conv, error } = await supabase
            .from("conversations")
            .select("*")
            .eq("id", convId)
            .single();

          if (!error && conv) {
            console.log(
              "[useConversationUrlParams] Loaded direct conversation:",
              conv
            );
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
  }, [conversations, activeConversationId, setActiveConversationId]);

  return directConversation;
}

