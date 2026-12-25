import type React from "react";
import { BlockButton } from "@/components/user/block-button";
import type { Conversation } from "@/types/messages";

type ConversationHeaderProps = {
  conversation: Conversation;
  participantId: string;
  participantName: string;
  topicTitle?: string;
};

export const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  conversation,
  participantId,
  participantName,
  topicTitle,
}) => (
  <header className="border-b px-4 py-3">
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0 break-words font-medium text-foreground">
        {participantName}
      </div>
      {participantId && (
        <BlockButton memberId={participantId} name={participantName} />
      )}
    </div>
    {topicTitle && (
      <div className="mt-1 flex items-center gap-1 text-muted-foreground text-xs">
        <span>
          {conversation.topic_ref_type === "LISTING" && "📦"}
          {conversation.topic_ref_type === "JOB" && "💼"}
        </span>
        <span className="truncate">{topicTitle}</span>
      </div>
    )}
  </header>
);
