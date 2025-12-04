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
import type { Conversation, CreateConversationData } from "@/types/messages";
import { useAuth } from "../auth/auth-context";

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
  const queryClient = useQueryClient();
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [lastReadAtByConversationId, setLastReadAtByConversationId] = useState<
    Record<string, number>
  >({});

  const storageKey = currentUser ? `bp_lastRead_${currentUser.id}` : "";

  // Use React Query to cache conversations
  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["conversations", currentUser?.id],
    queryFn: () => {
      // This will be populated by subscriptions
      return [];
    },
    enabled: !!currentUser,
    staleTime: Number.POSITIVE_INFINITY, // Subscriptions handle updates
    gcTime: Number.POSITIVE_INFINITY, // Keep in cache
  });

  // Set up Supabase subscription to update React Query cache
  useEffect(() => {
    if (!currentUser) {
      queryClient.setQueryData(["conversations"], []);
      setActiveConversationId(null);
      setLastReadAtByConversationId({});
      return;
    }

    console.log(
      "[MessagesContext] Setting up subscription for user:",
      currentUser.id
    );

    // Subscription callback that updates React Query cache
    const updateConversations = (newConversations: Conversation[]) => {
      console.log(
        "[MessagesContext] Updating conversations cache:",
        newConversations.length,
        "conversations"
      );
      queryClient.setQueryData(
        ["conversations", currentUser.id],
        newConversations
      );
    };

    const unsub = MessagesService.subscribeConversations(
      currentUser,
      updateConversations
    );
    return () => {
      console.log(
        "[MessagesContext] Cleaning up subscription for user:",
        currentUser.id
      );
      unsub();
    };
  }, [currentUser, queryClient]);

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
  }, [activeConversationId, currentUser]);

  const isUnread = useCallback(
    (conversationId: string): boolean => {
      if (!currentUser) {
        return false;
      }

      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv) {
        return false;
      }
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
      if (result) {
        console.log(
          `[MessagesContext] Conversation ${conversationId} is UNREAD:`,
          {
            last_message: conv.last_message,
            lastMsgMs,
            lastReadMs,
            sender: conv.last_message_sender_id,
            currentUser: currentUser.id,
            isRecipient,
          }
        );
      }

      return result;
    },
    [conversations, currentUser, lastReadAtByConversationId]
  );

  const unreadCount = useMemo(() => {
    if (!currentUser) {
      return 0;
    }
    const count = conversations.filter((c) => isUnread(c.id)).length;
    console.log(
      `[MessagesContext] Total unread count for user ${currentUser.id}:`,
      count
    );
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
      // Invalidate conversations to trigger refetch via subscription
      queryClient.invalidateQueries({
        queryKey: ["conversations", currentUser?.id],
      });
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
