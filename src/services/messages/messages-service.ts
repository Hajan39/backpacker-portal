import type { User } from "@supabase/supabase-js";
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
    console.log("Searching for existing conversation with:", {
      type: data.type,
      topic_ref_type: data.topic_ref_type,
      topic_ref_id: data.topic_ref_id,
      participants,
    });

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

    console.log("Search results:", { conversations, fetchError });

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
        console.log("Found existing conversation:", exactMatch);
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

    console.log("Creating conversation with data:", conversationData);

    const { data: newConv, error: createError } = await supabase
      .from("conversations")
      .insert(conversationData)
      .select()
      .single();

    if (createError) {
      console.error("Failed to create conversation:", createError);
      console.error("Conversation data:", conversationData);
      throw new Error(`Failed to create conversation: ${createError.message}`);
    }

    if (!newConv) {
      throw new Error("Failed to create conversation: No data returned");
    }

    console.log("Successfully created conversation:", newConv);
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

    console.log("[MessagesService] Setting up conversations subscription for user:", currentUser.id);

    // Initial fetch
    const fetchConversations = async () => {
      console.log("[MessagesService] Fetching conversations for user:", currentUser.id);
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
        console.log("[MessagesService] Fetched conversations:", data.length, "conversations (with messages only)");
        onChange(data as Conversation[]);
      }
    };

    fetchConversations();

    // Set up realtime subscription
    const channel = supabase
      .channel(`conversations:${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversations",
          filter: `participant_ids=cs.{${currentUser.id}}`,
        },
        (payload) => {
          console.log("[MessagesService] Realtime update received:", payload);
          // Refetch conversations on any change
          fetchConversations();
        }
      )
      .subscribe((status, err) => {
        console.log("[MessagesService] Subscription status:", status, err);
        
        // Handle subscription errors and disconnects
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("[MessagesService] Subscription error, will retry:", err);
        }
        
        if (status === "CLOSED") {
          console.warn("[MessagesService] Subscription closed, will reconnect");
          // Supabase client handles automatic reconnection
        }
      });

    // Return unsubscribe function
    return () => {
      console.log("[MessagesService] Unsubscribing from conversations");
      supabase.removeChannel(channel);
    };
  },

  /**
   * Subscribe to messages in a conversation using Supabase Realtime
   */
  /**
   * Load initial messages (most recent) for a conversation
   */
  async loadMessages(
    conversationId: string,
    limit = 20
  ): Promise<Message[]> {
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
      .subscribe((status, err) => {
        console.log(
          `[MessagesService] Messages subscription status (${conversationId}):`,
          status,
          err
        );
        
        // Handle subscription errors and disconnects
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("[MessagesService] Messages subscription error:", err);
        }
        
        if (status === "CLOSED") {
          console.warn("[MessagesService] Messages subscription closed");
        }
      });

    // Return unsubscribe function
    return () => {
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

    console.log("[MessagesService] Sending message:", {
      conversationId,
      sender: currentUser.id,
      text: data.text.substring(0, 50),
    });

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
      console.error("[MessagesService] Failed to insert message:", messageError);
      throw new Error(`Failed to send message: ${messageError.message}`);
    }

    console.log("[MessagesService] Message inserted:", message.id);

    // Get conversation to determine participants
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("participant_ids")
      .eq("id", conversationId)
      .single();

    if (convError) {
      console.error("[MessagesService] Failed to fetch conversation:", convError);
      throw new Error(`Failed to fetch conversation: ${convError.message}`);
    }

    // Set unread_by to all participants except sender
    const unreadBy = conversation.participant_ids.filter(
      (id) => id !== currentUser.id
    );

    console.log("[MessagesService] Updating conversation:", {
      conversationId,
      participants: conversation.participant_ids,
      unreadBy,
    });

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
      console.error("[MessagesService] Failed to update conversation:", updateError);
    } else {
      console.log("[MessagesService] Conversation updated successfully");
    }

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
        console.error("[MessagesService] Failed to fetch unread messages:", fetchError);
        return;
      }

      if (!messages || messages.length === 0) {
        console.log("[MessagesService] No unread messages to mark");
        return;
      }

      // Batch update - do all updates in parallel
      await Promise.all(
        messages.map((message: { id: string; read_by: string[] | null }) =>
          supabase
            .from("messages")
            .update({
              read_by: [...(message.read_by || []), currentUser.id],
            })
            .eq("id", message.id)
        )
      );
    } else {
      console.log("[MessagesService] Messages marked as read via RPC");
    }
  },
};
