import { MessagesService } from "@services/messages/messages-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/contexts/auth/auth-context";
import type { Conversation, CreateConversationData } from "@/types/messages";

type MessagesContextType = {
  conversations: Conversation[];
  conversationsState: "loading" | "failed" | "ready";
  reloadConversations: () => void;
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  unreadCount: number;
  openOrStartConversation: (data: CreateConversationData) => Promise<string>;
  isUnread: (conversationId: string) => boolean;
};

const NO_CONVERSATIONS: Conversation[] = [];
/** What is on the screen stays there when a later reading fails. */
const CONVERSATIONS_STATE = {
  pending: "loading",
  error: "failed",
  success: "ready",
} as const;

const MessagesContext = createContext<MessagesContextType | undefined>(
  undefined
);

export const MessagesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { currentUser, isSessionReady } = useAuth();
  const queryClient = useQueryClient();
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [lastReadAtByConversationId, setLastReadAtByConversationId] = useState<
    Record<string, number>
  >({});

  const storageKey = currentUser ? `bp_lastRead_${currentUser.id}` : "";

  const {
    data: conversations = NO_CONVERSATIONS,
    status,
    refetch,
  } = useQuery({
    queryKey: ["conversations", currentUser?.id],
    queryFn: () =>
      currentUser ? MessagesService.loadConversations(currentUser) : [],
    enabled: isSessionReady && !!currentUser,
    staleTime: Number.POSITIVE_INFINITY, // The subscription says when to read
    gcTime: Number.POSITIVE_INFINITY,
  });
  const reloadConversations = useCallback(() => void refetch(), [refetch]);
  const conversationsState = CONVERSATIONS_STATE[status];

  useEffect(() => {
    if (!(isSessionReady && currentUser)) {
      setActiveConversationId(null);
      setLastReadAtByConversationId({});
      return;
    }
    return MessagesService.subscribeConversations(currentUser, () => {
      void queryClient.invalidateQueries({
        queryKey: ["conversations", currentUser.id],
      });
    });
  }, [currentUser, isSessionReady, queryClient]);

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

  // Also when a message arrives while the conversation is open.
  const activeIsUnread = conversations.some(
    (c) =>
      c.id === activeConversationId &&
      c.unread_by?.includes(currentUser?.id ?? "")
  );

  // Mark active conversation as read when opened
  // biome-ignore lint/correctness/useExhaustiveDependencies: activeIsUnread runs it again for a new message
  useEffect(() => {
    if (!(activeConversationId && currentUser)) {
      return;
    }
    // Update localStorage for immediate UI feedback
    setLastReadAtByConversationId((prev) => ({
      ...prev,
      [activeConversationId]: Date.now(),
    }));

    // Persist to database
    MessagesService.markAsRead(activeConversationId, currentUser).catch(
      (error) => {
        console.error("Failed to mark messages as read:", error);
      }
    );
  }, [activeConversationId, currentUser, activeIsUnread]);

  const isUnread = useCallback(
    (conversationId: string): boolean => {
      if (!currentUser) {
        return false;
      }

      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv) {
        return false;
      }

      // The open conversation is being read right now.
      if (conversationId === activeConversationId) {
        return false;
      }
      // The database knows it for every device of the member.
      if (Array.isArray(conv.unread_by)) {
        return conv.unread_by.includes(currentUser.id);
      }

      // Fallback: use localStorage timestamp comparison
      // This handles cases where unread_by might not be set yet or for backwards compatibility
      const lastMsgMs = conv.last_message_at
        ? new Date(conv.last_message_at).getTime()
        : 0;
      const lastReadMs = lastReadAtByConversationId[conversationId] ?? 0;
      // Unread only for the recipient: if last message exists, is newer than last-read, and sender != current user
      const isRecipient =
        currentUser &&
        conv.last_message_sender_id &&
        conv.last_message_sender_id !== currentUser.id;

      const result =
        Boolean(conv.last_message) &&
        lastMsgMs > lastReadMs &&
        Boolean(isRecipient);

      // Debug logging for unread calculation
      return result;
    },
    [
      conversations,
      currentUser,
      lastReadAtByConversationId,
      activeConversationId,
    ]
  );

  const unreadCount = useMemo(() => {
    if (!currentUser) {
      return 0;
    }
    const count = conversations.filter((c) => isUnread(c.id)).length;
    return count;
  }, [conversations, currentUser, isUnread]);

  // Mutation for creating/getting conversation
  const openOrStartConversationMutation = useMutation({
    mutationFn: (data: CreateConversationData) => {
      if (!currentUser) {
        throw new Error("Not authenticated");
      }
      return MessagesService.getOrCreateConversation(data, currentUser);
    },
    onSuccess: (conv) => {
      setActiveConversationId(conv.id);
    },
  });

  const openOrStartConversation = useCallback(
    async (data: CreateConversationData): Promise<string> => {
      const conv = await openOrStartConversationMutation.mutateAsync(data);
      return conv.id;
    },
    [openOrStartConversationMutation]
  );

  const value = useMemo(
    () => ({
      conversations,
      conversationsState,
      reloadConversations,
      activeConversationId,
      setActiveConversationId,
      unreadCount,
      openOrStartConversation,
      isUnread,
    }),
    [
      conversations,
      conversationsState,
      reloadConversations,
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
      conversationsState: "ready" as const,
      reloadConversations: () => {
        // A guest has none.
      },
      activeConversationId: null,
      setActiveConversationId: () => null,
      unreadCount: 0,
      openOrStartConversation: () => {
        throw new Error("Authentication required");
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
    throw new Error("useMessages must be used within MessagesProvider");
  }
  return ctx;
};
