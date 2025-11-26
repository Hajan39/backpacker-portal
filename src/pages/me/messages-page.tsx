import { Mail, MessageCircle, Send, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import GuestRestrictionBanner from "@/components/common/guest-restriction-banner";
import { PageLayout } from "@/components/common/page-layout";
import { MessagesPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth/auth-context";
import { useMessages } from "@/contexts/messages/messages-context";
import { MessagesService } from "@/services/messages/messages-service";
import { UserService } from "@/services/user/user-service";
import type { Message } from "@/types/messages";
import type { UserProfile } from "@/types/user";
import { canAccessMessenger } from "@/utils/auth-utils";

const MessagesPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const {
    conversations,
    activeConversationId,
    setActiveConversationId,
    unreadCount: _unread,
    isUnread,
  } = useMessages();

  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [text, setText] = useState("");
  const [participants, setParticipants] = useState<
    Record<string, UserProfile | null>
  >({});

  // Check if user can access messages
  const canAccess = canAccessMessenger(currentUser);

  const restrictedView = (
    <MessagesPageSEO>
      <PageLayout
        description={t("messages.seo.description")}
        heroAnimatedIcons={[
          {
            icon: MessageCircle,
            position: "left-10 top-10",
            animation: "float-slow",
          },
          {
            icon: Users,
            position: "right-20 top-20",
            animation: "float-delayed",
          },
          { icon: Send, position: "left-20 bottom-20", animation: "float" },
          {
            icon: Mail,
            position: "right-10 bottom-10",
            animation: "float-slow",
          },
        ]}
        heroBadge={t("messages.badge", "Your Inbox")}
        title={t("messages.seo.title")}
        useHeroMode={true}
      >
        <GuestRestrictionBanner
          actionType="both"
          message={t("messages.restriction.message")}
          title={t("messages.restriction.title")}
        />
      </PageLayout>
    </MessagesPageSEO>
  );

  // Subscribe to messages for active conversation
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }
    setLoadingMessages(true);
    const unsub = MessagesService.subscribeMessages(
      activeConversationId,
      (list) => {
        setMessages(list);
        setLoadingMessages(false);
      }
    );
    return () => unsub();
  }, [activeConversationId]);

  // Load participant display names/emails
  useEffect(() => {
    const load = async () => {
      if (!currentUser) {
        return;
      }
      const ids = new Set<string>();
      for (const c of conversations) {
        for (const id of c.participant_ids) {
          ids.add(id);
        }
      }
      if (ids.size === 0) {
        setParticipants({});
        return;
      }
      const entries = await Promise.all(
        Array.from(ids).map(async (id) => {
          try {
            const prof = await UserService.getProfile(id);
            return [id, prof] as const;
          } catch {
            return [id, null] as const;
          }
        })
      );
      const map: Record<string, UserProfile | null> = {};
      for (const [id, prof] of entries) {
        map[id] = prof;
      }
      setParticipants(map);
    };
    void load();
  }, [conversations, currentUser]);

  const currentConv = useMemo(() => {
    const found = conversations.find((c) => c.id === activeConversationId);
    return found ?? null;
  }, [conversations, activeConversationId]);

  const otherParticipantId = useMemo(() => {
    if (!currentUser) {
      return "";
    }
    if (!currentConv) {
      return "";
    }
    const found = currentConv.participant_ids.find(
      (id: string) => id !== currentUser.id
    );
    if (!found) {
      return "";
    }
    return found;
  }, [currentUser, currentConv]);

  const otherParticipantName = useMemo(() => {
    const p = participants[otherParticipantId];
    return (
      p?.display_name ||
      p?.email ||
      otherParticipantId ||
      t("messages.conversation")
    );
  }, [participants, otherParticipantId, t]);

  const handleSend = async () => {
    if (!(text.trim() && activeConversationId)) {
      return;
    }
    await MessagesService.sendMessage(
      activeConversationId,
      {
        text: text.trim(),
        conversation_id: activeConversationId,
        sender_id: currentUser?.id || "",
      },
      currentUser
    );
    setText("");
  };

  // Accept convId from URL search (?convId=...) to preselect conversation after redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const convId = params.get("convId");
    if (convId) {
      setActiveConversationId(convId);
    }
  }, [setActiveConversationId]);

  if (!canAccess) {
    return restrictedView;
  }

  return (
    <MessagesPageSEO>
      <PageLayout
        description={t("messages.seo.description")}
        heroAnimatedIcons={[
          {
            icon: MessageCircle,
            position: "left-10 top-10",
            animation: "float-slow",
          },
          {
            icon: Users,
            position: "right-20 top-20",
            animation: "float-delayed",
          },
          { icon: Send, position: "left-20 bottom-20", animation: "float" },
          {
            icon: Mail,
            position: "right-10 bottom-10",
            animation: "float-slow",
          },
        ]}
        heroBadge={t("messages.badge", "Your Inbox")}
        title={t("messages.seo.title")}
        useHeroMode={true}
      >
        <div className="mx-auto max-w-5xl p-4">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Conversations list */}
            <aside className="rounded-lg border bg-white p-4 md:col-span-1">
              <div className="mb-3 font-semibold text-gray-900">
                {t("messages.conversations", "Conversations")}
              </div>
              {conversations.length === 0 ? (
                <div className="text-gray-600 text-sm">
                  {t("messages.noConversations", "No conversations yet.")}
                </div>
              ) : (
                <div className="space-y-2">
                  {conversations.map((c) => {
                    const otherId = currentUser
                      ? c.participant_ids.find((id) => id !== currentUser.id) ||
                        ""
                      : "";
                    const name =
                      participants[otherId]?.display_name ||
                      participants[otherId]?.email ||
                      otherId ||
                      t("messages.conversation");
                    const active = c.id === activeConversationId;
                    return (
                      <button
                        className={`w-full rounded border p-2 text-left ${
                          active
                            ? "border-primary-300 bg-primary-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                        key={c.id}
                        onClick={() => setActiveConversationId(c.id)}
                        type="button"
                      >
                        <div className="flex items-center justify-between">
                          <div className="truncate font-medium text-gray-900 text-sm">
                            {name}
                          </div>
                          {isUnread(c.id) && (
                            <span className="inline-flex h-2 w-2 rounded-full bg-primary-600" />
                          )}
                        </div>
                        <div className="truncate text-gray-500 text-xs">
                          {c.last_message || ""}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Conversation area */}
            <section className="rounded-lg border bg-white md:col-span-2">
              {currentConv ? (
                <div className="flex h-[60vh] flex-col">
                  <header className="border-b px-4 py-2">
                    <div className="font-medium text-gray-900">
                      {otherParticipantName}
                    </div>
                  </header>
                  <div className="flex-1 space-y-2 overflow-auto px-4 py-3">
                    {loadingMessages && (
                      <div className="text-gray-600 text-sm">
                        {t("messages.loading", "Loading...")}
                      </div>
                    )}
                    {!loadingMessages && messages.length === 0 && (
                      <div className="text-gray-600 text-sm">
                        {t("messages.noMessages", "No messages yet.")}
                      </div>
                    )}
                    {!loadingMessages && messages.length > 0 && (
                      <div className="space-y-2">
                        {messages.map((m) => {
                          const mine = Boolean(
                            currentUser && m.sender_id === currentUser?.id
                          );
                          return (
                            <div
                              className={`flex ${mine ? "justify-end" : "justify-start"}`}
                              key={m.id}
                            >
                              <div
                                className={`max-w-[75%] rounded px-3 py-2 text-sm ${mine ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-900"}`}
                              >
                                <div className="whitespace-pre-wrap">
                                  {m.text}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <footer className="border-t p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={t("messages.inputLabel", "Type a message")}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            void handleSend();
                          }
                        }}
                        placeholder={t(
                          "messages.inputPlaceholder",
                          "Write a message..."
                        )}
                        value={text}
                      />
                      <Button onClick={() => void handleSend()} type="button">
                        {t("messages.send", "Send")}
                      </Button>
                    </div>
                  </footer>
                </div>
              ) : (
                <div className="p-6 text-gray-600 text-sm">
                  {t(
                    "messages.pickConversation",
                    "Select a conversation to start chatting."
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </PageLayout>
    </MessagesPageSEO>
  );
};

export default MessagesPage;
