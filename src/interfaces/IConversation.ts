import { Timestamp } from "firebase/firestore";

export interface IMessage {
  id: string;
  senderId: string;
  content: string;
  timestamp: Timestamp;
  read: boolean;
  readAt?: Timestamp;
}

export interface IConversation {
  id: string;
  participants: string[];
  title: string;
  category: "chat" | "job" | "shop";
  createdAt: Timestamp;
  lastMessage: string;
  lastMessageTimestamp: Timestamp;
  unreadMessages?: number;
}
