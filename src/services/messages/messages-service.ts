import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../settings/firebase';
import type {
  Conversation,
  CreateConversationData,
  CreateMessageData,
  Message,
} from '../../types/messages';
import {
  AuthorizationError,
  requireAuthentication,
} from '../../utils/auth-utils';

const COLLECTIONS = {
  CONVERSATIONS: 'conversations',
} as const;

export const MessagesService = {
  async getOrCreateConversation(
    data: CreateConversationData,
    currentUser: User | null
  ): Promise<Conversation> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }

    // Ensure current user is included as a participant
    const participants = [
      ...new Set([currentUser.uid, ...data.participantIds]),
    ].sort();
    const convsRef = collection(db, COLLECTIONS.CONVERSATIONS);
    // Deterministic key to identify conversation with same participants/topic/type
    const convKey = [
      data.type,
      data.topicRef?.type ?? '',
      data.topicRef?.id ?? '',
      participants.join('|'),
    ].join('#');
    // Use deterministic document id to eliminate index requirements and avoid duplicates
    const safeId = convKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    const convDocRef = doc(convsRef, safeId);
    const existingSnap = await getDoc(convDocRef);
    const existing = existingSnap.exists()
      ? ({
          id: existingSnap.id,
          ...(existingSnap.data() as Omit<Conversation, 'id'>),
        } as Conversation)
      : undefined;
    if (existing) {
      return existing;
    }

    const convData = {
      type: data.type,
      topicRef: data.topicRef ?? null,
      participantIds: participants,
      lastMessage: '',
      lastMessageSenderId: undefined,
      lastMessageAt: serverTimestamp(),
      unreadBy: participants.filter((id: string) => id !== currentUser.uid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(convDocRef, convData);

    return {
      id: safeId,
      ...convData,
    } as Conversation;
  },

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

    const convsRef = collection(db, COLLECTIONS.CONVERSATIONS);
    const q = query(
      convsRef,
      where('participantIds', 'array-contains', currentUser?.uid ?? ''),
      limit(50)
    );
    return onSnapshot(q, (snap) => {
      const list: Conversation[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Conversation, 'id'>),
      }));
      onChange(list);
    });
  },

  subscribeMessages(
    conversationId: string,
    onChange: (messages: Message[]) => void
  ): Unsubscribe {
    // This function should only be called by authenticated users
    // The context will handle the authentication check
    const messagesRef = collection(
      db,
      COLLECTIONS.CONVERSATIONS,
      conversationId,
      'messages'
    );
    const q = query(messagesRef, orderBy('createdAt', 'asc'), limit(100));
    return onSnapshot(q, (snap) => {
      const list: Message[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Message, 'id'>),
      }));
      onChange(list);
    });
  },

  async sendMessage(
    conversationId: string,
    data: CreateMessageData,
    currentUser: User | null
  ): Promise<string> {
    requireAuthentication(currentUser);
    if (!currentUser) {
      throw new AuthorizationError('Authentication required');
    }

    const messagesRef = collection(
      db,
      COLLECTIONS.CONVERSATIONS,
      conversationId,
      'messages'
    );

    const messageData = {
      senderId: currentUser.uid,
      text: data.text,
      createdAt: serverTimestamp(),
      readBy: [currentUser.uid],
      attachments: data.attachments ?? [],
    };

    const docRef = await addDoc(messagesRef, messageData);

    // Update conversation with last message info
    const convRef = doc(db, COLLECTIONS.CONVERSATIONS, conversationId);
    await updateDoc(convRef, {
      lastMessage: data.text,
      lastMessageSenderId: currentUser.uid,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      unreadBy: [], // Will be updated based on conversation participants
    });

    return docRef.id;
  },

  markAsRead(_conversationId: string, _currentUser: User | null): void {
    // No-op to avoid extra writes; can be handled via Cloud Functions later
    return;
  },
};
