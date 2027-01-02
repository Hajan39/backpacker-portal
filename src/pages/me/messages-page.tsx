import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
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
import { useTopOffset } from "@/hooks/use-top-offset";
import { cn } from "@/lib/utils";
import { MessagesService } from "@/services/messages/messages-service";
import { canAccessMessenger } from "@/utils/auth-utils";
import { isRefused } from "@/utils/supabase-helpers";
import { shownName } from "@/utils/user-utils";

const MessagesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    conversations,
    conversationsState,
    reloadConversations,
    activeConversationId,
    setActiveConversationId,
    unreadCount: _unread,
    isUnread,
  } = useMessages();

  // Each conversation keeps its own unsent text.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const text = drafts[activeConversationId ?? ""] ?? "";
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "LISTING" | "JOB" | "USER"
  >("ALL");

  // Custom hooks for data loading
  const directConversation = useConversationUrlParams(
    conversations,
    activeConversationId,
    setActiveConversationId
  );
  // A new conversation is not in the list before its first message.
  const known = directConversation
    ? [directConversation, ...conversations]
    : conversations;
  const conversationTopics = useConversationTopics(known);
  const participants = useMessageParticipants(known, currentUser);

  // Infinite scroll messages hook
  const {
    messages,
    loading: loadingMessages,
    hasMore: hasMoreMessages,
    failed: messagesFailed,
    retry: retryMessages,
    scrollContainerRef,
  } = useInfiniteScrollMessages(activeConversationId);

  const { ref: frameRef, top } = useTopOffset();

  // Check if user can access messages
  const canAccess = canAccessMessenger(currentUser);

  const restrictedView = (
    <MessagesPageSEO>
      <PageLayout
        description={t("messages.seo.description")}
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

  const otherParticipantName = shownName(t, participants[otherParticipantId]);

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
    const write = (change: (typed: string) => string) =>
      setDrafts((all) => ({
        ...all,
        [activeConversationId]: change(all[activeConversationId] ?? ""),
      }));
    // Emptied at once, so a second Enter cannot send it again.
    write(() => "");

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
      write((typed) => typed || draft);
      // One of the two blocked the other. Trying again would not help.
      if (err instanceof Error && isRefused(err.cause)) {
        toast.error(t("messages.notAllowed"));
        return;
      }
      toast.error(t("messages.sendFailed", "Failed to send message"), {
        description: t("common.tryAgain"),
      });
    }
  };

  if (!canAccess) {
    return restrictedView;
  }

  return (
    <MessagesPageSEO>
      <div
        className="mx-auto flex h-[calc(100dvh-var(--top)-var(--bottom-nav-height)-env(safe-area-inset-bottom))] min-h-96 max-w-7xl flex-col sm:px-6 md:py-6 lg:h-[calc(100dvh-var(--top))] lg:px-8"
        ref={frameRef}
        style={{ "--top": `${top}px` } as React.CSSProperties}
      >
        <h1
          className={cn(
            "px-4 py-3 font-semibold text-2xl text-foreground sm:px-0 md:pt-0 md:text-3xl",
            activeConversationId && "max-md:sr-only"
          )}
        >
          {t("messages.seo.title")}
        </h1>
        <div className="flex min-h-0 flex-1 overflow-hidden border-border bg-card max-sm:border-t sm:rounded-xl sm:border sm:shadow-xs">
          <ConversationsList
            activeConversationId={activeConversationId}
            conversations={conversations}
            conversationTopics={conversationTopics}
            currentUserId={currentUser?.id}
            isUnread={isUnread}
            onConversationSelect={handleConversationSelect}
            onFilterChange={setTypeFilter}
            onRetry={reloadConversations}
            participants={participants}
            state={conversationsState}
            typeFilter={typeFilter}
          />

          <ConversationView
            conversation={currentConv}
            currentUserId={currentUser?.id}
            failed={messagesFailed}
            hasMoreMessages={hasMoreMessages}
            loadingMessages={loadingMessages}
            messages={messages}
            messageText={text}
            onBack={backToList}
            onMessageTextChange={(typed) =>
              currentConv &&
              setDrafts((all) => ({ ...all, [currentConv.id]: typed }))
            }
            onRetry={retryMessages}
            onSend={handleSend}
            participantId={otherParticipantId}
            participantName={otherParticipantName}
            participantPhoto={participants[otherParticipantId]?.profile_picture}
            scrollContainerRef={scrollContainerRef}
            topicTitle={conversationTopics[currentConv?.topic_ref_id ?? ""]}
          />
        </div>
      </div>
    </MessagesPageSEO>
  );
};

export default MessagesPage;
