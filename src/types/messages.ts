import type { Tables, TablesInsert } from "./database.types";

export type ConversationType = "USER" | "JOB" | "LISTING";

// Type aliases for easier migration
export type Conversation = Tables<"conversations">;
export type Message = Tables<"messages">;
export type CreateConversationData = TablesInsert<"conversations">;
export type CreateMessageData = TablesInsert<"messages">;
