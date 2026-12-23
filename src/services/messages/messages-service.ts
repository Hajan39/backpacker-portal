import type { User } from "@supabase/supabase-js";
import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type {
  Conversation,
  CreateConversationData,
  CreateMessageData,
  Message,
} from "@/types/messages";
import { AuthorizationError, requireAuthentication } from "@/utils/auth-utils";

// Unsubscribe function type for compatibility
type Unsubscribe = () => void;

/**
 * Realtime is the fast path, not the only one: open views also refresh right
 * after the member sends something, when the tab regains focus, and slowly in
 * the background, so messages appear even without a live connection.
 */
const REFRESH_MS = 20_000;
const refreshers = new Set<() => void>();

function refreshAll() {
  for (const refresh of refreshers) {
    refresh();
  }
}

function keepFresh(refresh: () => unknown): Unsubscribe {
  const run = () => {
    if (document.visibilityState === "visible") {
      refresh();
    }
  };
  refreshers.add(run);
  const timer = setInterval(run, REFRESH_MS);
  document.addEventListener("visibilitychange", run);
  return () => {
    refreshers.delete(run);
    clearInterval(timer);
    document.removeEventListener("visibilitychange", run);
  };
}

export const MessagesService = {
  // Internal flag to track if fallback warning was logged
  _fallbackLogged: false as boolean,

  async getOrCreateConversation(
    data: CreateConversationData,
    currentUser: User | null
  ): Promise<Conversation> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    // Ensure current user is included as a participant
    const participants = [
      ...new Set([currentUser.id, ...data.participant_ids]),
    ].sort();

    // Try to find existing conversation with same participants and topic
    let query = supabase
      .from("conversations")
      .select("*")
      .eq("type", data.type)
      .contains("participant_ids", participants)
      .order("created_at", { ascending: false });

    // Filter by topic if provided
    if (data.topic_ref_type && data.topic_ref_id) {
      query = query
        .eq("topic_ref_type", data.topic_ref_type)
        .eq("topic_ref_id", data.topic_ref_id);
    }

    const { data: conversations, error: fetchError } = await query;

    // Find exact match (same participants, not superset)
    if (!fetchError && conversations && conversations.length > 0) {
      const exactMatch = conversations.find((conv) => {
        const convParticipants = [...conv.participant_ids].sort();
        return (
          convParticipants.length === participants.length &&
          convParticipants.every((id, idx) => id === participants[idx])
        );
      });

      if (exactMatch) {
        return exactMatch as Conversation;
      }
    }

    // Create new conversation (let Supabase generate UUID)
    const conversationData = {
      type: data.type,
      topic_ref_type: data.topic_ref_type || null,
      topic_ref_id: data.topic_ref_id || null,
      participant_ids: participants,
      last_message: "",
      last_message_sender_id: null,
      last_message_at: new Date().toISOString(),
      unread_by: participants.filter((id: string) => id !== currentUser.id),
    };

    const { data: newConv, error: createError } = await supabase
      .from("conversations")
      .insert(conversationData)
      .select()
      .single();

    if (createError) {
      throw new Error(`Failed to create conversation: ${createError.message}`);
    }

    if (!newConv) {
      throw new Error("Failed to create conversation: No data returned");
    }

    return newConv as Conversation;
  },

  /**
   * Subscribe to conversations for a user using Supabase Realtime
   */
  subscribeConversations(
    currentUser: User | null,
    onChange: (conversations: Conversation[]) => void
  ): Unsubscribe {
    requireAuthentication(currentUser);
    if (!currentUser) {
      // Return a no-op unsubscribe function for unauthenticated users
      return () => {
        // no-op
      };
    }

    // Initial fetch
    const fetchConversations = async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*")
        .contains("participant_ids", [currentUser.id])
        .not("last_message", "is", null) // Only show conversations with at least one message
        .neq("last_message", "") // Exclude empty messages
        .order("last_message_at", { ascending: false })
        .limit(50);

      if (error) {
        console.error("[MessagesService] Error fetching conversations:", error);
      } else if (data) {
        onChange(data as Conversation[]);
      }
    };

    fetchConversations();
    const stopRefreshing = keepFresh(fetchConversations);

    // Set up realtime subscription. Row-level security limits the events to
    // the member's own conversations; "contains" is not a realtime filter.
    const channel = supabase
      .channel(`conversations:${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversations",
        },
        () => {
          // Refetch conversations on any change
          fetchConversations();
        }
      )
      .subscribe();

    // Return unsubscribe function
    return () => {
      stopRefreshing();
      supabase.removeChannel(channel);
    };
  },

  /**
   * Subscribe to messages in a conversation using Supabase Realtime
   */
  /**
   * Load initial messages (most recent) for a conversation
   */
  async loadMessages(conversationId: string, limit = 20): Promise<Message[]> {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false }) // Get newest first
      .limit(limit);

    if (error) {
      console.error("[MessagesService] Failed to load messages:", error);
      return [];
    }

    // Reverse to show oldest first (but we fetched newest first for pagination)
    return (data as Message[]).reverse();
  },

  /**
   * Load older messages (for infinite scroll)
   */
  async loadOlderMessages(
    conversationId: string,
    beforeTimestamp: string,
    limit = 20
  ): Promise<Message[]> {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .lt("created_at", beforeTimestamp) // Get messages before this timestamp
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("[MessagesService] Failed to load older messages:", error);
      return [];
    }

    return (data as Message[]).reverse();
  },

  subscribeMessages(
    conversationId: string,
    onChange: (messages: Message[]) => void
  ): Unsubscribe {
    // Initial fetch - load recent messages
    const fetchMessages = async () => {
      const messages = await MessagesService.loadMessages(conversationId, 20);
      onChange(messages);
    };

    fetchMessages();
    const stopRefreshing = keepFresh(fetchMessages);

    // Set up realtime subscription for new messages only
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT", // Only listen for new messages
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          // Refetch recent messages when new ones arrive
          fetchMessages();
        }
      )
      .subscribe();

    // Return unsubscribe function
    return () => {
      stopRefreshing();
      supabase.removeChannel(channel);
    };
  },

  async sendMessage(
    conversationId: string,
    data: CreateMessageData,
    currentUser: User | null
  ): Promise<string> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    // Insert message
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: currentUser.id,
        text: data.text,
        read_by: [currentUser.id],
        attachments: data.attachments ?? [],
      })
      .select()
      .single();

    if (messageError) {
      throw new Error(`Failed to send message: ${messageError.message}`);
    }

    if (!message) {
      throw new Error("Failed to send message: no data returned");
    }
    deliverNotifications();

    // Get conversation to determine participants
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("participant_ids")
      .eq("id", conversationId)
      .single();

    if (convError) {
      throw new Error(`Failed to fetch conversation: ${convError.message}`);
    }

    if (!conversation) {
      throw new Error("Failed to fetch conversation: no data returned");
    }

    // Set unread_by to all participants except sender
    const unreadBy = conversation.participant_ids.filter(
      (id) => id !== currentUser.id
    );

    // Update conversation with last message info
    const { error: updateError } = await supabase
      .from("conversations")
      .update({
        last_message: data.text,
        last_message_sender_id: currentUser.id,
        last_message_at: new Date().toISOString(),
        unread_by: unreadBy,
      })
      .eq("id", conversationId);

    if (updateError) {
      console.error(
        "[MessagesService] Failed to update conversation:",
        updateError
      );
    }

    refreshAll();
    return message.id;
  },

  async markAsRead(
    conversationId: string,
    currentUser: User | null
  ): Promise<void> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError("Authentication required");
    }

    // Try to use PostgreSQL function for efficient bulk update
    const { error: rpcError } = await supabase.rpc("mark_messages_read", {
      p_conversation_id: conversationId,
      p_user_id: currentUser.id,
    });

    // If RPC function doesn't exist (404) or fails, fall back to individual updates
    if (rpcError) {
      // Only log once per session to avoid console spam
      if (!MessagesService._fallbackLogged) {
        console.info(
          "[MessagesService] Using fallback for mark_messages_read (RPC not available)"
        );
        MessagesService._fallbackLogged = true;
      }

      // Get unread messages
      const { data: messages, error: fetchError } = await supabase
        .from("messages")
        .select("id, read_by")
        .eq("conversation_id", conversationId)
        .not("read_by", "cs", `{${currentUser.id}}`);

      if (fetchError) {
        console.error(
          "[MessagesService] Failed to fetch unread messages:",
          fetchError
        );
        return;
      }

      if (!messages || messages.length === 0) {
        // Still update conversation unread_by even if no messages to mark
      } else {
        // Batch update - do all updates in parallel and track errors
        const updateResults = await Promise.all(
          messages.map(
            async (message: { id: string; read_by: string[] | null }) => {
              const { error } = await supabase
                .from("messages")
                .update({
                  read_by: [...(message.read_by || []), currentUser.id],
                })
                .eq("id", message.id);

              if (error) {
                console.error(
                  `[MessagesService] Failed to update message ${message.id}:`,
                  error
                );
                return { success: false, id: message.id, error };
              }
              return { success: true, id: message.id };
            }
          )
        );

        const failures = updateResults.filter((r) => !r.success);
        if (failures.length > 0) {
          console.error(
            `[MessagesService] ${failures.length}/${messages.length} message updates failed`
          );
        }
      }
    }

    // Update conversation unread_by - remove current user from unread_by array
    const { data: conversation, error: convFetchError } = await supabase
      .from("conversations")
      .select("unread_by")
      .eq("id", conversationId)
      .single();

    if (convFetchError) {
      console.error(
        "[MessagesService] Failed to fetch conversation:",
        convFetchError
      );
      return;
    }

    if (conversation?.unread_by) {
      const updatedUnreadBy = (conversation.unread_by as string[]).filter(
        (id) => id !== currentUser.id
      );

      const { error: updateError } = await supabase
        .from("conversations")
        .update({ unread_by: updatedUnreadBy })
        .eq("id", conversationId);

      if (updateError) {
        console.error(
          "[MessagesService] Failed to update conversation unread_by:",
          updateError
        );
      }
    }
  },
};
