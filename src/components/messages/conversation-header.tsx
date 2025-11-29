import type React from "react";
import type { Conversation } from "@/types/messages";

type ConversationHeaderProps = {
  conversation: Conversation;
  participantName: string;
  topicTitle?: string;
};

export const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  conversation,
  participantName,
  topicTitle,
}) => (
  <header className="border-b px-4 py-3">
    <div className="font-medium text-gray-900">{participantName}</div>
    {topicTitle && (
      <div className="mt-1 flex items-center gap-1 text-gray-500 text-xs">
        <span>
          {conversation.topic_ref_type === "LISTING" && "📦"}
          {conversation.topic_ref_type === "JOB" && "💼"}
        </span>
        <span className="truncate">{topicTitle}</span>
      </div>
    )}
  </header>
);
