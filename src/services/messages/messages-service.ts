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

    // Deterministic key to identify conversation with same participants/topic/type
    const convKey = [
      data.type,
      data.topic_ref_type ?? "",
      data.topic_ref_id ?? "",
      participants.join("|"),
    ].join("#");

    // Use deterministic document id to eliminate duplicates
    const safeId = convKey.replace(/[^a-zA-Z0-9_-]/g, "_");

    // Check if conversation exists
    const { data: existingConv, error: fetchError } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", safeId)
      .single();

    if (!fetchError && existingConv) {
      return existingConv as Conversation;
    }

    // Create new conversation
    const { data: newConv, error: createError } = await supabase
      .from("conversations")
      .insert({
        id: safeId,
        type: data.type,
        topic_ref_type: data.topic_ref_type || null,
        topic_ref_id: data.topic_ref_id || null,
        participant_ids: participants,
        last_message: "",
        last_message_sender_id: null,
        last_message_at: new Date().toISOString(),
        unread_by: participants.filter((id: string) => id !== currentUser.id),
      })
      .select()
      .single();

    if (createError) {
      throw new Error(`Failed to create conversation: ${createError.message}`);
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
        .order("last_message_at", { ascending: false })
        .limit(50);

      if (!error && data) {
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
        () => {
          // Refetch conversations on any change
          fetchConversations();
        }
      )
      .subscribe();

    // Return unsubscribe function
    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Subscribe to messages in a conversation using Supabase Realtime
   */
  subscribeMessages(
    conversationId: string,
    onChange: (messages: Message[]) => void
  ): Unsubscribe {
    // Initial fetch
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
        .limit(100);

      if (!error && data) {
        onChange(data as Message[]);
      }
    };

    fetchMessages();

    // Set up realtime subscription
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          // Refetch messages on any change
          fetchMessages();
        }
      )
      .subscribe();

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

    // Get conversation to determine participants
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("participant_ids")
      .eq("id", conversationId)
      .single();

    if (convError) {
      throw new Error(`Failed to fetch conversation: ${convError.message}`);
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
      console.error("Failed to update conversation:", updateError);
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

    // Get all unread messages in this conversation
    const { data: messages, error: fetchError } = await supabase
      .from("messages")
      .select("id, read_by")
      .eq("conversation_id", conversationId)
      .not("read_by", "cs", `{${currentUser.id}}`); // Messages where user is NOT in read_by array

    if (fetchError) {
      console.error("Failed to fetch unread messages:", fetchError);
      return;
    }

    if (!messages || messages.length === 0) {
      return; // No unread messages
    }

    // Update all unread messages to include current user in read_by array
    const updates = messages.map(
      (message: { id: string; read_by: string[] | null }) => {
        const currentReadBy = message.read_by || [];
        return supabase
          .from("messages")
          .update({
            read_by: [...currentReadBy, currentUser.id],
          })
          .eq("id", message.id);
      }
    );

    // Execute all updates
    await Promise.all(updates);
  },
};
