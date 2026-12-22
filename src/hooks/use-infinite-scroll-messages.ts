import { useCallback, useEffect, useRef, useState } from "react";
import { MessagesService } from "@/services/messages/messages-service";
import type { Message } from "@/types/messages";

/** Add the latest messages to the loaded ones without dropping history. */
export function mergeMessages(
  current: Message[],
  incoming: Message[]
): Message[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) {
    byId.set(message.id, message);
  }
  return [...byId.values()].sort((a, b) =>
    (a.created_at ?? "").localeCompare(b.created_at ?? "")
  );
}

/**
 * Hook for infinite scroll loading of messages
 * Loads initial messages and fetches older ones on scroll
 */
export function useInfiniteScrollMessages(conversationId: string | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isLoadingRef = useRef(false);

  // Subscribe to messages (realtime + initial load)
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setHasMore(true);
      return;
    }

    setLoading(true);
    setMessages([]);
    let isInitialLoad = true;
    const unsub = MessagesService.subscribeMessages(conversationId, (msgs) => {
      setMessages((prev) => mergeMessages(prev, msgs));
      setLoading(false);
      if (isInitialLoad) {
        isInitialLoad = false;
        setHasMore(msgs.length >= 20); // If we got 20, there might be more
      }
    });

    return () => unsub();
  }, [conversationId]);

  // Load older messages
  const loadMore = useCallback(async () => {
    if (!(conversationId && hasMore) || isLoadingRef.current) {
      return;
    }

    if (messages.length === 0) {
      return; // No messages yet, wait for initial load
    }

    isLoadingRef.current = true;
    setLoading(true);

    try {
      const oldestMessage = messages[0];
      if (!oldestMessage.created_at) {
        setHasMore(false);
        return;
      }
      const olderMessages = await MessagesService.loadOlderMessages(
        conversationId,
        oldestMessage.created_at,
        20
      );

      if (olderMessages.length === 0) {
        setHasMore(false);
      } else {
        // Prepend older messages
        setMessages((prev) => [...olderMessages, ...prev]);
        setHasMore(olderMessages.length >= 20);
      }
    } catch (err) {
      console.error("Failed to load older messages:", err);
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
    }
  }, [conversationId, messages, hasMore]);

  // Detect scroll to top
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) {
      return;
    }

    const handleScroll = () => {
      // Check if scrolled near top (within 100px)
      if (container.scrollTop < 100 && !isLoadingRef.current && hasMore) {
        const previousScrollHeight = container.scrollHeight;
        const previousScrollTop = container.scrollTop;

        void loadMore().then(() => {
          // Maintain scroll position after prepending messages
          requestAnimationFrame(() => {
            const newScrollHeight = container.scrollHeight;
            const scrollDiff = newScrollHeight - previousScrollHeight;
            container.scrollTop = previousScrollTop + scrollDiff;
          });
        });
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [loadMore, hasMore]);

  // Scroll to bottom on initial load or new messages
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || messages.length === 0) {
      return;
    }

    // Only auto-scroll if we're already near bottom (within 200px)
    // or if it's the initial load
    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight <
      200;

    if (isNearBottom || messages.length <= 20) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages]);

  return {
    messages,
    loading,
    hasMore,
    scrollContainerRef,
    loadMore,
  };
}
