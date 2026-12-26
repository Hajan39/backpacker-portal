import { useNavigate } from "@tanstack/react-router";
import { Mail, MessageCircle, Send, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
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

  // Force re-render when location changes (even if same route)
  useEffect(() => {
    // This ensures the component re-renders when navigating to the same route
  }, []);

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
    return p?.display_name || p?.name || t("messages.conversation");
  }, [participants, otherParticipantId, t]);

  // Handle conversation selection with URL update
  const handleConversationSelect = (conversationId: string) => {
    setActiveConversationId(conversationId);
    // In the history, so the back button of a phone leads to the list.
    void navigate({
      to: "/me/messages",
      search: { convId: conversationId },
    });
  };
  const backToList = () => void navigate({ to: "/me/messages", search: {} });

  const handleSend = async () => {
    const draft = text.trim();
    if (!(draft && activeConversationId && currentUser)) {
      return;
    }
    // Emptied at once, so a second Enter cannot send it again.
    setText("");

    try {
      await MessagesService.sendMessage(
        activeConversationId,
        {
          text: draft,
          conversation_id: activeConversationId,
          sender_id: currentUser.id,
        },
        currentUser
      );
    } catch (err) {
      console.error(err);
      setText((typed) => typed || draft);
      const errorMessage =
        t("common.error") +
        ": " +
        t("messages.sendFailed", "Failed to send message");
      toast.error(errorMessage);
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
        <div className="mx-auto max-w-5xl md:p-4">
          <div className="grid gap-4 md:grid-cols-3">
            <ConversationsList
              activeConversationId={activeConversationId}
              conversations={conversations}
              conversationTopics={conversationTopics}
              currentUserId={currentUser?.id}
              isUnread={isUnread}
              onConversationSelect={handleConversationSelect}
              onFilterChange={setTypeFilter}
              participants={participants}
              typeFilter={typeFilter}
            />

            <ConversationView
              conversation={currentConv}
              currentUserId={currentUser?.id}
              hasMoreMessages={hasMoreMessages}
              loadingMessages={loadingMessages}
              messages={messages}
              messageText={text}
              onBack={backToList}
              onMessageTextChange={setText}
              onSend={handleSend}
              participantId={otherParticipantId}
              participantName={otherParticipantName}
              scrollContainerRef={scrollContainerRef}
              topicTitle={conversationTopic || undefined}
            />
          </div>
        </div>
      </PageLayout>
    </MessagesPageSEO>
  );
};

export default MessagesPage;
