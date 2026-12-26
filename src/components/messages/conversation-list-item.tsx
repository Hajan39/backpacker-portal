import type React from "react";
import type { Conversation } from "@/types/messages";

type ConversationListItemProps = {
  conversation: Conversation;
  isActive: boolean;
  isUnread: boolean;
  participantName: string;
  topicTitle?: string;
  onClick: () => void;
};

export const ConversationListItem: React.FC<ConversationListItemProps> = ({
  conversation,
  isActive,
  isUnread,
  participantName,
  topicTitle,
  onClick,
}) => (
  <button
    className={`w-full touch-manipulation rounded-lg border p-3 text-left transition-colors ${
      isActive
        ? "border-primary-line bg-primary-soft"
        : "border-border hover:bg-muted"
    }`}
    data-testid="conversation"
    onClick={onClick}
    type="button"
  >
    <div className="flex items-center justify-between gap-2">
      <div className="truncate font-medium text-foreground text-sm">
        {participantName}
      </div>
      {isUnread && (
        <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-primary" />
      )}
    </div>
    {topicTitle && (
      <div className="mt-0.5 flex items-center gap-1 truncate text-muted-foreground text-xs">
        <span>
          {conversation.topic_ref_type === "LISTING" && "📦"}
          {conversation.topic_ref_type === "JOB" && "💼"}
        </span>
        <span className="truncate">{topicTitle}</span>
      </div>
    )}
    <div className="mt-0.5 truncate text-muted-foreground text-xs">
      {conversation.last_message || ""}
    </div>
  </button>
);
