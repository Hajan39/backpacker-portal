import type { Tables, TablesInsert, TablesUpdate } from "../settings/supabase";

export type ConversationType = "USER" | "JOB" | "LISTING";

export type TopicRefType = "JOB" | "LISTING";

export type TopicRef = {
  type: TopicRefType;
  id: string;
};

export type Conversation = Tables<"conversations">;
export type CreateConversationData = TablesInsert<"conversations">;
export type UpdateConversationData = TablesUpdate<"conversations">;

export type Message = Tables<"messages">;
export type CreateMessageData = TablesInsert<"messages">;
export type UpdateMessageData = TablesUpdate<"messages">;
