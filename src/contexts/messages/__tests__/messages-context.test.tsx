import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MessagesProvider, useMessages } from "../messages-context";

const auth = vi.hoisted(() => ({
  currentUser: null as { id: string } | null,
  isSessionReady: true,
}));
vi.mock("@/contexts/auth/auth-context", () => ({ useAuth: () => auth }));
vi.mock("@services/messages/messages-service", () => ({
  MessagesService: {
    loadConversations: ({ id }: { id: string }) =>
      Promise.resolve([
        { id: `first-${id}`, participant_ids: [id], unread_by: [id] },
        { id: `second-${id}`, participant_ids: [id], unread_by: ["friend"] },
      ]),
    subscribeConversations: () => () => undefined,
    markAsRead: () => Promise.resolve(),
  },
}));

function Inbox() {
  const { conversations, isUnread, unreadCount, setActiveConversationId } =
    useMessages();
  return (
    <>
      <p>{unreadCount} unread</p>
      {conversations.map(({ id }) => (
        <button key={id} onClick={() => setActiveConversationId(id)}>
          {id} {isUnread(id) ? "new" : "read"}
        </button>
      ))}
    </>
  );
}

const client = new QueryClient();
const inbox = () => (
  <QueryClientProvider client={client}>
    <MessagesProvider>
      <Inbox />
    </MessagesProvider>
  </QueryClientProvider>
);

describe("MessagesProvider", () => {
  beforeEach(() => {
    client.clear();
    localStorage.clear();
  });

  it.each([
    ["after signing out", [null, { id: "b" }]],
    ["directly", [{ id: "b" }]],
  ])("keeps what each member has read apart, switching %s", async (_, next) => {
    localStorage.setItem("bp_lastRead_b", '{"first-b":1}');
    auth.currentUser = { id: "a" };
    const { rerender } = render(inbox());

    const first = await screen.findByText("first-a new");
    expect(screen.getByText("second-a read")).toBeInTheDocument();
    act(() => first.click());
    expect(await screen.findByText("first-a read")).toBeInTheDocument();
    expect(screen.getByText("0 unread")).toBeInTheDocument();

    for (const member of next) {
      auth.currentUser = member;
      rerender(inbox());
    }

    expect(await screen.findByText("first-b new")).toBeInTheDocument();
    expect(screen.getByText("1 unread")).toBeInTheDocument();
    expect(localStorage.getItem("bp_lastRead_b")).toBe('{"first-b":1}');
  });
});
