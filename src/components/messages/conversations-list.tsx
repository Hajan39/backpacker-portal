import { Inbox } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types/messages";
import type { UserProfile } from "@/types/user";
import { ConversationFilters } from "./conversation-filters";
import { ConversationListItem } from "./conversation-list-item";

type ConversationsListProps = {
  conversations: Conversation[];
  activeConversationId: string | null;
  typeFilter: "ALL" | "LISTING" | "JOB" | "USER";
  participants: Record<string, UserProfile | null>;
  conversationTopics: Record<string, string>;
  currentUserId?: string;
  state: "loading" | "failed" | "ready";
  onRetry: () => void;
  isUnread: (conversationId: string) => boolean;
  onFilterChange: (filter: "ALL" | "LISTING" | "JOB" | "USER") => void;
  onConversationSelect: (conversationId: string) => void;
};

export const ConversationsList: React.FC<ConversationsListProps> = ({
  conversations,
  activeConversationId,
  typeFilter,
  participants,
  conversationTopics,
  currentUserId,
  state,
  onRetry,
  isUnread,
  onFilterChange,
  onConversationSelect,
}) => {
  const { t } = useTranslation();

  // Filter conversations by type
  const filteredConversations =
    typeFilter === "ALL"
      ? conversations
      : conversations.filter((c) => c.type === typeFilter);

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col md:w-80 md:shrink-0 md:border-border md:border-r lg:w-96",
        // A phone shows the list or the conversation, not one under the other.
        activeConversationId && "max-md:hidden"
      )}
    >
      {conversations.length > 0 && (
        <ConversationFilters
          activeFilter={typeFilter}
          onFilterChange={onFilterChange}
        />
      )}
      {state === "loading" && (
        <output className="flex flex-1 items-center justify-center p-8">
          <LoadingSpinner />
        </output>
      )}
      {state === "failed" && (
        <LoadFailed className="flex-1 p-4" onRetry={onRetry} />
      )}
      {state === "ready" && filteredConversations.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-muted-foreground">
          <Inbox aria-hidden="true" className="size-12 text-primary" />
          <p>
            {typeFilter === "ALL"
              ? t("messages.noConversations", "No conversations yet.")
              : t(
                  "messages.noConversationsFiltered",
                  "No conversations of this type."
                )}
          </p>
        </div>
      )}
      {filteredConversations.length > 0 && (
        <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {filteredConversations.map((c) => {
            const otherId =
              c.participant_ids.find((id) => id !== currentUserId) ?? "";
            const other = participants[otherId];
            return (
              <li key={c.id}>
                <ConversationListItem
                  conversation={c}
                  isActive={c.id === activeConversationId}
                  isMine={c.last_message_sender_id === currentUserId}
                  isUnread={isUnread(c.id)}
                  onClick={() => onConversationSelect(c.id)}
                  participantName={
                    other?.display_name ||
                    other?.name ||
                    t("messages.conversation")
                  }
                  photo={other?.profile_picture}
                  topicTitle={conversationTopics[c.topic_ref_id ?? ""]}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
