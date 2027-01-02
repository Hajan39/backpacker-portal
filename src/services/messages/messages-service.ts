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

/** Older ones could not be opened at all, so it is generous. */
const CONVERSATIONS_LIMIT = 300;

export const MessagesService = {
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

  /** The conversations of a member that have at least one message. */
  async loadConversations(currentUser: User): Promise<Conversation[]> {
    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .contains("participant_ids", [currentUser.id])
      .not("last_message", "is", null)
      .neq("last_message", "")
      .order("last_message_at", { ascending: false })
      .limit(CONVERSATIONS_LIMIT);
    if (error) {
      throw new Error(`Failed to load conversations: ${error.message}`);
    }
    return data as Conversation[];
  },

  /** Titles of adverts and jobs by their id. */
  async loadTopicTitles(
    listingIds: string[],
    jobIds: string[]
  ): Promise<Record<string, string>> {
    const titles = async (table: "listings" | "jobs", ids: string[]) => {
      if (ids.length === 0) {
        return [];
      }
      const { data, error } = await supabase
        .from(table)
        .select("id, title")
        .in("id", ids);
      if (error) {
        throw new Error(`Failed to load titles: ${error.message}`);
      }
      return data;
    };
    const found = await Promise.all([
      titles("listings", listingIds),
      titles("jobs", jobIds),
    ]);
    return Object.fromEntries(found.flat().map(({ id, title }) => [id, title]));
  },

  /** Tells when the conversations of a member should be read again. */
  subscribeConversations(currentUser: User, onChange: () => void): Unsubscribe {
    const stopRefreshing = keepFresh(onChange);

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
        onChange
      )
      .subscribe();

    // Return unsubscribe function
    return () => {
      stopRefreshing();
      supabase.removeChannel(channel);
    };
  },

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
      throw new Error(`Failed to load messages: ${error.message}`);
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
      throw new Error(`Failed to load older messages: ${error.message}`);
    }

    return (data as Message[]).reverse();
  },

  subscribeMessages(
    conversationId: string,
    onChange: (messages: Message[]) => void,
    onError: () => void
  ): Unsubscribe {
    let stopped = false;
    const fetchMessages = async () => {
      try {
        const messages = await MessagesService.loadMessages(conversationId, 20);
        if (!stopped) {
          onChange(messages);
        }
      } catch (error) {
        console.error("[MessagesService]", error);
        if (!stopped) {
          onError();
        }
      }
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
      stopped = true;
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
      throw new Error(`Failed to send message: ${messageError.message}`, {
        cause: messageError,
      });
    }

    if (!message) {
      throw new Error("Failed to send message: no data returned");
    }
    deliverNotifications();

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
