import { MessagesService } from '@services/messages/messages-service'
import type React from 'react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Conversation, CreateConversationData } from '@/types/messages';
import { useAuth } from '../auth/auth-context';

type MessagesContextType = {
  conversations: Conversation[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  unreadCount: number;
  openOrStartConversation: (data: CreateConversationData) => Promise<string>;
  isUnread: (conversationId: string) => boolean;
};

const MessagesContext = createContext<MessagesContextType | undefined>(
  undefined
);

export const MessagesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { currentUser } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [lastReadAtByConversationId, setLastReadAtByConversationId] = useState<
    Record<string, number>
  >({});

  const storageKey = currentUser ? `bp_lastRead_${currentUser.id}` : ''

  useEffect(() => {
    if (!currentUser) {
      setConversations([]);
      setActiveConversationId(null);
      setLastReadAtByConversationId({});
      return;
    }
    const unsub = MessagesService.subscribeConversations(
      currentUser,
      setConversations,
    )
    return () => unsub()
  }, [currentUser]);

  // Load last-read map from localStorage on user change
  useEffect(() => {
    if (!currentUser) {
      setLastReadAtByConversationId({});
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      setLastReadAtByConversationId(raw ? JSON.parse(raw) : {});
    } catch {
      setLastReadAtByConversationId({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, storageKey]);

  // Persist last-read map
  useEffect(() => {
    if (!currentUser) {
      return;
    }
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(lastReadAtByConversationId)
      );
    } catch {
      // ignore
    }
  }, [lastReadAtByConversationId, currentUser, storageKey]);

  // Mark active conversation as read when opened
  useEffect(() => {
    if (!(activeConversationId && currentUser)) {
      return;
    }
    setLastReadAtByConversationId((prev) => ({
      ...prev,
      [activeConversationId]: Date.now(),
    }));
  }, [activeConversationId, currentUser]);

  const isUnread = useCallback(
    (conversationId: string): boolean => {
      if (!currentUser) {
        return false;
      }

      const conv = conversations.find((c) => c.id === conversationId)
      if (!conv) {
        return false
      }
      const lastMsgMs = conv.last_message_at
        ? new Date(conv.last_message_at).getTime()
        : 0
      const lastReadMs = lastReadAtByConversationId[conversationId] ?? 0
      // Unread only for the recipient: if last message exists, is newer than last-read, and sender != current user
      const isRecipient =
        currentUser &&
        conv.last_message_sender_id &&
        conv.last_message_sender_id !== currentUser.id
      return (
        Boolean(conv.last_message) &&
        lastMsgMs > lastReadMs &&
        Boolean(isRecipient)
      );
    },
    [conversations, currentUser, lastReadAtByConversationId]
  );

  const unreadCount = useMemo(() => {
    if (!currentUser) {
      return 0;
    }
    return conversations.filter((c) => isUnread(c.id)).length;
  }, [conversations, currentUser, isUnread]);

  const openOrStartConversation = useCallback(
    async (data: CreateConversationData): Promise<string> => {
      if (!currentUser) {
        throw new Error('Not authenticated');
      }
      const conv = await MessagesService.getOrCreateConversation(data, currentUser)
      setActiveConversationId(conv.id)
      return conv.id
    },
    [currentUser]
  );

  const value = useMemo(
    () => ({
      conversations,
      activeConversationId,
      setActiveConversationId,
      unreadCount,
      openOrStartConversation,
      isUnread,
    }),
    [
      conversations,
      activeConversationId,
      unreadCount,
      openOrStartConversation,
      isUnread,
    ]
  );

  // For unauthenticated users, provide a minimal context that doesn't make API calls
  if (!currentUser) {
    const minimalValue = {
      conversations: [],
      activeConversationId: null,
      setActiveConversationId: () => null,
      unreadCount: 0,
      openOrStartConversation: () => {
        throw new Error('Authentication required');
      },
      isUnread: () => false,
    };

    return (
      <MessagesContext.Provider value={minimalValue}>
        {children}
      </MessagesContext.Provider>
    );
  }

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
};

export const useMessages = (): MessagesContextType => {
  const ctx = useContext(MessagesContext);
  if (!ctx) {
    throw new Error('useMessages must be used within MessagesProvider');
  }
  return ctx;
};
