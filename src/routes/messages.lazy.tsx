import { createLazyFileRoute } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, FormInput } from '../components/ui';
import { useAuth } from '../contexts/auth/auth-context';
import { useMessages } from '../contexts/messages/messages-context';
import { canAccessMessenger } from '../utils/auth-utils';
import GuestRestrictionBanner from '../components/common/guest-restriction-banner';
import { JobsService } from '../services/jobs/jobs-service';
import { MessagesService } from '../services/messages/messages-service';
import { UserService } from '../services/user/user-service';
import { VehiclesService } from '../services/vehicles/vehicles-service';
import type { Message } from '../types/messages';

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

  // Check if user can access messenger
  const canAccess = canAccessMessenger(currentUser);

  // Title caches to minimize reads
  const [vehicleTitleById, setVehicleTitleById] = useState<
    Record<string, string>
  >({});
  const [jobTitleById, setJobTitleById] = useState<Record<string, string>>({});
  const [userNameById, setUserNameById] = useState<Record<string, string>>({});

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-primary-800 mb-4">
              Zprávy
            </h1>
            <p className="text-lg text-primary-700 max-w-3xl mx-auto">
              Komunikujte s ostatními uživateli, pracovníky a prodejci vozidel
            </p>
          </div>
          
          <GuestRestrictionBanner
            title="Messenger je pouze pro přihlášené uživatele"
            message="Pro přístup k zprávám a komunikaci s ostatními uživateli se musíte přihlásit nebo zaregistrovat."
            actionType="both"
          />
        </div>
      </div>
    );
  }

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
            .slice(0, 10)
            .map((c) => c.topicRef?.id)
        )
      );
      const jobsToLoad = Array.from(
        new Set(
          conversations
            .filter(
              (c) =>
                c.type === 'JOB' &&
                c.topicRef?.id &&
                !jobTitleById[c.topicRef.id]
            )
            .slice(0, 10)
            .map((c) => c.topicRef?.id)
        )
      );
      const usersToLoad = Array.from(
        new Set(
          conversations
            .filter((c) => c.type === 'USER')
            .map((c) => c.participantIds.find((id) => id !== currentUser?.uid))
            .filter(
              (id): id is string => Boolean(id) && !userNameById[id as string]
            )
        )
      ).slice(0, 10);

      await Promise.all([
        ...vehiclesToLoad.map(async (id) => {
          if (id) {
            const v = await VehiclesService.getVehicleById(id);
            if (v?.title) {
              setVehicleTitleById((prev) => ({ ...prev, [id]: v.title }));
            }
          }
        }),
        ...jobsToLoad.map(async (id) => {
          if (id) {
            const j = await JobsService.getJobById(id);
            if (j?.title) {
              setJobTitleById((prev) => ({ ...prev, [id]: j.title }));
            }
          }
        }),
        ...usersToLoad.map(async (id) => {
          const p = await UserService.getProfile(id);
          const name = p?.displayName || p?.email || id;
          setUserNameById((prev) => ({ ...prev, [id]: name }));
        }),
      ]);
    };
    void load();
  }, [
    conversations,
    currentUser,
    vehicleTitleById,
    jobTitleById,
    userNameById,
  ]);

  const getConversationTitle = (cId: string): string => {
    const c = conversations.find((x) => x.id === cId);
    if (!c) {
      return 'Conversation';
    }
    if (c.type === 'VEHICLE') {
      return (c.topicRef?.id && vehicleTitleById[c.topicRef.id]) || 'Vehicle';
    }
    if (c.type === 'JOB') {
      return (c.topicRef?.id && jobTitleById[c.topicRef.id]) || 'Job';
    }
    // USER
    const other = c.participantIds.find((id) => id !== currentUser?.uid);
    return (other && userNameById[other]) || 'User';
  };

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!(trimmed && activeConversationId && currentUser)) {
      return;
    }
    try {
      await MessagesService.sendMessage(
        activeConversationId,
        { text: trimmed },
        currentUser
      );
      setText('');
    } catch (e) {
      // Silent fail for now
      console.error('Failed to send message', e);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50 py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {/* Conversations list */}
          <div className="rounded-lg border bg-white p-4 shadow-sm">
            <h2 className="mb-3 font-semibold text-gray-900">Inbox</h2>
            <div className="-mx-4 divide-y">
              {conversations.map((c) => {
                const isActive = c.id === activeConversationId;
                return (
                  <button
                    className={`block w-full px-4 py-3 text-left hover:bg-gray-50 ${isActive ? 'bg-primary-50' : ''}`}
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
                );
              })}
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
  );
}

export default MessagesPage;
