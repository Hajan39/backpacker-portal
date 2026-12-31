import { MessageCircle } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { MemberAvatar } from "@/components/user/member-avatar";
import { useBlockedMembers } from "@/hooks/use-blocked-members";
import type { Conversation, Message } from "@/types/messages";
import { areTogether } from "@/utils/message-time";
import { ConversationHeader } from "./conversation-header";
import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";

const dayOf = (message?: Message) =>
  message && new Date(message.created_at ?? Date.now()).toDateString();

type ConversationViewProps = {
  conversation: Conversation | null;
  messages: Message[];
  loadingMessages: boolean;
  hasMoreMessages: boolean;
  failed: boolean;
  onRetry: () => void;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  participantId: string;
  participantName: string;
  participantPhoto?: string | null;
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
  failed,
  onRetry,
  scrollContainerRef,
  participantId,
  participantName,
  participantPhoto,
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
      <section className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground max-md:hidden">
        <MessageCircle aria-hidden="true" className="size-12 text-primary" />
        <p>
          {t(
            "messages.pickConversation",
            "Select a conversation to start chatting."
          )}
        </p>
      </section>
    );
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <ConversationHeader
        conversation={conversation}
        onBack={onBack}
        participantId={participantId}
        participantName={participantName}
        photo={participantPhoto}
        topicTitle={topicTitle}
      />

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 sm:px-4"
        ref={scrollContainerRef}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard has to be able to scroll it
        tabIndex={0}
      >
        {hasMoreMessages && messages.length >= 20 && (
          <p className="py-2 text-center text-muted-foreground text-xs">
            {t("messages.scrollForMore", "Scroll up for older messages...")}
          </p>
        )}
        {loadingMessages && messages.length === 0 && (
          <output className="flex h-full items-center justify-center">
            <LoadingSpinner />
          </output>
        )}
        {failed && <LoadFailed onRetry={onRetry} />}
        {!(loadingMessages || failed) && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
            <MemberAvatar
              className="size-16 text-2xl"
              name={participantName}
              photo={participantPhoto}
            />
            <p>{t("messages.writeFirst", "Write the first message.")}</p>
          </div>
        )}
        {messages.length > 0 && (
          <ol>
            {messages.map((message, index) => {
              const previous = messages[index - 1];
              return (
                <MessageBubble
                  isMine={message.sender_id === currentUserId}
                  joinsNext={areTogether(message, messages[index + 1])}
                  joinsPrevious={areTogether(previous, message)}
                  key={message.id}
                  message={message}
                  showDate={dayOf(previous) !== dayOf(message)}
                />
              );
            })}
          </ol>
        )}
      </div>

      <footer className="border-border border-t p-2 sm:p-3">
        {isBlocked ? (
          <p className="p-2 text-muted-foreground text-sm">
            {t("blocking.blocked")}
          </p>
        ) : (
          <MessageComposer
            onChange={onMessageTextChange}
            onSend={onSend}
            text={messageText}
          />
        )}
      </footer>
    </section>
  );
};
