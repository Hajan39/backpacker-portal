import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

type Listener = (event: string, session: unknown) => void;
const auth = vi.hoisted(() => ({
  listener: undefined as unknown,
  getSession: vi.fn(),
}));
vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: () => ({ select: () => new Promise(() => undefined) }),
    auth: {
      getSession: auth.getSession,
      onAuthStateChange: (listener: unknown) => {
        auth.listener = listener;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    },
  },
}));

import { AuthProvider, useAuth } from "./auth-context";

const Who = () => <p>{useAuth().currentUser?.id ?? "guest"}</p>;
const change = (event: string, id: string | null) =>
  act(async () =>
    (auth.listener as Listener)(event, id && { user: { id, email: "" } })
  );

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  auth.getSession.mockResolvedValue({ data: { session: null } });
});

it("leaves nothing of a member who signed out in the browser", async () => {
  const queries = new QueryClient();
  render(
    <QueryClientProvider client={queries}>
      <AuthProvider>
        <Who />
      </AuthProvider>
    </QueryClientProvider>
  );
  // The session the page starts with.
  await screen.findByText("guest");
  await act(async () => undefined);
  await change("SIGNED_IN", "ann");
  expect(screen.getByText("ann")).toBeInTheDocument();
  sessionStorage.setItem("draft:listing:ann", "{}");
  localStorage.setItem(
    "cookie_consents",
    JSON.stringify({
      consents: { essential: true, analytics: true },
      timestamp: new Date().toISOString(),
    })
  );
  queries.setQueryData(["conversations"], ["secret"]);
  queries.setQueryData(["anything", "else"], ["secret"]);

  await change("SIGNED_OUT", null);
  expect(screen.getByText("guest")).toBeInTheDocument();
  expect(sessionStorage).toHaveLength(0);
  expect(localStorage.getItem("backpacker-portal-user-state")).toBeNull();
  // The next person was not asked about statistics.
  expect(localStorage.getItem("cookie_consents")).toBeNull();
  expect(queries.getQueryCache().getAll()).toEqual([]);
});
