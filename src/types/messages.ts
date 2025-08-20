import type { Timestamp } from 'firebase/firestore';

export type ConversationType = 'USER' | 'JOB' | 'VEHICLE';

export type TopicRef = {
  type: 'JOB' | 'VEHICLE';
  id: string;
};

export type Conversation = {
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
};

export type CreateConversationData = {
  type: ConversationType;
  topicRef?: TopicRef;
  participantIds: string[];
};

export type Message = {
  id: string;
  senderId: string;
  text: string;
  createdAt: Timestamp;
  readBy?: string[];
  attachments?: Array<{ url: string; name: string; type: string }>;
};

export type CreateMessageData = {
  text: string;
  attachments?: Array<{ file: File; name?: string; type?: string }>;
};
