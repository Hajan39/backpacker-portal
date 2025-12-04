import { useNavigate } from "@tanstack/react-router";
import { Mail, MessageCircle, Send, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import GuestRestrictionBanner from "@/components/common/guest-restriction-banner";
import { PageLayout } from "@/components/common/page-layout";
import { ConversationView } from "@/components/messages/conversation-view";
import { ConversationsList } from "@/components/messages/conversations-list";
import { MessagesPageSEO } from "@/components/seo/seo-wrapper";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { useConversationTopics } from "@/hooks/use-conversation-topics";
import { useConversationUrlParams } from "@/hooks/use-conversation-url-params";
import { useInfiniteScrollMessages } from "@/hooks/use-infinite-scroll-messages";
import { useMessageParticipants } from "@/hooks/use-message-participants";
import { MessagesService } from "@/services/messages/messages-service";
import { canAccessMessenger } from "@/utils/auth-utils";

const MessagesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    conversations,
    activeConversationId,
    setActiveConversationId,
    unreadCount: _unread,
    isUnread,
  } = useMessages();

  const [text, setText] = useState("");
  const [conversationTopic, setConversationTopic] = useState<string | null>(
    null
  );
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "LISTING" | "JOB" | "USER"
  >("ALL");

  // Custom hooks for data loading
  const conversationTopics = useConversationTopics(conversations);
  const participants = useMessageParticipants(conversations, currentUser);
  const directConversation = useConversationUrlParams(
    conversations,
    activeConversationId,
    setActiveConversationId
  );

  // Infinite scroll messages hook
  const {
    messages,
    loading: loadingMessages,
    hasMore: hasMoreMessages,
    scrollContainerRef,
  } = useInfiniteScrollMessages(activeConversationId);

  // Check if user can access messages
  const canAccess = canAccessMessenger(currentUser);

  const restrictedView = (
    <MessagesPageSEO>
      <PageLayout
        description={t("messages.seo.description")}
        heroAnimatedIcons={[
          {
            icon: MessageCircle,
            position: "left-10 top-10",
            animation: "float-slow",
          },
          {
            icon: Users,
            position: "right-20 top-20",
            animation: "float-delayed",
          },
          { icon: Send, position: "left-20 bottom-20", animation: "float" },
          {
            icon: Mail,
            position: "right-10 bottom-10",
            animation: "float-slow",
          },
        ]}
        heroBadge={t("messages.badge", "Your Inbox")}
        title={t("messages.seo.title")}
        useHeroMode={true}
      >
        <GuestRestrictionBanner
          actionType="both"
          message={t("messages.restriction.message")}
          title={t("messages.restriction.title")}
        />
      </PageLayout>
    </MessagesPageSEO>
  );

  // Load conversation topic (listing title or job title) for active conversation
  useEffect(() => {
    const loadTopic = async () => {
      const conv = conversations.find((c) => c.id === activeConversationId);
      if (!conv) {
        setConversationTopic(null);
        return;
      }
      if (!conv.topic_ref_type) {
        setConversationTopic(null);
        return;
      }
      if (!conv.topic_ref_id) {
        setConversationTopic(null);
        return;
      }

      try {
        if (conv.topic_ref_type === "LISTING") {
          const { getListingWithOwner } = await import(
            "@/services/listings/listings-service"
          );
          const listing = await getListingWithOwner(conv.topic_ref_id);
          setConversationTopic(listing?.title || null);
        } else if (conv.topic_ref_type === "JOB") {
          const { JobsService } = await import("@/services/jobs/jobs-service");
          const job = await JobsService.getJobById(conv.topic_ref_id);
          setConversationTopic(job?.title || null);
        }
      } catch (err) {
        console.error("Failed to load conversation topic:", err);
        setConversationTopic(null);
      }
    };

    void loadTopic();
  }, [activeConversationId, conversations]);

  const currentConv = useMemo(() => {
    const found = conversations.find((c) => c.id === activeConversationId);
    // If not in conversations list (no messages yet), use directConversation
    return found ?? directConversation ?? null;
  }, [conversations, activeConversationId, directConversation]);

  const otherParticipantId = useMemo(() => {
    if (!currentUser) {
      return "";
    }
    if (!currentConv) {
      return "";
    }
    const found = currentConv.participant_ids.find(
      (id: string) => id !== currentUser.id
    );
    if (!found) {
      return "";
    }
    return found;
  }, [currentUser, currentConv]);

  const otherParticipantName = useMemo(() => {
    const p = participants[otherParticipantId];
    return (
      p?.display_name ||
      p?.email ||
      otherParticipantId ||
      t("messages.conversation")
    );
  }, [participants, otherParticipantId, t]);

  // Handle conversation selection with URL update
  const handleConversationSelect = (conversationId: string) => {
    console.log(
      "[MessagesPage] Selecting conversation and updating URL:",
      conversationId
    );
    setActiveConversationId(conversationId);

    // Update URL with convId parameter
    navigate({
      to: "/me/messages",
      search: { convId: conversationId },
      replace: true,
    });
  };

  const handleSend = async () => {
    if (!(text.trim() && activeConversationId && currentUser)) {
      console.log("[MessagesPage] Cannot send - missing data:", {
        hasText: !!text.trim(),
        hasActiveConv: !!activeConversationId,
        hasUser: !!currentUser,
      });
      return;
    }

    console.log("[MessagesPage] Sending message:", {
      conversationId: activeConversationId,
      textLength: text.trim().length,
    });

    try {
      await MessagesService.sendMessage(
        activeConversationId,
        {
          text: text.trim(),
          conversation_id: activeConversationId,
          sender_id: currentUser.id,
        },
        currentUser
      );
      console.log("[MessagesPage] Message sent successfully");
      setText("");
    } catch (err) {
      console.error("[MessagesPage] Failed to send message:", err);
      const errorMessage =
        t("common.error") +
        ": " +
        (err instanceof Error ? err.message : "Failed to send message");
      // TODO: Replace with proper toast notification
      // biome-ignore lint: Temporary error handling with alert
      alert(errorMessage);
    }
  };

  if (!canAccess) {
    return restrictedView;
  }

  return (
    <MessagesPageSEO>
      <PageLayout
        description={t("messages.seo.description")}
        heroAnimatedIcons={[
          {
            icon: MessageCircle,
            position: "left-10 top-10",
            animation: "float-slow",
          },
          {
            icon: Users,
            position: "right-20 top-20",
            animation: "float-delayed",
          },
          { icon: Send, position: "left-20 bottom-20", animation: "float" },
          {
            icon: Mail,
            position: "right-10 bottom-10",
            animation: "float-slow",
          },
        ]}
        heroBadge={t("messages.badge", "Your Inbox")}
        title={t("messages.seo.title")}
        useHeroMode={true}
      >
        <div className="mx-auto max-w-5xl p-4">
          <div className="grid gap-4 md:grid-cols-3">
            <ConversationsList
              conversations={conversations}
              activeConversationId={activeConversationId}
              typeFilter={typeFilter}
              participants={participants}
              conversationTopics={conversationTopics}
              currentUserId={currentUser?.id}
              isUnread={isUnread}
              onFilterChange={setTypeFilter}
              onConversationSelect={handleConversationSelect}
            />

            <ConversationView
              conversation={currentConv}
              messages={messages}
              loadingMessages={loadingMessages}
              hasMoreMessages={hasMoreMessages}
              scrollContainerRef={scrollContainerRef}
              participantName={otherParticipantName}
              topicTitle={conversationTopic || undefined}
              currentUserId={currentUser?.id}
              messageText={text}
              onMessageTextChange={setText}
              onSend={handleSend}
            />
          </div>
        </div>
      </PageLayout>
    </MessagesPageSEO>
  );
};

export default MessagesPage;
