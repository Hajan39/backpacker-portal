import { ArrowLeft } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { BlockButton } from "@/components/user/block-button";
import type { Conversation } from "@/types/messages";

type ConversationHeaderProps = {
  conversation: Conversation;
  participantId: string;
  participantName: string;
  topicTitle?: string;
  onBack: () => void;
};

export const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  conversation,
  participantId,
  participantName,
  topicTitle,
  onBack,
}) => {
  const { t } = useTranslation();
  return (
    <header className="border-b px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <Button
          aria-label={t("common.back", "Back")}
          className="-ml-3 shrink-0 md:hidden"
          onClick={onBack}
          size="icon"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </Button>
        <div className="wrap-anywhere min-w-0 flex-1 font-medium text-foreground">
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
};
