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
        ? "border-primary-300 bg-primary-50"
        : "border-gray-200 hover:bg-gray-50"
    }`}
    data-testid="conversation"
    onClick={onClick}
    type="button"
  >
    <div className="flex items-center justify-between">
      <div className="truncate font-medium text-gray-900 text-sm">
        {participantName}
      </div>
      {isUnread && (
        <span className="inline-flex h-2 w-2 rounded-full bg-primary-600" />
      )}
    </div>
    {topicTitle && (
      <div className="mt-0.5 flex items-center gap-1 truncate text-gray-600 text-xs">
        <span>
          {conversation.topic_ref_type === "LISTING" && "📦"}
          {conversation.topic_ref_type === "JOB" && "💼"}
        </span>
        <span className="truncate">{topicTitle}</span>
      </div>
    )}
    <div className="mt-0.5 truncate text-gray-500 text-xs">
      {conversation.last_message || ""}
    </div>
  </button>
);
