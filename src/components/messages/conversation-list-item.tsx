import type React from "react";
import { useTranslation } from "react-i18next";
import { MemberAvatar } from "@/components/user/member-avatar";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types/messages";
import { shortTime } from "@/utils/message-time";
import { TopicIcon } from "./topic-icon";

type ConversationListItemProps = {
  conversation: Conversation;
  isActive: boolean;
  isUnread: boolean;
  /** I wrote the last message. */
  isMine: boolean;
  participantName: string;
  photo?: string | null;
  topicTitle?: string;
  onClick: () => void;
};

export const ConversationListItem: React.FC<ConversationListItemProps> = ({
  conversation,
  isActive,
  isUnread,
  isMine,
  participantName,
  photo,
  topicTitle,
  onClick,
}) => {
  const { t, i18n } = useTranslation();
  const { last_message, last_message_at, topic_ref_type } = conversation;
  return (
    <button
      aria-current={isActive || undefined}
      className={cn(
        "flex w-full touch-manipulation items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
        isActive ? "bg-muted" : "hover:bg-muted/60"
      )}
      data-testid="conversation"
      onClick={onClick}
      type="button"
    >
      <MemberAvatar className="size-12" name={participantName} photo={photo} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-foreground",
              isUnread ? "font-semibold" : "font-medium"
            )}
          >
            {participantName}
          </span>
          {last_message && last_message_at && (
            <span
              className={cn(
                "shrink-0 text-xs",
                isUnread
                  ? "font-semibold text-primary"
                  : "text-muted-foreground"
              )}
            >
              {shortTime(new Date(last_message_at), i18n.resolvedLanguage)}
            </span>
          )}
        </span>
        {topicTitle && (
          <span className="flex items-center gap-1 text-muted-foreground text-xs">
            <TopicIcon type={topic_ref_type} />
            <span className="truncate">{topicTitle}</span>
          </span>
        )}
        <span className="flex items-center gap-2 text-sm">
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              isUnread
                ? "font-semibold text-foreground"
                : "text-muted-foreground"
            )}
          >
            {isMine && last_message && `${t("messages.you", "You")}: `}
            {last_message}
          </span>
          {isUnread && (
            <span className="size-2.5 shrink-0 rounded-full bg-primary">
              <span className="sr-only">{t("messages.unread", "unread")}</span>
            </span>
          )}
        </span>
      </span>
    </button>
  );
};
