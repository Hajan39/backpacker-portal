import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { BlockButton } from "@/components/user/block-button";
import { MemberAvatar } from "@/components/user/member-avatar";
import type { Conversation } from "@/types/messages";
import { TopicIcon } from "./topic-icon";

type ConversationHeaderProps = {
  conversation: Conversation;
  participantId: string;
  participantName: string;
  photo?: string | null;
  topicTitle?: string;
  onBack: () => void;
};

const TOPIC_CLASS =
  "inline-flex min-h-6 max-w-full items-center gap-1 text-primary text-sm underline-offset-2 hover:underline";

export const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  conversation: { topic_ref_type, topic_ref_id },
  participantId,
  participantName,
  photo,
  topicTitle,
  onBack,
}) => {
  const { t } = useTranslation();
  const topic = topicTitle && (
    <>
      <TopicIcon type={topic_ref_type} />
      <span className="truncate">{topicTitle}</span>
    </>
  );
  return (
    <header className="flex items-center gap-2 border-border border-b px-2 py-2 sm:px-4">
      <Button
        aria-label={t("common.back", "Back")}
        className="size-11 shrink-0 md:hidden"
        onClick={onBack}
        size="icon"
        variant="ghost"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
      </Button>
      <MemberAvatar name={participantName} photo={photo} />
      <div className="min-w-0 flex-1 pl-1">
        <h2 className="truncate font-sans font-semibold text-base text-foreground">
          {participantId ? (
            <Link
              className="block truncate hover:text-primary hover:underline"
              params={{ uid: participantId }}
              to="/users/$uid"
            >
              {participantName}
            </Link>
          ) : (
            participantName
          )}
        </h2>
        {topic && topic_ref_id && topic_ref_type === "JOB" && (
          <Link
            className={TOPIC_CLASS}
            params={{ jobId: topic_ref_id }}
            to="/marketplace/jobs/$jobId"
          >
            {topic}
          </Link>
        )}
        {topic && topic_ref_id && topic_ref_type === "LISTING" && (
          <Link
            className={TOPIC_CLASS}
            params={{ listingId: topic_ref_id }}
            to="/marketplace/listings/$listingId"
          >
            {topic}
          </Link>
        )}
      </div>
      {participantId && (
        <BlockButton compact memberId={participantId} name={participantName} />
      )}
    </header>
  );
};
