import { createLazyFileRoute } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import GuestRestrictionBanner from '../components/common/guest-restriction-banner';
import { FormInput } from '../components/forms/form-input';
import { MessagesPageSEO } from '../components/seo/seo-wrapper';
import { Button } from '../components/ui/button';
import { useAuth } from '../contexts/auth/auth-context';
import { useMessages } from '../contexts/messages/messages-context';
import { JobsService } from '../services/jobs/jobs-service';
import { MessagesService } from '../services/messages/messages-service';
import { UserService } from '../services/user/user-service';
import { VehiclesService } from '../services/vehicles/vehicles-service';
import type { Message } from '../types/messages';
import { canAccessMessenger } from '../utils/auth-utils';

export const Route = createLazyFileRoute('/messages')({
  component: MessagesPage,
});

function MessagesPage() {
  const { currentUser } = useAuth();
  const {
    conversations,
    activeConversationId,
    setActiveConversationId,
    isUnread,
  } = useMessages();

  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  // Title caches to minimize reads
  const [vehicleTitleById, setVehicleTitleById] = useState<
    Record<string, string>
  >({});
  const [jobTitleById, setJobTitleById] = useState<Record<string, string>>({});
  const [userNameById, setUserNameById] = useState<Record<string, string>>({});

  // Check if user can access messenger
  const canAccess = canAccessMessenger(currentUser);

  // Default active conversation
  useEffect(() => {
    if (!activeConversationId && conversations.length > 0) {
      setActiveConversationId(conversations[0].id);
    }
  }, [activeConversationId, conversations, setActiveConversationId]);

  // Subscribe to messages for active conversation
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }
    const unsub = MessagesService.subscribeMessages(
      activeConversationId,
      setMessages
    );
    return () => unsub();
  }, [activeConversationId]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, []);

  // Lazy load conversation titles (bounded) to keep costs low
  useEffect(() => {
    const load = async () => {
      const vehiclesToLoad = Array.from(
        new Set(
          conversations
            .filter(
              (c) =>
                c.type === 'VEHICLE' &&
                c.topicRef?.id &&
                !vehicleTitleById[c.topicRef.id]
            )
            .map((c) => c.topicRef?.id)
            .filter((id): id is string => Boolean(id))
        )
      ).slice(0, 10);

      const jobsToLoad = Array.from(
        new Set(
          conversations
            .filter(
              (c) =>
                c.type === 'JOB' &&
                c.topicRef?.id &&
                !jobTitleById[c.topicRef.id]
            )
            .map((c) => c.topicRef?.id)
            .filter((id): id is string => Boolean(id))
        )
      ).slice(0, 10);

      const usersToLoad = Array.from(
        new Set(
          conversations
            .filter(
              (c) =>
                c.type === 'USER' &&
                c.topicRef?.id &&
                !userNameById[c.topicRef.id]
            )
            .map((c) => c.topicRef?.id)
            .filter((id): id is string => Boolean(id))
        )
      ).slice(0, 10);

      // Load vehicle titles
      for (const vehicleId of vehiclesToLoad) {
        try {
          const vehicle = await VehiclesService.getVehicleById(vehicleId);
          if (vehicle?.title) {
            setVehicleTitleById((prev) => ({
              ...prev,
              [vehicleId]: vehicle.title,
            }));
          }
        } catch (error) {
          console.error('Failed to load vehicle title:', error);
        }
      }

      // Load job titles
      for (const jobId of jobsToLoad) {
        try {
          const job = await JobsService.getJobById(jobId);
          if (job?.title) {
            setJobTitleById((prev) => ({
              ...prev,
              [jobId]: job.title,
            }));
          }
        } catch (error) {
          console.error('Failed to load job title:', error);
        }
      }

      // Load user names
      for (const userId of usersToLoad) {
        try {
          const user = await UserService.getProfile(userId);
          if (user) {
            const name = user.displayName || user.email || userId;
            setUserNameById((prev) => ({
              ...prev,
              [userId]: name,
            }));
          }
        } catch (error) {
          console.error('Failed to load user name:', error);
        }
      }
    };

    if (conversations.length > 0) {
      void load();
    }
  }, [conversations, vehicleTitleById, jobTitleById, userNameById]);

  const getConversationTitle = useMemo(
    () => (conversationId: string) => {
      const conversation = conversations.find((c) => c.id === conversationId);
      if (!conversation) {
        return 'Unknown';
      }

      switch (conversation.type) {
        case 'VEHICLE': {
          return conversation.topicRef?.id
            ? vehicleTitleById[conversation.topicRef.id] || 'Loading...'
            : 'Vehicle';
        }
        case 'JOB': {
          return conversation.topicRef?.id
            ? jobTitleById[conversation.topicRef.id] || 'Loading...'
            : 'Job';
        }
        case 'USER': {
          return conversation.topicRef?.id
            ? userNameById[conversation.topicRef.id] || 'Loading...'
            : 'User';
        }
        default: {
          return 'Unknown';
        }
      }
    },
    [conversations, vehicleTitleById, jobTitleById, userNameById]
  );

  const handleSend = async () => {
    const trimmedText = text.trim();
    const hasValidInput = trimmedText && activeConversationId && currentUser;

    if (!hasValidInput) {
      return;
    }

    try {
      await MessagesService.sendMessage(
        activeConversationId,
        { text: trimmedText },
        currentUser
      );
      setText('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const activeConversation = conversations.find(
    (conv) => conv.id === activeConversationId
  );

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <MessagesPageSEO>
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50 py-8">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 text-center">
              <h1 className="mb-4 font-bold text-3xl text-primary-800">
                Zprávy
              </h1>
              <p className="mx-auto max-w-3xl text-lg text-primary-700">
                Komunikujte s ostatními uživateli, pracovníky a prodejci vozidel
              </p>
            </div>

            <GuestRestrictionBanner
              actionType="both"
              message="Pro přístup k zprávám a komunikaci s ostatními uživateli se musíte přihlásit nebo zaregistrovat."
              title="Messenger je pouze pro přihlášené uživatele"
            />
          </div>
        </div>
      </MessagesPageSEO>
    );
  }

  return (
    <MessagesPageSEO>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-bold text-3xl text-primary-800">Zprávy</h1>
            <p className="mx-auto max-w-3xl text-lg text-primary-700">
              Komunikujte s ostatními uživateli, pracovníky a prodejci vozidel
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Conversations list */}
            <div className="rounded-lg border bg-white shadow-sm">
              <div className="border-gray-100 border-b p-4">
                <div className="font-semibold text-gray-900">Konverzace</div>
              </div>
              <div className="max-h-[420px] overflow-y-auto">
                {conversations.map((c) => (
                  <button
                    className={`w-full border-gray-100 border-b p-4 text-left transition-colors hover:bg-gray-50 ${
                      c.id === activeConversationId ? 'bg-primary-50' : ''
                    }`}
                    key={c.id}
                    onClick={() => setActiveConversationId(c.id)}
                    type="button"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`font-medium ${isUnread(c.id) ? 'text-gray-900' : 'text-gray-800'}`}
                      >
                        {getConversationTitle(c.id)}
                      </div>
                      {isUnread(c.id) && (
                        <span className="ml-2 inline-flex items-center rounded-full bg-primary-600 px-2 py-0.5 text-white text-xs">
                          New
                        </span>
                      )}
                    </div>
                    <div className="line-clamp-1 text-gray-600 text-sm">
                      {c.lastMessage || '—'}
                    </div>
                  </button>
                ))}
                {conversations.length === 0 && (
                  <div className="px-4 py-6 text-center text-gray-500 text-sm">
                    No conversations yet.
                  </div>
                )}
              </div>
            </div>

            {/* Message thread */}
            <div className="flex min-h-[420px] flex-col rounded-lg border bg-white shadow-sm md:col-span-2">
              {activeConversation ? (
                <>
                  {/* Header */}
                  <div className="border-gray-100 border-b p-4">
                    <div className="font-semibold text-gray-900">
                      {getConversationTitle(activeConversation.id)}
                    </div>
                  </div>

                  {/* Messages list */}
                  <div
                    className="flex-1 space-y-2 overflow-y-auto p-4"
                    ref={listRef}
                  >
                    {messages.map((m) => {
                      const mine = m.senderId === currentUser?.uid;
                      return (
                        <div
                          className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                          key={m.id}
                        >
                          <div
                            className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${mine ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-900'}`}
                          >
                            <div>{m.text}</div>
                          </div>
                        </div>
                      );
                    })}
                    {messages.length === 0 && (
                      <div className="py-8 text-center text-gray-500 text-sm">
                        No messages yet.
                      </div>
                    )}
                  </div>

                  {/* Composer */}
                  <div className="border-gray-100 border-t p-3">
                    <div className="flex gap-2">
                      <FormInput
                        aria-label="Type a message"
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void handleSend();
                          }
                        }}
                        placeholder="Type a message..."
                        value={text}
                      />
                      <Button onClick={handleSend}>Send</Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center p-8 text-gray-600">
                  Select a conversation…
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </MessagesPageSEO>
  );
}

export default MessagesPage;
