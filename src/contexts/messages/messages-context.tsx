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
      return;
    }
    return MessagesService.subscribeConversations(currentUser, () => {
      void queryClient.invalidateQueries({
        queryKey: ["conversations", currentUser.id],
      });
    });
  }, [currentUser, isSessionReady, queryClient]);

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
    MessagesService.markAsRead(activeConversationId, currentUser).catch(
      (error) => {
        console.error("Failed to mark messages as read:", error);
      }
    );
  }, [activeConversationId, currentUser, activeIsUnread]);

  const isUnread = useCallback(
    (conversationId: string): boolean =>
      // The open conversation is being read right now.
      conversationId !== activeConversationId &&
      // The database knows it for every device of the member.
      conversations.some(
        (c) =>
          c.id === conversationId &&
          c.unread_by?.includes(currentUser?.id ?? "")
      ),
    [conversations, currentUser, activeConversationId]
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
