import type { Timestamp } from 'firebase/firestore';

export type ConversationType = 'USER' | 'JOB' | 'VEHICLE';

export interface TopicRef {
  type: 'JOB' | 'VEHICLE';
  id: string;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  // For USER type, topicRef can be undefined; for JOB/VEHICLE it's required
  topicRef?: TopicRef;
  participantIds: string[]; // two participants
  lastMessage: string;
  lastMessageSenderId?: string;
  lastMessageAt: Timestamp;
  unreadBy: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateConversationData {
  type: ConversationType;
  topicRef?: TopicRef;
  participantIds: string[];
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: Timestamp;
  readBy?: string[];
  attachments?: Array<{ url: string; name: string; type: string }>;
}

export interface CreateMessageData {
  text: string;
  attachments?: Array<{ file: File; name?: string; type?: string }>;
}
