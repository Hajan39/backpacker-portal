import type React from "react";
import { useTranslation } from "react-i18next";
import { ConversationFilters } from "./conversation-filters";
import { ConversationListItem } from "./conversation-list-item";
import type { Conversation } from "@/types/messages";
import type { UserProfile } from "@/types/user";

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
    <aside className="rounded-lg border bg-white p-4 md:col-span-1">
      <div className="mb-3 font-semibold text-gray-900">
        {t("messages.conversations", "Conversations")}
      </div>

      <ConversationFilters
        activeFilter={typeFilter}
        onFilterChange={onFilterChange}
      />

      {filteredConversations.length === 0 ? (
        <div className="text-gray-600 text-sm">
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
              participants[otherId]?.email ||
              otherId ||
              t("messages.conversation");

            return (
              <ConversationListItem
                key={c.id}
                conversation={c}
                isActive={c.id === activeConversationId}
                isUnread={isUnread(c.id)}
                participantName={name}
                topicTitle={conversationTopics[c.id]}
                onClick={() => onConversationSelect(c.id)}
              />
            );
          })}
        </div>
      )}
    </aside>
  );
};

