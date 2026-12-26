import type React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBlockedMembers } from "@/hooks/use-blocked-members";
import type { Conversation, Message } from "@/types/messages";
import { ConversationHeader } from "./conversation-header";
import { MessageBubble } from "./message-bubble";

type ConversationViewProps = {
  conversation: Conversation | null;
  messages: Message[];
  loadingMessages: boolean;
  hasMoreMessages: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  participantId: string;
  participantName: string;
  topicTitle?: string;
  currentUserId?: string;
  messageText: string;
  onMessageTextChange: (text: string) => void;
  onSend: () => void;
  onBack: () => void;
};

export const ConversationView: React.FC<ConversationViewProps> = ({
  conversation,
  messages,
  loadingMessages,
  hasMoreMessages,
  scrollContainerRef,
  participantId,
  participantName,
  topicTitle,
  currentUserId,
  messageText,
  onMessageTextChange,
  onSend,
  onBack,
}) => {
  const { t } = useTranslation();
  const isBlocked = useBlockedMembers().some(({ id }) => id === participantId);

  if (!conversation) {
    return (
      <section className="rounded-lg border bg-card max-md:hidden md:col-span-2">
        <div className="p-6 text-muted-foreground text-sm">
          {t(
            "messages.pickConversation",
            "Select a conversation to start chatting."
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="min-w-0 rounded-lg border bg-card md:col-span-2">
      <div className="flex h-[60vh] flex-col">
        <ConversationHeader
          conversation={conversation}
          onBack={onBack}
          participantId={participantId}
          participantName={participantName}
          topicTitle={topicTitle}
        />

        <div
          className="flex-1 space-y-3 overflow-auto px-4 py-3"
          ref={scrollContainerRef}
        >
          {hasMoreMessages && messages.length > 0 && (
            <div className="py-2 text-center text-muted-foreground text-xs">
              {t("messages.scrollForMore", "Scroll up for older messages...")}
            </div>
          )}

          {loadingMessages && messages.length === 0 && (
            <div className="text-muted-foreground text-sm">
              {t("messages.loading", "Loading...")}
            </div>
          )}

          {!loadingMessages && messages.length === 0 && (
            <div className="text-muted-foreground text-sm">
              {t("messages.noMessages", "No messages yet.")}
            </div>
          )}

          {messages.length > 0 && (
            <div className="space-y-3">
              {messages.map((m, index) => {
                const mine = Boolean(
                  currentUserId && m.sender_id === currentUserId
                );
                const prevMessage = index > 0 ? messages[index - 1] : null;
                const prevDate = prevMessage?.created_at
                  ? new Date(prevMessage.created_at)
                  : null;
                const messageDate = m.created_at
                  ? new Date(m.created_at)
                  : new Date();
                const showDate = prevDate
                  ? messageDate.toDateString() !== prevDate.toDateString()
                  : true;

                return (
                  <MessageBubble
                    isMine={mine}
                    key={m.id}
                    message={m}
                    showDate={showDate}
                  />
                );
              })}
            </div>
          )}
        </div>

        <footer className="border-t p-3">
          {isBlocked ? (
            <p className="text-muted-foreground text-sm">
              {t("blocking.blocked")}
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                aria-label={t("messages.inputLabel", "Type a message")}
                onChange={(e) => onMessageTextChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onSend();
                  }
                }}
                placeholder={t(
                  "messages.inputPlaceholder",
                  "Write a message..."
                )}
                value={messageText}
              />
              <Button onClick={onSend} type="button">
                {t("messages.send", "Send")}
              </Button>
            </div>
          )}
        </footer>
      </div>
    </section>
  );
};
