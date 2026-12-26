import type React from "react";
import { useTranslation } from "react-i18next";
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
    <aside
      className={cn(
        "min-w-0 rounded-lg border bg-card p-4 md:col-span-1",
        // A phone shows the list or the conversation, not one under the other.
        activeConversationId && "max-md:hidden"
      )}
    >
      <div className="mb-3 font-semibold text-foreground">
        {t("messages.conversations", "Conversations")}
      </div>

      <ConversationFilters
        activeFilter={typeFilter}
        onFilterChange={onFilterChange}
      />

      {filteredConversations.length === 0 ? (
        <div className="text-muted-foreground text-sm">
          {typeFilter === "ALL"
            ? t("messages.noConversations", "No conversations yet.")
            : t(
                "messages.noConversationsFiltered",
                "No conversations of this type."
              )}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredConversations.map((c) => {
            const otherId = currentUserId
              ? c.participant_ids.find((id) => id !== currentUserId) || ""
              : "";
            const name =
              participants[otherId]?.display_name ||
              participants[otherId]?.name ||
              t("messages.conversation");

            return (
              <ConversationListItem
                conversation={c}
                isActive={c.id === activeConversationId}
                isUnread={isUnread(c.id)}
                key={c.id}
                onClick={() => onConversationSelect(c.id)}
                participantName={name}
                topicTitle={conversationTopics[c.id]}
              />
            );
          })}
        </div>
      )}
    </aside>
  );
};
